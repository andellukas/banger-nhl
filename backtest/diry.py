"""Hledání „myších děr“ proti sázkovkám (diry-v1, 11. 12. 2026, Lukáš a Petr souhlasí).

Pro situace, kdy je jeden tým znevýhodněný (v bráně dvojka, zápas den po dni, dlouhý let),
porovná šanci podle závěrečného kurzu sázkovky se skutečností a spočítá, jak by dopadla
sázka 100 Kč na soupeře (a na znevýhodněný tým). Kurzy jsou závěrečné – ukazuje to, jestli
sázkovky situaci před zápasem správně ocení. Nic v modelu nemění.
"""
from __future__ import annotations

import math

from core43se import engine as E

VERSION = "diry-v1"

# poloha arén (šířka, délka) – pro vzdálenost cesty mezi zápasy
ARENY = {
    "ANA": (33.808, -117.877), "ARI": (33.532, -112.261), "UTA": (40.768, -111.901), "BOS": (42.366, -71.062),
    "BUF": (42.875, -78.876), "CAR": (35.803, -78.722), "CBJ": (39.969, -83.006), "CGY": (51.037, -114.052),
    "CHI": (41.881, -87.674), "COL": (39.749, -105.008), "DAL": (32.790, -96.810), "DET": (42.341, -83.055),
    "EDM": (53.547, -113.498), "FLA": (26.158, -80.326), "LAK": (34.043, -118.267), "MIN": (44.945, -93.101),
    "MTL": (45.496, -73.569), "NSH": (36.159, -86.778), "NJD": (40.734, -74.171), "NYI": (40.723, -73.590),
    "NYR": (40.750, -73.993), "OTT": (45.297, -75.927), "PHI": (39.901, -75.172), "PIT": (40.439, -79.989),
    "SJS": (37.333, -121.901), "SEA": (47.622, -122.354), "STL": (38.627, -90.203), "TBL": (27.943, -82.452),
    "TOR": (43.643, -79.379), "VAN": (49.278, -123.109), "VGK": (36.103, -115.178), "WPG": (49.893, -97.144),
    "WSH": (38.898, -77.021),
}


def km(a, b):
    if a not in ARENY or b not in ARENY:
        return 0.0
    (la1, lo1), (la2, lo2) = ARENY[a], ARENY[b]
    p1, p2 = math.radians(la1), math.radians(la2)
    d = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lo2 - lo1) / 2) ** 2
    return 6371 * 2 * math.asin(math.sqrt(d))


