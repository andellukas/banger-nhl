"""Factor Lab – evaluation of every factor and the combined model."""
from __future__ import annotations

from datetime import datetime, timezone

from .factors import FACTORS
from .stats import MIN_N, cv_logloss, logit, pearson, mean

COMBINED_L2 = 60.0   # strong ridge: many correlated factors, a few hundred games

MEANINGFUL = 0.002   # log-loss improvement that counts as real (per game)


def _subset(rows, fid):
    return [r for r in rows if r["diff"].get(fid) is not None and r.get("core31Home") is not None]


def evaluate_factor(rows, fid, kind):
    sub = _subset(rows, fid)
    n = len(sub)
    res = {"id": fid, "n": n}
    if n < MIN_N:
        res["verdict"] = "málo dat"
        return res
    x = [float(r["diff"][fid]) for r in sub]
    gd = [r["outcome"]["goalDiff"] for r in sub]
    y = [r["outcome"]["homeWin"] for r in sub]
    core = [logit(r["core31Home"]) for r in sub]
    res["corr"] = pearson(x, gd)
    pos = [yy for xx, yy in zip(x, y) if xx > 0]
    neg = [yy for xx, yy in zip(x, y) if xx < 0]
    res["homeWinWhenHigher"] = {"n": len(pos), "rate": mean(pos) if pos else None}
    res["homeWinWhenLower"] = {"n": len(neg), "rate": mean(neg) if neg else None}
    base, m, _ = cv_logloss([[] for _ in sub], y)
    alone, _, _ = cv_logloss([[v] for v in x], y)
    core_only, _, _ = cv_logloss([[c] for c in core], y)
    core_plus, _, _ = cv_logloss([[c, v] for c, v in zip(core, x)], y)
    res["testGames"] = m
    res["gainAlone"] = None if base is None or alone is None else base - alone
    res["gainOverCore"] = None if core_only is None or core_plus is None else core_only - core_plus
    sig = res["corr"] and res["corr"]["lo"] is not None and (res["corr"]["lo"] > 0 or res["corr"]["hi"] < 0)
    if res["gainOverCore"] is not None and res["gainOverCore"] >= MEANINGFUL and sig:
        res["verdict"] = "přidává nad CORE 3.1"
    elif res["gainAlone"] is not None and res["gainAlone"] >= MEANINGFUL and sig:
        res["verdict"] = "souvisí s výsledkem, CORE 3.1 ho už pokrývá"
    elif sig:
        res["verdict"] = "slabá souvislost"
    else:
        res["verdict"] = "bez prokázaného vlivu"
    return res


def combined(rows, factor_ids):
    """CORE 3.1 alone vs CORE 3.1 + all well-covered factors, chronological CV."""
    sub = [r for r in rows if r.get("core31Home") is not None and all(r["diff"].get(f) is not None for f in factor_ids)]
    if len(sub) < 2 * MIN_N:
        return {"n": len(sub), "note": "málo dat"}
    y = [r["outcome"]["homeWin"] for r in sub]
    core = [logit(r["core31Home"]) for r in sub]
    raw = [r["core31Home"] for r in sub]
    base, m, base_acc = cv_logloss([[] for _ in sub], y)
    c_only, _, c_acc = cv_logloss([[c] for c in core], y)
    # CORE 3.1 enters as a lightly penalised offset-like feature, factors are shrunk hard.
    c_all, _, all_acc = cv_logloss([[c] + [float(r["diff"][f]) for f in factor_ids] for c, r in zip(core, sub)], y,
                                   l2=[0.1] + [COMBINED_L2] * len(factor_ids))
    start = len(sub) - m
    raw_acc = mean([(p > 0.5) == bool(t) for p, t in zip(raw[start:], y[start:])]) if m else None
    return {"n": len(sub), "testGames": m, "factors": factor_ids,
            "logLoss": {"homeRateOnly": base, "core31": c_only, "core31PlusFactors": c_all},
            "accuracy": {"homeRateOnly": base_acc, "core31Raw": raw_acc, "core31": c_acc, "core31PlusFactors": all_acc}}


