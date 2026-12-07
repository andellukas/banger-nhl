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


def _get(url, binary=False, tries=4, pause=15):
    """Stahování s opakováním (Internet Archive i ESPN občas dočasně odmítnou)."""
    import time
    last = None
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers=UA)
            with urllib.request.urlopen(req, timeout=90) as r:
                data = r.read()
            return data if binary else data.decode("utf-8", "replace")
        except Exception as err:          # noqa: BLE001
            last = err
            if getattr(err, "code", None) == 404:
                break
            time.sleep(pause * (i + 1))
    raise last


def sbr_urls(y0):
    s = f"{y0}-{str(y0 + 1)[-2:]}"
    found = []
    guesses = [f"https://web.archive.org/web/2023id_/https://www.sportsbookreviewsonline.com/scoresoddsarchives/nhl/nhl%20odds%20{s}.xlsx",
               f"https://www.sportsbookreviewsonline.com/scoresoddsarchives/nhl/nhl%20odds%20{s}.xlsx"]
    return guesses + [u for u in found if "nhl" in u.lower()]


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


ESPN_TEAMS = {"TB": "TBL", "NJ": "NJD", "SJ": "SJS", "LA": "LAK", "UTAH": "UTA", "VEG": "VGK", "WAS": "WSH",
              "MON": "MTL", "CLB": "CBJ", "NAS": "NSH", "CAL": "CGY", "WIN": "WPG", "PHX": "ARI"}


def espn_code(abbr):
    a = str(abbr or "").upper()
    return ESPN_TEAMS.get(a, a)


def _ml(side):
    """ESPN kurz strany: nový formát moneyline.{home|away}.close.odds, starý homeTeamOdds.moneyLine."""
    if not side:
        return None
    for path in (("close", "odds"), ("current", "odds"), ("open", "odds")):
        v = side
        for k in path:
            v = v.get(k) if isinstance(v, dict) else None
        if v not in (None, "", "OFF", "EVEN"):
            return american_to_dec(v)
        if v == "EVEN":
            return 2.0
    return None


def parse_espn_day(data, day):
    out = {}
    for ev in data.get("events", []):
        comp = (ev.get("competitions") or [{}])[0]
        teams = {c.get("homeAway"): espn_code((c.get("team") or {}).get("abbreviation")) for c in comp.get("competitors", [])}
        o = (comp.get("odds") or [None])[0]
        if not o or "home" not in teams or "away" not in teams:
            continue
        ml = o.get("moneyline") or {}
        dh, da = _ml(ml.get("home")), _ml(ml.get("away"))
        if not (dh and da):
            dh = american_to_dec((o.get("homeTeamOdds") or {}).get("moneyLine"))
            da = american_to_dec((o.get("awayTeamOdds") or {}).get("moneyLine"))
        if dh and da:
            p, vig = no_vig(dh, da)
            if 0 < vig < 0.15:
                rec = {"pHome": p, "decHome": dh, "decAway": da, "vig": vig,
                       "source": "espn:" + str((o.get("provider") or {}).get("name", ""))}
                tot = _totals(o)
                if tot:
                    rec["total"] = tot
                out[(day, teams["home"], teams["away"])] = rec
    return out


def _totals(o):
    """Kurz na počet gólů z položky ESPN (pickcenter / core): čára, kurzy over/under, P(over) bez marže."""
    line = o.get("overUnder")
    do, du = american_to_dec(o.get("overOdds")), american_to_dec(o.get("underOdds"))
    try:
        line = float(line)
    except (TypeError, ValueError):
        return None
    if not (do and du) or line <= 0:
        return None
    p, vig = no_vig(do, du)
    if not 0 < vig < 0.12:
        return None
    return {"line": line, "decOver": do, "decUnder": du, "pOver": p, "vig": vig}


def parse_espn_summary(data):
    """Detail zápasu ESPN: kurzy jsou v 'pickcenter' (nebo 'odds')."""
    comp = ((data.get("header") or {}).get("competitions") or [{}])[0]
    teams = {c.get("homeAway"): espn_code((c.get("team") or {}).get("abbreviation")) for c in comp.get("competitors", [])}
    for o in (data.get("pickcenter") or []) + (data.get("odds") or []):
        ml = o.get("moneyline") or {}
        dh, da = _ml(ml.get("home")), _ml(ml.get("away"))
        if not (dh and da):
            dh = american_to_dec((o.get("homeTeamOdds") or {}).get("moneyLine"))
            da = american_to_dec((o.get("awayTeamOdds") or {}).get("moneyLine"))
        if dh and da and "home" in teams and "away" in teams:
            p, vig = no_vig(dh, da)
            if 0 < vig < 0.15:
                out = {"pHome": p, "decHome": dh, "decAway": da, "vig": vig,
                       "source": "espn:" + str((o.get("provider") or {}).get("name", ""))}
                tot = _totals(o)
                if tot:
                    out["total"] = tot
                return teams, out
    return teams, None


