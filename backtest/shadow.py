"""python -m backtest.shadow [--goalies starting_goalies.json] [--lineups lineups.json] [--rosters nhl_rosters.json]

Stínové živé tipy kandidátů CORE 4.3 SE v2 a v2.5 – NEMĚNÍ živou appku ani její archiv.

1. Projde celou historii (stejně jako zpětný test) a natrénuje modely jen na odehraných zápasech.
2. Pro dnešní a zítřejší zápasy spočítá P(výhra domácích) se sestavou a brankářem, které jsou známé teď:
   sestava z projekcí NHL.com (lineups.json), jinak sestava z posledního zápasu týmu;
   brankář z RotoWire (starting_goalies.json), jinak ten, kdo chytal minule.
3. Přidá aktuální kurz (ESPN) a výhodu modelu proti trhu.
4. Záznam připíše (jen přidávání) do data/shadow/<den>.jsonl, pouze před začátkem zápasu
   a jen když se tip změnil. Po zápase doplní výsledek do data/shadow/results.jsonl
   (vždy poslední tip uložený před začátkem).
"""
from __future__ import annotations

import argparse
import os
import hashlib
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

from core43se import engine as E

from .history import ET, load_seasons, season_code
from .odds import parse_espn_day

VERSION = "shadow-v1.21"   # v1.21: podklady pro stínový Tip dne (stin-tipdne-v1.0, data/shadow/tip_dne_stin/podklady.json), tipy beze změny; v1.20: doplňkové výstupy doplnky-v1.0 – tichý odhad střel na branku (strely_odhad.jsonl, na webu se neukazuje), góly po třetinách, starty brankářů; play-off s historií (playoff-v1.2); tipy beze změny; v1.19: záloha kurzů z OddsPapi (Pinnacle/Betano), když ESPN kurz nedá (kurzy-zaloha-v1); v1.18: + data/shadow/brankari_gsax.json – hodnocení brankářů z vlastního xG (náhrada MoneyPucku v živém CORE, Lukáš 27. 12.); v1.17: checkout -f; v1.16: kurzy na počet gólů z The Odds API (free 500 kreditů/měs., secret ODDS_API_KEY, nejvýš 1× za 3 h, Lukáš 21. 12.); v1.15: tiché sledování tipu proti unavenému týmu (unava); v1.14: zápis i při změně goalieAlt; v1.13: goalieAlt – šance s druhým brankářem u nepotvrzených (Petr 11. 12.); v1.12: mapa střel ukládá, kdo skutečně chytal (shotmap-v1.2); v1.11: play-off s nejistotou síly (playoff-v1.1); v1.10: + data/shadow/playoff.json (šance na play-off, playoff-v1); v1.9: + mapa střel a xG odehraných zápasů (data/shadow/strely, shotmap-v1); v1.8: tipy na střelce se zapíšou i k zápasům, které už tip mají; v1.7: tipy na střelce scorers-v1.1; v1.6: + tipy na střelce (scorers-v1) a po zápase skuteční střelci; v1.5: + data/shadow/standings.json (tabulka z odehraných zápasů, nic jiného se nemění)
STATE = Path(__file__).resolve().parent / "cache" / "shadow_state.pkl"
OUT = Path(__file__).resolve().parent.parent / "data" / "shadow"
MODELS = ("core43se_v2_kandidat", "core43se_v2_5_sestavy")
EDGE_TIP = 0.05


def norm(name):
    return E.norm_name(name)


def load_json(path):
    try:
        return json.loads(Path(path).read_text(encoding="utf-8")) if path else {}
    except Exception as err:          # noqa: BLE001
        print(f"{path}: {type(err).__name__}")
        return {}


def projected_lineup(team_name, lineups, rosters):
    """Jména z projekce NHL.com -> ID hráčů ze soupisky. None, když se nepodaří spárovat většinu."""
    key = str(team_name or "").lower()
    t = (lineups.get("teams") or {}).get(key)
    r = (rosters.get("teams") or {}).get(key)
    if not t or not r:
        return None
    ids = {norm(n): i for n, i in (r.get("playerIds") or {}).items()}
    names = [n for line in t.get("forwards") or [] for n in line] + [n for pair in t.get("defense") or [] for n in pair]
    got = [ids[norm(n)] for n in names if norm(n) in ids]
    return got if len(got) >= 15 and len(got) >= 0.85 * len(names) else None


