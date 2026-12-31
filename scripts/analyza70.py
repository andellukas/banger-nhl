"""analyza70-v1.0 (31. 12. 2026): Tip dne 70 % – zpětná analýza filtrů a dalších trhů (jen čte podklady).

Podklady: větev analyza-70-data (scripts/analyza70_data.py). Nic nemění na webu ani v živém modelu.
Vždy 100 Kč na tip, závěrečné kurzy (stejné jako backtest a scripts/tip_dne_zpetne.py).
Použití: python scripts/analyza70.py <adresář s podklady> [výstup.json]
"""
import csv
import gzip
import json
import math
import sys
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

MODEL = "core43se_v2_5_sestavy"
SAZKA = 100

# poloha arén (zeměpisná šířka, délka) – cestování
ARENA = {
    "ANA": (33.81, -117.88), "ARI": (33.53, -112.26), "UTA": (40.77, -111.90), "BOS": (42.37, -71.06), "BUF": (42.88, -78.88),
    "CGY": (51.04, -114.05), "CAR": (35.80, -78.72), "CHI": (41.88, -87.67), "COL": (39.75, -105.01), "CBJ": (39.97, -83.01),
    "DAL": (32.79, -96.81), "DET": (42.34, -83.06), "EDM": (53.55, -113.50), "FLA": (26.16, -80.33), "LAK": (34.04, -118.27),
    "MIN": (44.94, -93.10), "MTL": (45.50, -73.57), "NSH": (36.16, -86.78), "NJD": (40.73, -74.17), "NYI": (40.72, -73.73),
    "NYR": (40.75, -73.99), "OTT": (45.30, -75.93), "PHI": (39.90, -75.17), "PIT": (40.44, -79.99), "SJS": (37.33, -121.90),
    "SEA": (47.62, -122.35), "STL": (38.63, -90.20), "TBL": (27.94, -82.45), "TOR": (43.64, -79.38), "VAN": (49.28, -123.11),
    "VGK": (36.10, -115.18), "WSH": (38.90, -77.02), "WPG": (49.89, -97.14),
}


def km(a, b):
    (la1, lo1), (la2, lo2) = ARENA.get(a, (40, -90)), ARENA.get(b, (40, -90))
    p = math.pi / 180
    h = math.sin((la2 - la1) * p / 2) ** 2 + math.cos(la1 * p) * math.cos(la2 * p) * math.sin((lo2 - lo1) * p / 2) ** 2
    return 12742 * math.asin(math.sqrt(h))


def nacti(d):
    d = Path(d)
    rows = list(csv.DictReader(gzip.open(d / "zapasy.csv.gz", "rt", encoding="utf-8")))
    odds = json.load(gzip.open(d / "kurzy_close.json.gz", "rt", encoding="utf-8"))
    return rows, odds


