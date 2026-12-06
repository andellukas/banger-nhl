"""Factor Lab – pregame factors computed only from information available before puck drop.

Input is a normalised league history (all regular-season games of the season, from
the 32 official club schedules). For a target game every factor is computed from
games that FINISHED before the target's kickoff – never the target itself and
never anything later. Missing information stays None (never zero).
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ET = ZoneInfo("America/New_York")
B2B_HOURS = 30.0

# Home arena of each club (names as in the official schedule / venue catalog).
HOME_ARENA = {
    "ANA": "Honda Center", "BOS": "TD Garden", "BUF": "KeyBank Center", "CGY": "Scotiabank Saddledome",
    "CAR": "Lenovo Center", "CHI": "United Center", "COL": "Ball Arena", "CBJ": "Nationwide Arena",
    "DAL": "American Airlines Center", "DET": "Little Caesars Arena", "EDM": "Rogers Place",
    "FLA": "Amerant Bank Arena", "LAK": "Crypto.com Arena", "MIN": "Grand Casino Arena", "MTL": "Centre Bell",
    "NSH": "Bridgestone Arena", "NJD": "Prudential Center", "NYI": "UBS Arena", "NYR": "Madison Square Garden",
    "OTT": "Canadian Tire Centre", "PHI": "Xfinity Mobile Arena", "PIT": "PPG Paints Arena",
    "SJS": "SAP Center at San Jose", "SEA": "Climate Pledge Arena", "STL": "Enterprise Center",
    "TBL": "Benchmark International Arena", "TOR": "Scotiabank Arena", "UTA": "Delta Center",
    "VAN": "Rogers Arena", "VGK": "T-Mobile Arena", "WSH": "Capital One Arena", "WPG": "Canada Life Centre",
}
VENUE_ALIAS = {"Bell Centre": "Centre Bell", "SAP Center": "SAP Center at San Jose"}

# Every factor: (id, description in Czech, kind). kind = "num" or "flag".
FACTORS = [
    ("rest_days", "Dny volna před zápasem", "num"),
    ("b2b", "Druhý zápas do 30 h", "flag"),
    ("three_in_four", "3. zápas za 4 dny", "flag"),
    ("games_last7", "Počet zápasů za posledních 7 dní", "num"),
    ("travel_km", "Cesta z minulého místa zápasu (km)", "num"),
    ("tz_shift_h", "Posun časového pásma od minulého zápasu (h)", "num"),
    ("road_streak", "Kolikátý venkovní zápas v řadě", "num"),
    ("gp", "Odehrané zápasy", "num"),
    ("gf_pg", "Vstřelené góly na zápas (sezóna)", "num"),
    ("ga_pg", "Obdržené góly na zápas (sezóna)", "num"),
    ("gd_pg", "Gólový rozdíl na zápas (sezóna)", "num"),
    ("pts_pct", "Bodová úspěšnost (sezóna)", "num"),
    ("venue_gd_pg", "Gólový rozdíl doma/venku (sezóna)", "num"),
    ("l5_gf", "Vstřelené góly, posl. 5 zápasů", "num"),
    ("l5_ga", "Obdržené góly, posl. 5 zápasů", "num"),
    ("l10_pts_pct", "Bodová úspěšnost, posl. 10 zápasů", "num"),
    ("h2h_gd", "Gólový rozdíl ve vzájemných zápasech (sezóna)", "num"),
]
FACTOR_IDS = [f[0] for f in FACTORS]


def parse(ts):
    return datetime.fromisoformat(str(ts).replace("Z", "+00:00"))


def load_venues(path=None):
    path = Path(path or Path(__file__).with_name("venue_catalog.json"))
    data = json.loads(path.read_text(encoding="utf-8"))
    return {v["venue"]: (float(v["latitude"]), float(v["longitude"])) for v in data.get("venues", [])}


def haversine_km(a, b):
    lat1, lon1, lat2, lon2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6371.0 * math.asin(math.sqrt(h))


# --------------------------------------------------------------------- history
def normalise(raw_games):
    """Official club-schedule games -> unique regular-season game records."""
    out = {}
    for g in raw_games:
        if g.get("gameType") != 2 or g.get("id") in out:
            continue
        rec = {
            "id": g["id"], "date": g.get("gameDate"), "start": g["startTimeUTC"],
            "home": g["homeTeam"]["abbrev"], "away": g["awayTeam"]["abbrev"],
            "state": g.get("gameState"), "venue": (g.get("venue") or {}).get("default"),
            "tz": g.get("venueTimezone"), "neutral": bool(g.get("neutralSite")),
            "period": (g.get("gameOutcome") or {}).get("lastPeriodType"),
        }
        if rec["state"] in ("OFF", "FINAL") and g["homeTeam"].get("score") is not None and g["awayTeam"].get("score") is not None:
            rec["hs"], rec["as"] = g["homeTeam"]["score"], g["awayTeam"]["score"]
        out[g["id"]] = rec
    return sorted(out.values(), key=lambda r: (r["start"], r["id"]))


def finished(g):
    return "hs" in g


def location(g, venues):
    name = VENUE_ALIAS.get(g.get("venue"), g.get("venue"))
    if name in venues:
        return venues[name]
    if not g.get("neutral"):
        return venues.get(HOME_ARENA.get(g["home"]))
    return None


# The NHL still uses legacy zone names; newer tzdata (e.g. Ubuntu 24.04) dropped them.
TZ_ALIAS = {"US/Eastern": "America/New_York", "US/Central": "America/Chicago", "US/Mountain": "America/Denver",
            "US/Pacific": "America/Los_Angeles", "US/Arizona": "America/Phoenix", "Canada/Eastern": "America/Toronto",
            "Canada/Central": "America/Winnipeg", "Canada/Mountain": "America/Edmonton", "Canada/Pacific": "America/Vancouver"}


def utc_offset_h(tz, at):
    try:
        return at.astimezone(ZoneInfo(TZ_ALIAS.get(tz, tz))).utcoffset().total_seconds() / 3600
    except Exception:
        return None


def team_view(g, team):
    home = g["home"] == team
    gf, ga = (g["hs"], g["as"]) if home else (g["as"], g["hs"])
    if gf > ga:
        pts = 2
    else:
        pts = 1 if g.get("period") in ("OT", "SO") else 0
    return {"home": home, "gf": gf, "ga": ga, "pts": pts, "opp": g["away"] if home else g["home"]}


# --------------------------------------------------------------------- factors
def side_factors(target, team, history, venues):
    """Factors for one side of the target game, from games finished before kickoff."""
    kickoff = parse(target["start"])
    played = [g for g in history if (g["home"] == team or g["away"] == team) and g["id"] != target["id"]
              and parse(g["start"]) < kickoff]
    prior = [g for g in played if finished(g)]
    f = {k: None for k in FACTOR_IDS}
    f["gp"] = len(prior)
    # Schedule factors use every game already started (a game in progress still tires the team).
    if played:
        last = played[-1]
        last_start = parse(last["start"])
        f["b2b"] = (kickoff - last_start).total_seconds() / 3600 < B2B_HOURS
        d_now = kickoff.astimezone(ET).date()
        d_last = last_start.astimezone(ET).date()
        f["rest_days"] = max(0, (d_now - d_last).days - 1)
        recent_dates = {parse(g["start"]).astimezone(ET).date() for g in played}
        f["three_in_four"] = sum(1 for i in range(1, 4) if d_now - timedelta(days=i) in recent_dates) >= 2
        f["games_last7"] = sum(1 for g in played if 0 < (kickoff - parse(g["start"])).total_seconds() <= 7 * 86400)
        a, b = location(last, venues), location(target, venues)
        f["travel_km"] = round(haversine_km(a, b), 1) if a and b else None
        o1, o2 = utc_offset_h(last.get("tz"), kickoff), utc_offset_h(target.get("tz"), kickoff)
        f["tz_shift_h"] = (o2 - o1) if o1 is not None and o2 is not None else None
    else:
        f["b2b"] = False
        f["three_in_four"] = False
        f["games_last7"] = 0
    is_home = target["home"] == team
    if not is_home:
        streak = 1
        for g in reversed(played):
            if g["away"] == team:
                streak += 1
            else:
                break
        f["road_streak"] = streak
    else:
        f["road_streak"] = 0
    if prior:
        views = [team_view(g, team) for g in prior]
        n = len(views)
        f["gf_pg"] = sum(v["gf"] for v in views) / n
        f["ga_pg"] = sum(v["ga"] for v in views) / n
        f["gd_pg"] = f["gf_pg"] - f["ga_pg"]
        f["pts_pct"] = sum(v["pts"] for v in views) / (2 * n)
        same = [v for v in views if v["home"] == is_home]
        f["venue_gd_pg"] = (sum(v["gf"] - v["ga"] for v in same) / len(same)) if same else None
        if n >= 5:
            l5 = views[-5:]
            f["l5_gf"] = sum(v["gf"] for v in l5) / 5
            f["l5_ga"] = sum(v["ga"] for v in l5) / 5
        if n >= 10:
            f["l10_pts_pct"] = sum(v["pts"] for v in views[-10:]) / 20
        opp = target["away"] if is_home else target["home"]
        h2h = [v for v in views if v["opp"] == opp]
        f["h2h_gd"] = sum(v["gf"] - v["ga"] for v in h2h) if h2h else None
    return f


def game_factors(target, history, venues):
    home = side_factors(target, target["home"], history, venues)
    away = side_factors(target, target["away"], history, venues)
    diff = {}
    for fid, _, kind in FACTORS:
        h, a = home[fid], away[fid]
        if h is None or a is None:
            diff[fid] = None
        else:
            diff[fid] = (int(h) - int(a)) if kind == "flag" else round(h - a, 4)
    return {"home": home, "away": away, "diff": diff}


def core31_probability(target, history):
    """CORE 3.1 reconstruction from season-to-date data (no lookahead). Returns P(home win) or None."""
    from core43se import engine as E
    kickoff = parse(target["start"])
    stats, recents = {}, {}
    for team in (target["home"], target["away"]):
        prior = [g for g in history if finished(g) and (g["home"] == team or g["away"] == team)
                 and parse(g["start"]) < kickoff]
        if len(prior) < 3:
            return None
        views = [team_view(g, team) for g in prior]
        stats[team] = {"gp": len(views), "gf": sum(v["gf"] for v in views), "ga": sum(v["ga"] for v in views)}
        last = views[-5:]
        recents[team] = {"gf": sum(v["gf"] for v in last) / len(last), "ga": sum(v["ga"] for v in last) / len(last)}
    la, lh, _ = E.base_lambdas(target["home"], target["away"], stats, recents[target["home"]], recents[target["away"]])
    return E.outcome(la, lh)["winHome"]


def outcome(g):
    return {"homeGoals": g["hs"], "awayGoals": g["as"], "homeWin": int(g["hs"] > g["as"]),
            "goalDiff": g["hs"] - g["as"], "period": g.get("period") or "REG"}


def backfill(history, venues):
    """Every finished game of the season with factors computed as of its kickoff."""
    rows = []
    for g in history:
        if not finished(g):
            continue
        fx = game_factors(g, history, venues)
        rows.append({"gameId": g["id"], "date": g["date"], "start": g["start"], "home": g["home"], "away": g["away"],
                     "core31Home": core31_probability(g, history), **fx, "outcome": outcome(g)})
    return rows
