"""Doplňkové výstupy stínového běhu (doplnky-v1.0, Lukáš 31. 12. 2026). Tipy ani model se tím NEMĚNÍ – jen se ukládají data navíc.

1) strely-odhad-v1.0 – odhad střel na branku pro každý tým před zápasem, po zápase porovnání se skutečností.
   NA WEBU SE NEUKAZUJE: tichý sběr přesnosti (Lukáš chce nejdřív vidět, jestli odhad sedí).
   Odhad: (vážený průměr střel týmu za posledních N zápasů + vážený průměr střel, které soupeř pouští) / 2,
   ± polovina rozdílu domácí/hosté v lize. Váhy 0,85^i (nejnovější zápas nejvíc). Srovnání s „hloupým“ odhadem (průměr ligy).
     data/shadow/strely_odhad.jsonl        – {"typ":"odhad",...} před zápasem, {"typ":"vysledek",...} po zápase
     data/shadow/strely_odhad_souhrn.json  – průměrná chyba našeho odhadu vs. průměru ligy, kolikrát do ±3 / ±5 střel
     data/shadow/strely_tymy.json          – střely na branku odehraných zápasů (vstup, z /v1/score/<den>)
2) góly po třetinách (rozbor-v1.7): data/shadow/tymy_tretiny.json – góly pro/proti v 1., 2., 3. třetině a prodloužení, letošní sezóna.
3) odpočinek brankářů (rozbor-v1.7): data/shadow/brankari_starty.json – data posledních startů každého brankáře v sezóně.
"""
from __future__ import annotations

import gzip
import json
from datetime import timedelta
from pathlib import Path

from core43se import engine as E

from .history import ET, season_code

VERSION = "doplnky-v1.0"
ODHAD_VERZE = "strely-odhad-v1.0"
OUT = Path(__file__).resolve().parent.parent / "data" / "shadow"
N_ZAPASU, UTLUM, MIN_ZAPASU, DNY_ZPET = 10, 0.85, 5, 45


def _read_jsonl(p):
    if not p.exists():
        return []
    return [json.loads(x) for x in p.read_text(encoding="utf-8").splitlines() if x.strip()]