def build(rows, live_rows=None):
    rows = sorted(rows, key=lambda r: (r["start"], r["gameId"]))
    factors = [{**evaluate_factor(rows, fid, kind), "name": name, "kind": kind} for fid, name, kind in FACTORS]
    covered = [f["id"] for f in factors if f["n"] >= 0.8 * len(rows) and f["n"] >= MIN_N]
    order = {"přidává nad CORE 3.1": 0, "souvisí s výsledkem, CORE 3.1 ho už pokrývá": 1,
             "slabá souvislost": 2, "bez prokázaného vlivu": 3, "málo dat": 4}
    factors.sort(key=lambda f: (order[f["verdict"]], -(f.get("gainOverCore") or -1)))
    return {
        "generatedAt": datetime.now(timezone.utc).isoformat().replace("+00:00", "Z"),
        "games": len(rows),
        "from": rows[0]["date"] if rows else None, "to": rows[-1]["date"] if rows else None,
        "method": ("Faktory se počítají jen z dat známých před úvodním buly. Vyhodnocení je chronologické "
                   "(model se učí na starších zápasech a testuje na novějších, 5 bloků). Zisk = pokles log-loss "
                   "na zápas v testu; 'nad CORE 3.1' = model CORE 3.1 + faktor proti samotnému CORE 3.1."),
        "factors": factors,
        "combined": combined(rows, covered),
        "live": live_rows or {},
    }


def pct(x):
    return "–" if x is None else f"{100 * x:.1f} %".replace(".", ",")


def num(x, d=3):
    return "–" if x is None else f"{x:+.{d}f}".replace(".", ",")


def dec(x):
    return "–" if x is None else f"{x:.4f}".replace(".", ",")


def markdown(rep):
    L = [f"# Factor Lab – vyhodnocení faktorů", "",
         f"Aktualizováno {rep['generatedAt'][:16].replace('T', ' ')} UTC · {rep['games']} dohraných zápasů "
         f"({rep['from']} – {rep['to']}).", "", rep["method"], "",
         "| Faktor | Zápasů | Korelace s gól. rozdílem (95% CI) | Domácí vyhráli, když měli víc / míň | Zisk samotný (+ = lepší) | Zisk nad CORE 3.1 (+ = lepší) | Verdikt |",
         "|---|---:|---|---|---:|---:|---|"]
    for f in rep["factors"]:
        c = f.get("corr")
        corr = "–" if not c else f"{num(c['r'])} ({num(c['lo'])} až {num(c['hi'])})"
        hw = f.get("homeWinWhenHigher") or {}
        lw = f.get("homeWinWhenLower") or {}
        split = "–" if not hw else f"{pct(hw.get('rate'))} ({hw.get('n')}) / {pct(lw.get('rate'))} ({lw.get('n')})"
        L.append(f"| {f['name']} | {f['n']} | {corr} | {split} | {num(f.get('gainAlone'), 4)} | {num(f.get('gainOverCore'), 4)} | {f['verdict']} |")
    cb = rep["combined"]
    L += ["", "## Kombinovaný model", ""]
    if "logLoss" in cb:
        ll, ac = cb["logLoss"], cb["accuracy"]
        L += [f"{cb['n']} zápasů, z toho {cb['testGames']} testovacích. Faktory: {', '.join(cb['factors'])}.", "",
              "| Model | Log-loss (nižší = lepší) | Úspěšnost tipu vítěze |", "|---|---:|---:|",
              f"| Jen domácí výhoda | {dec(ll['homeRateOnly'])} | {pct(ac['homeRateOnly'])} |",
              f"| CORE 3.1 (surový) | – | {pct(ac['core31Raw'])} |",
              f"| CORE 3.1 (kalibrovaný) | {dec(ll['core31'])} | {pct(ac['core31'])} |",
              f"| CORE 3.1 + faktory | {dec(ll['core31PlusFactors'])} | {pct(ac['core31PlusFactors'])} |"]
    else:
        L.append("Zatím málo dat.")
    lv = rep.get("live") or {}
    L += ["", "## Živě zachycené faktory", "",
          f"Faktory uložené k tipům CORE 4.3 SE před zápasem: {lv.get('captured', 0)} zápasů, z toho dohraných {lv.get('finished', 0)}. "
          "Až jich bude dost, vyhodnotí se stejně jako výše – bez jakékoli rekonstrukce.", "",
          "_Výzkum statistik NHL, nejde o sázkové doporučení. Zdroje: oficiální rozpisy NHL (api-web.nhle.com), "
          "souřadnice arén Wikidata (CC0)._"]
    return "\n".join(L) + "\n"
