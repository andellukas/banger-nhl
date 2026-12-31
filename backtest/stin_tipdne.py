"""stin-tipdne-v1.0 (31. 12. 2026, krok (d) z pořadníku, podle docs/analyza/tip_dne_70.md kap. 7):
STÍNOVÝ Tip dne podle doporučených pravidel – tiše, jen zápis do data/shadow/tip_dne_stin/.
Web, aplikace ani živý Tip dne se tím NEMĚNÍ, nikde se to uživatelům neukazuje.

Pravidla (model CORE 4.3 SE v2.5 = probs["core43se_v2_5_sestavy"], tip = strana se šancí > 50 %):
  R2 – ze zápasů hracího dne ten s nejvyšší šancí modelu, jen když šance ≥ 64 % a tipovaný tým nehraje
       2. den po sobě (předchozí zápas < 30 h před začátkem); jinak „den bez Tipu dne“.
  R3 – R2 + favorita vidí stejně Elo (FiveThirtyEight), model gólů (goals_v1) i sázkovka (pHome bez marže).
  T0 – pro srovnání dnešní pravidlo: výhoda (šance − sázkovka) ≥ 5 b., z toho nejvyšší šance (jako v analýze).
Varianty výběru (každé pravidlo):
  zaver   – hlavní: každý zápas podle posledního stínového záznamu před začátkem (= po potvrzení brankářů,
            závěrečný kurz) – stejně jako zpětná analýza;
  brankar – jako zaver, ale když u tipovaného týmu chytá náhradník (ne „jednička“ = nejčastější startér
            sezóny, aspoň 5 startů), vezme se další zápas; zapíše se, co se vyměnilo;
  rano    – výběr v čase tipu (10:00 v New Yorku = 16:00 u nás) z toho, co stínový běh znal v tu chvíli.
Pojistky k záznamu (jen se zapisují, výběr nemění):
  kurz v čase tipu i poslední před zápasem (ESPN/DraftKings ze stínového záznamu, Betano CZ a Pinnacle z OddsPapi);
  pohyb kurzu proti nám ≥ 2 b. (férová šance naší strany klesla o ≥ 0,02) = příznak „zruseno“.
Vyhodnocení (po zápase z results.jsonl): trefa, zisk při 100 Kč za závěrečný kurz, za kurz v čase tipu,
  za Betano CZ (poslední před zápasem i v čase tipu). Průběžný souhrn od startu: souhrn.json.

Soubory (data/shadow/tip_dne_stin/):
  RRRR-MM-DD.json  – hrací den: zápasy (zmrazené po začátku), výběry pravidel, výsledky; "uzavreno" = už se nemění
  souhrn.json      – průběžný souhrn od START po pravidlech a variantách + dnešní výběry vedle sebe
  prubeh.jsonl     – kdy se během dne změnil výběr (jen přidávání)
  podklady.json    – Elo, starty brankářů a časy zápasů týmů (zapisuje plný stínový běh, zapis_podklady)
  kurzy/RRRR-MM-DD.json – denní archiv OddsPapi (den zápasu v New Yorku): pro každý zápas a sázkovku
                     nejstarší snímek, první snímek dne, poslední před zápasem (vítěz, 1X2, handicap,
                     celkové góly, góly domácích/hostů – všechny čáry, vč. prodloužení) + kurzy na vítěze ze všech snímků
  kurzy/zpracovano.json – které surové soubory už jsou v archivu
Spuštění: python -m backtest.stin_tipdne (krok ve shadow.yml, chyba nesmí zastavit tipy).
"""
from __future__ import annotations

import json
import math
import os
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

VERZE = "stin-tipdne-v1.0"
ROOT = Path(__file__).resolve().parent.parent
SHADOW = ROOT / "data" / "shadow"
OUT = SHADOW / "tip_dne_stin"
KURZY_RAW = SHADOW / "kurzy_cz"
ET = ZoneInfo("America/New_York")

START = "2026-12-31"            # první hrací den stínového běhu
MODEL = "core43se_v2_5_sestavy"
GOLY = "goals_v1"
PRAH = 0.64
B2B_H = 30.0
POHYB = 0.02                    # pohyb férové šance proti nám ≥ 2 b. = „zrušeno“
VYHODA_T0 = 0.05
SAZKA = 100
TIP_HODINA_ET = 10              # čas tipu 10:00 v New Yorku
CIL_TIPU = 80                   # rozhodnout až po ≥ 80 tipech (analýza kap. 7)
PRAVIDLA = {
    "R2": "nejvyšší šance modelu dne ≥ 64 %, tipovaný tým nehraje 2. den po sobě",
    "R3": "R2 + stejného favorita vidí Elo, model gólů i sázkovka",
    "T0": "srovnání: dnešní pravidlo (výhoda ≥ 5 b., z toho nejvyšší šance)",
}
VARIANTY = {
    "zaver": "hlavní – podle posledního záznamu před zápasem (po potvrzení brankářů, závěrečný kurz)",
    "brankar": "jako zaver, ale při náhradním brankáři tipovaného týmu další zápas",
    "rano": "výběr v čase tipu (10:00 New York) z toho, co jsme znali",
}
KNIHY = ("betano.cz", "pinnacle")


