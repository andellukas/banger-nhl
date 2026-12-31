"""analyza70-data-v1.0 (31. 12. 2026): podklady pro analýzu „Tip dne 70 %“ a dalších trhů (jen čte, nic nemění).

Spouští se jen ve workflow „BANGER analýza 70 % – podklady“ (workflow_dispatch) nad cache backtestu.
Výstup do adresáře (argument), ten workflow nahraje na samostatnou větev analyza-70-data:
  zapasy.csv.gz   – zápasy od 2019: skóre, prodloužení/nájezdy, brankáři (startující), očekávané góly goals-v1.1
  kurzy_close.json.gz – závěrečné kurzy na vítěze (stejné jako backtest, backtest.odds.load_odds)
  sbr_<rok>.csv.gz – surové řádky archivu SBR 2019–2022 (Open/Close, puck line, góly Open/Close OU)
  espn_<rok>.json.gz – kurzy ESPN (pickcenter / core API) po zápasech: vítěz, handicap, góly, open/close
Použití: python scripts/analyza70_data.py <games.csv> <výstup>
"""
import csv
import gzip
import io
import json
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backtest import odds as O  # noqa: E402
from backtest.history import load_seasons, season_code  # noqa: E402

OD = 2019


def jgz(path, obj):
    with gzip.open(path, "wt", encoding="utf-8") as f:
        json.dump(obj, f)


def strip(o):
    if isinstance(o, dict):
        return {k: strip(v) for k, v in o.items() if k not in ("links", "$ref", "href", "logo", "logos", "team")}
    if isinstance(o, list):
        return [strip(v) for v in o]
    return o


def sbr_raw(y0, out):
    import pandas as pd
    for url in O.sbr_urls(y0):
        try:
            df = pd.read_excel(io.BytesIO(O._get(url, binary=True)))
        except Exception as err:          # noqa: BLE001
            print(f"SBR raw {y0}: {type(err).__name__}")
            continue
        df.columns = [str(c).strip() for c in df.columns]
        with gzip.open(out / f"sbr_{y0}.csv.gz", "wt", encoding="utf-8") as f:
            df.to_csv(f, index=False)
        print(f"SBR raw {y0}: {len(df)} řádků, sloupce {list(df.columns)}")
        return
    print(f"SBR raw {y0}: nic")


def espn_season(y0, days, out):
    events = []
    def day_fetch(day):
        url = f"https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates={day.replace('-', '')}"
        try:
            data = json.loads(O._get(url, tries=2, pause=3))
        except Exception:                 # noqa: BLE001
            return []
        res = []
        for ev in data.get("events", []):
            comp = (ev.get("competitions") or [{}])[0]
            teams = {c.get("homeAway"): O.espn_code((c.get("team") or {}).get("abbreviation")) for c in comp.get("competitors", [])}
            res.append({"day": day, "id": ev.get("id"), "home": teams.get("home"), "away": teams.get("away"),
                        "sb": strip(comp.get("odds") or [])})
        return res
    with ThreadPoolExecutor(6) as ex:
        for r in ex.map(day_fetch, sorted(days)):
            events += r

    def one(e):
        try:
            d = json.loads(O._get(f"https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/summary?event={e['id']}", tries=2, pause=3))
            e["pc"] = strip((d.get("pickcenter") or []) + (d.get("odds") or []))
        except Exception:                 # noqa: BLE001
            e["pc"] = []
        if not e["pc"] and not e["sb"]:
            try:
                d = json.loads(O._get(f"https://sports.core.api.espn.com/v2/sports/hockey/leagues/nhl/events/{e['id']}/competitions/{e['id']}/odds?limit=50", tries=2, pause=3))
                e["core"] = strip(d.get("items") or [])
            except Exception:             # noqa: BLE001
                e["core"] = []
        return e
    with ThreadPoolExecutor(8) as ex:
        events = list(ex.map(one, [e for e in events if e["id"]]))
    jgz(out / f"espn_{y0}.json.gz", events)
    n = sum(1 for e in events if e["pc"] or e["sb"] or e.get("core"))
    print(f"ESPN {y0}: {len(events)} zápasů, s kurzy {n}")


def main():
    src, out = sys.argv[1], Path(sys.argv[2])
    out.mkdir(parents=True, exist_ok=True)
    rows = list(csv.DictReader(open(src, encoding="utf-8")))
    games = load_seasons(2015, 2026)
    by_id = {int(g["id"]): g for g in games}
    days = {}
    for g in games:
        days.setdefault(int(str(g["season"])[:4]), set()).add(g["date"])
    # očekávané góly a brankáři: stejný průchod jako backtest/run.py (xG od 2017)
    from backtest.goals import GoalsV11
    from backtest.pbp import load_rosters, load_shots, load_toi
    from backtest.xg import score_seasons
    by_season = {}
    for y0 in range(2017, 2027):
        code = season_code(y0)
        ids = [g["id"] for g in games if g["season"] == code]
        if ids:
            by_season[code] = load_shots(code, ids)
    xg_games, _ = score_seasons(by_season)
    for code in by_season:
        ids = [g["id"] for g in games if g["season"] == code]
        for gid, t in load_toi(code, ids).items():
            if gid in xg_games: xg_games[gid]["toi"] = t
        for gid, r in load_rosters(code, ids).items():
            if gid in xg_games: xg_games[gid]["roster"] = r
    gm = GoalsV11(xg_games)
    mu = {}
    for g in games:
        gm.predict(g)
        if gm.last and g["season"] >= season_code(OD):
            mu[int(g["id"])] = (round(gm.last["mu"][0], 4), round(gm.last["mu"][1], 4))
        gm.update(g)
    keys = list(rows[0].keys())
    with gzip.open(out / "zapasy.csv.gz", "wt", encoding="utf-8", newline="") as f:
        w = csv.writer(f)
        w.writerow(keys + ["period", "gk_home", "gk_away", "mu_home", "mu_away"])
        for r in rows:
            gid = int(r["game_id"]); g = by_id.get(gid, {})
            st = (xg_games.get(gid) or {}).get("starters", {})
            m = mu.get(gid, ("", ""))
            w.writerow([r[k] for k in keys] + [g.get("period", ""), st.get("home", ""), st.get("away", ""), m[0], m[1]])
    odds, rep = O.load_odds(OD, 2026, days)
    jgz(out / "kurzy_close.json.gz", {"|".join(k): v for k, v in odds.items()})
    print("kurzy close:", rep)
    for y0 in range(OD, 2023):
        sbr_raw(y0, out)
    for y0 in range(OD, 2027):
        espn_season(y0, {d for d in days.get(y0, set())}, out)


if __name__ == "__main__":
    main()
