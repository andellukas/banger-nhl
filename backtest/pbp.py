"""Střely ze všech zápasů (oficiální play-by-play NHL), uložené kompaktně po sezónách.

Každá střela bez zablokovaných (tzv. Fenwick): kdo střílel, odkud, jak, v jaké situaci,
jestli šlo o dorážku nebo rychlý útok, kdo byl v brance a jestli padl gól.
"""
from __future__ import annotations

import gzip
import json
import math
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from core43se import engine as E

CACHE = Path(__file__).resolve().parent / "cache"
FAIL = {"pbp": 0, "roster": 0}   # zaloha-v1.3: kolikrát NHL play-by-play selhala
SHOTS = {"shot-on-goal", "missed-shot", "goal"}
TYPES = ["wrist", "snap", "slap", "backhand", "tip-in", "deflected", "wrap-around", "poke", "bat",
         "between-legs", "cradle"]


def secs(t):
    try:
        m, s = str(t).split(":")
        return int(m) * 60 + int(s)
    except ValueError:
        return 0


def compact(game: dict) -> dict | None:
    """Play-by-play JSON -> {"id", "home", "away", "shots": [...], "starters": {home, away}}."""
    home_id, away_id = game["homeTeam"]["id"], game["awayTeam"]["id"]
    out, prev, starters = [], None, {}
    for p in game.get("plays", []):
        pd = p.get("periodDescriptor") or {}
        if pd.get("periodType") == "SO":
            break
        t = (pd.get("number", 1) - 1) * 1200 + secs(p.get("timeInPeriod", "0:00"))
        d = p.get("details") or {}
        typ = p.get("typeDescKey")
        sit = str(p.get("situationCode") or "1551").zfill(4)
        if typ in SHOTS and d.get("xCoord") is not None and d.get("yCoord") is not None:
            team = d.get("eventOwnerTeamId")
            is_home = team == home_id
            # situationCode: brankář hostů, bruslaři hostů, bruslaři domácích, brankář domácích
            ag, ask, hsk, hg = int(sit[0]), int(sit[1]), int(sit[2]), int(sit[3])
            own_sk, opp_sk = (hsk, ask) if is_home else (ask, hsk)
            opp_goalie_in = ag if is_home else hg
            x, y = float(d["xCoord"]), float(d["yCoord"])
            side = p.get("homeTeamDefendingSide")
            if side in ("left", "right"):
                attack_right = (is_home and side == "left") or (not is_home and side == "right")
            else:
                attack_right = x >= 0
            net = 89.0 if attack_right else -89.0
            dx, dy = abs(net - x), abs(y)
            prev_t = prev["t"] if prev else None
            gap = t - prev_t if prev_t is not None else 99
            rebound = bool(prev and prev["typ"] in SHOTS | {"blocked-shot"} and prev["team"] == team and gap <= 3)
            rush = bool(prev and gap <= 4 and prev.get("zone") in ("N", "D") and prev["team"] == team) or \
                bool(prev and gap <= 4 and prev.get("zone") == "O" and prev["team"] != team and prev["typ"] in ("giveaway", "takeaway"))
            goalie = d.get("goalieInNetId")
            out.append({
                "t": t, "h": int(is_home), "dist": round(math.hypot(dx, dy), 1),
                "ang": round(math.degrees(math.atan2(dy, max(dx, 0.1))), 1),
                "type": d.get("shotType") or "unknown", "own": own_sk, "opp": opp_sk,
                "en": int(not opp_goalie_in or goalie is None), "reb": int(rebound), "rush": int(rush),
                "gap": min(gap, 99), "per": pd.get("number", 1), "goal": int(typ == "goal"),
                "gk": goalie, "sh": d.get("shootingPlayerId") or d.get("scoringPlayerId"),
                # mapa střel (shotmap-v1): souřadnice otočené tak, že tým vždy útočí na bránu vpravo (x = 89)
                "rx": round(x if attack_right else -x), "ry": round(y if attack_right else -y),
            })
            side_key = "away" if is_home else "home"         # brankář soupeře
            if goalie and side_key not in starters:
                starters[side_key] = goalie
        prev = {"t": t, "typ": typ, "team": d.get("eventOwnerTeamId"), "zone": d.get("zoneCode")}
    if not out:
        return None
    return {"id": game["id"], "home": game["homeTeam"]["abbrev"], "away": game["awayTeam"]["abbrev"],
            "shots": out, "starters": starters}