def build(now, first=2015, xg_first=2017):
    from .goals import GoalsV1
    from .models_v2 import Core43SEv2, Core43SEv25
    from .pbp import load_rosters, load_shots, load_toi
    from .xg import score_seasons
    y_now = E.season_start_year(now.astimezone(ET))
    games = [g for g in load_seasons(first, y_now) if E.parse(g["start"]) < now]
    by_season = {}
    for y0 in range(xg_first, y_now + 1):
        code = season_code(y0)
        ids = [g["id"] for g in games if g["season"] == code]
        if ids:
            by_season[code] = load_shots(code, ids)
    xg_games, _ = score_seasons(by_season)
    for code in by_season:
        ids = [g["id"] for g in games if g["season"] == code]
        for gid, r in load_rosters(code, ids).items():
            if gid in xg_games:
                xg_games[gid]["roster"] = r
        for gid, t in load_toi(code, ids).items():
            if gid in xg_games:
                xg_games[gid]["toi"] = t
    models = [Core43SEv2(xg_games), Core43SEv25(xg_games), GoalsV1(xg_games)]
    from .scorers import ScorersV1
    scorer = ScorersV1(xg_games)
    last_roster, last_starter = {}, {}
    for g in games:
        for m in models:
            m.predict(g)
            m.update(g)
        try:
            scorer.update(g)
        except Exception as err:      # noqa: BLE001 – střelci nesmí zastavit tipy
            print(f"střelci {g['id']}: {type(err).__name__}")
        x = xg_games.get(g["id"]) or {}
        for team, side, st in ((g["home"], "h", "home"), (g["away"], "a", "away")):
            if x.get("roster"):
                last_roster[team] = x["roster"][side]
            if (x.get("starters") or {}).get(st):
                last_starter[team] = x["starters"][st]
                GK_STARTS[x["starters"][st]] = GK_STARTS.get(x["starters"][st], 0) + 1
    return models, xg_games, last_roster, last_starter, games, scorer


def scorer_tips(scorer, ids, mu, names, top=5):
    """Nejpravděpodobnější střelci jedné strany: [[ID, jméno, šance], ...]."""
    pr = scorer.probs(ids, mu)
    best = sorted(pr.items(), key=lambda kv: -kv[1])[:top]
    return [[int(pid), names.get(int(pid), ""), round(p, 3)] for pid, p in best]


NHL_FULL = {"Anaheim Ducks": "ANA", "Boston Bruins": "BOS", "Buffalo Sabres": "BUF", "Calgary Flames": "CGY",
            "Carolina Hurricanes": "CAR", "Chicago Blackhawks": "CHI", "Colorado Avalanche": "COL",
            "Columbus Blue Jackets": "CBJ", "Dallas Stars": "DAL", "Detroit Red Wings": "DET", "Edmonton Oilers": "EDM",
            "Florida Panthers": "FLA", "Los Angeles Kings": "LAK", "Minnesota Wild": "MIN", "Montreal Canadiens": "MTL",
            "Montréal Canadiens": "MTL", "Nashville Predators": "NSH", "New Jersey Devils": "NJD",
            "New York Islanders": "NYI", "New York Rangers": "NYR", "Ottawa Senators": "OTT",
            "Philadelphia Flyers": "PHI", "Pittsburgh Penguins": "PIT", "San Jose Sharks": "SJS", "Seattle Kraken": "SEA",
            "St Louis Blues": "STL", "St. Louis Blues": "STL", "Tampa Bay Lightning": "TBL", "Toronto Maple Leafs": "TOR",
            "Utah Hockey Club": "UTA", "Utah Mammoth": "UTA", "Vancouver Canucks": "VAN", "Vegas Golden Knights": "VGK",
            "Washington Capitals": "WSH", "Winnipeg Jets": "WPG"}