# ---------------------------------------------------------------- pomocné
def _dt(s):
    if not s:
        return None
    s = str(s).replace("Z", "+00:00")
    try:
        d = datetime.fromisoformat(s)
    except ValueError:
        return None
    return d if d.tzinfo else d.replace(tzinfo=timezone.utc)


def _kdy_souboru(f):
    """'2026-12-31T1803Z_betano.cz.json' → datetime UTC."""
    try:
        return datetime.strptime(f[:15], "%Y-%m-%dT%H%M").replace(tzinfo=timezone.utc)
    except ValueError:
        return None


def _iso(d):
    return d.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ") if d else None


def _read_jsonl(p):
    if not p.exists():
        return []
    out = []
    for x in p.read_text(encoding="utf-8").splitlines():
        if x.strip():
            try:
                out.append(json.loads(x))
            except ValueError:
                pass
    return out


def _load(p, default=None):
    try:
        return json.loads(Path(p).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return default


def _save(p, obj, indent=1):
    p = Path(p)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(p.suffix + ".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, indent=indent), encoding="utf-8")
    os.replace(tmp, p)


def _save_zmena(p, obj, indent=1):
    """Zapíše jen při změně obsahu (bez času aktualizace) – ať se větev shadow-data zbytečně nenafukuje."""
    old = _load(p, None)
    if isinstance(old, dict):
        a = {k: v for k, v in old.items() if k != "aktualizace"}
        b = {k: v for k, v in obj.items() if k != "aktualizace"}
        if json.dumps(a, sort_keys=True) == json.dumps(b, sort_keys=True, default=str):
            return False
    _save(p, obj, indent)
    return True


def _r(x, n=4):
    return None if x is None else round(x, n)


# ---------------------------------------------------------------- podklady (plný stínový běh)
def zapis_podklady(games, xg_games, now):
    """Elo (FiveThirtyEight, backtest.models.Elo538) přes celou historii + u každého týmu rating PŘED posledními
    zápasy (aby šlo i zpětně spočítat Elo před zápasem bez úniku výsledku), časy a startující brankáři letošních zápasů."""
    from .history import season_code
    from .models import Elo538
    from core43se import engine as E
    elo = Elo538()
    pred = {}
    for g in games:
        elo._season(g)
        for t in (g["home"], g["away"]):
            pred.setdefault(t, []).append([g["start"], round(elo.rating(t), 2)])
            pred[t] = pred[t][-8:]
        elo.update(g)
    y0 = E.season_start_year(now.astimezone(ET))
    code = season_code(y0)
    zap = {}
    for g in games:
        if g["season"] != code:
            continue
        st = ((xg_games or {}).get(g["id"]) or {}).get("starters") or {}
        for side, t in (("home", g["home"]), ("away", g["away"])):
            zap.setdefault(t, []).append([g["start"], g["id"], st.get(side)])
    tymy = {t: {"elo": round(elo.r.get(t, elo.MEAN), 2), "eloPred": pred.get(t, []), "zapasy": zap.get(t, [])}
            for t in sorted(set(pred) | set(zap))}
    _save_zmena(OUT / "podklady.json", {"verze": VERZE, "aktualizace": _iso(now), "sezona": code,
                                  "pozn": "eloPred = [začátek zápasu, Elo před ním]; zapasy = [začátek, gameId, startující brankář] letošní sezóny",
                                  "tymy": tymy}, indent=0)
    return len(tymy)


def elo_pred(pod, tym, kick):
    """Elo týmu před zápasem se začátkem kick (z prvního uloženého zápasu se začátkem ≥ kick, jinak aktuální)."""
    t = (pod or {}).get("tymy", {}).get(tym)
    if not t:
        return None
    for s, r in t.get("eloPred") or []:
        d = _dt(s)
        if d and d >= kick:
            return r
    return t.get("elo")


def elo_p_home(pod, home, away, kick):
    rh, ra = elo_pred(pod, home, kick), elo_pred(pod, away, kick)
    if rh is None or ra is None:
        return None
    return 1.0 / (10 ** (-(rh + 50.0 - ra) / 400.0) + 1.0)


def jednicka(pod, tym, kick):
    """Nejčastější startující brankář týmu v sezóně před zápasem (aspoň 5 startů), jinak None."""
    t = (pod or {}).get("tymy", {}).get(tym)
    if not t:
        return None
    c = {}
    for s, _gid, gk in t.get("zapasy") or []:
        d = _dt(s)
        if gk and d and d < kick:
            c[gk] = c.get(gk, 0) + 1
    if sum(c.values()) < 5:
        return None
    return max(c, key=c.get)


def predchozi_start(pod, tym, kick, plan):
    """Začátek posledního zápasu týmu před kick – z podkladů i ze stínových rozpisů (plan = {tým: [začátky]})."""
    best = None
    t = (pod or {}).get("tymy", {}).get(tym) or {}
    for s, _gid, _gk in t.get("zapasy") or []:
        d = _dt(s)
        if d and d < kick and (best is None or d > best):
            best = d
    for d in plan.get(tym, []):
        if d < kick and (best is None or d > best):
            best = d
    return best


# ---------------------------------------------------------------- archiv kurzů OddsPapi
ZKR = {"TB": "TBL", "NJ": "NJD", "LA": "LAK", "SJ": "SJS", "WAS": "WSH", "MON": "MTL", "CLB": "CBJ", "NAS": "NSH", "UTAH": "UTA", "VEG": "VGK"}


def _cena(m, oid):
    for pl in ((m or {}).get("outcomes", {}).get(str(oid), {}).get("players") or {}).values():
        if pl.get("active", True) and pl.get("price"):
            return round(float(pl["price"]), 3)
    return None


def _hlavni(m):
    return any(pl.get("mainLine") for oc in (m or {}).get("outcomes", {}).values() for pl in (oc.get("players") or {}).values())


def trhy_snimku(ms, trhy):
    """Trhy jednoho zápasu v jednom snímku: vitez [dom, host], rd [1, X, 2], handicap {čára domácích: [dom, host]},
    goly / goly_domaci / goly_hoste {čára: [over, under]}; hlavni = hlavní čáry. Vše vč. prodloužení a nájezdů (period result),
    jen rd je po 60 minutách."""
    out = {}
    v = ms.get("151")
    if v:
        out["vitez"] = [_cena(v, 151), _cena(v, 152)]
    d = ms.get("153")
    if d:
        out["rd"] = [_cena(d, 153), _cena(d, 154), _cena(d, 155)]
    hl = {}
    for mid, m in ms.items():
        t = trhy.get(str(mid))
        if not t or t.get("period") != "result" or t.get("playerProp"):
            continue
        typ = t.get("marketType")
        klic = {"spreads": "handicap", "totals": "goly", "teamtotals-team1": "goly_domaci", "teamtotals-team2": "goly_hoste"}.get(typ)
        if not klic:
            continue
        oc = [str(x["outcomeId"]) for x in t.get("outcomes", [])]
        if len(oc) != 2:
            continue
        a, b = _cena(m, oc[0]), _cena(m, oc[1])
        if not (a and b):
            continue
        cara = str(t.get("handicap"))
        out.setdefault(klic, {})[cara] = [a, b]
        if _hlavni(m):
            hl[klic] = cara
    if hl:
        out["hlavni"] = hl
    return out


def archivuj_kurzy(adr_raw=KURZY_RAW, out=OUT / "kurzy"):
    """Převod surových snímků OddsPapi (drží se jen 3 dny) do denního archivu. Každý surový soubor se zpracuje jednou."""
    if not adr_raw.exists():
        return 0
    trhy = {str(t["marketId"]): t for t in (_load(adr_raw / "trhy.json", []) or [])}
    stav_p = out / "zpracovano.json"
    stav = _load(stav_p, {}) or {}
    hotove = set(stav.get("soubory", []))
    nove = sorted(f for f in os.listdir(adr_raw) if f[:4].isdigit() and f.endswith(".json") and "_" in f and f not in hotove)
    dny = {}
    n = 0
    for f in nove:
        kdy = _kdy_souboru(f)
        kniha = f.split("_", 1)[1][:-5]
        if kdy is None or kniha not in KNIHY:
            hotove.add(f)
            continue
        data = _load(adr_raw / f, None)
        if not isinstance(data, list):
            hotove.add(f)
            continue
        for z in data:
            bo = (z.get("bookmakerOdds") or {}).get(kniha) or {}
            ms = bo.get("markets") or {}
            start = _dt(z.get("startTime"))
            if not ms or start is None or kdy >= start:
                continue                                    # jen kurzy před zápasem
            h = ZKR.get(z.get("participant1Abbr"), z.get("participant1Abbr"))
            a = ZKR.get(z.get("participant2Abbr"), z.get("participant2Abbr"))
            den = start.astimezone(ET).date().isoformat()
            if den not in dny:
                dny[den] = _load(out / f"{den}.json", None) or {"verze": VERZE, "den": den, "zapasy": {}}
            zz = dny[den]["zapasy"].setdefault(f"{h}-{a}", {"start": _iso(start), "home": h, "away": a})
            k = zz.setdefault(kniha, {})
            sn = {"kdy": _iso(kdy), **trhy_snimku(ms, trhy)}
            if not k.get("nejstarsi") or k["nejstarsi"]["kdy"] > sn["kdy"]:
                k["nejstarsi"] = sn
            if kdy.astimezone(ET).date().isoformat() == den and (not k.get("prvniDne") or k["prvniDne"]["kdy"] > sn["kdy"]):
                k["prvniDne"] = sn
            if not k.get("posledni") or k["posledni"]["kdy"] < sn["kdy"]:
                k["posledni"] = sn
            if sn.get("vitez"):
                vs = {x[0]: x for x in k.get("vitezSnimky", [])}
                vs[sn["kdy"]] = [sn["kdy"]] + sn["vitez"]
                k["vitezSnimky"] = [vs[x] for x in sorted(vs)]
            n += 1
        hotove.add(f)
    for den, obj in dny.items():
        obj["aktualizace"] = _iso(datetime.now(timezone.utc))
        obj["pozn"] = ("den = den zápasu v New Yorku; klíč DOMÁCÍ-HOSTÉ; nejstarsi / prvniDne / posledni = snímek (čas UTC); "
                       "vitez [domácí, hosté] vč. prodl.; rd [1, X, 2] po 60 min; handicap {čára domácích: [domácí, hosté]}; "
                       "goly, goly_domaci, goly_hoste {čára: [over, under]} vč. prodl.; hlavni = hlavní čáry; vitezSnimky = [čas, domácí, hosté]")
        _save_zmena(out / f"{den}.json", obj, indent=0)
    if nove:
        _save(stav_p, {"verze": VERZE, "soubory": sorted(hotove)[-400:]}, indent=0)
    return n


def kurz_knihy(archiv_den, home, away, kniha, doma, do_casu):
    """Desetinný kurz naší strany u sázkovky z posledního snímku ≤ do_casu (+ férová šance bez marže)."""
    z = ((archiv_den or {}).get("zapasy") or {}).get(f"{home}-{away}") or {}
    best = None
    for s in (z.get(kniha) or {}).get("vitezSnimky") or []:
        d = _dt(s[0])
        if d and d <= do_casu and s[1] and s[2]:
            best = s
    if not best:
        return None
    dh, da = float(best[1]), float(best[2])
    ph = (1 / dh) / (1 / dh + 1 / da)
    return {"kdy": best[0], "kurz": dh if doma else da, "ferova": round(ph if doma else 1 - ph, 4)}


# ---------------------------------------------------------------- kandidáti a výběr
def kandidat(rec, kick, pod, plan, strana=None):
    """Jeden zápas z jednoho stínového záznamu → údaje pro výběr. strana = vynutit stranu (True = domácí)."""
    p = (rec.get("probs") or {}).get(MODEL)
    if p is None:
        return None
    doma = (p >= 0.5) if strana is None else strana
    tym, souper = (rec["home"], rec["away"]) if doma else (rec["away"], rec["home"])
    mk = rec.get("market") or {}
    pk = None if mk.get("pHome") is None else (mk["pHome"] if doma else 1 - mk["pHome"])
    dec = mk.get("decHome" if doma else "decAway")
    pg = (rec.get("probs") or {}).get(GOLY)
    pe = elo_p_home(pod, rec["home"], rec["away"], kick)
    gk = (rec.get("goalies") or {}).get(tym) or [None, None]
    j = jednicka(pod, tym, kick)
    prev_ja, prev_on = predchozi_start(pod, tym, kick, plan), predchozi_start(pod, souper, kick, plan)
    ps = p if doma else 1 - p
    elo_s = None if pe is None else (pe if doma else 1 - pe)
    gol_s = None if pg is None else (pg if doma else 1 - pg)
    return {
        "gameId": rec["gameId"], "start": rec["start"], "zapas": f"{rec['home']}-{rec['away']}", "tym": tym, "souper": souper,
        "doma": doma, "sance": _r(ps), "trh": _r(pk), "kurz": dec, "vyhoda": _r(None if pk is None else ps - pk),
        "elo": _r(elo_s), "golyModel": _r(gol_s),
        "shoda3": bool(elo_s is not None and gol_s is not None and pk is not None and elo_s >= 0.5 and gol_s >= 0.5 and pk >= 0.5),
        "b2b": bool(prev_ja and (kick - prev_ja).total_seconds() / 3600 < B2B_H),
        "b2bSouper": bool(prev_on and (kick - prev_on).total_seconds() / 3600 < B2B_H),
        "brankar": gk[0], "brankarStav": gk[1] if len(gk) > 1 else None, "jednicka": j,
        "nahradnik": bool(j and gk[0] and int(gk[0]) != int(j)),
        "zaznam": rec.get("predictedAt"), "zdrojKurzu": mk.get("source"),
    }


def projde(k, pravidlo):
    if k is None or k["sance"] is None:
        return False
    if pravidlo == "T0":
        return k["vyhoda"] is not None and k["vyhoda"] >= VYHODA_T0
    ok = k["sance"] >= PRAH and not k["b2b"]
    return ok and (pravidlo != "R3" or k["shoda3"])


def vyber(kandidati, pravidlo, brankar=False):
    """Nejvyšší šance mezi zápasy, které projdou pravidlem. brankar=True: přeskočit náhradního brankáře tipovaného týmu."""
    ok = sorted((k for k in kandidati if projde(k, pravidlo)), key=lambda k: (-k["sance"], k["start"], k["gameId"]))
    preskoceno = []
    for k in ok:
        if brankar and k["nahradnik"]:
            preskoceno.append({"gameId": k["gameId"], "tym": k["tym"], "brankar": k["brankar"], "jednicka": k["jednicka"],
                               "zjisteno": k["zaznam"]})
            continue
        return k, preskoceno
    return None, preskoceno


# ---------------------------------------------------------------- hrací den
def _plan(dny_recs):
    plan = {}
    for recs in dny_recs:
        for r in recs:
            d = _dt(r.get("start"))
            if d:
                for t in (r.get("home"), r.get("away")):
                    if d not in plan.setdefault(t, []):
                        plan[t].append(d)
    return plan


def zpracuj_den(den, now, pod, vysledky):
    """Přepočet jednoho hracího dne (ET). Vrátí objekt dne (nebo None, když den nemá stínové záznamy)."""
    p_den = OUT / f"{den}.json"
    old = _load(p_den, None)
    if old and old.get("uzavreno"):
        return old
    recs = _read_jsonl(SHADOW / f"{den}.jsonl")
    if not recs:
        return old
    d0 = datetime.fromisoformat(den).date()
    vcera = _read_jsonl(SHADOW / f"{(d0 - timedelta(days=1)).isoformat()}.jsonl")
    plan = _plan([vcera, recs])
    t_tip = datetime(d0.year, d0.month, d0.day, TIP_HODINA_ET, 0, tzinfo=ET).astimezone(timezone.utc)
    archiv = _load(OUT / "kurzy" / f"{den}.json", None)
    zap_old = (old or {}).get("zapasy") or {}
    po_hrach = {}
    for r in recs:
        po_hrach.setdefault(r["gameId"], []).append(r)
    zapasy = {}
    for gid, rr in po_hrach.items():
        rr.sort(key=lambda r: r.get("predictedAt") or "")
        kick = _dt(rr[-1]["start"])
        if kick is None:
            continue
        stary = zap_old.get(str(gid))
        if stary and stary.get("zmrazeno") and (stary.get("zaver") or {}).get("elo") is not None:
            zapasy[str(gid)] = stary           # po začátku zápasu se už nic nepřepočítává
            continue
        pre = [r for r in rr if (_dt(r.get("predictedAt")) or kick) < kick]
        if not pre:
            continue
        fin = pre[-1]
        do_tipu = [r for r in pre if _dt(r["predictedAt"]) <= t_tip]
        rano = do_tipu[-1] if do_tipu else None
        kz = kandidat(fin, kick, pod, plan)
        if kz is None:
            continue
        g = {"start": fin["start"], "home": fin["home"], "away": fin["away"], "zmrazeno": now >= kick, "zaver": kz,
             "kurzyZaver": _kurzy(fin)}
        if rano is not None:                       # zápas, o kterém jsme v čase tipu ještě nevěděli, ráno nebyl
            g["rano"] = kandidat(rano, kick, pod, plan)
            g["kurzyTip"] = _kurzy(rano)
        zapasy[str(gid)] = g
    vyb = {}
    for pr in PRAVIDLA:
        vyb[pr] = {}
        for var in VARIANTY:
            if var == "rano":
                kand = [g["rano"] for g in zapasy.values() if g.get("rano")]
            else:
                kand = [g["zaver"] for g in zapasy.values()]
            k, presk = vyber(kand, pr, brankar=(var == "brankar"))
            vyb[pr][var] = tip_zaznam(k, presk, zapasy, var, t_tip, archiv, vysledky, now)
    vse_zacalo = bool(zapasy) and all(g["zmrazeno"] for g in zapasy.values())
    posledni = max((_dt(g["start"]) for g in zapasy.values()), default=None)
    tipy_hotove = all(((v.get("tip") or {}).get("trefa") is not None) or not v.get("tip") for pr in vyb.values() for v in pr.values())
    vse_hotovo = vse_zacalo and all(int(gid) in vysledky for gid in zapasy)
    # uzavřeno = všechny zápasy vyhodnocené (nebo 3 dny po posledním začátku – odložený zápas), pak se den už nemění
    uzavreno = bool(posledni) and vse_zacalo and (
        (vse_hotovo and tipy_hotove and now - posledni > timedelta(hours=8)) or now - posledni > timedelta(days=3))
    obj = {"verze": VERZE, "den": den, "casTipu": _iso(t_tip), "aktualizace": _iso(now),
           "stav": "uzavreno" if uzavreno else ("hraje_se" if vse_zacalo else "pred_zapasy"),
           "uzavreno": uzavreno, "vyber": vyb, "zapasy": zapasy}
    _save_zmena(p_den, obj)
    return obj


def _kurzy(rec):
    mk = rec.get("market") or {}
    return {"pHome": mk.get("pHome"), "decHome": mk.get("decHome"), "decAway": mk.get("decAway"), "zdroj": mk.get("source"),
            "kdy": rec.get("predictedAt")}


def _strana(kz, doma):
    """(férová šance trhu, kurz) pro stranu doma z uložených kurzů záznamu."""
    if not kz or kz.get("pHome") is None:
        return None, None
    return round(kz["pHome"] if doma else 1 - kz["pHome"], 4), kz.get("decHome" if doma else "decAway")


def tip_zaznam(k, presk, zapasy, var, t_tip, archiv, vysledky, now):
    if k is None:
        return {"tip": None, "preskoceno": presk} if presk else {"tip": None}
    g = zapasy[str(k["gameId"])]
    kick = _dt(k["start"])
    trh_tip, kurz_tip = _strana(g.get("kurzyTip"), k["doma"])
    trh_zav, kurz_zav = _strana(g.get("kurzyZaver"), k["doma"])
    t = {"gameId": k["gameId"], "zapas": k["zapas"], "tym": k["tym"], "souper": k["souper"], "doma": k["doma"], "start": k["start"],
         "sance": k["sance"], "shoda3": k["shoda3"], "elo": k["elo"], "golyModel": k["golyModel"], "b2b": k["b2b"],
         "brankar": k["brankar"], "brankarStav": k["brankarStav"], "jednicka": k["jednicka"], "nahradnik": k["nahradnik"],
         "kurzTip": kurz_tip, "trhTip": trh_tip, "kurzZaver": kurz_zav, "trhZaver": trh_zav}
    if var == "rano":                                     # u ranního výběru i to, co o týmu víme těsně před zápasem
        kz = g["zaver"]
        t["vecer"] = {"sance": kz["sance"] if kz["doma"] == k["doma"] else _r(1 - kz["sance"]),
                      "brankar": (g["zaver"]["brankar"] if kz["tym"] == k["tym"] else None)}
    if trh_tip is not None and trh_zav is not None:
        t["pohyb"] = round(trh_zav - trh_tip, 4)
        t["zruseno"] = t["pohyb"] <= -POHYB + 1e-9
    else:
        t["pohyb"], t["zruseno"] = None, False
    for kn, nazev in (("betano.cz", "betano"), ("pinnacle", "pinnacle")):
        t[f"{nazev}Tip"] = kurz_knihy(archiv, *k["zapas"].split("-"), kn, k["doma"], t_tip)
        t[f"{nazev}Zaver"] = kurz_knihy(archiv, *k["zapas"].split("-"), kn, k["doma"], kick - timedelta(seconds=1))
    out = {"tip": t}
    if presk:
        out["preskoceno"] = presk
        t["stihnutelne"] = all((_dt(p["zjisteno"]) or kick) < kick for p in presk)
    v = vysledky.get(int(k["gameId"]))
    if v is not None:
        won = bool(v["homeWin"]) == bool(k["doma"])
        t["skore"] = f"{v['homeScore']}:{v['awayScore']}"
        t["trefa"] = won
        for pole, kurz in (("zisk", t["kurzZaver"]), ("ziskKurzTip", t["kurzTip"]),
                           ("ziskBetano", (t["betanoZaver"] or {}).get("kurz")), ("ziskBetanoTip", (t["betanoTip"] or {}).get("kurz"))):
            t[pole] = None if not kurz else round(SAZKA * (kurz - 1) if won else -SAZKA, 1)
    return out


# ---------------------------------------------------------------- souhrn
def _prazdny():
    return {"dny": 0, "dnyBezTipu": 0, "tipu": 0, "trefy": 0, "zisk": 0.0, "ziskKurzTip": 0.0, "tipuKurzTip": 0,
            "ziskBetano": 0.0, "tipuBetano": 0, "ziskBetanoTip": 0.0, "tipuBetanoTip": 0, "kurzSoucet": 0.0, "tipuKurz": 0,
            "zruseno": {"tipu": 0, "trefy": 0, "zisk": 0.0}, "bezZrusenych": {"tipu": 0, "trefy": 0, "zisk": 0.0},
            "nahradnik": {"tipu": 0, "trefy": 0}}


def _dokonci(s):
    def pct(a, b):
        return None if not b else round(100 * a / b, 1)
    s["procento"] = pct(s["trefy"], s["tipu"])
    s["prumernyKurz"] = round(s.pop("kurzSoucet") / s["tipuKurz"], 3) if s["tipuKurz"] else None
    s.pop("tipuKurz", None)
    for k in ("zisk", "ziskKurzTip", "ziskBetano", "ziskBetanoTip"):
        s[k] = round(s[k])
    s["roi"] = None if not s["tipu"] else round(100 * s["zisk"] / (SAZKA * s["tipu"]), 1)
    for k in ("zruseno", "bezZrusenych"):
        s[k]["zisk"] = round(s[k]["zisk"])
        s[k]["procento"] = pct(s[k]["trefy"], s[k]["tipu"])
    s["nahradnik"]["procento"] = pct(s["nahradnik"]["trefy"], s["nahradnik"]["tipu"])
    return s


def souhrn(dny, now):
    tab = {pr: {var: _prazdny() for var in VARIANTY} for pr in PRAVIDLA}
    dnes = None
    for den in sorted(dny):
        d = dny[den]
        if not d:
            continue
        if d.get("stav") != "uzavreno":
            if dnes is None:
                dnes = d
            continue
        for pr in PRAVIDLA:
            for var in VARIANTY:
                s = tab[pr][var]
                t = ((d.get("vyber") or {}).get(pr) or {}).get(var, {}).get("tip")
                s["dny"] += 1
                if not t:
                    s["dnyBezTipu"] += 1
                    continue
                if t.get("trefa") is None:
                    continue
                s["tipu"] += 1
                s["trefy"] += int(t["trefa"])
                if t.get("zisk") is not None:
                    s["zisk"] += t["zisk"]
                    s["kurzSoucet"] += t["kurzZaver"]; s["tipuKurz"] += 1
                if t.get("ziskKurzTip") is not None:
                    s["ziskKurzTip"] += t["ziskKurzTip"]; s["tipuKurzTip"] += 1
                if t.get("ziskBetano") is not None:
                    s["ziskBetano"] += t["ziskBetano"]; s["tipuBetano"] += 1
                if t.get("ziskBetanoTip") is not None:
                    s["ziskBetanoTip"] += t["ziskBetanoTip"]; s["tipuBetanoTip"] += 1
                c = s["zruseno"] if t.get("zruseno") else s["bezZrusenych"]
                c["tipu"] += 1; c["trefy"] += int(t["trefa"]); c["zisk"] += t.get("zisk") or 0
                if t.get("nahradnik"):
                    s["nahradnik"]["tipu"] += 1; s["nahradnik"]["trefy"] += int(t["trefa"])
    tab = {pr: {var: _dokonci(s) for var, s in v.items()} for pr, v in tab.items()}
    hl = tab["R2"]["zaver"]["tipu"]
    out = {"verze": VERZE, "aktualizace": _iso(now), "start": START, "pravidla": PRAVIDLA, "varianty": VARIANTY,
           "jakCist": ("souhrn jen z uzavřených hracích dnů; zisk = Kč při 100 Kč na tip za závěrečný kurz (ESPN/DraftKings "
                       "ve stínovém záznamu), ziskBetano = za poslední kurz Betano CZ před zápasem (jen tipy, kde ho máme: tipuBetano), "
                       "ziskKurzTip / ziskBetanoTip = za kurz v čase tipu; zruseno = tipy, u kterých se kurz do zápasu pohnul "
                       "proti nám o ≥ 2 b. (jen záznam – kdybychom je zrušili, platilo by bezZrusenych)"),
           "rozhodnuti": {"cilTipu": CIL_TIPU, "tipuR2": hl, "chybi": max(0, CIL_TIPU - hl),
                          "pozn": "rozhodnout až po ≥ 80 tipech R2 (± 5 b. náhoda při 80 tipech)"},
           "souhrn": tab}
    if dnes:
        out["dnes"] = {"den": dnes["den"], "stav": dnes["stav"],
                       "vyber": {pr: {var: _kratce(((dnes.get("vyber") or {}).get(pr) or {}).get(var)) for var in VARIANTY}
                                 for pr in PRAVIDLA}}
    return out


def _kratce(v):
    t = (v or {}).get("tip")
    if not t:
        return "den bez Tipu dne"
    s = f"{t['tym']} ({t['zapas']}) {round(100 * t['sance'])} %"
    if t.get("kurzZaver"):
        s += f", kurz {t['kurzZaver']}"
    if (t.get("betanoZaver") or {}).get("kurz"):
        s += f", Betano {t['betanoZaver']['kurz']}"
    if t.get("brankarStav"):
        s += f", brankář {t['brankarStav']}"
    if t.get("zruseno"):
        s += ", ZRUŠENO (kurz proti nám)"
    if t.get("trefa") is not None:
        s += ", trefa" if t["trefa"] else ", vedle"
    return s


def _zapis_prubeh(dny, now):
    p = OUT / "prubeh.jsonl"
    posl = {}
    for r in _read_jsonl(p):
        posl[r["den"]] = r.get("podpis")
    nove = []
    for den, d in sorted(dny.items()):
        if not d or d.get("stav") == "uzavreno":
            continue
        vy = {pr: {var: (((d["vyber"].get(pr) or {}).get(var) or {}).get("tip") or {}).get("gameId") for var in VARIANTY}
              for pr in PRAVIDLA}
        podpis = json.dumps(vy, sort_keys=True)
        if posl.get(den) != podpis:
            nove.append({"kdy": _iso(now), "den": den, "podpis": podpis,
                         "vyber": {pr: {var: _kratce((d["vyber"].get(pr) or {}).get(var)) for var in VARIANTY} for pr in PRAVIDLA}})
    if nove:
        p.parent.mkdir(parents=True, exist_ok=True)
        with p.open("a", encoding="utf-8") as fh:
            for r in nove:
                fh.write(json.dumps(r, ensure_ascii=False, separators=(",", ":")) + "\n")
    return len(nove)


def beh(now=None):
    now = now or datetime.now(timezone.utc)
    OUT.mkdir(parents=True, exist_ok=True)
    try:
        n = archivuj_kurzy()
        print(f"stin-tipdne: archiv kurzů OddsPapi +{n} snímků zápasů")
    except Exception as err:   # noqa: BLE001 – archiv nesmí zastavit výběr
        print(f"stin-tipdne: archiv kurzů: {type(err).__name__}: {err}")
    pod = _load(OUT / "podklady.json", None)
    if not pod:
        print("stin-tipdne: podklady.json zatím chybí (zapíše je plný stínový běh) – Elo, jednička a b2b jen ze stínových rozpisů")
    vysledky = {}
    for r in _read_jsonl(SHADOW / "results.jsonl"):
        if r.get("homeWin") is not None:
            vysledky[int(r["gameId"])] = r
    dnes = now.astimezone(ET).date()
    dny = {}
    d = datetime.fromisoformat(START).date()
    while d <= dnes + timedelta(days=1):
        den = d.isoformat()
        dny[den] = zpracuj_den(den, now, pod, vysledky)
        d += timedelta(days=1)
    dny = {k: v for k, v in dny.items() if v}
    s = souhrn(dny, now)
    _save_zmena(OUT / "souhrn.json", s)
    zm = _zapis_prubeh(dny, now)
    r2 = s["souhrn"]["R2"]["zaver"]
    print(f"stin-tipdne: {len(dny)} dnů, R2 {r2['tipu']} tipů ({r2['procento']} %, {r2['zisk']:+} Kč), změn výběru {zm}")
    if s.get("dnes"):
        for pr in PRAVIDLA:
            print(f"  {s['dnes']['den']} {pr}: {s['dnes']['vyber'][pr]['zaver']}")
    return s


def main():
    try:
        beh()
    except Exception as err:   # noqa: BLE001 – stínový Tip dne nesmí shodit stínový běh
        import traceback
        traceback.print_exc()
        print(f"stin-tipdne: chyba {type(err).__name__}: {err}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