def priprav(rows, odds):
    """Zápasy s kurzem + odvozené údaje (jen z minulosti zápasu)."""
    rows = sorted(rows, key=lambda r: (r["start"], r["game_id"]))
    posl = {}                  # tým -> (start, kde hrál)
    cislo = defaultdict(int)   # (sezóna, tým) -> pořadí zápasu
    venku_serie = defaultdict(int)
    gk_starty = defaultdict(lambda: defaultdict(int))   # (sezóna, tým) -> brankář -> starty
    dom = defaultdict(lambda: [0, 0])     # (sezóna, tým) -> [výhry doma, zápasy doma]
    ven = defaultdict(lambda: [0, 0])
    out = []
    for r in rows:
        if r[MODEL] == "":
            continue
        s = int(r["season"][:4]); h, a = r["home"], r["away"]
        t = datetime.fromisoformat(r["start"].replace("Z", "+00:00"))
        z = {"id": r["game_id"], "den": r["date"], "start": r["start"], "sezona": s, "home": h, "away": a,
             "pm": float(r[MODEL]), "elo": float(r["elo538"]) if r["elo538"] else None,
             "pg": float(r["goals_v1_1"]) if r["goals_v1_1"] else None,
             "hs": int(r["home_score"]), "as": int(r["away_score"]), "hw": int(r["home_win"]), "period": r["period"],
             "mu_h": float(r["mu_home"]) if r["mu_home"] else None, "mu_a": float(r["mu_away"]) if r["mu_away"] else None}
        for side, tm, opp in (("h", h, a), ("a", a, h)):
            p = posl.get(tm)
            hod = (t - p[0]).total_seconds() / 3600 if p else 999
            z[f"b2b_{side}"] = hod < 30
            z[f"odpocinek_{side}"] = min(int(hod // 24), 5) if p else 5
            z[f"cesta_{side}"] = km(p[1], h) if p and hod < 72 else 0.0
            cislo[(s, tm)] += 1
            z[f"n_{side}"] = cislo[(s, tm)]
            gk = r[f"gk_{'home' if side == 'h' else 'away'}"]
            st = gk_starty[(s, tm)]
            jednicka = max(st, key=st.get) if sum(st.values()) >= 5 else None
            z[f"zaloha_{side}"] = bool(jednicka and gk and gk != jednicka)
            z[f"venku_serie_{side}"] = venku_serie[tm] if side == "a" else 0
        # domácí efekt týmu z minulé sezóny (rozdíl úspěšnosti doma − venku)
        dh, vh = dom[(s - 1, h)], ven[(s - 1, h)]
        z["dom_efekt_h"] = (dh[0] / dh[1] - vh[0] / vh[1]) if dh[1] >= 20 and vh[1] >= 20 else None
        o = odds.get(f"{r['date']}|{h}|{a}")
        if o:
            z.update(pk=o["pHome"], dh=o["decHome"], da=o["decAway"], src=o["source"], total=o.get("total"))
            out.append(z)
        # aktualizace stavu až po zápase
        posl[h], posl[a] = (t, h), (t, h)
        venku_serie[h] = 0; venku_serie[a] += 1
        for side, tm in (("home", h), ("away", a)):
            if r[f"gk_{side}"]:
                gk_starty[(s, tm)][r[f"gk_{side}"]] += 1
        dom[(s, h)][0] += z["hw"]; dom[(s, h)][1] += 1
        ven[(s, a)][0] += 1 - z["hw"]; ven[(s, a)][1] += 1
    return out


def tip(z):
    """Tip na vítěze = strana, které model dává víc než 50 %."""
    home = z["pm"] >= 0.5
    p = z["pm"] if home else 1 - z["pm"]
    k = z["dh"] if home else z["da"]
    pk = z["pk"] if home else 1 - z["pk"]
    s = "h" if home else "a"; o = "a" if home else "h"
    shoda_elo = z["elo"] is not None and ((z["elo"] >= 0.5) == home)
    shoda_gol = z["pg"] is not None and ((z["pg"] >= 0.5) == home)
    return {"p": p, "k": k, "pk": pk, "ev": p * k - 1, "vyhoda": p - pk, "home": home,
            "won": z["hw"] == (1 if home else 0), "trh_fav": pk >= 0.5,
            "shoda3": shoda_elo and shoda_gol and pk >= 0.5,
            "b2b_ja": z[f"b2b_{s}"], "b2b_on": z[f"b2b_{o}"], "zaloha_ja": z[f"zaloha_{s}"], "zaloha_on": z[f"zaloha_{o}"],
            "n": min(z["n_h"], z["n_a"]), "mesic": int(z["den"][5:7]), "cesta_ja": z[f"cesta_{s}"]}


# ------------------------------------------------------------------ kurzy ESPN / SBR: handicap, góly, otevírací kurz
def am(v):
    try:
        v = float(str(v).replace("+", "").strip())
    except (TypeError, ValueError):
        return None
    if -100 < v < 100:
        return 2.0 if v in (100, -100) else None
    return 1 + (v / 100 if v > 0 else 100 / -v)


def num(v):
    try:
        return float(str(v).lower().lstrip("ou").replace("+", ""))
    except (TypeError, ValueError):
        return None


def p2(d1, d2):
    """Férová pravděpodobnost první strany (bez marže; u 3cestných kurzů normalizace bez remízy)."""
    if not (d1 and d2):
        return None
    return (1 / d1) / (1 / d1 + 1 / d2)


def espn_trhy(o):
    """Jedna položka kurzů ESPN -> vítěz open, handicap (čára domácích a kurzy), góly (čára, over, under), open čára gólů."""
    hto, ato = o.get("homeTeamOdds") or {}, o.get("awayTeamOdds") or {}
    out = {"book": (o.get("provider") or {}).get("name", "")}
    ml = o.get("moneyline") or {}
    oh = am(((ml.get("home") or {}).get("open") or {}).get("odds")) or ((hto.get("open") or {}).get("moneyLine") or {}).get("decimal")
    oa = am(((ml.get("away") or {}).get("open") or {}).get("odds")) or ((ato.get("open") or {}).get("moneyLine") or {}).get("decimal")
    out["open_ph"] = p2(oh, oa)
    out["ml3"] = bool(am(hto.get("moneyLine")) and am(ato.get("moneyLine")) and 1 / am(hto.get("moneyLine")) + 1 / am(ato.get("moneyLine")) < 0.95)
    sp = num(o.get("spread"))
    sh, sa = am(hto.get("spreadOdds")), am(ato.get("spreadOdds"))
    if sp is not None and abs(abs(sp) - 1.5) < 1e-6 and sh and sa and 1.0 < 1 / sh + 1 / sa < 1.12:
        out["pl"] = {"line_h": sp, "dh": sh, "da": sa}
    L, do, du = num(o.get("overUnder")), am(o.get("overOdds")), am(o.get("underOdds"))
    if L and do and du and 1.0 < 1 / do + 1 / du < 1.12:
        out["tot"] = {"line": L, "do": do, "du": du}
    tt = o.get("total") or {}
    ol = num(((tt.get("over") or {}).get("open") or {}).get("line")) or num(((o.get("open") or {}).get("total") or {}).get("decimal"))
    if ol:
        out["tot_open"] = ol
    return out


PREF = ["ESPN BET", "DraftKings", "Caesars Sportsbook", "Caesars", "MGM", "Unibet", "CG Technology", "Wynn"]


def nacti_espn(d, roky):
    res = {}
    for y in roky:
        p = Path(d) / f"espn_{y}.json.gz"
        if not p.exists():
            continue
        for e in json.load(gzip.open(p, "rt", encoding="utf-8")):
            items = list(e.get("pc") or []) + [i for i in (e.get("core") or []) if "live" not in ((i.get("provider") or {}).get("name", "").lower())]
            items.sort(key=lambda i: PREF.index((i.get("provider") or {}).get("name")) if (i.get("provider") or {}).get("name") in PREF else 99)
            best = {}
            for it in items:
                t = espn_trhy(it)
                for k in ("pl", "tot", "tot_open"):
                    if k in t and k not in best:
                        best[k] = t[k]; best[k + "_book"] = t["book"]
                if t.get("open_ph") is not None and "open_ph" not in best:
                    best["open_ph"] = t["open_ph"]
            res[(e["day"], e["home"], e["away"])] = best
    return res


def nacti_sbr(d):
    """SBR 2019, 2021, 2022: otevírací a závěrečný kurz, puck line, góly Open/Close (americké kurzy, plný zápas)."""
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from backtest.odds import team_code
    res = {}
    for y in (2019, 2020, 2021, 2022):
        p = Path(d) / f"sbr_{y}.csv.gz"
        if not p.exists():
            continue
        rows = list(csv.DictReader(gzip.open(p, "rt", encoding="utf-8")))
        for i in range(0, len(rows) - 1):
            a, h = rows[i], rows[i + 1]
            if not (a["VH"].upper().startswith("V") and h["VH"].upper().startswith("H")):
                continue
            try:
                md = int(float(a["Date"])); mo, dy = md // 100, md % 100
            except ValueError:
                continue
            day = f"{y if mo >= 8 else y + 1:04d}-{mo:02d}-{dy:02d}"
            ht, at = team_code(h["Team"]), team_code(a["Team"])
            if not (ht and at):
                continue
            rec = {"open_ph": p2(am(h["Open"]), am(a["Open"]))}
            # puck line: sloupec PuckLine = čára (±1,5), další sloupec = kurz
            plh, pla = num(h["PuckLine"]), num(a["PuckLine"])
            dh_, da_ = am(h["Unnamed: 11"]), am(a["Unnamed: 11"])
            if plh is not None and abs(abs(plh) - 1.5) < 1e-6 and dh_ and da_:
                rec["pl"] = {"line_h": plh, "dh": dh_, "da": da_}; rec["pl_book"] = "SBR"
            # góly: u SBR je čára v řádku jednoho týmu a kurz over/under ve dvou řádcích (jen přibližně) – bereme jen čáru
            for c in ("OpenOU", "CloseOU"):
                vals = [num(x[c]) for x in (a, h)]
                line = next((v for v in vals if v and 3 < v < 10), None)
                rec[c] = line
            ou = [am(x["Unnamed: 15"]) for x in (a, h)]
            if rec.get("CloseOU") and all(ou) and 1.0 < 1 / ou[0] + 1 / ou[1] < 1.12:
                # pořadí over/under v SBR: řádek hostů = over, domácích = under (ověřuje se kalibrací níže)
                rec["tot"] = {"line": rec["CloseOU"], "do": ou[0], "du": ou[1]}; rec["tot_book"] = "SBR"
            if rec.get("OpenOU"):
                rec["tot_open"] = rec["OpenOU"]
            res[(day, ht, at)] = rec
    return res


# ------------------------------------------------------------------ souhrny
def souhrn(ss):
    n = len(ss); vy = sum(s["won"] for s in ss); zisk = sum(s["zisk"] for s in ss)
    return {"tipu": n, "trefa": round(vy / n * 100, 1) if n else None, "zisk": round(zisk * SAZKA),
            "roi": round(zisk / n * 100, 1) if n else None,
            "kurz": round(sum(s["k"] for s in ss) / n, 2) if n else None}


def sezona_label(y):
    return f"{y}/{str(y + 1)[-2:]}"


SEZONY = list(range(2019, 2027))


def strany(z):
    """Obě strany zápasu jako kandidáti na tip (s údaji z pohledu tipovaného týmu)."""
    out = []
    for home in (True, False):
        s, o = ("h", "a") if home else ("a", "h")
        p = z["pm"] if home else 1 - z["pm"]
        pk = z["pk"] if home else 1 - z["pk"]
        k = z["dh"] if home else z["da"]
        elo = z["elo"] if home else (1 - z["elo"] if z["elo"] is not None else None)
        pg = z["pg"] if home else (1 - z["pg"] if z["pg"] is not None else None)
        op = z.get("open_ph")
        pohyb = None if op is None else (z["pk"] - op) * (1 if home else -1)
        out.append({"z": z, "home": home, "den": z["den"], "sezona": z["sezona"], "p": p, "pk": pk, "k": k,
                    "vyhoda": p - pk, "ev": p * k - 1, "won": z["hw"] == (1 if home else 0),
                    "trh": pk >= 0.5, "elo_ok": elo is not None and elo >= 0.5, "gol_ok": pg is not None and pg >= 0.5,
                    "b2b_ja": z[f"b2b_{s}"], "b2b_on": z[f"b2b_{o}"], "zaloha_ja": z[f"zaloha_{s}"], "zaloha_on": z[f"zaloha_{o}"],
                    "n": min(z["n_h"], z["n_a"]), "mesic": int(z["den"][5:7]), "cesta_ja": z[f"cesta_{s}"],
                    "pohyb": pohyb, "dom_efekt": z["dom_efekt_h"] if home else None})
    return out


def bet(c):
    return {"won": c["won"], "zisk": (c["k"] - 1) if c["won"] else -1.0, "k": c["k"], "sezona": c["sezona"], "den": c["den"]}


# ------------------------------------------------------------------ úhly: přidává faktor něco navíc k modelu?
def faktory(cand):
    """Tip = strana, které model dává víc (favorit modelu). Pro každý faktor: počet, čekaná trefa (model), skutečná, ROI."""
    fav = [c for c in cand if c["p"] >= 0.5]
    def radek(nazev, sel):
        n = len(sel)
        if n < 30:
            return None
        return {"faktor": nazev, "tipu": n, "ceka": round(sum(c["p"] for c in sel) / n * 100, 1),
                "trh_ceka": round(sum(c["pk"] for c in sel) / n * 100, 1),
                "trefa": round(sum(c["won"] for c in sel) / n * 100, 1),
                "roi": round(sum((c["k"] - 1) if c["won"] else -1 for c in sel) / n * 100, 1)}
    F = [("všechny tipy (favorit modelu)", lambda c: True),
         ("náš tým hraje 2. den po sobě (b2b)", lambda c: c["b2b_ja"]), ("soupeř hraje 2. den po sobě", lambda c: c["b2b_on"]),
         ("jen soupeř b2b (my odpočatí)", lambda c: c["b2b_on"] and not c["b2b_ja"]),
         ("náš tým dlouhá cesta > 1 500 km od minula", lambda c: c["cesta_ja"] > 1500),
         ("náš brankář = náhradník (ne jednička)", lambda c: c["zaloha_ja"]), ("soupeřův brankář = náhradník", lambda c: c["zaloha_on"]),
         ("začátek sezóny (≤ 10. zápas)", lambda c: c["n"] <= 10), ("říjen–listopad", lambda c: c["mesic"] in (10, 11)),
         ("prosinec–únor", lambda c: c["mesic"] in (12, 1, 2)), ("březen–duben (konec)", lambda c: c["mesic"] in (3, 4, 5)),
         ("trh má stejného favorita", lambda c: c["trh"]), ("trh má opačného favorita", lambda c: not c["trh"]),
         ("shoda model + Elo + model gólů + trh", lambda c: c["trh"] and c["elo_ok"] and c["gol_ok"]),
         ("neshoda aspoň jednoho", lambda c: not (c["trh"] and c["elo_ok"] and c["gol_ok"])),
         ("tipujeme domácí", lambda c: c["home"]), ("tipujeme hosty", lambda c: not c["home"]),
         ("domácí s velkým domácím efektem loni (> +10 b.)", lambda c: c["home"] and c["dom_efekt"] is not None and c["dom_efekt"] > 0.10),
         ("domácí s malým domácím efektem loni (< 0)", lambda c: c["home"] and c["dom_efekt"] is not None and c["dom_efekt"] < 0),
         ("kurz se do zápasu pohnul k nám (≥ 2 b.)", lambda c: c["pohyb"] is not None and c["pohyb"] >= 0.02),
         ("kurz se pohnul proti nám (≥ 2 b.)", lambda c: c["pohyb"] is not None and c["pohyb"] <= -0.02),
         ("kurz se skoro nepohnul", lambda c: c["pohyb"] is not None and abs(c["pohyb"]) < 0.02)]
    return [r for n_, f in F if (r := radek(n_, [c for c in fav if f(c)]))]


def kalibrace(cand, klic="p"):
    fav = [c for c in cand if c[klic] >= 0.5]
    hr = [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 1.01]
    out = []
    for lo, hi in zip(hr, hr[1:]):
        for obd, f in (("2019–2022", lambda c: c["sezona"] <= 2022), ("2023–2026", lambda c: c["sezona"] >= 2023)):
            sel = [c for c in fav if lo <= c[klic] < hi and f(c)]
            if sel:
                out.append({"pasmo": f"{int(lo*100)}–{min(int(hi*100), 100)} %", "obdobi": obd, "tipu": len(sel),
                            "ceka": round(sum(c[klic] for c in sel) / len(sel) * 100, 1),
                            "trefa": round(sum(c["won"] for c in sel) / len(sel) * 100, 1),
                            "roi": round(sum((c["k"] - 1) if c["won"] else -1 for c in sel) / len(sel) * 100, 1)})
    return out


# ------------------------------------------------------------------ mřížka filtrů a walk-forward
X = [0.50, 0.55, 0.58, 0.60, 0.62, 0.64, 0.66, 0.68, 0.70, 0.72]
Y = [-1.0, 0.0, 0.02, 0.03, 0.05, 0.07]
SHODA = {"-": lambda c: True, "trh": lambda c: c["trh"], "elo": lambda c: c["elo_ok"],
         "vse": lambda c: c["trh"] and c["elo_ok"] and c["gol_ok"]}
UNAVA = {"-": lambda c: True, "bez_b2b": lambda c: not c["b2b_ja"]}
BRANK = {"-": lambda c: True, "bez_nahradnika": lambda c: not c["zaloha_ja"]}
FAZE = {"-": lambda c: True, "od_11_zapasu": lambda c: c["n"] > 10}


def pravidla():
    for x in X:
        for y in Y:
            for s in SHODA:
                for u in UNAVA:
                    for b in BRANK:
                        for f in FAZE:
                            yield (x, y, s, u, b, f)


def popis(r):
    x, y, s, u, b, f = r
    t = [f"šance ≥ {round(x*100)} %"]
    if y > -1: t.append(f"výhoda ≥ {int(round(y*100))} b.")
    if s != "-": t.append({"trh": "trh má stejného favorita", "elo": "souhlasí Elo", "vse": "souhlasí Elo, model gólů i trh"}[s])
    if u != "-": t.append("ne 2. den po sobě")
    if b != "-": t.append("ne náhradní brankář")
    if f != "-": t.append("od 11. zápasu sezóny")
    return ", ".join(t)


def tipy_dne(po_dnech, r):
    x, y, s, u, b, f = r
    fs, fu, fb, ff = SHODA[s], UNAVA[u], BRANK[b], FAZE[f]
    out = []
    for den, cc in po_dnech:
        ok = [c for c in cc if c["p"] >= x and c["vyhoda"] >= y and fs(c) and fu(c) and fb(c) and ff(c)]
        if ok:
            out.append(bet(max(ok, key=lambda c: c["p"])))
    return out


def po_sezonach(bb):
    d = defaultdict(list)
    for b in bb: d[b["sezona"]].append(b)
    return d


def mrizka(cand):
    dny = defaultdict(list)
    for c in cand: dny[c["den"]].append(c)
    po_dnech = sorted(dny.items())
    res = {}
    for r in pravidla():
        ps = po_sezonach(tipy_dne(po_dnech, r))
        res[r] = {y: (len(v), sum(b["won"] for b in v), sum(b["zisk"] for b in v), sum(b["k"] for b in v)) for y, v in ps.items()}
    return res


def agreg(stat, roky):
    n = sum(stat.get(y, (0, 0, 0, 0))[0] for y in roky); w = sum(stat.get(y, (0, 0, 0, 0))[1] for y in roky)
    z = sum(stat.get(y, (0, 0, 0, 0))[2] for y in roky); k = sum(stat.get(y, (0, 0, 0, 0))[3] for y in roky)
    return n, w, z, k


def walk_forward(res, cil=0.70, min_tipu=60, test=range(2021, 2027)):
    """Pro každou testovací sezónu vybere pravidlo jen podle starších sezón; hodnotí se na sezóně, kterou výběr neviděl."""
    out = []
    for t in test:
        train = [y for y in SEZONY if y < t]
        best, best_key = None, None
        for r, st in res.items():
            n, w, z, k = agreg(st, train)
            if n < min_tipu * len(train) or z <= 0:
                continue
            hit = w / n
            # kritérium: trefa ≥ cíl a co nejvyšší zisk; když žádné pravidlo cíl nesplní, nejvyšší trefa se ziskem
            key = (hit >= cil, z if hit >= cil else hit)
            if best_key is None or key > best_key:
                best, best_key = r, key
        n, w, z, k = st_t = agreg(res[best], [t]) if best else (0, 0, 0, 0)
        tn, tw, tz, _ = agreg(res[best], train) if best else (0, 0, 0, 0)
        out.append({"test": sezona_label(t), "pravidlo": popis(best) if best else "–",
                    "trenink": f"{tw/tn*100:.1f} % / {tz*SAZKA:+.0f} Kč / {tn} tipů" if tn else "–",
                    "tipu": n, "trefa": round(w / n * 100, 1) if n else None, "zisk": round(z * SAZKA), "roi": round(z / n * 100, 1) if n else None})
    return out


def robustni(res, roky=range(2019, 2026), min_tipu=50):
    """Pravidla podle toho, v kolika celých sezónách 2019/20–2025/26 drží trefu ≥ 70 % a plus (v rámci vzorku – jen orientačně)."""
    out = []
    for r, st in res.items():
        ok70 = plus = 0; malo = False
        for y in roky:
            n, w, z, k = st.get(y, (0, 0, 0, 0))
            if n < min_tipu * (0.6 if y == 2020 else 1):
                malo = True
            if n and w / n >= 0.70: ok70 += 1
            if z > 0: plus += 1
        if malo:
            continue
        n, w, z, k = agreg(st, list(roky) + [2026])
        out.append({"pravidlo": popis(r), "r": r, "sezon70": ok70, "sezonPlus": plus, "tipu": n,
                    "trefa": round(w / n * 100, 1), "zisk": round(z * SAZKA), "roi": round(z / n * 100, 1), "kurz": round(k / n, 2),
                    "sezony": {sezona_label(y): (st.get(y, (0, 0, 0, 0))[0], round(st.get(y, (0, 1, 0, 0))[1] / max(st.get(y, (1, 0, 0, 0))[0], 1) * 100, 1), round(st.get(y, (0, 0, 0, 0))[2] * SAZKA)) for y in SEZONY}})
    return out


# ------------------------------------------------------------------ úkol B: handicap ±1,5 a celkové góly proti čáře
def pois(mu, n=16):
    out, p = [], math.exp(-mu)
    for k in range(n):
        out.append(p); p *= mu / (k + 1)
    return out


def rozdeleni(mu_h, mu_a):
    """Rozdělení gólů v základní době (nezávislé Poissonovo rozdělení, model goals-v1.1)."""
    ph, pa = pois(mu_h), pois(mu_a)
    return [(i, j, x * y) for i, x in enumerate(ph) for j, y in enumerate(pa)]


def reg_skore(z):
    h, a = z["hs"], z["as"]
    if z["period"] in ("OT", "SO"):
        h, a = (h - 1, a) if h > a else (h, a - 1)
    return h, a


def handicap(zz, trhy):
    """Puck line: domácí −1,5 vyhraje, když vyhrají o 2+ (v prodloužení vždy jen o 1 → stejné pro 60 min i celý zápas)."""
    out = []
    for z in zz:
        t = trhy.get((z["den"], z["home"], z["away"])) or {}
        pl = t.get("pl")
        if not pl or z["mu_h"] is None:
            continue
        D = rozdeleni(z["mu_h"], z["mu_a"])
        p_h2 = sum(p for i, j, p in D if i - j >= 2); p_a2 = sum(p for i, j, p in D if j - i >= 2)
        diff = z["hs"] - z["as"]
        if pl["line_h"] < 0:      # domácí −1,5, hosté +1,5
            p_h, won_h = p_h2, diff >= 2
        else:                     # domácí +1,5, hosté −1,5
            p_h, won_h = 1 - p_a2, diff >= -1
        pk = p2(pl["dh"], pl["da"])
        out.append({"sezona": z["sezona"], "den": z["den"], "p_h": p_h, "pk_h": pk, "dh": pl["dh"], "da": pl["da"],
                    "won_h": won_h, "fav_h": pl["line_h"] < 0, "pm": z["pm"], "book": t.get("pl_book")})
    return out


def goly(zz, trhy):
    out = []
    for z in zz:
        t = trhy.get((z["den"], z["home"], z["away"])) or {}
        tot = t.get("tot")
        if not tot or z["mu_h"] is None:
            continue
        L = tot["line"]
        D = rozdeleni(z["mu_h"], z["mu_a"])
        dist = defaultdict(float)
        for i, j, p in D:
            dist[i + j + (1 if i == j else 0)] += p
        po, pu = sum(p for k, p in dist.items() if k > L), sum(p for k, p in dist.items() if k < L)
        celk = z["hs"] + z["as"]; rh, ra = reg_skore(z)
        out.append({"sezona": z["sezona"], "den": z["den"], "L": L, "po": po / (po + pu), "pk_o": p2(tot["do"], tot["du"]),
                    "do": tot["do"], "du": tot["du"], "celk": celk, "reg": rh + ra, "book": t.get("tot_book"),
                    "open": t.get("tot_open")})
    return out


def sazky_ev(rr, prah, strany_fn):
    """Sázka na stranu s očekávaným ziskem p × kurz − 1 ≥ prah. strany_fn(r) -> [(p, kurz, výsledek: 1/0/None=vráceno)]."""
    out = []
    for r in rr:
        best = max(strany_fn(r), key=lambda s: s[0] * s[1] - 1)
        p, k, v = best
        if p * k - 1 >= prah and v is not None:
            out.append({"won": bool(v), "zisk": (k - 1) if v else -1.0, "k": k, "sezona": r["sezona"], "den": r["den"]})
    return out


# ------------------------------------------------------------------ hlavní běh
PRAVIDLA = {
    "dnes": ("Dnešní Tip dne: výhoda ≥ 5 b., z toho nejvyšší šance", lambda c: c["vyhoda"] >= 0.05),
    "R1": ("R1 nejjistější favorit dne, šance ≥ 64 %", lambda c: c["p"] >= 0.64),
    "R2": ("R2 = R1 + náš tým nehraje 2. den po sobě", lambda c: c["p"] >= 0.64 and not c["b2b_ja"]),
    "R3": ("R3 = R2 + souhlasí Elo, model gólů i trh", lambda c: c["p"] >= 0.64 and not c["b2b_ja"] and c["trh"] and c["elo_ok"] and c["gol_ok"]),
    "R2b": ("R2 + ne náhradní brankář (jen s potvrzenými brankáři)", lambda c: c["p"] >= 0.64 and not c["b2b_ja"] and not c["zaloha_ja"]),
    "trh64": ("pro srovnání: nejjistější favorit podle TRHU ≥ 64 %", lambda c: c["pk"] >= 0.64),
}

RODINY = {
    "F1 jen práh šance (10 pravidel)": lambda r: r[1] == -1 and r[2:] == ("-", "-", "-", "-"),
    "F2 práh + bez 2. dne po sobě (20)": lambda r: r[1] == -1 and r[2] == "-" and r[4:] == ("-", "-"),
    "F3 práh + shoda + 2. den (80)": lambda r: r[1] == -1 and r[4:] == ("-", "-"),
    "F4 práh × výhoda (60)": lambda r: r[2:] == ("-", "-", "-", "-"),
    "F5 všechny kombinace (1 920)": lambda r: True,
}


def tipy_pravidla(cand, f, klic="p"):
    dny = defaultdict(list)
    for c in cand: dny[c["den"]].append(c)
    out = []
    for den, cc in sorted(dny.items()):
        ok = [c for c in cc if f(c)]
        if ok:
            out.append(bet(max(ok, key=lambda c: c[klic])))
    return out


def tab_sezony(bb):
    ps = po_sezonach(bb)
    return {"celkem": souhrn(bb), "od2021": souhrn([b for b in bb if b["sezona"] >= 2021]),
            "sezony": {sezona_label(y): souhrn(ps[y]) for y in SEZONY if ps[y]}}


def main():
    d = sys.argv[1]
    dst = Path(sys.argv[2] if len(sys.argv) > 2 else "analyza70.json")
    rows, odds = nacti(d)
    mod = [c for c in rows[0] if c not in ("game_id", "season", "date", "start", "away", "home", "away_score", "home_score",
                                          "home_win", "period", "gk_home", "gk_away", "mu_home", "mu_away")]
    rows = [r for r in rows if all(r[m] != "" for m in mod)]      # stejně jako backtest a tip_dne_zpetne
    zz = priprav(rows, odds)
    sbr, esp = nacti_sbr(d), nacti_espn(d, SEZONY)
    trhy = {k: dict(e) for k, e in esp.items()}
    for k, s in sbr.items():
        t = trhy.setdefault(k, {})
        for kk in ("pl", "tot", "pl_book", "tot_book", "tot_open"):
            if kk in s: t[kk] = s[kk]
    for z in zz:
        k = (z["den"], z["home"], z["away"])
        s, e = sbr.get(k, {}), esp.get(k, {})
        z["open_ph"] = s.get("open_ph") if s.get("open_ph") is not None else e.get("open_ph")
    cand = [c for z in zz for c in strany(z)]
    out = {"verze": "analyza70-v1.0", "model": MODEL, "zapasu": len(rows), "sKurzem": len(zz),
           "sOtevKurzem": sum(z["open_ph"] is not None for z in zz)}
    out["pravidla"] = {k: {"popis": p, **tab_sezony(tipy_pravidla(cand, f, "pk" if k == "trh64" else "p"))} for k, (p, f) in PRAVIDLA.items()}
    out["faktory"] = faktory(cand)
    out["kalibrace"] = kalibrace(cand)
    res = mrizka(cand)
    out["walkForward"] = {}
    for n, f in RODINY.items():
        wf = walk_forward({r: v for r, v in res.items() if f(r)}, 0.70, 60)
        tn = sum(r["tipu"] for r in wf)
        out["walkForward"][n] = {"sezony": wf, "tipu": tn, "trefa": round(sum(r["tipu"] * r["trefa"] for r in wf) / tn, 1),
                                 "zisk": sum(r["zisk"] for r in wf)}
    rob = robustni(res)
    rob.sort(key=lambda r: (r["sezon70"], r["sezonPlus"], r["zisk"]), reverse=True)
    out["robustni"] = [{k: v for k, v in r.items() if k != "r"} for r in rob[:15]]
    out["mrizkaPravidel"] = len(res)
    # úkol B
    pl, gg = handicap(zz, trhy), goly(zz, trhy)
    PLs = lambda r: [(r["p_h"], r["dh"], r["won_h"]), (1 - r["p_h"], r["da"], not r["won_h"])]
    def Gs(r):
        v = None if r["celk"] == r["L"] else r["celk"] > r["L"]
        return [(r["po"], r["do"], v), (1 - r["po"], r["du"], None if v is None else not v)]
    def ll(ps, ys): return sum(-math.log(min(max(p if y else 1 - p, 1e-6), 1)) for p, y in zip(ps, ys)) / len(ps)
    out["handicap"] = {"zapasu": len(pl),
                       "logloss": {sezona_label(y): {"model": round(ll([r["p_h"] for r in s], [r["won_h"] for r in s]), 4),
                                                     "trh": round(ll([r["pk_h"] for r in s], [r["won_h"] for r in s]), 4)}
                                   for y in SEZONY if (s := [r for r in pl if r["sezona"] == y])},
                       "sazky": {f"EV ≥ {int(t*100)} %": tab_sezony(sazky_ev(pl, t, PLs)) for t in (0.03, 0.05, 0.08)}}
    half = [r for r in gg if r["L"] % 1]
    out["goly"] = {"zapasu": len(gg),
                   "logloss": {sezona_label(y): {"model": round(ll([r["po"] for r in s], [r["celk"] > r["L"] for r in s]), 4),
                                                 "trh": round(ll([r["pk_o"] for r in s], [r["celk"] > r["L"] for r in s]), 4)}
                               for y in SEZONY if (s := [r for r in half if r["sezona"] == y])},
                   "sazky": {f"EV ≥ {int(t*100)} %": tab_sezony(sazky_ev(gg, t, Gs)) for t in (0.03, 0.05, 0.08)}}
    dst.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    print(json.dumps({k: out[k] for k in ("zapasu", "sKurzem", "sOtevKurzem")}, ensure_ascii=False))
    for k, v in out["pravidla"].items():
        print(k, v["celkem"], v["od2021"])
    for n, v in out["walkForward"].items():
        print(n, v["tipu"], v["trefa"], v["zisk"])


if __name__ == "__main__":
    main()
