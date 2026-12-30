"""python -m backtest.run [--first 2015] [--last 2026] [--test-from 2016]

Walk-forward: všechny modely projdou zápasy chronologicky, každý zápas se předpoví
jen z dřívějších dat a teprve potom se model dozví výsledek.
Výstup: backtest/results/summary.json + SUMMARY.md (česky).
"""
from __future__ import annotations

import argparse
import csv
import json
from datetime import datetime, timezone
from pathlib import Path

from . import BACKTEST_VERSION
from .history import load_seasons, season_code
from .metrics import betting, calibration, paired_diff, summary
from .models import MODELS
from .odds import load_odds

OUT = Path(__file__).resolve().parent / "results"


def season_label(code):
    s = str(code)
    return f"{s[:4]}-{s[6:]}"


def walk(games, models):
    """Vrátí řádky {game, preds{model: p}} pro každý zápas."""
    rows = []
    for g in games:
        preds = {m.name: m.predict(g) for m in models}
        goals = {m.name: m.last for m in models if hasattr(m, "last") and isinstance(getattr(m, "last"), (dict, type(None)))}
        rows.append({"g": g, "p": preds, "goals": goals})
        for m in models:
            m.update(g)
    return rows


def dump_games(rows, names, path):
    """Predikce P(výhra domácích) každého modelu pro každý zápas – kvůli srovnání po zápasech."""
    with open(path, "w", newline="", encoding="utf-8") as fh:
        w = csv.writer(fh)
        w.writerow(["game_id", "season", "date", "start", "away", "home", "away_score", "home_score", "home_win"] + names)
        for r in rows:
            g = r["g"]
            w.writerow([g["id"], g["season"], g["date"], g["start"], g["away"], g["home"], g["awayScore"],
                        g["homeScore"], int(g["homeWin"])]
                       + ["" if r["p"][n] is None else round(r["p"][n], 5) for n in names])


def evaluate(rows, names, test_from_code, odds):
    test = [r for r in rows if r["g"]["season"] >= test_from_code and all(r["p"][n] is not None for n in names)]
    res = {"overall": {}, "bySeason": {}, "calibration": {}, "paired": {}, "market": {}}
    y = [r["g"]["homeWin"] for r in test]
    for n in names:
        pairs = [(r["p"][n], r["g"]["homeWin"]) for r in test]
        res["overall"][n] = summary(pairs)
        res["calibration"][n] = calibration(pairs)
    for s in sorted({r["g"]["season"] for r in test}):
        sel = [r for r in test if r["g"]["season"] == s]
        res["bySeason"][season_label(s)] = {n: summary([(r["p"][n], r["g"]["homeWin"]) for r in sel]) for n in names}
    base = "core43se_v1_0_nogoalie"
    for ref in (base, "elo538", "core43se_v2_kandidat"):
        if ref not in names:
            continue
        for n in names:
            if n not in (base, ref, "home_rate") and f"{ref} vs {n}" not in res["paired"]:
                res["paired"][f"{n} vs {ref}"] = paired_diff([r["p"][n] for r in test], [r["p"][ref] for r in test], y)
    # trh: jen zápasy, ke kterým máme závěrečný kurz
    matched = [(r, odds.get((r["g"]["date"], r["g"]["home"], r["g"]["away"]))) for r in test]
    matched = [(r, o) for r, o in matched if o]
    res["market"]["matchedGames"] = len(matched)
    if matched:
        res["market"]["market"] = summary([(o["pHome"], r["g"]["homeWin"]) for r, o in matched])
        res["market"]["avgVig"] = round(sum(o["vig"] for _, o in matched) / len(matched), 4)
        for n in names:
            res["market"][n] = summary([(r["p"][n], r["g"]["homeWin"]) for r, _ in matched])
            res["market"][f"{n} betting"] = betting(
                [(r["p"][n], o["pHome"], o["decHome"], o["decAway"], r["g"]["homeWin"]) for r, o in matched])
        # mesice-v1.0 (Lukáš 14. 12. 10:35): záruka „naše tipy měsíc v minusu → další měsíc zdarma“ – kolik měsíců by skončilo v minusu
        res["market"]["mesice"] = {}
        for n in [x for x in ("core43se_v2_5_sestavy",) if x in names]:
            mes = {}
            for r, o in matched:
                pm, pk = r["p"][n], o["pHome"]
                if pm - pk >= 0.05 and pm - pk > 0: zisk = (o["decHome"] - 1) if r["g"]["homeWin"] == 1 else -1
                elif pk - pm >= 0.05 and pk - pm > 0: zisk = (o["decAway"] - 1) if r["g"]["homeWin"] == 0 else -1
                else: continue
                m = mes.setdefault(r["g"]["date"][:7], {"tipu": 0, "zisk": 0.0})
                m["tipu"] += 1; m["zisk"] += zisk
            res["market"]["mesice"][n] = {k: {"tipu": v["tipu"], "zisk": round(v["zisk"] * 100)} for k, v in sorted(mes.items())}
        # obdobi-v1.0 (Lukáš 30. 12. 17:30: od kterého roku je zpětný výpočet nejzajímavější): po sezónách a měsících tipy, vyšlo, zisk
        res["market"]["obdobi"] = {}
        for n in [x for x in ("core43se_v2_5_sestavy",) if x in names]:
            sez, mes2 = {}, {}
            for r, o in matched:
                pm, pk = r["p"][n], o["pHome"]
                s = sez.setdefault(str(r["g"]["season"]), {"zapasu": 0, "tipu": 0, "vyslo": 0, "zisk": 0.0}); s["zapasu"] += 1
                if pm - pk >= 0.05 and pm - pk > 0: won = r["g"]["homeWin"] == 1; zisk = (o["decHome"] - 1) if won else -1
                elif pk - pm >= 0.05 and pk - pm > 0: won = r["g"]["homeWin"] == 0; zisk = (o["decAway"] - 1) if won else -1
                else: continue
                m = mes2.setdefault(r["g"]["date"][:7], {"tipu": 0, "vyslo": 0, "zisk": 0.0})
                for x in (s, m): x["tipu"] += 1; x["vyslo"] += int(won); x["zisk"] += zisk
            res["market"]["obdobi"][n] = {"sezony": {k: {**v, "zisk": round(v["zisk"] * 100)} for k, v in sorted(sez.items())},
                                          "mesice": {k: {**v, "zisk": round(v["zisk"] * 100)} for k, v in sorted(mes2.items())}}
    return res