TOTALS_CACHE = OUT / "totals_cache.json"
TOTALS_EVERY_MIN = 180      # 500 kreditů/měsíc: ~8 dotazů denně (1 dotaz = 1 kredit, region eu, trh totals)


def _totals_from_books(books):
    """Nejčastější čára mezi sázkovkami, kurzy over/under = průměr sázkovek s touto čárou, P(over) bez marže."""
    rows = []
    for b in books:
        for m in b.get("markets", []):
            if m.get("key") != "totals":
                continue
            oc = {o.get("name"): o for o in m.get("outcomes", [])}
            o, u = oc.get("Over"), oc.get("Under")
            if o and u and o.get("point") == u.get("point"):
                rows.append((float(o["point"]), float(o["price"]), float(u["price"]), b.get("key")))
    if not rows:
        return None
    lines = [r[0] for r in rows]
    line = max(set(lines), key=lines.count)
    sel = [r for r in rows if r[0] == line]
    do, du = sum(r[1] for r in sel) / len(sel), sum(r[2] for r in sel) / len(sel)
    io, iu = 1 / do, 1 / du
    return {"line": line, "decOver": do, "decUnder": du, "pOver": io / (io + iu), "vig": io + iu - 1,
            "books": len(sel), "source": "the-odds-api:eu"}


def load_totals(now):
    """Kurzy na počet gólů (The Odds API). Bez klíče nic. Dotaz nejvýš 1× za TOTALS_EVERY_MIN, jinak z cache."""
    key = os.environ.get("ODDS_API_KEY", "").strip()
    cache = {}
    if TOTALS_CACHE.exists():
        try:
            cache = json.loads(TOTALS_CACHE.read_text(encoding="utf-8"))
        except ValueError:
            cache = {}
    fresh = cache.get("fetchedAt") and (now - datetime.fromisoformat(cache["fetchedAt"])).total_seconds() < TOTALS_EVERY_MIN * 60
    if key and not fresh:
        try:
            url = ("https://api.the-odds-api.com/v4/sports/icehockey_nhl/odds?regions=eu&markets=totals"
                   "&oddsFormat=decimal&apiKey=" + key)
            data = E.get_json(url)
            games = {}
            for ev in data:
                h, a = NHL_FULL.get(ev.get("home_team")), NHL_FULL.get(ev.get("away_team"))
                t = _totals_from_books(ev.get("bookmakers", []))
                if h and a and t:
                    games[f"{ev.get('commence_time', '')[:10]}|{h}|{a}"] = dict(t, start=ev.get("commence_time"))
            cache = {"fetchedAt": now.isoformat(timespec="seconds"), "games": games}
            TOTALS_CACHE.parent.mkdir(parents=True, exist_ok=True)
            TOTALS_CACHE.write_text(json.dumps(cache, ensure_ascii=False), encoding="utf-8")
            print(f"The Odds API: kurzy na góly u {len(games)} zápasů")
        except Exception as err:      # noqa: BLE001
            print(f"The Odds API: {type(err).__name__}")
    return cache.get("games", {})


def totals_for(start, home, away, totals):
    """Zápas podle začátku (UTC den, případně den před/po kvůli časovým pásmům) a týmů."""
    d = datetime.fromisoformat(start.replace("Z", "+00:00")).date()
    for dd in (d, d - timedelta(days=1), d + timedelta(days=1)):
        t = totals.get(f"{dd.isoformat()}|{home}|{away}")
        if t:
            return t
    return None


def market_for(day, home, away, cache, start=None):
    if day not in cache:
        try:
            data = E.get_json(f"https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates={day.replace('-', '')}")
            cache[day] = parse_espn_day(data, day)
        except Exception as err:      # noqa: BLE001
            print(f"ESPN {day}: {type(err).__name__}")
            cache[day] = {}
    mk = cache[day].get((day, home, away))
    return mk or market_zaloha(home, away, start)   # kurzy-zaloha-v1 (27. 12.): když ESPN kurz nedá