# --------------------------------------------------------------- záloha MoneyPuck (zaloha-v1.3, 26. 12. 2026)
MP_URL = "https://peter-tanner.com/moneypuck/downloads/shots_{}.zip"
MP_TYP = {"WRIST": "wrist", "SNAP": "snap", "SLAP": "slap", "BACK": "backhand", "TIP": "tip-in", "DEFL": "deflected", "WRAP": "wrap-around"}
_MP = {}


def mp_compact_rows(rows, code):
    """Řádky střel MoneyPuck (csv.DictReader) -> {gameId: compact} ve stejném tvaru jako compact() z play-by-play NHL."""
    rok = int(str(code)[:4])
    hry = {}
    for r in rows:
        try:
            gid = rok * 1000000 + int(float(r["game_id"]))
            is_home = int(float(r["isHomeTeam"])) == 1
            x, y = float(r["xCordAdjusted"]), float(r["yCordAdjusted"])
        except (KeyError, ValueError, TypeError):
            continue
        def i(k, d=0):
            try:
                return int(float(r.get(k) or d))
            except ValueError:
                return d
        hs, as_ = i("homeSkatersOnIce", 5), i("awaySkatersOnIce", 5)
        dx, dy = abs(89.0 - x), abs(y)
        gk = i("goalieIdForShot") or None
        g = hry.setdefault(gid, {"id": gid, "home": r.get("homeTeamCode"), "away": r.get("awayTeamCode"), "shots": [], "starters": {}})
        g["shots"].append({
            "t": i("time"), "h": int(is_home), "dist": round(math.hypot(dx, dy), 1), "ang": round(math.degrees(math.atan2(dy, max(dx, 0.1))), 1),
            "type": MP_TYP.get(str(r.get("shotType") or "").upper(), "unknown"), "own": hs if is_home else as_, "opp": as_ if is_home else hs,
            "en": i("shotOnEmptyNet"), "reb": i("shotRebound"), "rush": i("shotRush"), "gap": min(i("timeSinceLastEvent", 99), 99),
            "per": i("period", 1), "goal": i("goal"), "gk": gk, "sh": i("shooterPlayerId") or None, "rx": round(x), "ry": round(y)})
        side = "away" if is_home else "home"
        if gk and side not in g["starters"]:
            g["starters"][side] = gk
    for g in hry.values():
        g["shots"].sort(key=lambda s: s["t"])
    return hry


def moneypuck_shots(code, ids):
    """Záloha play-by-play: střely odehraných zápasů ze souboru MoneyPuck (stejné ID zápasů jako NHL)."""
    if code not in _MP:
        import csv, io, urllib.request, zipfile
        rok = int(str(code)[:4])
        try:
            req = urllib.request.Request(MP_URL.format(rok), headers={"User-Agent": "Mozilla/5.0 (BANGER NHL)"})
            with urllib.request.urlopen(req, timeout=90) as r:
                z = zipfile.ZipFile(io.BytesIO(r.read()))
            with z.open(z.namelist()[0]) as f:
                _MP[code] = mp_compact_rows(csv.DictReader(io.TextIOWrapper(f, encoding="utf-8")), code)
            print(f"ZÁLOHA MoneyPuck {rok}: {len(_MP[code])} zápasů")
        except Exception as err:   # noqa: BLE001
            print(f"ZÁLOHA MoneyPuck {rok}: {type(err).__name__}")
            _MP[code] = {}
    return {g: _MP[code][g] for g in ids if g in _MP[code]}


def season_path(code):
    return CACHE / f"shots_{code}.json.gz"


def load_shots(code, game_ids, get_json=E.get_json, workers=6):
    """Vrátí {gameId: compact}. Chybějící zápasy dotáhne, cache se doplňuje."""
    CACHE.mkdir(parents=True, exist_ok=True)
    path = season_path(code)
    have = {}
    if path.exists():
        with gzip.open(path, "rt", encoding="utf-8") as f:
            have = {int(k): v for k, v in json.load(f).items()}
    missing = [g for g in game_ids if g not in have]

    def one(gid):
        try:
            return gid, compact(get_json(f"{E.NHL}/gamecenter/{gid}/play-by-play"))
        except Exception as err:
            print(f"pbp {gid}: {type(err).__name__}")
            FAIL["pbp"] += 1
            return gid, None

    if missing:
        with ThreadPoolExecutor(workers) as ex:
            for gid, c in ex.map(one, missing):
                if c:
                    have[gid] = c
        # zaloha-v1.3: když NHL play-by-play nedala, odehrané zápasy doplní MoneyPuck (jen když NHL opravdu selhala)
        if any(g not in have for g in missing) and FAIL["pbp"]:
            have.update(moneypuck_shots(code, {g for g in missing if g not in have}))
        with gzip.open(path, "wt", encoding="utf-8") as f:
            json.dump(have, f)
        print(f"shots {code}: {len(have)} games ({len(missing)} fetched)")
    return have


