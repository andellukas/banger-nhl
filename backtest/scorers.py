"""Tipy na střelce (scorers-v1): šance, že hráč v zápase dá aspoň jeden gól.

Postup (jen z dřívějších zápasů, walk-forward):
1. Pro každého bruslaře průběžně sčítáme odehrané zápasy, góly a individuální xG (kvalita jeho střel),
   starší zápasy pomalu zapomínáme (váha 0,99 na každý další zápas hráče).
2. Gólový „tempo“ hráče = směs gólů a xG (xG je stabilnější, góly zachytí výjimečné střelce),
   stažená k průměru jeho pozice (útočník / obránce), dokud o něm nemáme dost zápasů.
3. Tempa celé sestavy se přepočítají tak, aby dohromady dala počet gólů, který týmu čeká model
   goals_v1 (bez něj průměr ligy). Šance na gól = 1 − e^(−λ) (Poisson).

Vyhodnocení: log-loss a Brier proti dvěma jednoduchým srovnáním (jen podle pozice; jen góly na zápas)
a kalibrace po pásmech. Kurzy na střelce historicky nemáme, výnos se proto netestuje.
"""
from __future__ import annotations

import math

VERSION = "scorers-v1"
DECAY = 0.99          # váha starších zápasů hráče
PRIOR_GAMES = 12.0    # kolik „průměrných zápasů“ přidáme každému hráči (stažení k průměru pozice)
W_GOALS = 0.35        # podíl skutečných gólů v tempu (zbytek je xG)
LEAGUE_GF = 3.0


class ScorersV1:
    name = "scorers_v1"

    def __init__(self, xg_games: dict):
        self.xg = xg_games
        self.p = {}                                   # hráč -> [zápasy, góly, xG] (s útlumem)
        self.pos = {}                                 # hráč -> "F" / "D"
        self.pos_rate = {"F": 0.30, "D": 0.09}        # průměrné góly na zápas podle pozice (EWMA)
        self.league_gf = LEAGUE_GF

    # ---------- tempo hráče ----------
    def rate(self, pid, mode="v1"):
        pid = str(pid)
        pr = self.pos_rate.get(self.pos.get(pid, "F"), self.pos_rate["F"])
        gp, gl, ix = self.p.get(pid, (0.0, 0.0, 0.0))
        if mode == "pos":
            return pr
        if mode == "gpg":                              # naivní: jen góly na zápas
            return (gl + 1.0 * pr) / (gp + 1.0)
        est = W_GOALS * gl + (1 - W_GOALS) * ix
        return (est + PRIOR_GAMES * pr) / (gp + PRIOR_GAMES)

    def probs(self, ids, mu=None, mode="v1"):
        """ids: bruslaři jedné strany; mu: očekávané góly týmu. Vrátí {hráč: P(aspoň 1 gól)}."""
        ids = [str(i) for i in ids if i]
        if not ids:
            return {}
        r = {i: max(self.rate(i, mode), 1e-4) for i in ids}
        tot = sum(r.values())
        mu = mu if mu and mu > 0 else self.league_gf
        return {i: 1 - math.exp(-r[i] * mu / tot) for i in ids}

    def predict(self, g, mu=None, mode="v1"):
        """Zpětný test: sestava = kdo za tým skutečně nastoupil. mu = (domácí, hosté) z goals_v1."""
        x = self.xg.get(g["id"]) or {}
        ro = x.get("roster")
        if not ro:
            return None
        mh, ma = (mu or (None, None))
        return {"h": self.probs(ro["h"], mh, mode), "a": self.probs(ro["a"], ma, mode)}

    # ---------- učení po zápase ----------
    def update(self, g):
        x = self.xg.get(g["id"]) or {}
        ro, toi = x.get("roster"), x.get("toi") or {}
        ixg, ig = x.get("ixg") or {}, x.get("igoal") or {}
        if not ro:
            return
        sums = {"F": [0.0, 0], "D": [0.0, 0]}
        for side in ("h", "a"):
            t = toi.get(side) or {}
            for pid in ro[side]:
                pid = str(pid)
                if pid in (t.get("D") or {}):
                    self.pos[pid] = "D"
                elif pid in (t.get("F") or {}):
                    self.pos[pid] = "F"
                else:
                    self.pos.setdefault(pid, "F")
                gp, gl, ix = self.p.get(pid, (0.0, 0.0, 0.0))
                goals = float(ig.get(pid, 0))
                self.p[pid] = (DECAY * gp + 1.0, DECAY * gl + goals, DECAY * ix + float(ixg.get(pid, 0.0)))
                s = sums[self.pos[pid]]
                s[0] += goals
                s[1] += 1
        for k, (gsum, n) in sums.items():
            if n:
                self.pos_rate[k] = 0.995 * self.pos_rate[k] + 0.005 * gsum / n
        self.league_gf = 0.995 * self.league_gf + 0.005 * (g["homeScore"] + g["awayScore"]) / 2