def market_zaloha(home, away, start):
    """kurzy-zaloha-v1 (27. 12. 2026, Lukáš: seznam závislostí – kurzy byly jen z ESPN): záloha z OddsPapi (už je sbíráme
    kvůli Betanu, data/shadow/kurzy_cz/posledni.json, aktualizace ~3× denně). Pinnacle (férová cena), jinak Betano.
    Kurz na vítěze včetně prodloužení a nájezdů – stejný trh jako u ESPN."""
    if not start:
        return None
    try:
        d = json.loads((OUT / "kurzy_cz" / "posledni.json").read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    z = (d.get("zapasy") or {}).get(f"{str(start)[:10]} {home} {away}") or {}
    for s in ("pinnacle", "betano.cz"):
        v = (z.get(s) or {}).get("vitez") or {}
        try:
            dh, da = float(v["home"]), float(v["away"])
        except (KeyError, TypeError, ValueError):
            continue
        if dh > 1 and da > 1:
            ih, ia = 1 / dh, 1 / da
            return {"pHome": ih / (ih + ia), "decHome": dh, "decAway": da, "vig": ih + ia - 1, "source": "oddspapi:" + s}
    return None


def sha(rec):
    keep = {k: rec.get(k) for k in ("gameId", "probs", "lineup", "goalies", "goals")}
    return hashlib.sha256(json.dumps(keep, sort_keys=True).encode()).hexdigest()[:16]


def read_jsonl(path):
    if not path.exists():
        return []
    return [json.loads(x) for x in path.read_text(encoding="utf-8").splitlines() if x.strip()]


def append(path, rec):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(rec, ensure_ascii=False) + "\n")


GK_STARTS = {}   # id brankáře -> počet startů v posledních zápasech (kdo je dvojka týmu)


def goalie_alternatives(g, gk, gk_src, models, xg_games, rosters, id_name):
    """Šance domácích, kdyby u nepotvrzeného brankáře chytal druhý brankář týmu (jen hlavní model)."""
    main = next((m for m in models if m.name == "core43se_v2_5_sestavy"), None)
    if main is None:
        return {}
    by_abbrev = {t.get("abbrev"): t for t in (rosters.get("teams") or {}).values()}
    st = xg_games[g["id"]]["starters"]
    out = {}
    for side, team, key in (("h", g["home"], "home"), ("a", g["away"], "away")):
        if gk_src.get(team) == "confirmed" or not gk.get(side):
            continue
        ids = by_abbrev.get(team, {}).get("playerIds") or {}
        dalsi = [int(ids[n]) for n in by_abbrev.get(team, {}).get("goalies", []) if ids.get(n) and int(ids[n]) != int(gk[side])]
        if not dalsi:
            continue
        o = max(dalsi, key=lambda i: GK_STARTS.get(i, 0))
        puvodni = st[key]
        try:
            st[key] = o
            p = main.predict(g)
        finally:
            st[key] = puvodni
        if p is not None:
            out[team] = {"id": o, "jmeno": id_name.get(o), "pHome": round(p, 4),
                         "jmenoHlavni": id_name.get(int(gk[side]))}
    if out:
        main.predict(g)   # vrátit stav modelu na hlavní variantu
    return out


