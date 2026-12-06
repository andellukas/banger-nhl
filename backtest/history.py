"""Historie zápasů NHL z oficiálního API (týdenní rozpis), uložená do cache po sezónách."""
from __future__ import annotations

import json
import time
from datetime import date, datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

from core43se import engine as E

ET = ZoneInfo("America/New_York")
CACHE = Path(__file__).resolve().parent / "cache"


def season_code(y0: int) -> int:
    return y0 * 10000 + y0 + 1


def et_date(ts: str) -> str:
    return E.parse(ts).astimezone(ET).date().isoformat()


def normalise(raw: list[dict]) -> list[dict]:
    """API rozpis -> jednotné záznamy odehraných zápasů základní části (seřazené podle času)."""
    out = {}
    for g in raw:
        if g.get("gameType") != 2 or g.get("gameState") not in ("OFF", "FINAL"):
            continue
        h, a = g.get("homeTeam", {}), g.get("awayTeam", {})
        if h.get("score") is None or a.get("score") is None:
            continue
        period = (g.get("gameOutcome") or {}).get("lastPeriodType") or "REG"
        hs, as_ = int(h["score"]), int(a["score"])
        # standings (a tedy CORE 3.1) nepočítají vítězný gól ze samostatných nájezdů
        hg, ag = (hs - 1, as_) if period == "SO" and hs > as_ else ((hs, as_ - 1) if period == "SO" else (hs, as_))
        out[g["id"]] = {
            "id": g["id"], "season": int(g.get("season") or 0), "start": g["startTimeUTC"],
            "date": et_date(g["startTimeUTC"]), "home": h["abbrev"], "away": a["abbrev"],
            "homeScore": hs, "awayScore": as_, "homeGoals": hg, "awayGoals": ag,
            "period": period, "homeWin": int(hs > as_),
        }
    return sorted(out.values(), key=lambda r: (r["start"], r["id"]))


def fetch_season(y0: int, get_json=E.get_json, pause=0.15) -> list[dict]:
    """Projde rozpis po týdnech od září do července."""
    day, end, raw, seen = date(y0, 9, 20), date(y0 + 1, 7, 31), [], set()
    while day <= end:
        data = get_json(f"{E.NHL}/schedule/{day.isoformat()}")
        for wk in data.get("gameWeek", []):
            for g in wk.get("games", []):
                if g["id"] not in seen and str(g.get("season")) == str(season_code(y0)):
                    seen.add(g["id"])
                    raw.append(g)
        nxt = data.get("nextStartDate")
        nxt_day = date.fromisoformat(nxt) if nxt else day + timedelta(days=7)
        day = nxt_day if nxt_day > day else day + timedelta(days=7)
        time.sleep(pause)
    return normalise(raw)


def load_season(y0: int, refresh: bool = False) -> list[dict]:
    """Uzavřené sezóny se stahují jednou, rozehraná pokaždé znovu."""
    CACHE.mkdir(parents=True, exist_ok=True)
    path = CACHE / f"games_{season_code(y0)}.json"
    now = datetime.now(timezone.utc)
    closed = now > datetime(y0 + 1, 7, 31, tzinfo=timezone.utc)
    if path.exists() and closed and not refresh:
        return json.loads(path.read_text(encoding="utf-8"))
    games = fetch_season(y0)
    path.write_text(json.dumps(games), encoding="utf-8")
    return games


def load_seasons(first: int, last: int) -> list[dict]:
    games = []
    for y0 in range(first, last + 1):
        try:
            games += load_season(y0)
        except Exception as err:            # jedna chybějící sezóna nesmí shodit celý test
            print(f"season {y0}: {type(err).__name__}: {err}")
    return sorted(games, key=lambda r: (r["start"], r["id"]))
