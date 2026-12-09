"""Statistiky českých hráčů NHL pro stránky hráčů na webu BANGER (players-v1.0, 9. 12. 2026).

Čte soupisky (nhl_rosters.json z větve live-data), u českých hráčů stáhne z veřejného NHL API
(api-web.nhle.com/v1/player/<id>/landing) čísla za sezónu a posledních 5 zápasů a uloží je do jednoho souboru.
Nic jiného nemění. Když NHL neodpoví, hráč se přeskočí a zůstanou mu čísla z minula.

  python scripts/update_player_stats.py --rosters /tmp/live/nhl_rosters.json --out data/players/players.json
"""
import argparse, datetime, json, os, time, unicodedata, urllib.request

VERZE = "players-v1.0"
# Jména přesně jako v soupiskách NHL (bez diakritiky). Stejný seznam jako cesi.json v banger-interni.
CESI = ["David Pastrnak", "Pavel Zacha", "Martin Necas", "Tomas Hertl", "Ondrej Palat", "Filip Hronek", "Filip Chytil",
        "Radko Gudas", "Jakub Vrana", "David Kampf", "Jan Rutta", "Dominik Kubalik", "Tomas Nosek", "Jakub Lauko",
        "Jiri Kulich", "David Jiricek", "Radim Mrtka", "Matej Blumel", "Adam Klapka", "Michael Spacek", "Stanislav Svozil",
        "Jakub Brabenec", "Ondrej Becher", "Eduard Sale", "Matyas Sapovaliv", "David Spacek", "Tomas Hamara", "Jiri Smejkal",
        "Michal Kempny", "Libor Hajek", "Lukas Dostal", "Karel Vejmelka", "Jakub Dobes", "Daniel Vladar", "Petr Mrazek",
        "Vitek Vanecek", "Josef Korenar"]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "BangerNHL/1.0", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=15) as r:
        return json.load(r)


def hodnota(x):
    return x.get("default") if isinstance(x, dict) else x


def zpracuj(pid, jmeno, tym, d):
    pos = d.get("position") or ""
    brankar = pos == "G"
    sez = ((d.get("featuredStats") or {}).get("regularSeason") or {}).get("subSeason") or {}
    o = {"id": pid, "jmeno": jmeno, "tym": tym, "pozice": pos, "brankar": brankar,
         "zapasy": sez.get("gamesPlayed")}
    if brankar:
        o.update({"vyhry": sez.get("wins"), "uspesnost": sez.get("savePctg"), "prumer_golu": sez.get("goalsAgainstAvg"),
                  "nuly": sez.get("shutouts")})
    else:
        o.update({"goly": sez.get("goals"), "asistence": sez.get("assists"), "body": sez.get("points"),
                  "plus_minus": sez.get("plusMinus")})
    posl = []
    for g in (d.get("last5Games") or [])[:5]:
        z = {"datum": g.get("gameDate"), "souper": g.get("opponentAbbrev"), "doma": g.get("homeRoadFlag") == "H"}
        if brankar:
            z.update({"chytal": g.get("savePctg"), "golu": g.get("goalsAgainst"), "rozhodnuti": g.get("decision")})
        else:
            z.update({"goly": g.get("goals"), "asistence": g.get("assists"), "body": g.get("points"),
                      "cas": g.get("toi")})
        posl.append(z)
    o["poslednich5"] = posl
    return o


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rosters", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    teams = json.load(open(a.rosters, encoding="utf-8")).get("teams", {})
    idx = {}
    for t in teams.values():
        for jm, pid in (t.get("playerIds") or {}).items():
            idx[unicodedata.normalize("NFKD", jm).encode("ascii", "ignore").decode()] = (pid, t.get("abbrev"))   # i jména s diakritikou
    try:
        stare = json.load(open(a.out, encoding="utf-8")).get("hraci", {})
    except (OSError, ValueError):
        stare = {}
    out, ok = {}, 0
    for jm in CESI:
        if jm not in idx:
            continue   # hráč teď není na soupisce NHL (farma, zranění dlouhodobě)
        pid, tym = idx[jm]
        try:
            out[str(pid)] = zpracuj(pid, jm, tym, get(f"https://api-web.nhle.com/v1/player/{pid}/landing")); ok += 1
        except Exception as e:  # noqa: BLE001
            print("bez dat", jm, e)
            if str(pid) in stare:
                out[str(pid)] = stare[str(pid)]
        time.sleep(0.3)
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    json.dump({"version": VERZE, "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
               "zdroj": "NHL (api-web.nhle.com), veřejná data", "hraci": out},
              open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"{VERZE}: staženo {ok}, uloženo {len(out)}")
    if not out:
        raise SystemExit("žádná data")


if __name__ == "__main__":
    main()