def predict_upcoming(now, models, xg_games, last_roster, last_starter, goalies, lineups, rosters, scorer=None):
    d0 = now.astimezone(ET).date()
    id_name = {int(i): n for t in (rosters.get("teams") or {}).values() for n, i in (t.get("playerIds") or {}).items()}
    written, odds_cache = 0, {}
    totals = load_totals(now)
    starters = goalies.get("teams") or {}
    for day in (d0.isoformat(), (d0 + timedelta(days=1)).isoformat()):
        score = E.get_json(f"{E.NHL}/score/{day}")
        for sg in score.get("games", []):
            if sg.get("gameType") != 2 or sg.get("gameState") not in ("FUT", "PRE"):
                continue
            kick = E.parse(sg["startTimeUTC"])
            if kick <= now:
                continue
            h, a = sg["homeTeam"], sg["awayTeam"]
            g = {"id": sg["id"], "season": int(sg.get("season") or season_code(d0.year if d0.month >= 8 else d0.year - 1)),
                 "start": sg["startTimeUTC"], "date": day, "home": h["abbrev"], "away": a["abbrev"]}
            lineup, src, gk, gk_src = {}, {}, {}, {}
            for side, team, tobj in (("h", g["home"], h), ("a", g["away"], a)):
                nm = (tobj.get("name") or tobj.get("commonName") or {}).get("default")
                proj = projected_lineup(nm, lineups, rosters)
                lineup[side] = proj or last_roster.get(team, [])
                src[team] = "nhl.com projekce" if proj else "posledni zapas"
                s = starters.get(team) or {}
                same_game = str(s.get("gameId") or "") in ("", str(g["id"]))
                if s.get("goalieId") and same_game:
                    gk[side], gk_src[team] = int(s["goalieId"]), s.get("status", "projected")
                else:
                    gk[side], gk_src[team] = last_starter.get(team), "posledni zapas"
            xg_games[g["id"]] = {"starters": {"home": gk["h"], "away": gk["a"]},
                                 "roster": {"h": lineup["h"], "a": lineup["a"]}}
            probs = {}
            for m in models:
                p = m.predict(g)
                probs[m.name] = None if p is None else round(p, 4)
            gm = next((m for m in models if m.name == "goals_v1"), None)
            gl = getattr(gm, "last", None) if gm else None
            mk = market_for(day, g["home"], g["away"], odds_cache, g.get("start"))
            if mk is not None and not mk.get("total"):
                tt = totals_for(g["start"], g["home"], g["away"], totals)
                if tt:
                    mk = dict(mk, total=tt)
            # v1.13 (Petr 11. 12.): u nepotvrzeného brankáře šance i s druhým brankářem týmu („s X 41 %, s Y 46 %“)
            alt = goalie_alternatives(g, gk, gk_src, models, xg_games, rosters, id_name)
            rec = {"version": VERSION, "gameId": g["id"], "gameDate": day, "start": g["start"],
                   "home": g["home"], "away": g["away"], "predictedAt": now.isoformat(timespec="seconds"),
                   "probs": probs, "lineup": src, "goalies": {g["home"]: [gk["h"], gk_src[g["home"]]],
                                                              g["away"]: [gk["a"], gk_src[g["away"]]]}}
            if alt:
                rec["goalieAlt"] = alt
            # v1.15 (4b „myší díry“, Lukáš a Petr 11. 12.): tiše sledovat tip proti unavenému týmu (den po dni proti odpočatému)
            main = next((m for m in models if m.name == "core43se_v2_5_sestavy"), None)
            if main is not None:
                kick = E.parse(g["start"])
                b2b = {t: bool(main.last_start.get(t) and (kick - main.last_start[t]).total_seconds() / 3600 < E.B2B_HOURS)
                       for t in (g["home"], g["away"])}
                if b2b[g["home"]] != b2b[g["away"]]:
                    unaveny = g["home"] if b2b[g["home"]] else g["away"]
                    rec["unava"] = {"unaveny": unaveny, "tip": "away" if unaveny == g["home"] else "home"}
            if mk:
                p25 = probs.get("core43se_v2_5_sestavy")
                rec["market"] = {"pHome": round(mk["pHome"], 4), "decHome": round(mk["decHome"], 3),
                                 "decAway": round(mk["decAway"], 3), "source": mk["source"]}
                if p25 is not None:
                    eh, ea = p25 * mk["decHome"] - 1, (1 - p25) * mk["decAway"] - 1
                    rec["edge"] = {"home": round(eh, 4), "away": round(ea, 4)}
                    best = max((eh, "home"), (ea, "away"))
                    rec["tip"] = best[1] if best[0] >= EDGE_TIP else None
            if gl:
                from .goals import p_over_line
                rec["goals"] = {"muHome": round(gl["mu"][0], 3), "muAway": round(gl["mu"][1], 3),
                                "expTotal": round(gl["exp"], 2),
                                "pOver": {str(L): round(p_over_line(gl["dist"], L)[0], 4) for L in (5.5, 6.5)}}
                t = (mk or {}).get("total")
                if t and abs(t["line"] - round(t["line"])) == 0.5:
                    po = p_over_line(gl["dist"], t["line"])[0]
                    eo, eu = po * t["decOver"] - 1, (1 - po) * t["decUnder"] - 1
                    rec["goals"]["market"] = {"line": t["line"], "pOver": round(t["pOver"], 4),
                                              "decOver": round(t["decOver"], 3), "decUnder": round(t["decUnder"], 3)}
                    rec["goals"]["edge"] = {"over": round(eo, 4), "under": round(eu, 4)}
                    best = max((eo, "over"), (eu, "under"))
                    rec["goals"]["tip"] = best[1] if best[0] >= EDGE_TIP else None
            if scorer is not None:
                try:
                    mu = gl["mu"] if gl else (None, None)
                    from .scorers import VERSION as SC_VERSION
                    rec["scorers"] = {"model": SC_VERSION,
                                      g["home"]: scorer_tips(scorer, lineup["h"], mu[0], id_name),
                                      g["away"]: scorer_tips(scorer, lineup["a"], mu[1], id_name)}
                except Exception as err:  # noqa: BLE001
                    print(f"střelci {g['id']}: {type(err).__name__}")
            rec["sha"] = sha(rec)
            path = OUT / f"{day}.jsonl"
            hist = [r for r in read_jsonl(path) if r["gameId"] == g["id"]]
            if (not hist or hist[-1]["sha"] != rec["sha"] or hist[-1].get("market") != rec.get("market")
                    or (rec.get("scorers") and not hist[-1].get("scorers"))
                    or rec.get("goalieAlt") != hist[-1].get("goalieAlt")):   # v1.14: změna druhého brankáře se zapíše   # v1.8: první tip na střelce se zapíše hned
                append(path, rec)
                written += 1
    return written


