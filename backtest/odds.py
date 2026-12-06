"""Historické závěrečné kurzy NHL (moneyline) z veřejných archivů.

Zdroj 1: Sportsbook Reviews Online – Excel archiv po sezónách (amerikanské kurzy, Open/Close).
Každý zdroj je nepovinný: když nejde stáhnout, test běží dál a do výsledku se zapíše, co chybí.
Výstup: {(datum ET, domácí, hosté): {"pHome": bez marže, "decHome", "decAway", "vig", "source"}}.
"""
from __future__ import annotations

import io
import json
import re
import urllib.request
from pathlib import Path

CACHE = Path(__file__).resolve().parent / "cache"
UA = {"User-Agent": "Mozilla/5.0 (BANGER backtest; research)"}

SBR_TEAMS = {
    "anaheim": "ANA", "arizona": "ARI", "phoenix": "ARI", "utah": "UTA", "utahhockeyclub": "UTA", "utahmammoth": "UTA",
    "boston": "BOS", "buffalo": "BUF", "calgary": "CGY", "carolina": "CAR", "chicago": "CHI", "colorado": "COL",
    "columbus": "CBJ", "dallas": "DAL", "detroit": "DET", "edmonton": "EDM", "florida": "FLA", "losangeles": "LAK",
    "minnesota": "MIN", "montreal": "MTL", "nashville": "NSH", "newjersey": "NJD", "nyislanders": "NYI",
    "nyrangers": "NYR", "ottawa": "OTT", "philadelphia": "PHI", "pittsburgh": "PIT", "sanjose": "SJS",
    "seattle": "SEA", "seattlekraken": "SEA", "stlouis": "STL", "tampabay": "TBL", "tampa": "TBL", "toronto": "TOR",
    "vancouver": "VAN", "vegas": "VGK", "vegasgoldenknights": "VGK", "washington": "WSH", "winnipeg": "WPG",
}


def team_code(name) -> str | None:
    key = re.sub(r"[^a-z]", "", str(name).lower())
    return SBR_TEAMS.get(key)


def american_to_dec(o) -> float | None:
    try:
        o = float(str(o).strip())
    except ValueError:
        return None
    if -100 < o < 100:
        return None
    return 1 + (o / 100 if o > 0 else 100 / -o)


def no_vig(dec_home, dec_away):
    ih, ia = 1 / dec_home, 1 / dec_away
    return ih / (ih + ia), ih + ia - 1


def _get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode("utf-8", "replace")


def sbr_urls(y0):
    s = f"{y0}-{str(y0 + 1)[-2:]}"
    page = f"https://www.sportsbookreviewsonline.com/scoresoddsarchives/nhl-odds-{s}/"
    found = []
    try:
        html = _get(page)
        found = re.findall(r'href="([^"]+\.xlsx?)"', html)
    except Exception as err:
        print(f"SBR page {s}: {type(err).__name__}")
    guesses = [f"https://www.sportsbookreviewsonline.com/wp-content/uploads/sportsbookreviewsonline_com_737/nhl-odds-{s}.xlsx",
               f"https://www.sportsbookreviewsonline.com/scoresoddsarchives/nhl/nhl%20odds%20{s}.xlsx"]
    return [u for u in found if "nhl" in u.lower()] + guesses


def parse_sbr(rows, y0):
    """rows: seznam slovníků z Excelu (sloupce Date, VH, Team, Final, Close …) po dvojicích hosté/domácí."""
    out = {}
    i = 0
    while i + 1 < len(rows):
        a, h = rows[i], rows[i + 1]
        if str(a.get("VH", "")).upper().startswith("V") and str(h.get("VH", "")).upper().startswith("H"):
            try:
                md = int(float(a["Date"]))
                mo, dy = md // 100, md % 100
                yr = y0 if mo >= 8 else y0 + 1
                day = f"{yr:04d}-{mo:02d}-{dy:02d}"
            except (KeyError, ValueError, TypeError):
                i += 2
                continue
            away, home = team_code(a.get("Team")), team_code(h.get("Team"))
            dh, da = american_to_dec(h.get("Close")), american_to_dec(a.get("Close"))
            if away and home and dh and da:
                p, vig = no_vig(dh, da)
                if 0 < vig < 0.15:
                    out[(day, home, away)] = {"pHome": p, "decHome": dh, "decAway": da, "vig": vig, "source": "sbr"}
            i += 2
        else:
            i += 1
    return out


def load_sbr_season(y0):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"odds_sbr_{y0}.json"
    if path.exists():
        raw = json.loads(path.read_text(encoding="utf-8"))
        return {tuple(k.split("|")): v for k, v in raw.items()}
    import pandas as pd
    for url in sbr_urls(y0):
        try:
            df = pd.read_excel(io.BytesIO(_get(url, binary=True)))
        except Exception as err:
            print(f"SBR {y0} {url[-40:]}: {type(err).__name__}")
            continue
        df.columns = [str(c).strip() for c in df.columns]
        rows = df.to_dict("records")
        odds = parse_sbr(rows, y0)
        if odds:
            path.write_text(json.dumps({"|".join(k): v for k, v in odds.items()}), encoding="utf-8")
            print(f"SBR {y0}: {len(odds)} games")
            return odds
    return {}


def load_odds(first, last):
    odds, report = {}, {}
    for y0 in range(first, last + 1):
        got = load_sbr_season(y0)
        report[f"{y0}-{str(y0 + 1)[-2:]}"] = len(got)
        odds.update(got)
    return odds, report
