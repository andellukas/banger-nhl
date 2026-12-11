"""Mapa střel a xG u odehraných zápasů (shotmap-v1, 11. 12. 2026).

Po plném stínovém běhu se ke každému odehranému zápasu posledních dnů uloží
data/shadow/strely/<gameId>.json – jen fakta z play-by-play (kde se střílelo, kdo dal gól)
a naše xG každé střely (vlastní model, natrénovaný jen na minulých sezónách).
Tipy ani model se tím nemění.
"""
from __future__ import annotations

import json
from datetime import timedelta
from pathlib import Path

from core43se import engine as E

from .pbp import TYPES, compact

VERSION = "shotmap-v1.1"   # v1.1: nejnovější zápasy první
DIR = Path(__file__).resolve().parent.parent / "data" / "shadow" / "strely"


def jmena(game, ids):
    out = {}
    for r in game.get("rosterSpots") or []:
        pid = str(r.get("playerId"))
        if pid in ids:
            f = ((r.get("firstName") or {}).get("default") or "")[:1]
            out[pid] = f"{f}. {(r.get('lastName') or {}).get('default', '')}".strip(". ")
    return out


def record(game, model):
    from .xg import features
    c = compact(game)
    if not c:
        return None
    shots = c["shots"]
    probs = [p[1] for p in model.predict_proba([features(s) for s in shots])]
    xg = {"h": 0.0, "a": 0.0}
    rows, golmani = [], set()
    for s, p in zip(shots, probs):
        xg["h" if s["h"] else "a"] += p
        typ = TYPES.index(s["type"]) if s["type"] in TYPES else -1
        rows.append([s["rx"], s["ry"], s["h"], s["goal"], round(float(p), 3), typ, s["per"],
                     str(s["sh"]) if s["goal"] and s.get("sh") else None])
        if s["goal"] and s.get("sh"):
            golmani.add(str(s["sh"]))
    return {"verze": VERSION, "gameId": c["id"], "home": c["home"], "away": c["away"],
            "xg": {k: round(v, 2) for k, v in xg.items()}, "shots": rows, "jmena": jmena(game, golmani)}


def write_maps(games, now, days=10, limit=60, get_json=E.get_json):
    from . import xg as X
    if X.LAST_MODEL is None:
        return 0
    DIR.mkdir(parents=True, exist_ok=True)
    od = now - timedelta(days=days)
    n = 0
    for g in sorted(games, key=lambda g: g["start"], reverse=True):   # nejnovější zápasy první
        if n >= limit:
            break
        if "homeScore" not in g or E.parse(g["start"]) < od:
            continue
        path = DIR / f"{g['id']}.json"
        if path.exists():
            continue
        try:
            r = record(get_json(f"{E.NHL}/gamecenter/{g['id']}/play-by-play"), X.LAST_MODEL)
        except Exception as err:      # noqa: BLE001 – mapa nesmí zastavit tipy
            print(f"mapa střel {g['id']}: {type(err).__name__}")
            continue
        if r:
            path.write_text(json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            n += 1
    return n
