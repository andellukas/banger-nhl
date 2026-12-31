"""Šance na play-off ze simulací zbytku sezóny (playoff-v1, 11. 12. 2026).

Zbytek základní části se 10 000× odehraje náhodně podle síly týmů:
síla = rozdíl skóre na zápas, stažený k průměru (u málo zápasů víc), výhoda domácího prostředí,
23 % zápasů do prodloužení (poražený bere bod). Postup podle pravidel NHL:
první tři z každé divize + dvě divoké karty v každé konferenci.
Jednoduchý a poctivý odhad – nepoužívá sestavy ani brankáře. Tipy se tím nemění.
"""
from __future__ import annotations

import json
from datetime import timedelta
from pathlib import Path

from core43se import engine as E

from .history import ET, season_code

VERSION = "playoff-v1.2"   # v1.2 (31. 12.): + playoff_historie.json – denní snímek šancí (pro „změna za týden“ na playoff.html); v1.1: nejistota síly týmu v každé simulaci (v1 dávala v prosinci 100 % / 0 %)
OUT = Path(__file__).resolve().parent.parent / "data" / "shadow" / "playoff.json"
DIVIZE = {
    "Atlantická": ["BOS", "BUF", "DET", "FLA", "MTL", "OTT", "TBL", "TOR"],
    "Metropolitní": ["CAR", "CBJ", "NJD", "NYI", "NYR", "PHI", "PIT", "WSH"],
    "Centrální": ["CHI", "COL", "DAL", "MIN", "NSH", "STL", "UTA", "WPG"],
    "Pacifická": ["ANA", "CGY", "EDM", "LAK", "SEA", "SJS", "VAN", "VGK"],
}
KONF = {"Východní": ["Atlantická", "Metropolitní"], "Západní": ["Centrální", "Pacifická"]}
K_SILA, HFA, P_OT, REGRESE, NEJISTOTA = 0.62, 0.10, 0.23, 20, 0.15


def zbytek(now, get_json=E.get_json):
    """Neodehrané zápasy základní části od dneška do konce dubna."""
    y0 = E.season_start_year(now.astimezone(ET))
    code = str(season_code(y0))
    day, end, out, seen = now.astimezone(ET).date(), now.astimezone(ET).date().replace(year=y0 + 1, month=5, day=1), [], set()
    while day <= end:
        data = get_json(f"{E.NHL}/schedule/{day.isoformat()}")
        for wk in data.get("gameWeek", []):
            for g in wk.get("games", []):
                if g["id"] in seen or str(g.get("season")) != code or g.get("gameType") != 2:
                    continue
                seen.add(g["id"])
                if g.get("gameState") in ("OFF", "FINAL"):
                    continue
                out.append((g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]))
        nxt = data.get("nextStartDate")
        nd = E.parse(nxt + "T12:00:00Z").date() if nxt else day + timedelta(days=7)
        day = nd if nd > day else day + timedelta(days=7)
    return out


def simuluj(rows, zapasy, n=10000, seed=7):
    import numpy as np
    rng = np.random.default_rng(seed)
    tymy = [t for d in DIVIZE.values() for t in d]
    ix = {t: i for i, t in enumerate(tymy)}
    st = {r["team"]: r for r in rows}
    sila = np.zeros(len(tymy))
    body = np.zeros((n, len(tymy)))
    for t in tymy:
        r = st.get(t) or {"gp": 0, "gf": 0, "ga": 0, "pts": 0}
        gp = r["gp"]
        sila[ix[t]] = K_SILA * ((r["gf"] - r["ga"]) / (gp + REGRESE)) if gp else 0.0
        body[:, ix[t]] = r["pts"]
    zap = [(ix[h], ix[a]) for h, a in zapasy if h in ix and a in ix]
    sila_s = sila + rng.normal(0, NEJISTOTA, (n, len(tymy)))   # síla týmu není přesně známá – v každé simulaci trochu jiná
    for h, a in zap:
        p = 1 / (1 + np.exp(-(sila_s[:, h] - sila_s[:, a] + HFA)))
        vyhra_d = rng.random(n) < p
        ot = rng.random(n) < P_OT
        body[:, h] += np.where(vyhra_d, 2, ot.astype(float))
        body[:, a] += np.where(vyhra_d, ot.astype(float), 2)
    body_t = body + rng.random(body.shape) * 0.01          # remízy v bodech náhodně (zjednodušení pravidel)
    postup = np.zeros(len(tymy)); vitez_div = np.zeros(len(tymy))
    for divs in KONF.values():
        konf_ix = [ix[t] for d in divs for t in DIVIZE[d]]
        jisti = np.zeros((n, len(tymy)), bool)
        for d in divs:
            di = [ix[t] for t in DIVIZE[d]]
            por = np.argsort(-body_t[:, di], axis=1)
            for k in range(3):
                vyb = np.array(di)[por[:, k]]
                jisti[np.arange(n), vyb] = True
                if k == 0:
                    np.add.at(vitez_div, vyb, 1)
        zb = np.where(jisti[:, konf_ix], -1e9, body_t[:, konf_ix])
        por = np.argsort(-zb, axis=1)
        for k in range(2):
            jisti[np.arange(n), np.array(konf_ix)[por[:, k]]] = True
        postup += jisti.sum(axis=0)
    return {t: {"playoff": round(float(postup[ix[t]] / n), 3), "vitezDivize": round(float(vitez_div[ix[t]] / n), 3),
                "bodyPrumer": round(float(body[:, ix[t]].mean()), 1),
                "divize": next(d for d, ts in DIVIZE.items() if t in ts)} for t in tymy}


def write_playoff(standings, now, n=10000):
    if not standings:
        return None
    zapasy = zbytek(now)
    tymy = simuluj(standings["teams"], zapasy, n)
    rec = {"verze": VERSION, "updatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "simulaci": n,
           "zbyvaZapasu": len(zapasy), "season": standings["season"],
           "metoda": "síla týmů z rozdílu skóre (stažená k průměru, s nejistotou), výhoda domácích, 23 % prodloužení",
           "tymy": tymy}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(rec, ensure_ascii=False, indent=1), encoding="utf-8")
    zapis_historii(rec, now)
    return rec


def zapis_historii(rec, now, dni=60):
    """playoff-v1.2: poslední snímek každého dne (datum v New Yorku) – {"dny": {"2026-12-31": {"BOS": 0.488, ...}}}, nejvýš 60 dní."""
    p = OUT.parent / "playoff_historie.json"
    try:
        h = json.loads(p.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        h = {"dny": {}}
    den = now.astimezone(ET).date().isoformat()
    h.setdefault("dny", {})[den] = {t: v["playoff"] for t, v in rec["tymy"].items()}
    h["dny"] = dict(sorted(h["dny"].items())[-dni:])
    h["verze"] = VERSION
    p.write_text(json.dumps(h, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
