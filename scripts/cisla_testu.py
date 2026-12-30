"""cisla_testu-v1.0 (Lukáš 12. 12. 2026, pořadník 4a-5): čísla ze zpětného testu pro web a aplikaci.

Vezme summary.json posledního běhu zpětného testu (větev backtest-results) a zapíše malý JSON,
ze kterého web i aplikace berou „Náš výpočet od října 2019“: zisk, kolik tipů vyšlo, trefu vítěze,
počet zápasů a střel. Stejné pravidlo jako u živých tipů: tip jen tam, kde se od sázkovky lišíme aspoň o 5 %.

Použití: python scripts/cisla_testu.py <summary.json> <výstup.json>
Když v souhrnu něco chybí, skript skončí s chybou a nic nepřepíše (zůstane poslední dobrý soubor).
"""
import json
import sys

MODEL = "core43se_v2_5_sestavy"   # model CORE 4.3 SE v2.5, který tipuje naživo
GOLY = "goals_v1"                 # model gólů, který tipuje naživo
PRAH = 0.05                       # tip jen při rozdílu aspoň 5 %
# cisla_testu-v1.2 / obdobi-v1.0 (Lukáš 30. 12. 17:30: „od 2019 působí staře“): od které sezóny (rok začátku) ukazujeme zpětný výpočet.
# Vybráno z dat backtest-v2.16 (obdobi): vítěz je v plusu jen od 2019 (od 2020 a později ≤ 0 Kč), góly mají nejlepší a nejnovější období od 2023/24.
OD_VITEZ = 2019   # Lukáš 30. 12. 19:23: vítěz zase od 2019 (+2 728 Kč), na Výsledcích schovaný pod rozkliknutím
OD_GOLY = 2023


def sazky(seznam, prah=PRAH):
    for s in seznam or []:
        if abs(s.get("edgeMin", -1) - prah) < 1e-9:
            return s
    raise KeyError(f"chybí sázky s prahem {prah}")


def obdobi(ob, od):
    """Součty od sezóny `od` (rok začátku) + průběžný zisk po měsících pro graf."""
    sez = {k: v for k, v in ob["sezony"].items() if int(k[:4]) >= od and v["tipu"]}
    mes = {k: v for k, v in ob["mesice"].items() if (int(k[:4]) if int(k[5:7]) >= 9 else int(k[:4]) - 1) >= od}
    if not sez or not mes:
        raise KeyError(f"žádná data od sezóny {od}")
    kum, krivka = 0, []
    for k in sorted(mes):
        kum += int(mes[k]["zisk"]); krivka.append([k, kum])
    soucet = {x: sum(int(v[x]) for v in sez.values()) for x in ("zapasu", "tipu", "vyslo", "zisk")}
    soucet["zapasu"] = sum(int(v["zapasu"]) for k, v in ob["sezony"].items() if int(k[:4]) >= od)
    return {**soucet, "od": sorted(mes)[0], "odSezona": od}, krivka


def spocitej(d):
    trh = d["result"]["market"]
    m = trh[MODEL]
    v = sazky(trh[f"{MODEL} betting"])
    tipu = int(v["bets"])
    out = {
        "verze": "cisla_testu-v1.2",   # v1.2: období od OD_VITEZ / OD_GOLY (obdobi-v1.0); v1.1: průběžný zisk po měsících pro graf na Výsledcích (Lukáš 25. 12. 21:42)
        "zdroj": d.get("version"),
        "vytvoreno": d.get("generatedAt"),
        "zapasu": int(m["games"]),
        "trefaModel": round(m["accuracy"] * 100, 1),
        "trefaTrh": round(trh["market"]["accuracy"] * 100, 1),
        "vitez": {"tipu": tipu, "vyslo": round(v["hitRate"] * tipu), "zisk": round(v["profitUnits"] * 100)},
        "strel": sum(int(s.get("shots", 0)) for s in (d.get("xgReport") or {}).values()),
    }
    mes = (trh.get("mesice") or {}).get(MODEL) or {}
    if mes:
        kum, krivka = 0, []
        for k in sorted(mes):
            kum += int(mes[k]["zisk"]); krivka.append([k, kum])
        out["vitezKrivka"] = krivka   # [[RRRR-MM, zisk v Kč na sázky po 100 Kč od začátku], …]
    ob = (trh.get("obdobi") or {}).get(MODEL)
    if ob:
        out["vitez"], out["vitezKrivka"] = obdobi(ob, OD_VITEZ)
    g = (d.get("goals") or {}).get("market") or {}
    gob = (g.get("obdobi") or {}).get(GOLY)
    if gob:
        out["goly"], out["golyKrivka"] = obdobi(gob, OD_GOLY)
    elif g.get(f"{GOLY} betting"):
        gs = sazky(g[f"{GOLY} betting"])
        gt = int(gs["bets"])
        out["goly"] = {"zapasu": int(g.get("matchedGames", 0)), "tipu": gt, "vyslo": round(gs["hitRate"] * gt), "zisk": round(gs["profitUnits"] * 100)}
    return out


def main():
    src, dst = sys.argv[1], sys.argv[2]
    out = spocitej(json.load(open(src, encoding="utf-8")))
    if out["zapasu"] < 1000 or out["vitez"]["tipu"] < 100:
        raise SystemExit(f"podezřele málo dat: {out}")
    with open(dst, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
    print(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
