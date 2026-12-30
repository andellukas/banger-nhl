"""goals-v1: model počtu gólů (tipy víc/méně) nad stavem CORE 4.3 SE v2.5.

Pro každý tým: očekávané góly v základní hrací době μ z Poissonovy regrese (útok proti obraně soupeře
z xG 5 na 5 a přesilovek, góly, brankář soupeře GSAx, síla sestavy, back-to-back, průměr ligy).
Konečné skóre (jak ho počítají sázkovky) = góly v základní době + 1, pokud je po 60 minutách remíza
(rozhodující gól v prodloužení / nájezdech). Z toho P(celkem > 5,5), P(> 6,5) a P(výhra domácích).
Učí se walk-forward jen na dřívějších zápasech, přepočet vah každých 250 zápasů.
"""
from __future__ import annotations

import math

from core43se import engine as E

from .models_v2 import MIN_TRAIN, REFIT_EVERY, SHOTS_PER_GAME, Core43SEv25

GOAL_FEATURES = ["is_home", "att_ev10", "att_ev40", "def_ev10", "def_ev40", "att_pp", "def_pk",
                 "gf40", "ga40", "opp_goalie", "lineup_att", "lineup_def", "b2b_me", "b2b_opp", "league_gf"]
LINES = (5.5, 6.5)
MAXG = 15


def reg_goals(g):
    """Góly v základní hrací době (bez rozhodujícího gólu v prodloužení / nájezdech)."""
    h, a = g["homeGoals"], g["awayGoals"]
    if g.get("period") == "OT":
        h, a = (h - 1, a) if h > a else (h, a - 1)
    return max(h, 0), max(a, 0)


def pois(mu):
    out, p = [], math.exp(-mu)
    for k in range(MAXG + 1):
        out.append(p)
        p *= mu / (k + 1)
    return out


def score_probs(mu_h, mu_a, with_dist=False):
    """P(celkem > čára) pro LINES, P(výhra domácích), očekávaný počet gólů (konečné skóre)
    a volitelně rozdělení konečného počtu gólů dist[k] = P(celkem = k)."""
    ph, pa = pois(mu_h), pois(mu_a)
    over = {L: 0.0 for L in LINES}
    dist = [0.0] * (2 * MAXG + 2)
    win = tie = 0.0
    for i, x in enumerate(ph):
        for j, y in enumerate(pa):
            p = x * y
            tot = i + j + (1 if i == j else 0)
            dist[tot] += p
            for L in LINES:
                if tot > L:
                    over[L] += p
            if i > j:
                win += p
            elif i == j:
                tie += p
    share = mu_h / (mu_h + mu_a) if mu_h + mu_a > 0 else 0.5
    if with_dist:
        return over, win + tie * share, mu_h + mu_a + tie, dist
    return over, win + tie * share, mu_h + mu_a + tie


def p_over_line(dist, line):
    """P(over) a P(under) pro libovolnou čáru; u celé čáry je remíza (vrácení sázky) vyřazena."""
    po = sum(p for k, p in enumerate(dist) if k > line)
    pu = sum(p for k, p in enumerate(dist) if k < line)
    s = po + pu
    return (po / s, pu / s) if s > 0 else (0.5, 0.5)


class GoalsV1(Core43SEv25):
    name = "goals_v1"
    features = GOAL_FEATURES

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.grows, self.gys = [], []
        self.gmodel = None
        self.gsince = 0
        self.league_gf = 3.0
        self.last = None
        self.gcoef = None

    def side_feats(self, g, me, op, is_home, b2b, lineup):
        F = self.form
        st = (self.xg.get(g["id"]) or {}).get("starters", {})
        opp_gk = st.get("away" if is_home else "home")
        return [
            float(is_home),
            F.get(10, me, "ev_xgf"), F.get(40, me, "ev_xgf"),
            F.get(10, op, "ev_xga"), F.get(40, op, "ev_xga"),
            F.get(40, me, "pp_xgf"), F.get(40, op, "pk_xga"),
            F.get(40, me, "gf"), F.get(40, op, "ga"),
            -self.gk.rate(opp_gk) * SHOTS_PER_GAME,
            lineup[0], lineup[1],
            float(b2b[me]), float(b2b[op]),
            self.league_gf,
        ]

    def gfeats(self, g):
        if self.xg.get(g["id"]) is None:
            return None
        h, a = g["home"], g["away"]
        kick = E.parse(g["start"])
        b2b = {t: bool(self.last_start.get(t) and (kick - self.last_start[t]).total_seconds() / 3600 < E.B2B_HOURS)
               for t in (h, a)}
        r = (self.xg.get(g["id"]) or {}).get("roster")
        if r:
            sh, sa = self.strength(r["h"]), self.strength(r["a"])
            dh, da = sh - self.usual.get(h, sh), sa - self.usual.get(a, sa)
        else:
            dh = da = 0.0
        return (self.side_feats(g, h, a, True, b2b, (dh, da)),
                self.side_feats(g, a, h, False, b2b, (da, dh)))

    def predict(self, g):
        super().predict(g)                      # sezóna, Elo a stav v2.5 (vlastní tip v2.5 nepoužijeme)
        f = self.gfeats(g)
        self._gpending = f
        self.last = None
        if f is None or self.gmodel is None:
            return None
        mu_h, mu_a = (float(x) for x in self.gmodel.predict([f[0], f[1]]))
        over, p_home, exp_tot, dist = score_probs(mu_h, mu_a, with_dist=True)
        self.last = {"mu": (mu_h, mu_a), "over": over, "exp": exp_tot, "dist": dist}
        return p_home

    def _gfit(self):
        from sklearn.linear_model import PoissonRegressor
        m = PoissonRegressor(alpha=1e-3, max_iter=1000)
        m.fit(self.grows, self.gys)
        self.gmodel = m
        self.gcoef = dict(zip(["intercept"] + GOAL_FEATURES, [float(m.intercept_)] + [float(c) for c in m.coef_]))
        self.gsince = 0

    def update(self, g):
        f = getattr(self, "_gpending", None)
        rh, ra = reg_goals(g)
        if f is not None:
            self.grows += [f[0], f[1]]
            self.gys += [rh, ra]
            self.gsince += 1
            if len(self.grows) >= 2 * MIN_TRAIN and (self.gmodel is None or self.gsince >= REFIT_EVERY):
                self._gfit()
        self._gpending = None
        self.league_gf = 0.995 * self.league_gf + 0.005 * (rh + ra) / 2
        super().update(g)


