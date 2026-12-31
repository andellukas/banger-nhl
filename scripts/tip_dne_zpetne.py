"""tip-dne-zpetne-v1.0 (Lukáš 31. 12. 2026): kolik by vydělal zpětně jen JEDEN tip denně („Tip dne“) místo všech tipů.

Bere predikce z games.csv (větev backtest-results, runs/<N>/games.csv) a závěrečné kurzy z backtest/cache
(backtest.odds.load_odds – stejné jako backtest/run.py; když cache chybí, kurzy stáhne). Vždy 100 Kč na tip.

Varianty:
  a) všechny tipy s výhodou ≥ 5 % (rozdíl šance modelu a sázkovky bez marže) – musí sedět s Výsledky (1 921 tipů, +2 728 Kč)
  b) Tip dne = za den jeden tip z a): ten s největší výhodou
  c) Tip dne = za den jeden tip z a): ten s nejvyšší šancí na výhru podle modelu
  d) Tip dne jako na webu (web/generator/generuj.py vyber_z_vecera, web-gen-v8.6) – každý den:
       1. tip modelu (šance × kurz − 1 ≥ 5 %, backtest/shadow.py EDGE_TIP) s nejvyšší výhodou,
       2. jinak výhodný kurz (šance × kurz > 1) s nejvyšší šancí,
       3. jinak favorit s nejvyšší šancí
  d1) jen krok 1 z d) – dny bez tipu modelu se nesází

Použití: python -m scripts.tip_dne_zpetne <games.csv> [výstup.json] [výstup.md]
"""
import csv
import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from backtest.odds import load_odds  # noqa: E402

MODEL = "core43se_v2_5_sestavy"
PRAH = 0.05
SAZKA = 100
OD = 2019
VARIANTY = {
    "a": "všechny tipy s výhodou ≥ 5 % (dosavadní)",
    "b": "Tip dne: největší výhoda",
    "c": "Tip dne: nejvyšší šance modelu",
    "d": "Tip dne jako na webu (každý den)",
    "d1": "Tip dne jako na webu, jen dny s tipem modelu",
}


def nacti(path):
    rows = list(csv.DictReader(open(path, encoding="utf-8")))
    modely = [c for c in rows[0].keys() if c not in
              ("game_id", "season", "date", "start", "away", "home", "away_score", "home_score", "home_win")]
    # stejně jako backtest/run.py evaluate(): jen zápasy, kde mají predikci všechny modely
    return [r for r in rows if all(r[m] != "" for m in modely)]


def strana(pm, pk):
    """Tip podle backtestu (metrics.betting): rozdíl šancí ≥ 5 %. Vrací (strana, výhoda) nebo None."""
    if pm - pk >= PRAH and pm - pk > 0: return "home", pm - pk
    if pk - pm >= PRAH and pk - pm > 0: return "away", pk - pm
    return None


def zapas(r, o):
    pm = float(r[MODEL])
    return {"den": r["date"], "start": r["start"], "id": r["game_id"], "sezona": int(r["season"][:4]),
            "pm": pm, "pk": o["pHome"], "dh": o["decHome"], "da": o["decAway"], "hw": int(r["home_win"])}


def sazka(z, st, druh=""):
    won = z["hw"] == (1 if st == "home" else 0)
    k = z["dh"] if st == "home" else z["da"]
    return {"den": z["den"], "start": z["start"], "sezona": z["sezona"], "won": won, "zisk": (k - 1) if won else -1.0, "druh": druh}


def tipy_a(zz):
    out = []
    for z in zz:
        s = strana(z["pm"], z["pk"])
        if s: out.append((z, s[0], s[1]))
    return out


def po_dnech(zz):
    d = {}
    for z in zz: d.setdefault(z["den"], []).append(z)
    return d


def varianty(zz):
    zz = sorted(zz, key=lambda z: (z["start"], z["id"]))
    res = {"a": [sazka(z, st) for z, st, _ in tipy_a(zz)], "b": [], "c": [], "d": [], "d1": []}
    for den, vecer in sorted(po_dnech(zz).items()):
        kand = tipy_a(vecer)
        if kand:
            z, st, _ = max(kand, key=lambda x: x[2]); res["b"].append(sazka(z, st))
            z, st, _ = max(kand, key=lambda x: x[0]["pm"] if x[1] == "home" else 1 - x[0]["pm"]); res["c"].append(sazka(z, st))
        # d) web: výhoda = šance × kurz − 1
        model = []
        for z in vecer:
            eh, ea = z["pm"] * z["dh"] - 1, (1 - z["pm"]) * z["da"] - 1
            best = max((eh, "home"), (ea, "away"))
            if best[0] >= PRAH: model.append((best[0], z, best[1]))
        if model:
            _, z, st = max(model, key=lambda x: x[0])
            res["d"].append(sazka(z, st, "model")); res["d1"].append(sazka(z, st, "model")); continue
        moz = [(p, z, st) for z in vecer for st, p, k in (("home", z["pm"], z["dh"]), ("away", 1 - z["pm"], z["da"])) if p * k > 1]
        if moz:
            _, z, st = max(moz, key=lambda x: x[0]); res["d"].append(sazka(z, st, "kurz")); continue
        z = max(vecer, key=lambda z: max(z["pm"], 1 - z["pm"]))
        res["d"].append(sazka(z, "home" if z["pm"] >= 0.5 else "away", "sance"))
    return res