def markdown(rep):
    names = rep["models"]
    lines = [f"# Zpětný test BANGER – {rep['version']}", "",
             f"Vytvořeno {rep['generatedAt']}. Zápasy základní části {rep['testSeasons']}, walk-forward "
             "(každá predikce jen z dřívějších dat).", "",
             "Log-loss: nižší = lepší (hod mincí 0,693). Úspěšnost = trefený vítěz.", "",
             "## Celkově", "", "| Model | Zápasy | Log-loss | Brier | Úspěšnost |", "|---|---|---|---|---|"]
    for n in names:
        o = rep["result"]["overall"][n]
        lines.append(f"| {n} | {o['games']} | {o['logLoss']} | {o['brier']} | {o['accuracy']*100:.1f} % |")
    lines += ["", "## Párové srovnání se současným CORE 4.3 SE (záporné = lepší)", ""]
    for k, v in rep["result"]["paired"].items():
        lines.append(f"- {k}: {v['diff']} (95 %: {v['low']} až {v['high']})")
    if rep.get("xgReport"):
        lines += ["", "## Vlastní xG model (střely oceněné modelem z dřívějších sezón)", "",
                  "| Sezóna | Střely | Góly | xG | AUC |", "|---|---|---|---|---|"]
        for s, v in rep["xgReport"].items():
            lines.append(f"| {s} | {v['shots']} | {v['goals']} | {v['xg']} | {v['auc']} |")
    if rep.get("v2Weights"):
        lines += ["", "## Naučené váhy kandidáta v2 (poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["v2Weights"].items()]
    if rep.get("v22Weights"):
        lines += ["", "## Naučené váhy kandidáta v2.2 (poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["v22Weights"].items()]
    if rep.get("v23Weights"):
        lines += ["", "## Naučené váhy kandidáta v2.3 – herní styly (poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["v23Weights"].items()]
    if rep.get("v25Weights"):
        lines += ["", "## Naučené váhy kandidáta v2.5 – sestavy (poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["v25Weights"].items()]
    if rep.get("v26Weights"):
        lines += ["", "## Naučené váhy kandidáta v2.6 – sestavy + minuty (poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["v26Weights"].items()]
    gr = rep.get("goals") or {}
    if gr.get("overall"):
        lines += ["", "## Počet gólů – víc/méně (goals-v1 proti průměru ligy)", "",
                  "| Model | Zápasů | >5,5 log-loss / úspěšnost | >6,5 log-loss / úspěšnost | Chyba počtu gólů |",
                  "|---|---|---|---|---|"]
        for n, o in gr["overall"].items():
            lines.append(f"| {n} | {o['games']} | {o['over5.5']['logLoss']} / {o['over5.5']['accuracy']*100:.1f} % | "
                         f"{o['over6.5']['logLoss']} / {o['over6.5']['accuracy']*100:.1f} % | {o['maeTotal']} |")
        o = next(iter(gr["overall"].values()))
        lines.append(f"\nPodíl zápasů s víc než 5,5 gólu: {o['over5.5']['baseRate']*100:.1f} %, víc než 6,5: {o['over6.5']['baseRate']*100:.1f} %.")
        lines += ["", "| Sezóna | " + " | ".join(f"{n} >5,5 LL" for n in gr["overall"]) + " |", "|---|" + "---|" * len(gr["overall"])]
        for s_, d in gr["bySeason"].items():
            lines.append(f"| {season_label(int(s_))} | " + " | ".join(str(d[n]["over5.5"]["logLoss"]) for n in gr["overall"]) + " |")
    gm = gr.get("market") or {}
    if gm.get("matchedGames"):
        mk = gm["market"]
        lines += ["", f"### Góly proti kurzům sázkovek ({gm['matchedGames']} zápasů s poločíselnou čárou; čáry {gm.get('lines')})", "",
                  f"- Trh (bez marže): log-loss {mk['logLoss']}, úspěšnost {mk['accuracy']*100:.1f} %, over padl v {mk['overRate']*100:.1f} %, marže {mk['avgVig']*100:.1f} %"]
        for n in gr["overall"]:
            lines.append(f"- {n}: log-loss {gm[n]['logLoss']}, úspěšnost {gm[n]['accuracy']*100:.1f} %")
        lines += ["", "| Model | Min. výhoda | Sázek | Úspěšnost | Zisk (j.) | ROI |", "|---|---|---|---|---|---|"]
        for n in gr["overall"]:
            for b in gm[f"{n} betting"]:
                roi = f"{b['roi']*100:.1f} %" if b["roi"] is not None else "–"
                hit = f"{b['hitRate']*100:.1f} %" if b["hitRate"] is not None else "–"
                lines.append(f"| {n} | {b['edgeMin']*100:.0f} % | {b['bets']} | {hit} | {b['profitUnits']} | {roi} |")
    elif gr.get("overall"):
        lines.append("\nKurzy na počet gólů se nepodařilo spárovat.")
    if rep.get("goalsWeights"):
        lines += ["", "## Naučené váhy goals-v1 (Poisson, poslední přepočet)", ""]
        lines += [f"- {k}: {v:+.4f}" for k, v in rep["goalsWeights"].items()]
    m = rep["result"]["market"]
    lines += ["", f"## Proti závěrečným kurzům ({m.get('matchedGames', 0)} zápasů s kurzem)", ""]
    if m.get("matchedGames"):
        mk = m["market"]
        lines.append(f"- Trh (bez marže): log-loss {mk['logLoss']}, úspěšnost {mk['accuracy']*100:.1f} %, průměrná marže {m['avgVig']*100:.1f} %")
        for n in names:
            o = m[n]
            lines.append(f"- {n}: log-loss {o['logLoss']}, úspěšnost {o['accuracy']*100:.1f} %")
        lines += ["", "### Simulace sázek (1 jednotka, závěrečný kurz)", "",
                  "| Model | Min. výhoda | Sázek | Úspěšnost | Zisk (j.) | ROI |", "|---|---|---|---|---|---|"]
        for n in names:
            for b in m[f"{n} betting"]:
                roi = f"{b['roi']*100:.1f} %" if b["roi"] is not None else "–"
                hit = f"{b['hitRate']*100:.1f} %" if b["hitRate"] is not None else "–"
                lines.append(f"| {n} | {b['edgeMin']*100:.0f} % | {b['bets']} | {hit} | {b['profitUnits']} | {roi} |")
    else:
        lines.append("Historické kurzy se nepodařilo stáhnout – viz oddsReport v summary.json.")
    lines += ["", "## Po sezónách (log-loss / úspěšnost)", "", "| Sezóna | " + " | ".join(names) + " |",
              "|---|" + "---|" * len(names)]
    for s, d in rep["result"]["bySeason"].items():
        lines.append(f"| {s} | " + " | ".join(f"{d[n]['logLoss']} / {d[n]['accuracy']*100:.1f} %" for n in names) + " |")
    from .scorers import markdown as sc_md
    lines += sc_md(rep.get("scorers") or {})
    from .diry import markdown as diry_md
    lines += diry_md(rep.get("diry"))
    return "\n".join(lines) + "\n"


def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--first", type=int, default=2015)
    ap.add_argument("--last", type=int, default=2026)
    ap.add_argument("--test-from", type=int, default=2016)
    ap.add_argument("--xg-first", type=int, default=0, help="od které sezóny stahovat střely (0 = bez xG)")
    args = ap.parse_args(argv)
    games = load_seasons(args.first, args.last)
    xg_report, coef = {}, None
    if args.xg_first:
        from .models_v2 import build_models
        from .pbp import load_shots
        from .xg import score_seasons
        by_season = {}
        for y0 in range(args.xg_first, args.last + 1):
            code = season_code(y0)
            ids = [g["id"] for g in games if g["season"] == code]
            if ids:
                by_season[code] = load_shots(code, ids)
        xg_games, xg_report = score_seasons(by_season)
        from .pbp import load_rosters, load_toi
        for code in by_season:
            ids = [g["id"] for g in games if g["season"] == code]
            for gid, t in load_toi(code, ids).items():
                if gid in xg_games:
                    xg_games[gid]["toi"] = t
            for gid, r in load_rosters(code, ids).items():
                if gid in xg_games:
                    xg_games[gid]["roster"] = r
        n_r = sum(1 for v in xg_games.values() if v.get("roster"))
        n_t = sum(1 for v in xg_games.values() if v.get("toi"))
        print(f"minuty: {n_t} zápasů s odehranými minutami")
        n_i = sum(1 for v in xg_games.values() if v.get("ixg"))
        print(f"sestavy: {n_r} zápasů se soupiskou, {n_i} s individuálním xG z {len(xg_games)}")
        models = build_models(xg_games)
        from .goals import GoalsBaseline, GoalsV1, GoalsV11
        models += [GoalsBaseline(), GoalsV1(xg_games), GoalsV11(xg_games)]   # goals-v1.1 zkušebně (11. 12. 2026)
    else:
        models = [M() for M in MODELS]
    names = [m.name for m in models]
    rows = walk(games, models)
    days = {}
    for g in games:
        days.setdefault(int(str(g["season"])[:4]), set()).add(g["date"])
    odds, odds_report = load_odds(args.first, args.last, days)
    result = evaluate(rows, names, season_code(args.test_from), odds)
    diry_res = {}
    if args.xg_first:                 # backtest-v2.15: myší díry proti sázkovkám (diry-v1)
        try:
            from .diry import analyza
            diry_res = analyza(games, xg_games, odds, season_code(args.test_from))
        except Exception as err:      # noqa: BLE001
            print(f"díry: {type(err).__name__}: {err}")
    for m in models:
        inner = getattr(m, "m", None)
        if inner is not None and getattr(inner, "coef", None):
            coef = inner.coef
    from .goals import evaluate_goals
    goal_names = [m.name for m in models if m.name.startswith("goals_")]
    goals_result = evaluate_goals(rows, goal_names, season_code(args.test_from), odds) if goal_names else {}
    gcoef = next((m.gcoef for m in models if getattr(m, "name", "") == "goals_v1"), None)
    sc_result = {}
    if args.xg_first:                 # backtest-v2.9: tipy na střelce
        try:
            from .scorers import evaluate_scorers, walk_scorers
            sc_result = evaluate_scorers(walk_scorers(rows, xg_games), season_code(args.test_from))
        except Exception as err:      # noqa: BLE001 – střelci nesmí shodit zbytek testu
            print(f"střelci: {type(err).__name__}: {err}")
    coef26 = next((m.coef for m in models if getattr(m, "name", "") == "core43se_v2_6_minuty"), None)
    coef25 = next((m.coef for m in models if getattr(m, "name", "") == "core43se_v2_5_sestavy"), None)
    coef25gk = next((m.coef for m in models if getattr(m, "name", "") == "core43se_v2_5_gk250"), None)
    coef23 = next((m.coef for m in models if getattr(m, "name", "") == "core43se_v2_3_styly"), None)
    coef22 = next((m.coef for m in models if getattr(m, "name", "") == "core43se_v2_2_kandidat"), None)
    rep = {"version": BACKTEST_VERSION, "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
           "seasonsLoaded": sorted({season_label(g["season"]) for g in games}), "gamesLoaded": len(games),
           "testSeasons": f"{args.test_from}–{args.last + 1}", "models": names, "oddsReport": odds_report,
           "xgReport": {season_label(k): v for k, v in xg_report.items()}, "v2Weights": coef, "v22Weights": coef22, "v23Weights": coef23, "v25Weights": coef25, "v25gkWeights": coef25gk, "diry": diry_res, "v26Weights": coef26, "goals": goals_result, "goalsWeights": gcoef, "scorers": sc_result,
           "notes": ["core43se_v1_0_nogoalie = CORE 4.3 SE v1.0 bez brankáře (historická data brankářů přijdou v etapě 3)",
                     "elo538 = metodika FiveThirtyEight (K 6, domácí +50, přenos 70 %)"],
           "result": result}
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "summary.json").write_text(json.dumps(rep, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    (OUT / "SUMMARY.md").write_text(markdown(rep), encoding="utf-8")
    dump_games([r for r in rows if r["g"]["season"] >= season_code(args.test_from)], names, OUT / "games.csv")
    print(markdown(rep))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