# Sázkovky s dvoucestným kurzem (vítěz včetně prodloužení). Bet365, Unibet, DraftKings aj. mají v ESPN
# u starších zápasů kurz na 60 minut s remízou – ty vyřadí kontrola marže.
CORE_BOOKS = ["ESPN BET", "Caesars Sportsbook (New Jersey)", "Caesars Sportsbook", "Caesars",
              "Caesars Sportsbook (Colorado)", "MGM", "BetfairSportsbook", "Westgate", "SugarHouse"]
CORE_MAX_VIG = 0.08


def _core_side(side):
    """Kurz strany z ESPN core API: přednost má závěrečný (close), jinak poslední známý."""
    side = side or {}
    close = ((side.get("close") or {}).get("moneyLine") or {})
    for v in (close.get("american"), side.get("moneyLine")):
        if v in (None, "", "OFF"):
            continue
        if str(v).upper() == "EVEN":
            return 2.0
        d = american_to_dec(v)
        if d:
            return d
    return None


def parse_espn_core(data):
    """ESPN core API /events/{id}/competitions/{id}/odds -> kurz první vhodné sázkovky podle CORE_BOOKS."""
    items = {}
    for it in data.get("items") or []:
        name = (it.get("provider") or {}).get("name", "")
        if name and "live" not in name.lower():
            items.setdefault(name, it)
    for book in CORE_BOOKS:
        it = items.get(book)
        if not it:
            continue
        dh, da = _core_side(it.get("homeTeamOdds")), _core_side(it.get("awayTeamOdds"))
        if dh and da:
            p, vig = no_vig(dh, da)
            if 0 < vig < CORE_MAX_VIG:
                out = {"pHome": p, "decHome": dh, "decAway": da, "vig": vig, "source": "espn-core:" + book}
                tot = _totals(it)
                if tot:
                    out["total"] = tot
                return out
    return None


def load_espn_season(y0, days):
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"odds_espn3_{y0}.json"
    if path.exists():
        raw = json.loads(path.read_text(encoding="utf-8"))
        return {tuple(k.split("|")): v for k, v in raw.items()}
    from concurrent.futures import ThreadPoolExecutor
    out, errors, events = {}, 0, []
    for day in sorted(days):
        url = f"https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates={day.replace('-', '')}"
        try:
            data = json.loads(_get(url, tries=2, pause=3))
        except Exception:
            errors += 1
            continue
        got = parse_espn_day(data, day)
        out.update(got)
        for ev in data.get("events", []):
            events.append((day, ev.get("id")))

    def one(item):
        day, eid = item
        try:
            teams, o = parse_espn_summary(json.loads(_get(
                f"https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/summary?event={eid}", tries=2, pause=3)))
        except Exception:
            return None, None
        if o is None:
            try:
                o = parse_espn_core(json.loads(_get(
                    f"https://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/events/{eid}/competitions/{eid}/odds",
                    tries=2, pause=3)))
            except Exception:
                o = None
        return (day, teams.get("home"), teams.get("away")), o

    todo = [e for e in events if e[1]]
    with ThreadPoolExecutor(6) as ex:
        for key, o in ex.map(one, todo):
            if key and o and key not in out:
                out[key] = o
    src = {}
    for v in out.values():
        src[v["source"]] = src.get(v["source"], 0) + 1
    print(f"ESPN {y0} sources: {src}")
    print(f"ESPN {y0}: {len(out)} games with odds, {len(todo)} events, {errors} day errors")
    if out:
        path.write_text(json.dumps({"|".join(k): v for k, v in out.items()}), encoding="utf-8")
    return out


def load_odds(first, last, game_days=None):
    """game_days: {rok začátku sezóny: {datumy ET}} – pro ESPN (jeden dotaz na hrací den)."""
    odds, report = {}, {}
    for y0 in range(first, last + 1):
        label = f"{y0}-{str(y0 + 1)[-2:]}"
        got = load_sbr_season(y0) if y0 <= 2022 else {}
        espn = {}
        if game_days and y0 >= 2020:
            espn = load_espn_season(y0, game_days.get(y0, set()))
        merged = {**espn, **got}                     # SBR (Internet Archive) má přednost
        report[label] = {"sbr": len(got), "espn": len(espn), "used": len(merged)}
        odds.update(merged)
    return odds, report