def finalize(games, xg_games=None):
    """Výsledky: poslední tip uložený před začátkem zápasu + konečné skóre."""
    res_path = OUT / "results.jsonl"
    done = {r["gameId"] for r in read_jsonl(res_path)}
    final = {g["id"]: g for g in games}
    added = 0
    for path in sorted(OUT.glob("20*.jsonl")):
        recs = read_jsonl(path)
        for gid in sorted({r["gameId"] for r in recs} - done):
            g = final.get(gid)
            if not g:
                continue
            pre = [r for r in recs if r["gameId"] == gid and r["predictedAt"] < g["start"].replace("Z", "+00:00")]
            if not pre:
                continue
            last = pre[-1]
            out = {**last, "homeScore": g["homeScore"], "awayScore": g["awayScore"], "homeWin": g["homeWin"],
                   "finalizedAt": datetime.now(timezone.utc).isoformat(timespec="seconds")}
            if xg_games is not None and gid in xg_games:          # v1.6: kdo dal gól
                from .scorers import scored
                out["scorersActual"] = sorted(int(x) for x in scored(xg_games, gid))
            gq = last.get("goals") or {}
            if gq.get("tip") and gq.get("market"):
                tot = g["homeScore"] + g["awayScore"]
                won_t = (tot > gq["market"]["line"]) == (gq["tip"] == "over")
                dec_t = gq["market"]["decOver" if gq["tip"] == "over" else "decUnder"]
                out["profitTotal"] = round(dec_t - 1 if won_t else -1.0, 3)
            if last.get("tip") and last.get("market"):
                won = (last["tip"] == "home") == bool(g["homeWin"])
                dec = last["market"]["decHome" if last["tip"] == "home" else "decAway"]
                out["profit"] = round(dec - 1 if won else -1.0, 3)
            append(res_path, out)
            done.add(gid)
            added += 1
    return added


def save_state(models, last_roster, last_starter, scorer=None):
    import pickle
    for m in models + ([scorer] if scorer is not None else []):
        m.xg = {}                     # historická xG data se do stavu neukládají (velikost)
    STATE.parent.mkdir(parents=True, exist_ok=True)
    STATE.write_bytes(pickle.dumps({"models": models, "last_roster": last_roster, "scorer": scorer,
                                    "last_starter": last_starter, "gk_starts": dict(GK_STARTS),
                                    "savedAt": datetime.now(timezone.utc).isoformat()}))


def load_state():
    import pickle
    if not STATE.exists():
        return None
    try:
        return pickle.loads(STATE.read_bytes())
    except Exception as err:          # noqa: BLE001
        print(f"stav: {type(err).__name__}")
        return None