class GoalsBaseline:
    """Srovnání: jen průměr ligy (stejné μ pro oba týmy + malá výhoda domácích)."""
    name = "goals_baseline"

    def __init__(self):
        self.h, self.a, self.n = 3.0, 2.8, 0
        self.last = None

    def predict(self, g):
        if self.n < 600:
            self.last = None
            return None
        over, p_home, exp_tot, dist = score_probs(self.h, self.a, with_dist=True)
        self.last = {"mu": (self.h, self.a), "over": over, "exp": exp_tot, "dist": dist}
        return p_home

    def update(self, g):
        rh, ra = reg_goals(g)
        self.h = 0.995 * self.h + 0.005 * rh
        self.a = 0.995 * self.a + 0.005 * ra
        self.n += 1


EDGES = (0.0, 0.02, 0.03, 0.05, 0.08)


def evaluate_goals_market(test, names, odds):
    """Srovnání s kurzy sázkovek na počet gólů (jen poločíselné čáry, aby nebyla vratka) + simulace sázek."""
    matched = []
    for r in test:
        o = odds.get((r["g"]["date"], r["g"]["home"], r["g"]["away"])) or {}
        t = o.get("total")
        if t and abs(t["line"] - round(t["line"])) == 0.5:
            matched.append((r, t))
    out = {"matchedGames": len(matched)}
    if not matched:
        return out
    lines_seen = {}
    for _, t in matched:
        lines_seen[t["line"]] = lines_seen.get(t["line"], 0) + 1
    out["lines"] = dict(sorted(lines_seen.items()))

    def ll(pairs):
        return round(-sum(math.log(min(max(p, 1e-6), 1 - 1e-6)) if y else math.log(min(max(1 - p, 1e-6), 1 - 1e-6))
                          for p, y in pairs) / len(pairs), 4)

    ys = [(r["g"]["homeScore"] + r["g"]["awayScore"]) > t["line"] for r, t in matched]
    out["market"] = {"logLoss": ll([(t["pOver"], y) for (_, t), y in zip(matched, ys)]),
                     "accuracy": round(sum((t["pOver"] > 0.5) == y for (_, t), y in zip(matched, ys)) / len(ys), 4),
                     "overRate": round(sum(ys) / len(ys), 4), "avgVig": round(sum(t["vig"] for _, t in matched) / len(matched), 4)}
    for n in names:
        pm = [p_over_line(r["goals"][n]["dist"], t["line"])[0] for r, t in matched]
        out[n] = {"logLoss": ll(list(zip(pm, ys))), "accuracy": round(sum((p > 0.5) == y for p, y in zip(pm, ys)) / len(ys), 4)}
        bets = []
        for e in EDGES:
            n_b = won = 0
            prof = 0.0
            for (r, t), p, y in zip(matched, pm, ys):
                eo, eu = p * t["decOver"] - 1, (1 - p) * t["decUnder"] - 1
                side = "over" if eo >= eu else "under"
                if max(eo, eu) <= e:
                    continue
                n_b += 1
                win = y if side == "over" else not y
                won += win
                prof += (t["decOver"] if side == "over" else t["decUnder"]) - 1 if win else -1
            bets.append({"edgeMin": e, "bets": n_b, "hitRate": round(won / n_b, 4) if n_b else None,
                         "profitUnits": round(prof, 2), "roi": round(prof / n_b, 4) if n_b else None})
        out[f"{n} betting"] = bets
        # obdobi-v1.0 (30. 12. 2026): tipy s výhodou aspoň 5 % po sezónách a měsících (tipy, vyšlo, zisk ve stovkách Kč)
        sez, mes = {}, {}
        for (r, t), p, y in zip(matched, pm, ys):
            s = sez.setdefault(str(r["g"]["season"]), {"zapasu": 0, "tipu": 0, "vyslo": 0, "zisk": 0.0}); s["zapasu"] += 1
            eo, eu = p * t["decOver"] - 1, (1 - p) * t["decUnder"] - 1
            if max(eo, eu) <= 0.05:
                continue
            side = "over" if eo >= eu else "under"
            win = y if side == "over" else not y
            zisk = (t["decOver"] if side == "over" else t["decUnder"]) - 1 if win else -1
            m = mes.setdefault(r["g"]["date"][:7], {"tipu": 0, "vyslo": 0, "zisk": 0.0})
            for x in (s, m): x["tipu"] += 1; x["vyslo"] += int(win); x["zisk"] += zisk
        out.setdefault("obdobi", {})[n] = {"sezony": {k: {**v, "zisk": round(v["zisk"] * 100)} for k, v in sorted(sez.items())},
                                           "mesice": {k: {**v, "zisk": round(v["zisk"] * 100)} for k, v in sorted(mes.items())}}
    return out


