"""zaloha-v1.0 – záložní zdroj dat, když NHL (api-web.nhle.com) neodpovídá nebo nás zablokuje.

Lukáš 26. 12. 2026: „záložní zdroj už tam měl dávno být“.

Jak to funguje:
- Pokaždé, když NHL odpoví, si uložíme rozpis zápasů (NHL id, čas, týmy, stav, skóre) a poslední tabulku.
- Když NHL selže (403, 429, 5xx, výpadek sítě), složí se stejná odpověď z uloženého rozpisu
  a z výsledků ESPN (site.api.espn.com). Model a web pak běží dál, jako by se nic nestalo.

Podporované adresy (jen ty, které model opravdu potřebuje):
  /v1/score/{den}, /v1/club-schedule-season/{tým}/now, /v1/standings/now
"""
import json
import re
import urllib.request
from datetime import datetime, timedelta, timezone
from pathlib import Path

VERZE = "zaloha-v2.0"   # v2.0 (27. 12.): záloha střel z ESPN místo MoneyPucku (MoneyPuck jen nekomerčně); v1.2: i sezónní rozpisy týmů z mezipaměti modelu
ROOT = Path(__file__).resolve().parent.parent
MISTA = [ROOT / "data" / "core43se", ROOT / "data" / "shadow"]   # live-data i shadow-data – obojí se ukládá do gitu
ROZPIS, TABULKA = "rozpis_nhl.json", "tabulka_nhl.json"
ESPN = "https://site.api.espn.com/apis/site/v2/sports/hockey/nhl/scoreboard?dates={}"
UA = {"User-Agent": "Mozilla/5.0 (BANGER NHL)"}
POUZITO = []   # sem se zapíše každé použití zálohy (výpis v logu, hlídač)