STATE_MAX_AGE = timedelta(minutes=110)
EXPECTED_MODELS = {"core43se_v2_kandidat", "core43se_v2_5_sestavy", "goals_v1"}


def state_fresh(st, now):
    """Light běh smí použít uložený model jen když je čerstvý a obsahuje všechny modely."""
    try:
        saved = datetime.fromisoformat(st["savedAt"])
    except Exception:                 # noqa: BLE001
        return False
    names = {m.name for m in st.get("models", [])}
    return now - saved < STATE_MAX_AGE and EXPECTED_MODELS <= names


def standings(games, now):
    """Tabulka aktuální základní části spočítaná z odehraných zápasů (stejná pravidla jako NHL):
    výhra 2 body, prohra v prodloužení / nájezdech 1 bod; góly bez vítězného nájezdu.
    Pořadí: body, procento bodů, výhry v základní hrací době, výhry bez nájezdů, rozdíl skóre."""
    if not games:
        return None
    season = max(g["season"] for g in games)
    t = {}
    for g in sorted((g for g in games if g["season"] == season), key=lambda g: g["start"]):
        for me, op, mg, og, win in ((g["home"], g["away"], g["homeGoals"], g["awayGoals"], g["homeWin"]),
                                    (g["away"], g["home"], g["awayGoals"], g["homeGoals"], 1 - g["homeWin"])):
            r = t.setdefault(me, {"team": me, "gp": 0, "w": 0, "l": 0, "otl": 0, "pts": 0, "rw": 0, "row": 0, "gf": 0, "ga": 0, "form": []})
            r["gp"] += 1; r["gf"] += mg; r["ga"] += og
            if win:
                r["w"] += 1; r["pts"] += 2
                r["rw"] += g["period"] == "REG"; r["row"] += g["period"] != "SO"
                r["form"].append("V")
            elif g["period"] in ("OT", "SO"):
                r["otl"] += 1; r["pts"] += 1; r["form"].append("P")
            else:
                r["l"] += 1; r["form"].append("P")
    rows = []
    for r in t.values():
        r["form"] = "".join(r["form"][-10:])        # posledních 10: V = výhra, P = prohra
        r["ptsPct"] = round(r["pts"] / (2 * r["gp"]), 3) if r["gp"] else 0
        rows.append(r)
    rows.sort(key=lambda r: (-r["pts"], -r["ptsPct"], -r["rw"], -r["row"], -(r["gf"] - r["ga"]), r["team"]))
    return {"season": season, "version": VERSION, "updatedAt": now.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "source": "výsledky NHL (api-web.nhle.com), spočítáno BANGERem", "teams": rows}


def write_standings(games, now):
    try:                              # tabulka je jen doplněk – chyba nesmí zastavit stínové tipy
        st = standings(games, now)
        if st:
            OUT.mkdir(parents=True, exist_ok=True)
            (OUT / "standings.json").write_text(json.dumps(st, ensure_ascii=False, indent=1), encoding="utf-8")
    except Exception as err:          # noqa: BLE001
        print(f"tabulka: {type(err).__name__}: {err}")


def write_goalies(models, now):
    """gsax-v1 (27. 12. 2026): hodnocení brankářů z VLASTNÍHO xG (stejné jako ověřený model v2.5) pro živý CORE místo MoneyPucku
    (jeho data jsou jen pro nekomerční použití). Útlumem vážené součty bez stažení – CORE si stahuje sám."""
    m = next((x for x in models if hasattr(x, "gk") and getattr(x.gk, "g", None)), None)
    if m is None:
        return 0
    out = {}
    for gid, (xga, ga, n) in m.gk.g.items():
        if n >= 1:
            out[str(gid)] = {"shots": round(n, 1), "gsax": round(xga - ga, 2), "gsaxPerShot": round((xga - ga) / n, 5)}
    (OUT / "brankari_gsax.json").write_text(json.dumps({"verze": "gsax-v1", "zdroj": "vlastní xG (CORE 4.3 SE v2.5)",
                                                         "savedAt": now.isoformat(timespec="seconds"), "brankari": out},
                                                        ensure_ascii=False), encoding="utf-8")
    return len(out)