def scored(xg_games, gid):
    """Kdo v zápase dal gól (ID hráčů jako text)."""
    return {k for k, v in ((xg_games.get(gid) or {}).get("igoal") or {}).items() if v > 0}


def walk_scorers(rows, xg_games):
    """rows z run.walk (s goals_v1 v r["goals"]). Vrátí řádky hráč-zápas: (sezóna, gid, hráč, p_v1, p_pos, p_gpg, y)."""
    m = ScorersV1(xg_games)
    out = []
    for r in rows:
        g = r["g"]
        gl = (r.get("goals") or {}).get("goals_v1")
        mu = gl["mu"] if gl else None
        pv = m.predict(g, mu)
        if pv:
            pp, pg = m.predict(g, mu, "pos"), m.predict(g, mu, "gpg")
            y = scored(xg_games, g["id"])
            for side in ("h", "a"):
                for pid, p in pv[side].items():
                    out.append((g["season"], g["id"], pid, p, pp[side][pid], pg[side][pid], int(pid in y)))
        m.update(g)
    return out


def evaluate_scorers(prow, test_from_code):
    test = [r for r in prow if r[0] >= test_from_code]
    if not test:
        return {}
    names = {"scorers_v1": 3, "jen_pozice": 4, "jen_goly_na_zapas": 5}

    def summ(sel):
        res = {"hracZapasu": len(sel), "golPodil": round(sum(r[6] for r in sel) / len(sel), 4)}
        for n, i in names.items():
            ll = br = 0.0
            for r in sel:
                p = min(max(r[i], 1e-6), 1 - 1e-6)
                ll -= math.log(p if r[6] else 1 - p)
                br += (p - r[6]) ** 2
            res[n] = {"logLoss": round(ll / len(sel), 5), "brier": round(br / len(sel), 5)}
        return res

    out = {"overall": summ(test), "bySeason": {}}
    for s in sorted({r[0] for r in test}):
        out["bySeason"][str(s)] = summ([r for r in test if r[0] == s])
    bins = [0, .1, .2, .3, .4, .5, 1.01]
    cal = []
    for lo, hi in zip(bins, bins[1:]):
        sel = [r for r in test if lo <= r[3] < hi]
        if sel:
            cal.append({"pasmo": f"{int(lo*100)}–{int(min(hi,1)*100)} %", "n": len(sel),
                        "predpoved": round(sum(r[3] for r in sel) / len(sel), 4),
                        "skutecnost": round(sum(r[6] for r in sel) / len(sel), 4)})
    out["kalibrace"] = cal
    by_game = {}
    for r in test:
        by_game.setdefault(r[1], []).append(r)
    top1 = [max(v, key=lambda r: r[3])[6] for v in by_game.values()]
    top3 = [any(r[6] for r in sorted(v, key=lambda r: -r[3])[:3]) for v in by_game.values()]
    out["top1"] = round(sum(top1) / len(top1), 4)
    out["top3"] = round(sum(top3) / len(top3), 4)
    out["zapasu"] = len(by_game)
    return out


def markdown(res):
    if not res:
        return []
    o = res["overall"]
    lines = ["", "## Tipy na střelce (scorers-v1)", "",
             f"Hráč-zápasů: {o['hracZapasu']}, hráč dal gól v {o['golPodil']*100:.1f} % případů. Nižší = lepší.", "",
             "| Model | Log-loss | Brier |", "|---|---|---|"]
    for n in ("scorers_v1", "jen_pozice", "jen_goly_na_zapas"):
        lines.append(f"| {n} | {o[n]['logLoss']} | {o[n]['brier']} |")
    lines += ["", f"Nejpravděpodobnější střelec zápasu skóroval v {res['top1']*100:.1f} % z {res['zapasu']} zápasů, "
              f"aspoň jeden z top 3 v {res['top3']*100:.1f} %.", "", "| Pásmo | Hráč-zápasů | Předpověď | Skutečnost |",
              "|---|---|---|---|"]
    for c in res["kalibrace"]:
        lines.append(f"| {c['pasmo']} | {c['n']} | {c['predpoved']*100:.1f} % | {c['skutecnost']*100:.1f} % |")
    lines += ["", "| Sezóna | v1 log-loss | jen pozice | jen góly/zápas |", "|---|---|---|---|"]
    for s, v in res["bySeason"].items():
        lines.append(f"| {s} | {v['scorers_v1']['logLoss']} | {v['jen_pozice']['logLoss']} | {v['jen_goly_na_zapas']['logLoss']} |")
    return lines