# ---------------- 1) odhad střel na branku ----------------
def _nacti_strely(now, get_json):
    """Střely na branku odehraných zápasů základní části za posledních DNY_ZPET dní (cache, dotahují se jen chybějící dny)."""
    p = OUT / "strely_tymy.json"
    try:
        c = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        c = {"dny": {}}
    dny = c.setdefault("dny", {})
    d0 = now.astimezone(ET).date()
    budouci = []
    for i in range(DNY_ZPET, -2, -1):          # od nejstaršího po zítřek
        den = (d0 - timedelta(days=i)).isoformat()
        hotovy = den in dny and dny[den].get("hotovo")
        if hotovy and i > 1:
            continue
        try:
            data = get_json(f"{E.NHL}/score/{den}")
        except Exception as err:   # noqa: BLE001
            print(f"strely-odhad {den}: {type(err).__name__}")
            continue
        zz, vse = [], True
        for g in data.get("games", []):
            if g.get("gameType") != 2:
                continue
            h, a = g.get("homeTeam") or {}, g.get("awayTeam") or {}
            if g.get("gameState") in ("OFF", "FINAL") and h.get("sog") is not None and a.get("sog") is not None:
                zz.append([g["id"], h.get("abbrev"), a.get("abbrev"), int(h["sog"]), int(a["sog"]), g.get("startTimeUTC")])
            else:
                vse = False
                if g.get("gameState") in ("FUT", "PRE"):
                    budouci.append({"gameId": g["id"], "date": den, "start": g.get("startTimeUTC"),
                                    "home": h.get("abbrev"), "away": a.get("abbrev")})
        if zz or vse:
            dny[den] = {"z": zz, "hotovo": (vse and den < d0.isoformat()) or i > 2}   # starší než 2 dny už se nedotahují (odložené zápasy)
    od = (d0 - timedelta(days=DNY_ZPET + 5)).isoformat()
    c["dny"] = {k: v for k, v in sorted(dny.items()) if k >= od}
    c["verze"] = ODHAD_VERZE
    p.write_text(json.dumps(c, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return c["dny"], budouci


def odhad(zapasy, home, away):
    """zapasy = [[gid, home, away, hSog, aSog, start], ...] seřazené od nejstaršího. Vrátí ({h, a}, {h, a} průměr ligy) nebo None."""
    if not zapasy:
        return None
    hd = sum(z[3] for z in zapasy) / len(zapasy); ad = sum(z[4] for z in zapasy) / len(zapasy)
    liga, e = (hd + ad) / 2, (hd - ad) / 2
    def tym(t):
        pro, proti = [], []
        for z in reversed(zapasy):
            if z[1] == t: pro.append(z[3]); proti.append(z[4])
            elif z[2] == t: pro.append(z[4]); proti.append(z[3])
            if len(pro) >= N_ZAPASU: break
        if len(pro) < MIN_ZAPASU:
            return None
        w = [UTLUM ** i for i in range(len(pro))]
        return sum(x * v for x, v in zip(pro, w)) / sum(w), sum(x * v for x, v in zip(proti, w)) / sum(w)
    th, ta = tym(home), tym(away)
    if not th or not ta:
        return None
    return ({"h": round((th[0] + ta[1]) / 2 + e, 1), "a": round((ta[0] + th[1]) / 2 - e, 1)},
            {"h": round(liga + e, 1), "a": round(liga - e, 1)})


def write_strely_odhad(now, get_json=E.get_json):
    dny, budouci = _nacti_strely(now, get_json)
    vse = sorted((z for d in dny.values() for z in d["z"]), key=lambda z: (z[5] or "", z[0]))
    p = OUT / "strely_odhad.jsonl"
    zaz = _read_jsonl(p)
    maji = {r["gameId"] for r in zaz if r.get("typ") == "odhad"}
    hotove = {r["gameId"] for r in zaz if r.get("typ") == "vysledek"}
    nove = []
    ted = now.strftime("%Y-%m-%dT%H:%M:%SZ")
    for b in budouci:
        if b["gameId"] in maji or not b.get("start") or b["start"] <= ted:
            continue
        r = odhad(vse, b["home"], b["away"])
        if not r:
            continue
        nove.append({"typ": "odhad", "verze": ODHAD_VERZE, **b, "odhad": r[0], "prumerLigy": r[1], "predictedAt": ted})
        maji.add(b["gameId"])
    skut = {z[0]: z for z in vse}
    odh = {r["gameId"]: r for r in zaz if r.get("typ") == "odhad"}
    for gid, r in odh.items():
        if gid in hotove or gid not in skut:
            continue
        z = skut[gid]
        s = {"h": z[3], "a": z[4]}
        nove.append({"typ": "vysledek", "verze": ODHAD_VERZE, "gameId": gid, "date": r.get("date"), "home": r["home"], "away": r["away"],
                     "odhad": r["odhad"], "skutecnost": s,
                     "chyba": {k: round(s[k] - r["odhad"][k], 1) for k in "ha"},
                     "chybaPrumerLigy": {k: round(s[k] - r["prumerLigy"][k], 1) for k in "ha"}, "finalizedAt": ted})
    if nove:
        with p.open("a", encoding="utf-8") as fh:
            for r in nove:
                fh.write(json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n")
    vys = [r for r in zaz + nove if r.get("typ") == "vysledek"]
    ch = [abs(r["chyba"][k]) for r in vys for k in "ha"]
    cl = [abs(r["chybaPrumerLigy"][k]) for r in vys for k in "ha"]
    souhrn = {"verze": ODHAD_VERZE, "aktualizace": ted, "zapasu": len(vys), "odhaduTymu": len(ch),
              "prumernaChyba": round(sum(ch) / len(ch), 2) if ch else None,
              "prumernaChybaPrumeruLigy": round(sum(cl) / len(cl), 2) if cl else None,
              "do3Strel": round(sum(1 for x in ch if x <= 3) / len(ch), 3) if ch else None,
              "do5Strel": round(sum(1 for x in ch if x <= 5) / len(ch), 3) if ch else None,
              "vysvetleni": "prumernaChyba = o kolik střel na branku se odhad pro jeden tým v průměru spletl; "
                            "prumernaChybaPrumeruLigy = totéž pro hloupý odhad (průměr ligy) – náš odhad musí být menší, jinak nemá cenu"}
    (OUT / "strely_odhad_souhrn.json").write_text(json.dumps(souhrn, ensure_ascii=False, indent=1), encoding="utf-8")
    return len(nove)


# ---------------- 2) góly po třetinách, 3) starty brankářů ----------------
def write_tretiny_starty(games, xg_games, now):
    from .pbp import season_path
    y0 = E.season_start_year(now.astimezone(ET))
    code = season_code(y0)
    hry = [g for g in games if g["season"] == code]
    # góly po třetinách z play-by-play cache (stejná data jako xG; nájezdy se nepočítají)
    tr = {}
    path = season_path(code)
    if path.exists():
        with gzip.open(path, "rt", encoding="utf-8") as f:
            pbp = {int(k): v for k, v in json.load(f).items()}
        for g in hry:
            c = pbp.get(g["id"])
            if not c:
                continue
            for t in (g["home"], g["away"]):
                r = tr.setdefault(t, {"z": 0, "pro": [0, 0, 0, 0], "proti": [0, 0, 0, 0]})
                r["z"] += 1
            for s in c.get("shots") or []:
                if not s.get("goal"):
                    continue
                i = min(int(s.get("per") or 1), 4) - 1
                dal, dostal = (g["home"], g["away"]) if s.get("h") else (g["away"], g["home"])
                tr[dal]["pro"][i] += 1; tr[dostal]["proti"][i] += 1
    if tr:
        (OUT / "tymy_tretiny.json").write_text(json.dumps({"verze": VERSION, "sezona": code, "aktualizace": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                                                           "pozn": "pro/proti = góly v 1., 2., 3. třetině a v prodloužení (bez nájezdů); z = odehrané zápasy",
                                                           "tymy": tr}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    # starty brankářů (kdo začínal zápas) – den zápasu podle času v New Yorku (jako rozpis NHL)
    st = {}
    for g in sorted(hry, key=lambda g: g["start"]):
        x = (xg_games or {}).get(g["id"]) or {}
        for side, t in (("home", g["home"]), ("away", g["away"])):
            gid = (x.get("starters") or {}).get(side)
            if gid:
                r = st.setdefault(str(gid), {"t": t, "starty": []})
                r["t"] = t; r["starty"] = (r["starty"] + [g["date"]])[-8:]
    if st:
        (OUT / "brankari_starty.json").write_text(json.dumps({"verze": VERSION, "sezona": code, "aktualizace": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
                                                              "pozn": "starty = dny posledních (max. 8) zápasů, které brankář začínal",
                                                              "brankari": st}, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    return len(tr), len(st)