def doplnky_odhad(now):
    """v1.20 (strely-odhad-v1.0, Lukáš 31. 12.): tichý odhad střel na branku – jen se ukládá a vyhodnocuje, na webu se neukazuje."""
    try:
        from .doplnky import write_strely_odhad
        print(f"odhad střel na branku: {write_strely_odhad(now)} nových záznamů")
    except Exception as err:          # noqa: BLE001 – nesmí zastavit tipy
        print(f"odhad střel na branku: {type(err).__name__}: {err}")


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--goalies")
    ap.add_argument("--lineups")
    ap.add_argument("--rosters")
    ap.add_argument("--mode", choices=["full", "light"], default="full",
                    help="full = celá historie + vyhodnocení; light = jen přepočet tipů z uloženého modelu")
    args = ap.parse_args(argv)
    now = datetime.now(timezone.utc)
    st = load_state() if args.mode == "light" else None
    if st and not state_fresh(st, now):
        print("stav je starý nebo bez všech modelů → plný běh")
        st = None
    if args.mode == "light" and st is None:
        gh_env = os.environ.get("GITHUB_ENV")
        if gh_env:                    # ať workflow uloží cache jako po plném běhu
            with open(gh_env, "a", encoding="utf-8") as fh:
                fh.write("MODE=full\n")
    if st:
        xg_games = {}
        for m in st["models"]:
            m.xg = xg_games
        GK_STARTS.update(st.get("gk_starts") or {})
        written = predict_upcoming(now, st["models"], xg_games, st["last_roster"], st["last_starter"],
                                   load_json(args.goalies), load_json(args.lineups), load_json(args.rosters),
                                   st.get("scorer"))
        print(f"shadow light (model z {st['savedAt']}): {written} nových tipů")
        doplnky_odhad(now)
        return 0
    models, xg_games, last_roster, last_starter, games, scorer = build(now)
    added = finalize(games, xg_games)
    write_standings(games, now)
    try:
        from .playoff import write_playoff
        rec = write_playoff(standings(games, now), now)
        print(f"play-off: {rec and rec['zbyvaZapasu']} zbývajících zápasů")
    except Exception as err:          # noqa: BLE001 – šance na play-off nesmí zastavit tipy
        print(f"play-off: {type(err).__name__}: {err}")
    try:
        from .shotmap import write_maps
        print(f"mapy střel: {write_maps(games, now)} nových")
    except Exception as err:          # noqa: BLE001 – mapa nesmí zastavit tipy
        print(f"mapy střel: {type(err).__name__}: {err}")
    try:
        print(f"brankáři GSAx: {write_goalies(models, now)}")
    except Exception as err:          # noqa: BLE001 – nesmí zastavit tipy
        print(f"brankáři GSAx: {type(err).__name__}: {err}")
    try:                              # v1.20 (doplnky-v1.0): góly po třetinách a starty brankářů pro Rozbor zápasu
        from .doplnky import write_tretiny_starty
        print(f"třetiny / starty brankářů: {write_tretiny_starty(games, xg_games, now)}")
    except Exception as err:          # noqa: BLE001 – nesmí zastavit tipy
        print(f"třetiny / starty brankářů: {type(err).__name__}: {err}")
    try:                              # v1.21 (stin-tipdne-v1.0): podklady pro stínový Tip dne (Elo, jednička brankářů, časy zápasů)
        from .stin_tipdne import zapis_podklady
        print(f"stínový Tip dne – podklady: {zapis_podklady(games, xg_games, now)} týmů")
    except Exception as err:          # noqa: BLE001 – nesmí zastavit tipy
        print(f"stínový Tip dne – podklady: {type(err).__name__}: {err}")
    doplnky_odhad(now)
    written = predict_upcoming(now, models, xg_games, last_roster, last_starter,
                               load_json(args.goalies), load_json(args.lineups), load_json(args.rosters), scorer)
    print(f"shadow: {written} nových tipů, {added} vyhodnocených zápasů")
    save_state(models, last_roster, last_starter, scorer)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