def situace(games, xg_games, odds, test_from_code):
    """-> {název situace: [(šance znevýhodněného podle kurzu, vyhrál?, kurz na něj, kurz na soupeře), ...]}"""
    last = {}                         # tým -> (začátek posledního zápasu, aréna)
    recent = {}                       # tým -> začátky zápasů (pro 3 zápasy za 4 dny)
    starts = {}                       # (sezóna, tým) -> {brankář: počet startů}
    out = {}

    def add(name, team_is_home, o, g):
        p = o["pHome"] if team_is_home else 1 - o["pHome"]
        won = g["homeWin"] if team_is_home else 1 - g["homeWin"]
        d_me, d_opp = (o["decHome"], o["decAway"]) if team_is_home else (o["decAway"], o["decHome"])
        out.setdefault(name, []).append((p, won, d_me, d_opp))

    for g in sorted(games, key=lambda x: x["start"]):
        kick = E.parse(g["start"])
        h, a = g["home"], g["away"]
        st = ((xg_games.get(g["id"]) or {}).get("starters") or {})
        info = {}
        for team, key in ((h, "home"), (a, "away")):
            prev = last.get(team)
            hours = (kick - prev[0]).total_seconds() / 3600 if prev else 999
            travel = km(prev[1], h) if prev and hours < 96 else 0.0
            three_in_four = len([t for t in recent.get(team, []) if (kick - t).total_seconds() < 4 * 24 * 3600]) >= 2
            cnt = starts.get((g["season"], team), {})
            top = max(cnt.items(), key=lambda kv: kv[1]) if cnt else (None, 0)
            gk = st.get(key)
            dvojka = bool(gk) and top[0] is not None and str(gk) != str(top[0]) and top[1] >= 10 \
                and cnt.get(str(gk), 0) < 0.5 * top[1]
            info[team] = {"b2b": hours < 30, "let": travel, "3v4": three_in_four, "dvojka": dvojka}
        o = odds.get((g["date"], h, a))
        if o and g["season"] >= test_from_code and g.get("homeWin") is not None:
            for team, opp, is_home in ((h, a, True), (a, h, False)):
                me, op = info[team], info[opp]
                if me["dvojka"] and not op["dvojka"]:
                    add("v bráně dvojka (soupeř jednička)", is_home, o, g)
                if me["b2b"] and not op["b2b"]:
                    add("zápas den po dni (soupeř odpočatý)", is_home, o, g)
                if me["let"] > 1500 and op["let"] < 500:
                    add("dlouhý let přes 1 500 km (soupeř skoro necestoval)", is_home, o, g)
                if me["b2b"] and me["let"] > 1000 and not op["b2b"]:
                    add("den po dni a k tomu let přes 1 000 km", is_home, o, g)
                if me["3v4"] and not op["3v4"]:
                    add("třetí zápas za 4 dny (soupeř ne)", is_home, o, g)
                if me["dvojka"] and me["b2b"] and not op["b2b"]:
                    add("dvojka v bráně a den po dni", is_home, o, g)
        for team, key in ((h, "home"), (a, "away")):
            last[team] = (kick, h)
            recent.setdefault(team, []).append(kick)
            recent[team] = recent[team][-4:]
            gk = st.get(key)
            if gk:
                c = starts.setdefault((g["season"], team), {})
                c[str(gk)] = c.get(str(gk), 0) + 1
    return out


def shrnuti(rows):
    n = len(rows)
    if not n:
        return None
    exp = sum(r[0] for r in rows) / n
    act = sum(r[1] for r in rows) / n
    proti = [(r[3] - 1) if not r[1] else -1.0 for r in rows]          # sázka na soupeře
    na = [(r[2] - 1) if r[1] else -1.0 for r in rows]                 # sázka na znevýhodněný tým

    def roi(x):
        m = sum(x) / n
        sd = math.sqrt(sum((v - m) ** 2 for v in x) / max(1, n - 1))
        return {"roi": round(m * 100, 1), "low": round((m - 1.96 * sd / math.sqrt(n)) * 100, 1),
                "high": round((m + 1.96 * sd / math.sqrt(n)) * 100, 1)}
    return {"zapasu": n, "sazkovky_cekaly": round(exp * 100, 1), "skutecne": round(act * 100, 1),
            "sazka_na_soupere": roi(proti), "sazka_na_znevyhodneny": roi(na)}


def analyza(games, xg_games, odds, test_from_code):
    return {"verze": VERSION, "situace": {k: shrnuti(v) for k, v in situace(games, xg_games, odds, test_from_code).items()}}


def markdown(d):
    if not d or not d.get("situace"):
        return []
    lines = ["", f"## Myší díry proti sázkovkám ({d['verze']}, závěrečné kurzy)", "",
             "Znevýhodněný tým: kolik mu dávaly sázkovky × kolik skutečně vyhrál; zisk sázky 100 Kč na soupeře / na něj (95 % interval).", "",
             "| Situace | Zápasy | Sázkovky čekaly | Skutečně | Sázka na soupeře | Sázka na znevýhodněný |", "|---|---|---|---|---|---|"]
    for k, v in d["situace"].items():
        if not v:
            continue
        s, z = v["sazka_na_soupere"], v["sazka_na_znevyhodneny"]
        lines.append(f"| {k} | {v['zapasu']} | {v['sazkovky_cekaly']} % | {v['skutecne']} % | "
                     f"{s['roi']:+.1f} % ({s['low']:+.1f} až {s['high']:+.1f}) | {z['roi']:+.1f} % ({z['low']:+.1f} až {z['high']:+.1f}) |")
    return lines
