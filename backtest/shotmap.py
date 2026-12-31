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

VERSION = "shotmap-v1.4"   # v1.4 (31. 12.): + čas střely (9. sloupec); v1.3: + brankariId (měření, jak často jsme brankáře trefili předem); v1.2: kdo skutečně chytal (Petr 11. 12.); v1.1: nejnovější zápasy první
DIR = Path(__file__).resolve().parent.parent / "data" / "shadow" / "strely"


def jmena(game, ids, cele=False):
    out = {}
    for r in game.get("rosterSpots") or []:
        pid = str(r.get("playerId"))
        if pid in ids:
            f = ((r.get("firstName") or {}).get("default") or "")
            out[pid] = (f"{f} " if cele else f"{f[:1]}. ") + (r.get("lastName") or {}).get("default", "")
            out[pid] = out[pid].strip(". ")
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
                     str(s["sh"]) if s["goal"] and s.get("sh") else None, int(s.get("t") or 0)])   # v1.4: + čas od začátku zápasu v s (mapa střel: „2. třetina 34:12“)
        if s["goal"] and s.get("sh"):
            golmani.add(str(s["sh"]))
    # kdo skutečně chytal: brankář v bráně při střelách soupeře (podle počtu střel, první = chytal nejvíc)
    gk = {"h": {}, "a": {}}
    for s in shots:
        if s.get("gk"):
            strana = "a" if s["h"] else "h"          # střela domácích -> brankář hostů
            gk[strana][str(s["gk"])] = gk[strana].get(str(s["gk"]), 0) + 1
    jm_gk = jmena(game, {pid for d in gk.values() for pid in d}, cele=True)
    brankari = {k: [jm_gk[pid] for pid, _n in sorted(v.items(), key=lambda kv: -kv[1]) if pid in jm_gk] for k, v in gk.items()}
    brankari_id = {k: [int(pid) for pid, _n in sorted(v.items(), key=lambda kv: -kv[1])] for k, v in gk.items()}
    return {"verze": VERSION, "gameId": c["id"], "home": c["home"], "away": c["away"], "brankari": brankari, "brankariId": brankari_id,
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
            try:
                if "brankariId" in json.loads(path.read_text(encoding="utf-8")):
                    continue                       # hotovo; starší soubory bez brankářů se přepočítají (v1.2)
            except ValueError:
                pass
        try:
            r = record(get_json(f"{E.NHL}/gamecenter/{g['id']}/play-by-play"), X.LAST_MODEL)
        except Exception as err:      # noqa: BLE001 – mapa nesmí zastavit tipy
            print(f"mapa střel {g['id']}: {type(err).__name__}")
            continue
        if r:
            path.write_text(json.dumps(r, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            n += 1
    return n
