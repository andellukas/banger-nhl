"""Statistiky všech hráčů NHL pro stránku hraci.html (hraci-v1.0, Lukáš 31. 12. 2026).

Kanadské bodování, střelci a brankáři celé ligy + kdo je Čech (země narození / národnost ze soupisky).
Zdroj: veřejné NHL API api-web.nhle.com – /v1/club-stats/<tým>/now (čísla za sezónu) a /v1/roster/<tým>/current (země).
Jen fakta (jména, čísla), žádné fotky ani loga. Když tým neodpoví, zůstanou jeho hráčům čísla z minula.
Nic jiného nemění (tipy, model ani web).

  python scripts/update_league_stats.py --out data/players/liga.json
"""
import argparse, datetime, json, os, time, urllib.request

VERZE = "hraci-v1.0"
TYMY = ["ANA", "BOS", "BUF", "CAR", "CBJ", "CGY", "CHI", "COL", "DAL", "DET", "EDM", "FLA", "LAK", "MIN", "MTL", "NJD",
        "NSH", "NYI", "NYR", "OTT", "PHI", "PIT", "SEA", "SJS", "STL", "TBL", "TOR", "UTA", "VAN", "VGK", "WPG", "WSH"]


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": "BangerNHL/1.0", "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.load(r)


def h(x):
    return x.get("default") if isinstance(x, dict) else x


def jmeno(p):
    return f'{h(p.get("firstName")) or ""} {h(p.get("lastName")) or ""}'.strip()


def zeme(tym):
    """{playerId: (narozen, národnost)} ze soupisky týmu."""
    out = {}
    d = get(f"https://api-web.nhle.com/v1/roster/{tym}/current")
    for sk in ("forwards", "defensemen", "goalies"):
        for p in d.get(sk) or []:
            out[int(p["id"])] = (p.get("birthCountry") or "", p.get("nationalityCode") or p.get("nationality") or "")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    try:
        stare = json.load(open(a.out, encoding="utf-8"))
    except (OSError, ValueError):
        stare = {}
    st_hr = {(x["id"], x["t"]): x for x in stare.get("hraci", [])}
    st_br = {(x["id"], x["t"]): x for x in stare.get("brankari", [])}
    hraci, brankari, ok, sezona = [], [], 0, stare.get("sezona")
    for t in TYMY:
        try:
            d = get(f"https://api-web.nhle.com/v1/club-stats/{t}/now")
            try:
                zz = zeme(t)
            except Exception as e:  # noqa: BLE001 – bez země jen nepoznáme Čechy u nových hráčů
                print("soupiska", t, e); zz = {}
            sezona = d.get("season") or sezona
            for p in d.get("skaters") or []:
                pid = int(p["playerId"]); nar, nat = zz.get(pid, ("", ""))
                hraci.append({"id": pid, "j": jmeno(p), "t": t, "pos": p.get("positionCode") or "",
                              "z": p.get("gamesPlayed") or 0, "g": p.get("goals") or 0, "a": p.get("assists") or 0,
                              "b": p.get("points") or 0, "pm": p.get("plusMinus") or 0, "s": p.get("shots") or 0,
                              "ppg": p.get("powerPlayGoals") or 0, "toi": round(p.get("avgTimeOnIcePerGame") or 0),
                              "cz": "CZE" in (nar, nat)})
            for p in d.get("goalies") or []:
                pid = int(p["playerId"]); nar, nat = zz.get(pid, ("", ""))
                brankari.append({"id": pid, "j": jmeno(p), "t": t, "z": p.get("gamesPlayed") or 0,
                                 "zs": p.get("gamesStarted") or 0, "v": p.get("wins") or 0, "p": p.get("losses") or 0,
                                 "pp": p.get("overtimeLosses") or 0, "usp": p.get("savePercentage"),
                                 "prum": p.get("goalsAgainstAverage"), "nuly": p.get("shutouts") or 0,
                                 "strely": p.get("shotsAgainst") or 0, "cz": "CZE" in (nar, nat)})
            ok += 1
        except Exception as e:  # noqa: BLE001
            print("bez dat", t, e)
            hraci += [x for (pid, tt), x in st_hr.items() if tt == t]
            brankari += [x for (pid, tt), x in st_br.items() if tt == t]
        time.sleep(0.25)
    if not ok:
        raise SystemExit("žádná data z NHL")
    os.makedirs(os.path.dirname(a.out) or ".", exist_ok=True)
    json.dump({"version": VERZE, "updatedAt": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
               "sezona": sezona, "zdroj": "NHL (api-web.nhle.com), veřejná data", "tymuOk": ok,
               "hraci": hraci, "brankari": brankari},
              open(a.out, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{VERZE}: {ok} týmů, {len(hraci)} hráčů, {len(brankari)} brankářů, Čechů {sum(x['cz'] for x in hraci + brankari)}")


if __name__ == "__main__":
    main()
