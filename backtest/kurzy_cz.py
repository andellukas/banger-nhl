"""kurzy-cz-v1.0 (24. 12. 2026, pořadník 0e): sběr kurzů NHL z OddsPapi – Betano CZ (česká licence) a Pinnacle
(férová cena). Zatím jen sbírá surová data do data/shadow/kurzy_cz/, výpočty a web je zatím nepoužívají.

Free tarif = 250 dotazů za měsíc (každé volání se počítá, i chybné). Proto:
- kurzy celé NHL jedním dotazem na sázkovku (odds-by-tournaments, tournamentId 234),
- nejvýš každých 8 hodin (≈ 3× denně × 2 sázkovky ≈ 180 dotazů/měsíc),
- jména týmů (participants) jednou za 14 dní, ověření klíče přes /v4/account (to se nepočítá),
- strop 230 dotazů v kalendářním měsíci podle vlastního počítadla.
Bez klíče (ODDSPAPI_KEY) se nic nedělá.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone

VERZE = "kurzy-cz-v1.2"   # v1.1: i názvy trhů (markets); v1.2: malý souhrn posledni.json (vítěz, 1X2, góly) napárovaný na NHL zkratky, surová data jen 3 dny
HOST = "https://api.oddspapi.io/v4"
NHL = 234
HOKEJ = 15
SAZKOVKY = ["betano.cz", "pinnacle"]
INTERVAL_H = 8
STROP = 230
ADR = os.path.join("data", "shadow", "kurzy_cz")


def _get(cesta, params, klic, stav, platit=True):
    p = dict(params, apiKey=klic)
    url = f"{HOST}/{cesta}?{urllib.parse.urlencode(p)}"
    req = urllib.request.Request(url, headers={"User-Agent": "BANGER/kurzy-cz", "Accept": "application/json"})
    if platit:
        m = datetime.now(timezone.utc).strftime("%Y-%m")
        stav.setdefault("dotazy", {})
        stav["dotazy"][m] = stav["dotazy"].get(m, 0) + 1
    time.sleep(0.7)   # dokumentace: aspoň 0,5 s mezi voláními
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        try: telo = e.read().decode("utf-8")[:300]
        except Exception: telo = ""
        return e.code, {"chyba": telo}
    except Exception as e:   # síť
        return 0, {"chyba": str(e)[:300]}


ZKR = {"TB": "TBL", "NJ": "NJD", "LA": "LAK", "SJ": "SJS", "WAS": "WSH", "MON": "MTL", "CLB": "CBJ", "NAS": "NSH", "UTAH": "UTA", "VEG": "VGK"}
TRH_VITEZ, TRH_RD = "151", "153"            # vítěz vč. prodloužení a nájezdů / výsledek po 60 minutách (1 X 2)
TRH_GOLY = "Total (incl. overtime and penalties)"   # góly vč. prodloužení, hlavní čára (mainLine)


def _cena(trh, oid):
    for pl in ((trh or {}).get("outcomes", {}).get(oid, {}).get("players") or {}).values():
        if pl.get("active", True) and pl.get("price"):
            return round(float(pl["price"]), 3)
    return None


def souhrn_kurzu(adr=ADR):
    """Z posledních surových souborů udělá posledni.json: {"YYYY-MM-DD HOME AWAY": {sazkovka: {vitez, rd, goly}}}.
    Klíč = den startu v UTC + zkratky NHL. Nic se nestahuje, jen čte, co už je na disku."""
    try: trhy = {str(t["marketId"]): t for t in json.load(open(os.path.join(adr, "trhy.json"), encoding="utf-8"))}
    except Exception: trhy = {}
    goly_ids = {k for k, t in trhy.items() if t.get("marketName") == TRH_GOLY}
    out, kdy = {}, {}
    for f in sorted(os.listdir(adr)):
        if not (f[:4].isdigit() and f.endswith(".json") and "_" in f): continue
        s = f.split("_", 1)[1][:-5]
        try: data = json.load(open(os.path.join(adr, f), encoding="utf-8"))
        except Exception: continue
        for z in data if isinstance(data, list) else []:
            bo = (z.get("bookmakerOdds") or {}).get(s) or {}
            ms = bo.get("markets") or {}
            if not ms: continue
            h = ZKR.get(z.get("participant1Abbr"), z.get("participant1Abbr"))
            a = ZKR.get(z.get("participant2Abbr"), z.get("participant2Abbr"))
            klic = f'{(z.get("startTime") or "")[:10]} {h} {a}'
            r = {"start": z.get("startTime"), "kdy": f[:16]}
            v = ms.get(TRH_VITEZ)
            if v: r["vitez"] = {"home": _cena(v, "151"), "away": _cena(v, "152")}
            d = ms.get(TRH_RD)
            if d: r["rd"] = {"home": _cena(d, "153"), "x": _cena(d, "154"), "away": _cena(d, "155")}
            for mid in goly_ids & set(ms):
                t = trhy[mid]; o = [str(x["outcomeId"]) for x in t.get("outcomes", [])]
                hlavni = any(pl.get("mainLine") for oc in ms[mid].get("outcomes", {}).values() for pl in (oc.get("players") or {}).values())
                if hlavni and len(o) == 2:
                    r["goly"] = {"hranice": t.get("handicap"), "over": _cena(ms[mid], o[0]), "under": _cena(ms[mid], o[1])}
            if bo.get("fixturePath"): r["odkaz"] = bo["fixturePath"]
            out.setdefault(klic, {})[s] = r   # novější soubor přepíše starší (soubory jdou podle času)
            kdy[s] = f[:16]
    json.dump({"verze": VERZE, "kdy": kdy, "zapasy": out}, open(os.path.join(adr, "posledni.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    return out


def main():
    klic = os.environ.get("ODDSPAPI_KEY", "").strip()
    if not klic:
        print("kurzy-cz: bez klíče ODDSPAPI_KEY, přeskočeno"); return 0
    os.makedirs(ADR, exist_ok=True)
    sp = os.path.join(ADR, "stav.json")
    try: stav = json.load(open(sp, encoding="utf-8"))
    except Exception: stav = {}
    ted = time.time()
    mes = datetime.now(timezone.utc).strftime("%Y-%m")
    if ted - stav.get("posledni", 0) < INTERVAL_H * 3600:
        print("kurzy-cz: posledně před méně než", INTERVAL_H, "h, přeskočeno"); return 0
    if stav.get("dotazy", {}).get(mes, 0) + len(SAZKOVKY) > STROP:
        print("kurzy-cz: měsíční strop dotazů, přeskočeno"); return 0
    k, a = _get("account", {}, klic, stav, platit=False)
    stav["ucet"] = {"http": k, "ok": k == 200, "kdy": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    if k != 200:
        stav["chyba"] = a.get("chyba") if isinstance(a, dict) else str(a)[:300]
        json.dump(stav, open(sp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print("kurzy-cz: klíč neprošel, HTTP", k); return 0
    pp = os.path.join(ADR, "tymy.json")
    if not os.path.exists(pp) or ted - stav.get("tymy_kdy", 0) > 14 * 86400:   # čas v stav.json (git mění mtime souborů)
        k, t = _get("participants", {"sportId": HOKEJ}, klic, stav)
        if k == 200 and isinstance(t, dict):
            json.dump(t, open(pp, "w", encoding="utf-8"), ensure_ascii=False); stav["tymy_kdy"] = ted
    mp = os.path.join(ADR, "trhy.json")   # kurzy-cz-v1.1: názvy trhů (vítěz, góly, střelci) – jednou za 30 dní
    if not os.path.exists(mp) or ted - stav.get("trhy_kdy", 0) > 30 * 86400:
        k, t = _get("markets", {"sportId": HOKEJ}, klic, stav)
        if k == 200:
            json.dump(t, open(mp, "w", encoding="utf-8"), ensure_ascii=False); stav["trhy_kdy"] = ted
    den = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H%MZ")
    souhrn = {}
    for s in SAZKOVKY:
        k, o = _get("odds-by-tournaments", {"tournamentIds": NHL, "bookmaker": s, "verbosity": 3}, klic, stav)
        souhrn[s] = k
        if k == 200:
            json.dump(o, open(os.path.join(ADR, f"{den}_{s}.json"), "w", encoding="utf-8"), ensure_ascii=False)
        else:
            stav.setdefault("chyby", []).append({"kdy": den, "sazkovka": s, "http": k, "text": (o or {}).get("chyba", "")[:200]})
            stav["chyby"] = stav["chyby"][-20:]
    stav.update({"posledni": ted, "verze": VERZE, "naposledy": souhrn, "kdy": den})
    json.dump(stav, open(sp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    try:
        n = len(souhrn_kurzu()); print("kurzy-cz: souhrn posledni.json,", n, "zápasů")
    except Exception as e:
        print("kurzy-cz: souhrn se nepovedl:", e)
    # úklid: surová data jen 3 dny (1,7 MB na běh by nafukovalo větev), malý souhrn zůstává
    hranice = datetime.fromtimestamp(ted - 3 * 86400, timezone.utc).strftime("%Y-%m-%d")
    for f in os.listdir(ADR):
        if f[:4].isdigit() and f.endswith(".json") and f[:10] < hranice:
            os.remove(os.path.join(ADR, f))
    print("kurzy-cz:", souhrn, "dotazů tento měsíc:", stav["dotazy"].get(mes))
    return 0


if __name__ == "__main__":
    sys.exit(main())