def roster(game: dict) -> dict | None:
    """Soupiska zápasu (rosterSpots z play-by-play): bruslaři domácích a hostů, bez brankářů."""
    home_id = game["homeTeam"]["id"]
    out = {"h": [], "a": []}
    for r in game.get("rosterSpots") or []:
        if r.get("positionCode") == "G" or not r.get("playerId"):
            continue
        out["h" if r.get("teamId") == home_id else "a"].append(int(r["playerId"]))
    return out if out["h"] and out["a"] else None


def load_rosters(code, game_ids, get_json=E.get_json, workers=6):
    """Vrátí {gameId: {"h": [...], "a": [...]}}; vlastní cache rosters_{sezóna}.json.gz."""
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"rosters_{code}.json.gz"
    have = {}
    if path.exists():
        with gzip.open(path, "rt", encoding="utf-8") as f:
            have = {int(k): v for k, v in json.load(f).items()}
    missing = [g for g in game_ids if g not in have]

    def one(gid):
        try:
            return gid, roster(get_json(f"{E.NHL}/gamecenter/{gid}/play-by-play"))
        except Exception as err:
            print(f"roster {gid}: {type(err).__name__}")
            FAIL["roster"] += 1
            return gid, None

    if missing:
        with ThreadPoolExecutor(workers) as ex:
            for gid, r in ex.map(one, missing):
                if r:
                    have[gid] = r
        with gzip.open(path, "wt", encoding="utf-8") as f:
            json.dump(have, f)
        print(f"rosters {code}: {len(have)} games ({len(missing)} fetched)")
        # zaloha-v1.3: soupiska ze střelců MoneyPuck – jen do paměti, neukládá se (až NHL zase odpoví, doplní se celá)
        if FAIL["roster"] and any(g not in have for g in missing):
            for gid, c in moneypuck_shots(code, {g for g in missing if g not in have}).items():
                r = {"h": sorted({s["sh"] for s in c["shots"] if s["h"] and s["sh"]}), "a": sorted({s["sh"] for s in c["shots"] if not s["h"] and s["sh"]})}
                if r["h"] and r["a"]:
                    have[gid] = r
    return have


def box_toi(box: dict) -> dict | None:
    """Boxscore -> odehrané minuty bruslařů: {"h": {"F": {id: s}, "D": {id: s}}, "a": {...}}."""
    st = box.get("playerByGameStats") or {}
    out = {}
    for side, key in (("h", "homeTeam"), ("a", "awayTeam")):
        t = st.get(key) or {}
        out[side] = {"F": {}, "D": {}}
        for grp, pos in (("forwards", "F"), ("defense", "D")):
            for pl in t.get(grp) or []:
                if pl.get("playerId") and pl.get("toi"):
                    out[side][pos][str(pl["playerId"])] = secs(pl["toi"])
    return out if out["h"]["F"] and out["a"]["F"] else None


def load_toi(code, game_ids, get_json=E.get_json, workers=6):
    """Vrátí {gameId: box_toi}; vlastní cache toi_{sezóna}.json.gz."""
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"toi_{code}.json.gz"
    have = {}
    if path.exists():
        with gzip.open(path, "rt", encoding="utf-8") as f:
            have = {int(k): v for k, v in json.load(f).items()}
    missing = [g for g in game_ids if g not in have]

    def one(gid):
        try:
            return gid, box_toi(get_json(f"{E.NHL}/gamecenter/{gid}/boxscore"))
        except Exception as err:
            print(f"toi {gid}: {type(err).__name__}")
            return gid, None

    if missing:
        with ThreadPoolExecutor(workers) as ex:
            for gid, r in ex.map(one, missing):
                if r:
                    have[gid] = r
        with gzip.open(path, "wt", encoding="utf-8") as f:
            json.dump(have, f)
        print(f"toi {code}: {len(have)} games ({len(missing)} fetched)")
    return have
