"""BANGER CORE 4.3 SE (selected edition, naše verze; Petrův CORE 4.3 je samostatný model) — working pregame model, archive and evaluation in one file.

What it does on every run:
  1. predict  – for today's and tomorrow's NHL games (US/Eastern dates) computes
               * CORE 3.1 (rekonstrukce): 80 % season + 20 % last-5 goal profile,
                 home +1.5 % / away -1.5 %, clamp 0.4–6   (Petr's documented formula)
               * CORE 4.3 SE: CORE 3.1 + starting-goalie GSAx correction
                 (confirmed = full weight, projected = half, unknown = none)
                 + back-to-back fatigue
             and appends a revision to an append-only archive whenever the
             prediction changes – but only BEFORE puck drop.
  2. finalize – for finished games takes the last archived revision made before
               kickoff and scores both models on the same game (paired).
  3. summary  – writes core43se_today.json (for the web) and core43se_accuracy.json.

Missing data are never treated as zero: a missing goalie means no goalie
correction, and the record says so.
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import os
import math
import re
import sys
import time
import unicodedata
import urllib.request
import urllib.error
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

VERSION = "core43se-v1.1"   # v1.1 (27. 12. 2026): brankáři z vlastního xG (gsax-v1) místo MoneyPucku
BASE_VERSION = "core31-rekonstrukce-v1"
ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "core43se"
ET = ZoneInfo("America/New_York")
NHL = "https://api-web.nhle.com/v1"
UA = {"User-Agent": "Mozilla/5.0 (BANGER CORE 4.3 SE)"}

# --- model parameters (v1; documented, to be validated on paired results) ----
HOME_FACTOR = 1.015
SEASON_W, RECENT_W = 0.8, 0.2
RECENT_N, RECENT_MIN = 5, 3
CLAMP = (0.4, 6.0)
SHOTS_AGAINST = 29.0          # league-typical shots a goalie faces per game
GSAX_PRIOR_SHOTS = 600.0      # shrink small goalie samples toward zero
GOALIE_MIN_SHOTS = 30
STATUS_WEIGHT = {"confirmed": 1.0, "projected": 0.5}
B2B_HOURS = 30.0
B2B_OWN, B2B_OPP = 0.95, 1.03
OT_HOME_SHARE = 0.52
STARTERS_MAX_AGE_H = 12.0     # older RotoWire data = goalie unknown
MAX_GOALS = 12


# --------------------------------------------------------------------------- io
CACHE = ROOT / ".state" / "cache"


def cached(key, ttl_s, loader):
    """Slow-changing sources are fetched at most every ttl_s seconds."""
    path = CACHE / f"{key}.json"
    try:
        if time.time() - path.stat().st_mtime < ttl_s:
            return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        pass
    try:
        value = loader()
    except Exception:
        if path.exists():                       # source down: last good copy
            return json.loads(path.read_text(encoding="utf-8"))
        raise
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(value), encoding="utf-8")
    return value


def _zaloha():
    """zaloha-v1.1: engine běží i jako skript (python core43se/engine.py), proto kořen repa do sys.path."""
    import sys
    if str(ROOT) not in sys.path:
        sys.path.insert(0, str(ROOT))
    from core43se import zaloha
    return zaloha


def get_json(url):
    """zaloha-v1.0 (26. 12. 2026): když NHL selže, odpověď se složí z uloženého rozpisu a ESPN (core43se/zaloha.py)."""
    nhl = url.startswith(NHL)
    try:
        if nhl and os.environ.get("BANGER_BEZ_NHL"):   # zkouška zálohy: dělá, jako by NHL neodpovídala
            raise urllib.error.HTTPError(url, 403, "zkouska zalohy", None, None)
        req = urllib.request.Request(url, headers=UA)
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.load(r)
    except Exception:
        if nhl:
            d = _zaloha().nahrada(url)
            if d is not None:
                return d
        raise
    if nhl:
        try:
            _zaloha().zapamatuj(url, data)
        except Exception:   # noqa: BLE001 – záloha nikdy nesmí shodit model
            pass
    return data


def get_text(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        return r.read().decode("utf-8", "replace")


def iso(dt):
    return dt.astimezone(timezone.utc).isoformat().replace("+00:00", "Z")


def parse(ts):
    return datetime.fromisoformat(str(ts).replace("Z", "+00:00"))


def season_start_year(day):
    return day.year if day.month >= 8 else day.year - 1


# ------------------------------------------------------------------- pure model
def clamp(x):
    return max(CLAMP[0], min(CLAMP[1], x))


def recent_profile(games, team, before):
    """Average goals for / against over the last RECENT_N finished games."""
    done = [g for g in games if g.get("gameState") in ("OFF", "FINAL") and g.get("gameType") == 2
            and parse(g["startTimeUTC"]) < before
            and g["homeTeam"].get("score") is not None and g["awayTeam"].get("score") is not None]
    done.sort(key=lambda g: g["startTimeUTC"], reverse=True)
    done = done[:RECENT_N]
    if len(done) < RECENT_MIN:
        return None
    gf = ga = 0
    for g in done:
        home = g["homeTeam"]["abbrev"] == team
        mine, theirs = (g["homeTeam"], g["awayTeam"]) if home else (g["awayTeam"], g["homeTeam"])
        gf += mine["score"]
        ga += theirs["score"]
    return {"gf": gf / len(done), "ga": ga / len(done), "games": len(done)}


def last_game_start(games, before):
    done = [parse(g["startTimeUTC"]) for g in games
            if g.get("gameState") in ("OFF", "FINAL", "LIVE", "CRIT") and parse(g["startTimeUTC"]) < before]
    return max(done) if done else None


def base_lambdas(home, away, standings, recent_home, recent_away):
    """CORE 3.1 reconstruction: returns (away_lambda, home_lambda, parts)."""
    h, a = standings[home], standings[away]
    s_home = (h["gf"] / h["gp"] + a["ga"] / a["gp"]) / 2
    s_away = (a["gf"] / a["gp"] + h["ga"] / h["gp"]) / 2
    if recent_home and recent_away:
        r_home = (recent_home["gf"] + recent_away["ga"]) / 2
        r_away = (recent_away["gf"] + recent_home["ga"]) / 2
        lh = SEASON_W * s_home + RECENT_W * r_home
        la = SEASON_W * s_away + RECENT_W * r_away
        used_recent = True
    else:
        lh, la, used_recent = s_home, s_away, False
    return clamp(la / HOME_FACTOR), clamp(lh * HOME_FACTOR), {"seasonAway": round(s_away, 3), "seasonHome": round(s_home, 3), "recentUsed": used_recent}


def goalie_effect(goalie):
    """Goals the goalie saves above expected per game (positive = good goalie)."""
    if not goalie or goalie.get("gsaxPerShot") is None:
        return 0.0
    w = STATUS_WEIGHT.get(goalie.get("status"), 0.0)
    shrink = goalie["shots"] / (goalie["shots"] + GSAX_PRIOR_SHOTS)
    return goalie["gsaxPerShot"] * SHOTS_AGAINST * shrink * w


def core43_lambdas(la, lh, goalie_away, goalie_home, b2b_away, b2b_home):
    la2 = la - goalie_effect(goalie_home)   # home goalie stops away goals
    lh2 = lh - goalie_effect(goalie_away)
    if b2b_away:
        la2 *= B2B_OWN
        lh2 *= B2B_OPP
    if b2b_home:
        lh2 *= B2B_OWN
        la2 *= B2B_OPP
    return clamp(la2), clamp(lh2)


def poisson(lam, k):
    return math.exp(-lam) * lam ** k / math.factorial(k)


def outcome(la, lh):
    pa = ph = pd = 0.0
    best, best_p = (0, 0), -1.0
    over55 = 0.0
    for i in range(MAX_GOALS + 1):
        for j in range(MAX_GOALS + 1):
            p = poisson(la, i) * poisson(lh, j)
            if i > j:
                pa += p
            elif j > i:
                ph += p
            else:
                pd += p
            if i + j >= 6:
                over55 += p
            if p > best_p:
                best, best_p = (i, j), p
    return {"lambdaAway": round(la, 3), "lambdaHome": round(lh, 3),
            "regAway": round(pa, 4), "regDraw": round(pd, 4), "regHome": round(ph, 4),
            "winAway": round(pa + pd * (1 - OT_HOME_SHARE), 4), "winHome": round(ph + pd * OT_HOME_SHARE, 4),
            "over5_5": round(over55, 4), "likelyScore": f"{best[0]}:{best[1]}"}


# ------------------------------------------------------------------ data layer
def load_standings():
    data = get_json(f"{NHL}/standings/now")
    out = {}
    for t in data.get("standings", []):
        code = t["teamAbbrev"]["default"]
        if t.get("gamesPlayed"):
            out[code] = {"gp": t["gamesPlayed"], "gf": t["goalFor"], "ga": t["goalAgainst"]}
    return out


def load_goalies(season):
    """gsax-v1 (27. 12. 2026, Lukáš): hodnocení brankářů z VLASTNÍHO xG (stínový model v2.5 → data/shadow/brankari_gsax.json,
    workflow ho stáhne do brankari_gsax.json). Dřív MoneyPuck goalies.csv – jeho data jsou jen pro nekomerční použití.
    Jména (pro párování s RotoWire/DailyFaceoff) z nhl_rosters.json. Bez souboru = bez brankářské korekce, nic jiného se nemění."""
    try:
        data = json.loads((ROOT / "brankari_gsax.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return {}
    jmena, tymy = {}, {}
    try:
        ro = json.loads((ROOT / "nhl_rosters.json").read_text(encoding="utf-8"))
        for t in (ro.get("teams") or {}).values():
            for jm, pid in (t.get("playerIds") or {}).items():
                jmena[str(pid)] = jm; tymy[str(pid)] = t.get("abbrev")
    except (OSError, ValueError, AttributeError):
        pass
    out = {}
    for pid, r in (data.get("brankari") or {}).items():
        if r.get("shots", 0) < GOALIE_MIN_SHOTS or pid not in jmena:
            continue
        out[pid] = {"name": jmena[pid], "team": tymy.get(pid), "shots": r["shots"], "gsax": r["gsax"], "gsaxPerShot": r["gsaxPerShot"]}
    return out


def load_starters(now=None):
    path = ROOT / "rotowire_goalies.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
        updated = parse(data["updatedAt"])
    except (OSError, ValueError, KeyError):
        return {}, None
    if now and (now - updated).total_seconds() / 3600 > STARTERS_MAX_AGE_H:
        return {}, data.get("updatedAt")   # stale: never trust old statuses
    out = {}
    for g in data.get("games", []):
        out[(g.get("gameId"), g.get("team"))] = g
    return out, data.get("updatedAt")


DF_ALIAS = {"LA": "LAK", "TB": "TBL", "NJ": "NJD", "SJ": "SJS", "UTAH": "UTA", "VEG": "VGK", "WAS": "WSH",
            "MON": "MTL", "CLB": "CBJ", "NAS": "NSH", "CAL": "CGY", "WIN": "WPG"}
DF_STATUS = {"confirmed": "confirmed", "likely": "projected"}


def norm_name(name):
    text = unicodedata.normalize("NFKD", str(name or "")).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z]", "", text)


def load_dailyfaceoff(days):
    """Second goalie source. Returns {(day, away, home, team): {...}}; empty on any error."""
    out = {}
    for day in days:
        try:
            html = get_text(f"https://www.dailyfaceoff.com/starting-goalies/{day}")
            m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', html, re.S)
            data = json.loads(m.group(1))["props"]["pageProps"]["data"] if m else []
        except Exception:
            continue
        for g in data or []:
            away = DF_ALIAS.get(g.get("awayTeamAbbreviation"), g.get("awayTeamAbbreviation"))
            home = DF_ALIAS.get(g.get("homeTeamAbbreviation"), g.get("homeTeamAbbreviation"))
            for side, team in (("away", away), ("home", home)):
                status = DF_STATUS.get(str(g.get(f"{side}NewsStrengthName") or "").lower())
                if not g.get(f"{side}GoalieName") or not status:
                    continue
                out[(day, away, home, team)] = {"name": g[f"{side}GoalieName"], "status": status,
                                                 "newsAt": g.get(f"{side}NewsCreatedAt"), "source": "dailyfaceoff"}
    return out


def merge_starter(rw, df):
    """Combine RotoWire and Daily Faceoff. Disagreement never adds certainty."""
    cands = [c for c in (rw, df) if c and c.get("name")]
    if not cands:
        return None
    names = {norm_name(c["name"]) for c in cands}
    confirmed = [c for c in cands if c["status"] == "confirmed"]
    if len(names) == 1:
        best = confirmed[0] if confirmed else cands[0]
        return {**best, "status": "confirmed" if confirmed else "projected",
                "sources": sorted({c["source"] for c in cands})}
    if len({norm_name(c["name"]) for c in confirmed}) == 1:     # one source confirmed, other only guessed
        return {**confirmed[0], "sources": [confirmed[0]["source"]], "conflict": True}
    return {"name": None, "status": "unknown", "conflict": True,
            "candidates": [{"name": c["name"], "source": c["source"], "status": c["status"]} for c in cands]}


def starter_for(game, team, starters, goalies, df=None):
    game_id = game["id"]
    away, home = game["awayTeam"]["abbrev"], game["homeTeam"]["abbrev"]
    rw_raw = starters.get((game_id, team))
    rw = {"name": rw_raw.get("goalie"), "status": rw_raw.get("status", "unknown"), "source": "rotowire"} if rw_raw else None
    day = game.get("gameDate")
    dfe = (df or {}).get((day, away, home, team))
    merged = merge_starter(rw, dfe)
    if not merged or not merged.get("name"):
        out = {"status": "unknown", "name": None, "gsaxPerShot": None}
        if merged:
            out.update({k: merged[k] for k in ("conflict", "candidates") if k in merged})
        return out
    by_name = {norm_name(v["name"]): (pid, v) for pid, v in goalies.items()}
    pid, stats = None, None
    if rw_raw and norm_name(rw_raw.get("goalie")) == norm_name(merged["name"]) and str(rw_raw.get("goalieId") or "") in goalies:
        pid = str(rw_raw["goalieId"]); stats = goalies[pid]
    elif norm_name(merged["name"]) in by_name:
        pid, stats = by_name[norm_name(merged["name"])]
    info = {"status": merged["status"], "name": merged["name"], "goalieId": pid, "sources": merged.get("sources")}
    if merged.get("conflict"):
        info["conflict"] = True
    if stats:
        info.update({"gsax": stats["gsax"], "shots": stats["shots"], "gsaxPerShot": round(stats["gsaxPerShot"], 5)})
    else:
        info["gsaxPerShot"] = None
    return info


# --------------------------------------------------------------- predict/archive
def record_hash(rec):
    body = {k: v for k, v in rec.items() if k not in ("predictionAt", "sha256")}
    return hashlib.sha256(json.dumps(body, sort_keys=True).encode()).hexdigest()


def archive_path(day):
    return DATA / "archive" / f"{day}.jsonl"


def read_jsonl(path):
    if not path.exists():
        return []
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def append_jsonl(path, rec):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as f:
        f.write(json.dumps(rec, ensure_ascii=False, sort_keys=True) + "\n")


def build_prediction(game, standings, schedules, starters, goalies, now, df=None):
    home, away = game["homeTeam"]["abbrev"], game["awayTeam"]["abbrev"]
    kickoff = parse(game["startTimeUTC"])
    if home not in standings or away not in standings:
        return None
    rh = recent_profile(schedules.get(home, []), home, kickoff)
    ra = recent_profile(schedules.get(away, []), away, kickoff)
    la, lh, parts = base_lambdas(home, away, standings, rh, ra)
    lg_h, lg_a = last_game_start(schedules.get(home, []), kickoff), last_game_start(schedules.get(away, []), kickoff)
    b2b_home = bool(lg_h and (kickoff - lg_h).total_seconds() / 3600 < B2B_HOURS)
    b2b_away = bool(lg_a and (kickoff - lg_a).total_seconds() / 3600 < B2B_HOURS)
    g_away = starter_for(game, away, starters, goalies, df)
    g_home = starter_for(game, home, starters, goalies, df)
    la43, lh43 = core43_lambdas(la, lh, g_away, g_home, b2b_away, b2b_home)
    factors = pregame_factors(game, schedules)
    rec = {
        "gameId": game["id"], "gameDate": game.get("gameDate"), "kickoff": iso(kickoff),
        "away": away, "home": home, "predictionAt": iso(now),
        "inputs": {"base": parts, "b2bAway": b2b_away, "b2bHome": b2b_home,
                   "goalieAway": g_away, "goalieHome": g_home},
        "factors": factors,
        "core31": {**outcome(la, lh), "version": BASE_VERSION},
        "core43se": {**outcome(la43, lh43), "version": VERSION},
    }
    rec["sha256"] = record_hash(rec)
    return rec


_VENUES = None


def pregame_factors(game, schedules):
    """Factor Lab factors for this game, captured with the prediction (before puck drop)."""
    global _VENUES
    try:
        if str(ROOT) not in sys.path:
            sys.path.insert(0, str(ROOT))
        from factorlab.factors import game_factors, load_venues, normalise
        if _VENUES is None:
            _VENUES = load_venues()
        home, away = game["homeTeam"]["abbrev"], game["awayTeam"]["abbrev"]
        history = normalise(schedules.get(home, []) + schedules.get(away, []))
        target = next((g for g in history if g["id"] == game["id"]), None)
        if not target:
            return None
        fx = game_factors(target, history, _VENUES)
        return {"version": "factorlab-v1", **fx}
    except Exception as err:          # factors must never block a prediction
        return {"error": type(err).__name__}


def hockey_days(now):
    d = now.astimezone(ET).date()
    return [d.isoformat(), (d + timedelta(days=1)).isoformat()]


def predict(now, fetch=None):
    fetch = fetch or {}
    days = hockey_days(now)
    standings = fetch.get("standings") or cached("standings", 600, load_standings)
    season = season_start_year(now.astimezone(ET))
    goalies = fetch.get("goalies") if "goalies" in fetch else cached(f"gsax_{season}", 1800, lambda: load_goalies(season))
    starters, starters_at = fetch.get("starters") or load_starters(now)
    df = fetch.get("df") if "df" in fetch else load_dailyfaceoff(days)
    games = []
    for day in days:
        score = fetch.get(("score", day)) or get_json(f"{NHL}/score/{day}")
        games += [g for g in score.get("games", []) if g.get("gameType") == 2]
    teams = {g["homeTeam"]["abbrev"] for g in games} | {g["awayTeam"]["abbrev"] for g in games}
    schedules = fetch.get("schedules") or {
        t: cached(f"schedule_{t}", 600, lambda t=t: get_json(f"{NHL}/club-schedule-season/{t}/now").get("games", []))
        for t in sorted(teams)}
    out, written = [], 0
    for g in games:
        kickoff = parse(g["startTimeUTC"])
        rec = build_prediction(g, standings, schedules, starters, goalies, now, df)
        if rec is None:
            continue
        path = archive_path(g.get("gameDate") or kickoff.astimezone(ET).date().isoformat())
        history = [r for r in read_jsonl(path) if r["gameId"] == g["id"]]
        if now < kickoff and g.get("gameState") in ("FUT", "PRE"):
            if not history or history[-1]["sha256"] != rec["sha256"]:
                append_jsonl(path, rec)
                written += 1
            out.append(rec)
        elif history:
            out.append({**history[-1], "locked": True})
    return out, written, starters_at, len(df)


# --------------------------------------------------------------------- finalize
def brier3(probs, actual):
    keys = ("regAway", "regDraw", "regHome")
    return sum((probs[k] - (1.0 if k == actual else 0.0)) ** 2 for k in keys)


def score_game(rec, final):
    a, h = final["awayTeam"]["score"], final["homeTeam"]["score"]
    period = (final.get("gameOutcome") or {}).get("lastPeriodType") or "REG"
    reg = "regDraw" if period in ("OT", "SO") else ("regAway" if a > h else "regHome")
    winner = "away" if a > h else "home"
    res = {"gameId": rec["gameId"], "gameDate": rec["gameDate"], "away": rec["away"], "home": rec["home"],
           "score": f"{a}:{h}", "period": period, "predictionAt": rec["predictionAt"], "kickoff": rec["kickoff"],
           "predictionSha256": rec["sha256"]}
    for m in ("core31", "core43se"):
        p = rec.get(m) or rec.get("core43")   # records before the rename used "core43"
        pick = "away" if p["winAway"] > p["winHome"] else "home"
        res[m] = {"pick": pick, "correct": pick == winner,
                  "absErr": round(abs(p["lambdaAway"] - a) + abs(p["lambdaHome"] - h), 3),
                  "brier": round(brier3(p, reg), 4),
                  "logLossWinner": round(-math.log(max(1e-9, p["winAway"] if winner == "away" else p["winHome"])), 4)}
    return res


def finalize(now, fetch=None):
    fetch = fetch or {}
    results_path = DATA / "results.jsonl"
    done = {r["gameId"] for r in read_jsonl(results_path)}
    added = 0
    for back in range(0, 4):
        day = (now.astimezone(ET).date() - timedelta(days=back)).isoformat()
        archived = read_jsonl(archive_path(day))
        if not archived:
            continue
        score = fetch.get(("score", day)) or get_json(f"{NHL}/score/{day}")
        finals = {g["id"]: g for g in score.get("games", []) if g.get("gameState") in ("OFF", "FINAL")}
        for gid, final in finals.items():
            if gid in done:
                continue
            kickoff = parse(final["startTimeUTC"])
            pre = [r for r in archived if r["gameId"] == gid and parse(r["predictionAt"]) < kickoff]
            if not pre:
                continue
            append_jsonl(results_path, score_game(pre[-1], final))
            done.add(gid)
            added += 1
    return added


def summarize(results):
    def block(m):
        n = len(results)
        if not n:
            return {"games": 0}
        return {"games": n,
                "winnerPct": round(100 * sum(r[m]["correct"] for r in results) / n, 1),
                "mae": round(sum(r[m]["absErr"] for r in results) / (2 * n), 3),
                "brier": round(sum(r[m]["brier"] for r in results) / n, 4),
                "logLoss": round(sum(r[m]["logLossWinner"] for r in results) / n, 4)}
    return {"core31": block("core31"), "core43se": block("core43se"),
            "note": "Párové srovnání na stejných zápasech, predikce uložená před začátkem utkání."}


def run(now=None):
    now = now or datetime.now(timezone.utc)
    preds, written, starters_at, df_n = predict(now)
    added = finalize(now)
    results = read_jsonl(DATA / "results.jsonl")
    acc = summarize(results)
    acc["updatedAt"] = iso(now)
    acc["recent"] = results[-20:][::-1]
    (ROOT / "core43se_accuracy.json").write_text(json.dumps(acc, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    today = {"updatedAt": iso(now), "version": VERSION, "startersUpdatedAt": starters_at, "dailyFaceoffEntries": df_n,
             "games": sorted(preds, key=lambda r: (r["kickoff"], r["gameId"]))}
    (ROOT / "core43se_today.json").write_text(json.dumps(today, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(json.dumps({"predictions": len(preds), "newRevisions": written, "newResults": added,
                      "accuracy": {k: acc[k] for k in ("core31", "core43se")}}, ensure_ascii=False))


if __name__ == "__main__":
    run()
    sys.exit(0)