# ------------------------------------------------------------------ ukládání
def _cti(nazev):
    best, kdy = None, ""
    for m in MISTA:
        try:
            d = json.loads((m / nazev).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            continue
        if d.get("kdy", "") > kdy:
            best, kdy = d, d.get("kdy", "")
    return best


def _pis(nazev, data):
    """Zapíše jen při změně obsahu – jinak by každý běh dělal v gitu nový commit."""
    stare = _cti(nazev) or {}
    obsah = {k: v for k, v in data.items() if k not in ("kdy", "verze")}
    if obsah == {k: v for k, v in stare.items() if k not in ("kdy", "verze")}:
        return
    data = dict(obsah, kdy=datetime.now(timezone.utc).isoformat(timespec="seconds"), verze=VERZE)
    for m in MISTA:
        if m.exists():
            try:
                (m / nazev).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            except OSError:
                pass


def _zapas(g):
    """Ze zápasu NHL jen to, co model potřebuje."""
    return {"id": g["id"], "gameType": g.get("gameType"), "gameDate": g.get("gameDate"), "startTimeUTC": g.get("startTimeUTC"),
            "gameState": g.get("gameState"), "neutralSite": g.get("neutralSite"), "venue": g.get("venue"),
            "venueTimezone": g.get("venueTimezone"), "gameOutcome": g.get("gameOutcome"),
            "homeTeam": {"abbrev": g["homeTeam"]["abbrev"], "score": g["homeTeam"].get("score")},
            "awayTeam": {"abbrev": g["awayTeam"]["abbrev"], "score": g["awayTeam"].get("score")}}


def zapamatuj(url, data):
    """Volá se po každé úspěšné odpovědi NHL."""
    try:
        if "/standings/now" in url:
            _pis(TABULKA, {"standings": data.get("standings", [])})
            return
        hry = data.get("games") if isinstance(data, dict) else None
        if not hry and isinstance(data, dict) and data.get("gameWeek"):
            hry = [g for t in data["gameWeek"] for g in t.get("games", [])]
        if not hry or not ("/score/" in url or "/club-schedule-season/" in url or "/schedule/" in url):
            return
        r = _cti(ROZPIS) or {"zapasy": {}}
        z = r.setdefault("zapasy", {})
        for g in hry:
            if g.get("id") and g.get("homeTeam", {}).get("abbrev") and g.get("awayTeam", {}).get("abbrev"):
                stary = z.get(str(g["id"])) or {}
                novy = _zapas(g)
                if novy["homeTeam"]["score"] is None and stary.get("homeTeam", {}).get("score") is not None:
                    continue   # rozpis týmu bez skóre nepřepíše už uložený výsledek
                z[str(g["id"])] = novy
        _pis(ROZPIS, r)
    except Exception:   # noqa: BLE001 – záloha nikdy nesmí shodit hlavní běh
        pass


# ------------------------------------------------------------------ ESPN
def _espn_den(den):
    from backtest.odds import espn_code
    req = urllib.request.Request(ESPN.format(den.replace("-", "")), headers=UA)
    with urllib.request.urlopen(req, timeout=30) as r:
        data = json.load(r)
    out = {}
    for ev in data.get("events", []):
        comp = (ev.get("competitions") or [{}])[0]
        tymy = {c.get("homeAway"): c for c in comp.get("competitors", [])}
        if "home" not in tymy or "away" not in tymy:
            continue
        h = espn_code((tymy["home"].get("team") or {}).get("abbreviation"))
        a = espn_code((tymy["away"].get("team") or {}).get("abbreviation"))
        st = ((comp.get("status") or ev.get("status") or {}).get("type") or {})
        stav = {"pre": "FUT", "in": "LIVE", "post": "OFF"}.get(st.get("state"), "FUT")
        det = (st.get("shortDetail") or st.get("detail") or "").upper()
        konec = "SO" if "SO" in det else "OT" if "OT" in det else "REG"
        def skore(c):
            try:
                return int(c.get("score"))
            except (TypeError, ValueError):
                return None
        out[(h, a)] = {"state": stav, "start": ev.get("date"), "home": skore(tymy["home"]), "away": skore(tymy["away"]), "konec": konec,
                       "espn_id": ev.get("id")}   # zaloha-v2.0: pro střely z ESPN
    return out


def _doplnit_skore(g, e):
    g = json.loads(json.dumps(g))
    if e:
        g["gameState"] = e["state"]
        if e["state"] in ("LIVE", "OFF"):
            g["homeTeam"]["score"], g["awayTeam"]["score"] = e["home"], e["away"]
        if e["state"] == "OFF":
            g["gameOutcome"] = {"lastPeriodType": e["konec"]}
    return g


# ------------------------------------------------------------------ náhradní odpovědi
def _vse():
    """Rozpis + celé sezónní rozpisy týmů z mezipaměti modelu (.state/cache/schedule_*.json) – ty už tam jsou."""
    r = dict((_cti(ROZPIS) or {}).get("zapasy", {}))
    for f in sorted((ROOT / ".state" / "cache").glob("schedule_*.json")):
        try:
            for g in json.loads(f.read_text(encoding="utf-8")):
                if g.get("id") and str(g["id"]) not in r and g.get("homeTeam", {}).get("abbrev"):
                    r[str(g["id"])] = _zapas(g)
        except (OSError, ValueError, KeyError, TypeError):
            continue
    return r


def _score(den):
    r = _vse()
    hry = [g for g in r.values() if g.get("gameDate") == den]
    try:
        esp = _espn_den(den)
    except Exception:   # noqa: BLE001
        esp = {}
    out = [_doplnit_skore(g, esp.get((g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"]))) for g in hry]
    if out and esp:   # výsledky si zapamatujeme, ať je mají i rozpisy týmů
        rr = _cti(ROZPIS) or {"zapasy": {}}
        for g in out:
            if g.get("gameState") == "OFF":
                rr["zapasy"][str(g["id"])] = g
        _pis(ROZPIS, rr)
    return {"games": sorted(out, key=lambda g: g.get("startTimeUTC") or ""), "zaloha": VERZE}


def _rozpis_tymu(tym):
    r = _vse()
    hry = [g for g in r.values() if tym in (g["homeTeam"]["abbrev"], g["awayTeam"]["abbrev"])]
    return {"games": sorted(hry, key=lambda g: g.get("startTimeUTC") or ""), "zaloha": VERZE}


def _tyden(den):   # /v1/schedule/{den}: týden od daného dne jako gameWeek
    d0 = datetime.fromisoformat(den).date()
    r = _vse()
    tyden = []
    dnes = datetime.now(timezone.utc).date().isoformat()
    for i in range(7):
        dd = (d0 + timedelta(days=i)).isoformat()
        if dd <= dnes:   # odehrané dny: skóre z ESPN (stejně jako /score)
            hry = _score(dd)["games"]
        else:
            hry = sorted([g for g in r.values() if g.get("gameDate") == dd], key=lambda g: g.get("startTimeUTC") or "")
        tyden.append({"date": dd, "games": hry})
    return {"gameWeek": tyden, "games": [g for t in tyden for g in t["games"]], "zaloha": VERZE}


def nhl_json(url, timeout=12, hlavicky=None):
    """Pro skripty mimo model: stáhne adresu NHL, při chybě vrátí zálohu, při úspěchu si rozpis zapamatuje."""
    try:
        req = urllib.request.Request(url, headers=hlavicky or {"User-Agent": "BangerNHL/1.0"})
        with urllib.request.urlopen(req, timeout=timeout) as r:
            data = json.load(r)
    except Exception:
        d = nahrada(url)
        if d is not None:
            return d
        raise
    zapamatuj(url, data)
    return data


def nahrada(url):
    """Náhradní odpověď pro adresu NHL, nebo None (pak se chyba pustí dál)."""
    m = re.search(r"/v1/score/(\d{4}-\d{2}-\d{2})", url)
    m2 = re.search(r"/v1/schedule/(\d{4}-\d{2}-\d{2})", url)
    if m:
        d = _score(m.group(1))
    elif m2:
        d = _tyden(m2.group(1))
    elif "/v1/standings/now" in url:
        d = _cti(TABULKA)
        if not d:   # záloha tabulky z mezipaměti modelu ({tým: gp, gf, ga})
            try:
                c = json.loads((ROOT / ".state" / "cache" / "standings.json").read_text(encoding="utf-8"))
                d = {"standings": [{"teamAbbrev": {"default": k}, "gamesPlayed": v["gp"], "goalFor": v["gf"], "goalAgainst": v["ga"]} for k, v in c.items()]}
            except (OSError, ValueError, KeyError, AttributeError):
                d = None
    else:
        m = re.search(r"/v1/club-schedule-season/([A-Z]{3})/now", url)
        d = _rozpis_tymu(m.group(1)) if m else None
    if d and (d.get("games") or d.get("standings") or ("games" in d and (m or m2) and _vse())):   # den bez zápasů je taky platná odpověď
        POUZITO.append(url)
        print(f"ZÁLOHA: NHL neodpovídá, data pro {url.split('/v1/')[-1]} jsou z uloženého rozpisu a ESPN ({VERZE})")
        return d
    return None