def souhrn(ss):
    n = len(ss); vy = sum(s["won"] for s in ss); zisk = sum(s["zisk"] for s in ss)
    kum = vrchol = propad = 0.0
    for s in sorted(ss, key=lambda s: s["start"]):
        kum += s["zisk"]; vrchol = max(vrchol, kum); propad = min(propad, kum - vrchol)
    return {"tipu": n, "vyslo": vy, "trefa": round(vy / n * 100, 1) if n else None, "zisk": round(zisk * SAZKA),
            "roi": round(zisk / n * 100, 2) if n else None, "propad": round(propad * SAZKA)}


def spocitej(zz):
    res = varianty(zz)
    out = {"verze": "tip-dne-zpetne-v1.0", "model": MODEL, "prah": PRAH, "sazka": SAZKA, "varianty": {}}
    sezony = sorted({z["sezona"] for z in zz})
    for v, ss in res.items():
        out["varianty"][v] = {"popis": VARIANTY[v],
                              "od2019": souhrn([s for s in ss if s["sezona"] >= 2019]),
                              "od2023": souhrn([s for s in ss if s["sezona"] >= 2023]),
                              "sezony": {f"{y}/{str(y + 1)[-2:]}": souhrn([s for s in ss if s["sezona"] == y]) for y in sezony}}
        if v == "d":
            out["varianty"][v]["druhy"] = {k: souhrn([s for s in ss if s["druh"] == k]) for k in ("model", "kurz", "sance")}
    return out


def kc(x): return f"{x:+,}".replace(",", " ") + " Kč"


def markdown(out, info):
    L = [f"# Tip dne zpětně – {out['verze']}", "", info, "", "Vždy 100 Kč na tip, závěrečné kurzy, model " + out["model"] + ".", ""]
    for obd in ("od2019", "od2023"):
        L += [f"## {'Od sezóny 2019/20' if obd == 'od2019' else 'Od sezóny 2023/24'}", "",
              "| Varianta | Tipů | Trefeno | Zisk | ROI | Nejhorší propad |", "|---|---|---|---|---|---|"]
        for v, d in out["varianty"].items():
            s = d[obd]
            L.append(f"| {v}) {d['popis']} | {s['tipu']} | {s['vyslo']} ({s['trefa']} %) | {kc(s['zisk'])} | {s['roi']} % | {kc(s['propad'])} |")
        L.append("")
    L += ["## Po sezónách (zisk v Kč / počet tipů)", "", "| Sezóna | " + " | ".join(out["varianty"]) + " |", "|---" * (len(out["varianty"]) + 1) + "|"]
    for sz in next(iter(out["varianty"].values()))["sezony"]:
        L.append(f"| {sz} | " + " | ".join(f"{kc(d['sezony'][sz]['zisk'])} / {d['sezony'][sz]['tipu']}" for d in out["varianty"].values()) + " |")
    dd = out["varianty"]["d"].get("druhy")
    if dd:
        L += ["", "## d) podle druhu Tipu dne (od 2019)", ""] + [f"- {k}: {s['tipu']} tipů, trefa {s['trefa']} %, {kc(s['zisk'])}, ROI {s['roi']} %" for k, s in dd.items()]
    return "\n".join(L) + "\n"


def main():
    src = sys.argv[1]
    dst = Path(sys.argv[2] if len(sys.argv) > 2 else "tip_dne_zpetne.json")
    md = Path(sys.argv[3] if len(sys.argv) > 3 else "tip_dne_zpetne.md")
    rows = [r for r in nacti(src) if int(r["season"][:4]) >= OD]
    days = {}
    for r in rows: days.setdefault(int(r["season"][:4]), set()).add(r["date"])
    odds, rep = load_odds(min(days), max(days), days)
    zz = [zapas(r, o) for r in rows if (o := odds.get((r["date"], r["home"], r["away"])))]
    out = spocitej(zz)
    out["zapasu"], out["sKurzem"], out["kurzy"] = len(rows), len(zz), rep
    a = out["varianty"]["a"]["od2019"]
    info = f"Zápasů {len(rows)}, s kurzem {len(zz)}. Kontrola a): {a['tipu']} tipů, {kc(a['zisk'])} (Výsledky: 1 921 tipů, +2 728 Kč)."
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    md.write_text(markdown(out, info), encoding="utf-8")
    print(md.read_text(encoding="utf-8"))


if __name__ == "__main__":
    main()
