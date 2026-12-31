"""facebook-v1.0 (Lukáš 28. 12. 2026 12:06): jeden automatický příspěvek denně na stránku „Banger tipy“.

Obsah z nahled/data/dnes.json (stejná data jako web):
- dnešní Tip dne: zápas, tým a šance (kurz a zdůvodnění zůstávají v předplatném),
- poctivě včerejší výsledky, i prohry, a celkový stav od 6. 12.,
- odkaz na web a 3 dny zdarma, vždy 18+ a bez slibů výdělku (zákon o reklamě na hazard).

Klíč stránky jen z GitHub Secrets (FB_PAGE_TOKEN, FB_PAGE_ID). Bez klíče se příspěvek jen vypíše (zkouška).
Jeden příspěvek denně: datum posledního je v data/facebook_posledni.txt (workflow ho uloží)."""
import json
import os
import sys
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
WEB = "https://banger-tipy.cz"
PRAHA = ZoneInfo("Europe/Prague")


def kc(n):
    s = f"{abs(round(n)):,}".replace(",", " ")
    return ("+" if n > 0 else "−" if n < 0 else "") + s + " Kč"


def skl(n, a, b, c):
    return a if n == 1 else b if 2 <= n <= 4 else c


def text(d):
    dnes = datetime.now(PRAHA)
    radky = []
    z = next((x for x in d.get("zapasy", []) if x.get("gameId") == d.get("tipDne")), None)
    den = z.get("gameDate") if z else None
    pocet = sum(1 for x in d.get("zapasy", []) if x.get("gameDate") == den and x.get("homeScore") is None)
    if z:
        tym = z["homeName"] if d.get("tipDneTym") in (z.get("home"), z.get("homeShort")) else z["awayName"]
        p = z["pHome"] if tym == z["homeName"] else 1 - z["pHome"]
        radky.append(f"🏒 Tip dne: {tym}")
        radky.append(f"{z['awayName']} – {z['homeName']}, {z.get('kdy') or ''}".rstrip(", "))
        radky.append(f"Šance na výhru podle našeho výpočtu: {round(p * 100)} %.")
        if pocet > 1:
            radky.append(f"Dnes večer {pocet} {skl(pocet, 'zápas', 'zápasy', 'zápasů')} NHL. Doporučení ke každému, debata robotů i kurz, od kterého se tip vyplatí, máš v předplatném.")
    v = d.get("vcera") or {}
    vt = [x for x in v.get("zapasy", []) if x.get("tip") in ("home", "away") and x.get("homeScore") is not None]
    if vt:
        vyslo = sum(1 for x in vt if x.get("profit", 0) > 0)
        zisk = sum(x.get("profit", 0) for x in vt) * 100
        radky.append("")
        radky.append(f"📊 Včera vyšlo {vyslo} z {len(vt)}, {kc(zisk)} při sázce 100 Kč na tip.")
        for x in vt[:6]:
            ok = x.get("profit", 0) > 0
            tym = x.get("homeShort") if x["tip"] == "home" else x.get("awayShort")
            radky.append(f"{'✅' if ok else '❌'} {x.get('awayShort')} – {x.get('homeShort')} {x.get('awayScore')}:{x.get('homeScore')}, tip {tym}")
    b = d.get("bilance") or {}
    if b.get("tipu"):
        radky.append(f"Od 6. 12. 2026: {b['vyslo']} z {b['tipu']}, {kc(b.get('kc_na_100', 0))}. Ukazujeme všechno, i prohry.")
    if not radky:
        return None
    radky += ["", f"Všechny tipy a 3 dny zdarma bez karty: {WEB}", "", "18+ · Sázení je spojeno s rizikem a není zdroj příjmu."]
    return "\n".join(radky)


def main():
    d = json.loads((ROOT / "nahled" / "data" / "dnes.json").read_text(encoding="utf-8"))
    t = text(d)
    if not t:
        print("facebook: dnes není co poslat")
        return 0
    dnes = datetime.now(PRAHA).date().isoformat()
    znacka = ROOT / "data" / "facebook_posledni.txt"
    if znacka.exists() and znacka.read_text().strip() == dnes and "--znovu" not in sys.argv:
        print("facebook: dnes už příspěvek byl")
        return 0
    tok, pid = os.environ.get("FB_PAGE_TOKEN"), os.environ.get("FB_PAGE_ID")
    print(t)
    if not tok or not pid or "--zkouska" in sys.argv:
        print("facebook: zkouška, nic neodesláno")
        return 0
    data = urllib.parse.urlencode({"message": t, "link": WEB, "access_token": tok}).encode()
    try:
        with urllib.request.urlopen(urllib.request.Request(f"https://graph.facebook.com/v21.0/{pid}/feed", data=data), timeout=30) as r:
            odp = json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        print("facebook: chyba", e.code, e.read().decode()[:300])
        return 1
    print("facebook: odesláno", odp.get("id"))
    znacka.parent.mkdir(parents=True, exist_ok=True)
    znacka.write_text(dnes)
    return 0


if __name__ == "__main__":
    sys.exit(main())