def evaluate_goals(rows, names, test_from_code, odds=None):
    """Log-loss a úspěšnost P(víc než čára) + průměrná chyba počtu gólů, celkem a po sezónách."""
    test = [r for r in rows if r["g"]["season"] >= test_from_code and all(r.get("goals", {}).get(n) for n in names)]
    if not test:
        return {}

    def summ(sel, n):
        out = {"games": len(sel)}
        for L in LINES:
            ll = acc = 0.0
            for r in sel:
                tot = r["g"]["homeScore"] + r["g"]["awayScore"]
                y = tot > L
                p = min(max(r["goals"][n]["over"][L], 1e-6), 1 - 1e-6)
                ll -= math.log(p if y else 1 - p)
                acc += (p > 0.5) == y
            out[f"over{L}"] = {"logLoss": round(ll / len(sel), 4), "accuracy": round(acc / len(sel), 4),
                               "baseRate": round(sum((r["g"]["homeScore"] + r["g"]["awayScore"]) > L for r in sel) / len(sel), 4)}
        out["maeTotal"] = round(sum(abs(r["goals"][n]["exp"] - (r["g"]["homeScore"] + r["g"]["awayScore"]))
                                    for r in sel) / len(sel), 3)
        return out

    res = {"overall": {n: summ(test, n) for n in names}, "bySeason": {}}
    for s in sorted({r["g"]["season"] for r in test}):
        sel = [r for r in test if r["g"]["season"] == s]
        res["bySeason"][str(s)] = {n: summ(sel, n) for n in names}
    if odds:
        res["market"] = evaluate_goals_market(test, names, odds)
    return res


class GoalsV11(GoalsV1):
    """goals-v1.1 (11. 12. 2026, zkušební): oprava úrovně gólů podle posledních zápasů.

    Živý stín ukázal, že goals-v1 podceňuje góly (od 7. 12. čekal 5,88, padalo 6,86; sezóna 2026/27 má 6,3).
    Úprava: po předpovědi se očekávané góly obou týmů vynásobí poměrem skutečných a předpovězených gólů
    z posledních ~100 zápasů (klouzavý průměr, jen z minulosti, mírně stažený k 1). Nic jiného se nemění.
    """
    name = "goals_v1_1"
    ALFA = 0.01       # klouzavý průměr ~ posledních 100 zápasů
    STAH = 0.7        # bereme 70 % zjištěné odchylky (ochrana proti náhodě)

    def __init__(self, xg_games: dict):
        super().__init__(xg_games)
        self.sum_real = 0.0
        self.sum_pred = 0.0

    def faktor(self):
        if self.sum_pred <= 0:
            return 1.0
        f = self.sum_real / self.sum_pred
        return 1.0 + self.STAH * (min(max(f, 0.85), 1.15) - 1.0)

    def predict(self, g):
        super().predict(g)
        if not self.last:
            return None
        k = self.faktor()
        mu_h, mu_a = self.last["mu"][0] * k, self.last["mu"][1] * k
        over, p_home, exp_tot, dist = score_probs(mu_h, mu_a, with_dist=True)
        self._raw_mu = self.last["mu"]
        self.last = {"mu": (mu_h, mu_a), "over": over, "exp": exp_tot, "dist": dist, "faktor": k}
        return p_home

    def update(self, g):
        raw = getattr(self, "_raw_mu", None) if self.last else None
        if raw:
            rh, ra = reg_goals(g)
            a = self.ALFA
            self.sum_real = (1 - a) * self.sum_real + a * (rh + ra)
            self.sum_pred = (1 - a) * self.sum_pred + a * (raw[0] + raw[1])
        self._raw_mu = None
        super().update(g)
