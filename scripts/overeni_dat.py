"""overeni-v1.1 (27. 12. 2026, Petr: „zpětně ověřit, že vždy pracujeme s aktuálními daty a soupiskami“).

U každého odehraného zápasu vezme náš poslední výpočet PŘED začátkem (data/shadow/RRRR-MM-DD.jsonl z větve shadow-data)
a porovná:
  - brankáře, se kterými jsme počítali, se skutečnými brankáři, kteří zápas začali (boxscore NHL, starter);
  - jak čerstvý byl výpočet (kolik minut před začátkem);
  - jestli byl brankář v tu chvíli potvrzený.
Použití: python scripts/overeni_dat.py <složka data/shadow> [od RRRR-MM-DD] [do RRRR-MM-DD]
Výstup: shrnutí na stdout (a do $GITHUB_STEP_SUMMARY) + overeni_dat.json.
"""
import json, os, sys, glob, datetime as dt, urllib.request, time

def nhl(url):
    for i in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "banger-overeni/1.0"}), timeout=20) as r:
                return json.load(r)
        except Exception:
            time.sleep(2 + 3 * i)
    return None

def startujici(box):
    """{tym: id brankáře, který začal} z boxscore NHL."""
    out = {}
    pg = (box or {}).get("playerByGameStats") or {}
    for strana, tym in (("homeTeam", box.get("homeTeam", {}).get("abbrev")), ("awayTeam", box.get("awayTeam", {}).get("abbrev"))):
        gk = (pg.get(strana) or {}).get("goalies") or []
        st = [g for g in gk if g.get("starter")] or sorted(gk, key=lambda g: g.get("toi", "00:00"), reverse=True)[:1]
        if st: out[tym] = st[0].get("playerId")
    return out

def main():
    slozka = sys.argv[1]
    od = sys.argv[2] if len(sys.argv) > 2 else "2026-12-01"
    do = sys.argv[3] if len(sys.argv) > 3 else (dt.date.today() - dt.timedelta(days=1)).isoformat()
    zapasy = []
    for f in sorted(glob.glob(os.path.join(slozka, "20??-??-??.jsonl"))):
        den = os.path.basename(f)[:10]
        if not (od <= den <= do): continue
        posl = {}
        for l in open(f, encoding="utf-8"):
            try: r = json.loads(l)
            except Exception: continue
            if r.get("predictedAt", "") < r.get("start", "z").replace("Z", "+00:00"):
                posl[r["gameId"]] = r
        zapasy += list(posl.values())
    radky, sedi, nesedi, potvrz, cerstvost, chybi = [], 0, 0, 0, [], 0
    # overeni-v1.1: pravidlo „druhý den po sobě → náhradník“ – kdy tým hrál naposledy (z našich záznamů)
    hral = {}
    for r in zapasy:
        for t in (r["home"], r["away"]):
            hral.setdefault(t, set()).add(r["gameDate"])
    b2b_stat = {"odhad": 0, "b2b": 0, "b2b_puvodni_ok": 0, "b2b_nahradnik_ok": 0, "ne_b2b_ok": 0, "ne_b2b": 0}
    for r in zapasy:
        box = nhl(f"https://api-web.nhle.com/v1/gamecenter/{r['gameId']}/boxscore")
        if not box or box.get("gameState") not in ("OFF", "FINAL"):
            chybi += 1; continue
        skut = startujici(box)
        start = dt.datetime.fromisoformat(r["start"].replace("Z", "+00:00"))
        pred = dt.datetime.fromisoformat(r["predictedAt"])
        cerstvost.append((start - pred).total_seconds() / 60)
        for tym, (gid, stav) in (r.get("goalies") or {}).items():
            ok = skut.get(tym) == gid
            if stav not in ("confirmed", "projected"):
                vcera = (dt.date.fromisoformat(r["gameDate"]) - dt.timedelta(days=1)).isoformat()
                alt = ((r.get("goalieAlt") or {}).get(tym) or {}).get("id")
                b2b_stat["odhad"] += 1
                if vcera in hral.get(tym, set()):
                    b2b_stat["b2b"] += 1; b2b_stat["b2b_puvodni_ok"] += ok; b2b_stat["b2b_nahradnik_ok"] += int(alt is not None and skut.get(tym) == alt)
                else:
                    b2b_stat["ne_b2b"] += 1; b2b_stat["ne_b2b_ok"] += ok
            sedi += ok; nesedi += (not ok); potvrz += (stav == "confirmed")
            if not ok:
                radky.append({"den": r["gameDate"], "zapas": f"{r['away']}-{r['home']}", "tym": tym, "nase": gid, "stav": stav,
                              "skutecne": skut.get(tym), "minut_pred": round((start - pred).total_seconds() / 60)})
    cerstvost.sort()
    med = cerstvost[len(cerstvost) // 2] if cerstvost else None
    pozde = [c for c in cerstvost if c > 60]
    vys = {"verze": "overeni-v1.0", "od": od, "do": do, "zapasu": len(zapasy) - chybi, "bez_boxscore": chybi,
           "brankari_sedi": sedi, "brankari_nesedi": nesedi, "potvrzenych": potvrz,
           "posledni_vypocet_min_pred_zacatkem_median": round(med, 1) if med is not None else None,
           "vypocet_starsi_nez_60_min": len(pozde), "b2b": b2b_stat, "neshody": radky}
    json.dump(vys, open("overeni_dat.json", "w"), ensure_ascii=False, indent=1)
    t = [f"## Ověření dat {od} – {do}",
         f"- zápasů: {vys['zapasu']}",
         f"- brankáři sedí: {sedi} z {sedi + nesedi} ({100 * sedi / max(1, sedi + nesedi):.1f} %), potvrzených před zápasem: {potvrz}",
         f"- poslední výpočet před začátkem: medián {vys['posledni_vypocet_min_pred_zacatkem_median']} min, starší než 60 min: {len(pozde)}",
         f"- nepotvrzení brankáři: {b2b_stat}",
         "", "### Neshody brankářů"] + [f"- {x['den']} {x['zapas']} {x['tym']}: my {x['nase']} ({x['stav']}, {x['minut_pred']} min před), chytal {x['skutecne']}" for x in radky]
    print("\n".join(t))
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8").write("\n".join(t) + "\n")

if __name__ == "__main__":
    main()
