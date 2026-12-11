"""python -m unittest backtest.test_backtest"""
import random
import unittest
from datetime import datetime, timedelta, timezone

from core43se import engine as E

from .history import normalise
from .metrics import betting, logloss, summary
from .models import Core43SEv10, Elo538, HomeRate
from .odds import american_to_dec, parse_sbr
from .run import evaluate, walk

TEAMS = ["AAA", "BBB", "CCC", "DDD", "EEE", "FFF"]


def fake_season(season=20232024, n=240, seed=1):
    rnd = random.Random(seed)
    start = datetime(2023, 10, 10, 23, tzinfo=timezone.utc)
    out = []
    for i in range(n):
        h, a = rnd.sample(TEAMS, 2)
        hs, as_ = rnd.randint(0, 6), rnd.randint(0, 6)
        period = "REG"
        if hs == as_:
            period = rnd.choice(["OT", "SO"])
            hs += 1
        t = start + timedelta(hours=10 * i)
        out.append({"id": season * 10 + i, "gameType": 2, "gameState": "OFF", "season": season,
                    "startTimeUTC": t.isoformat().replace("+00:00", "Z"),
                    "homeTeam": {"abbrev": h, "score": hs}, "awayTeam": {"abbrev": a, "score": as_},
                    "gameOutcome": {"lastPeriodType": period}})
    return out


class TestBacktest(unittest.TestCase):
    def setUp(self):
        self.games = normalise(fake_season())

    def test_no_future_leak(self):
        """Změna výsledků od zápasu k dál nesmí změnit predikci zápasu k ani dřívějších."""
        k = 150
        base = walk(self.games, [Core43SEv10(), Elo538(), HomeRate()])
        changed = [dict(g) for g in self.games]
        for g in changed[k:]:
            g["homeScore"], g["awayScore"] = g["awayScore"], g["homeScore"]
            g["homeGoals"], g["awayGoals"] = g["awayGoals"], g["homeGoals"]
            g["homeWin"] = 1 - g["homeWin"]
        other = walk(changed, [Core43SEv10(), Elo538(), HomeRate()])
        for i in range(k + 1):
            self.assertEqual(base[i]["p"], other[i]["p"])

    def test_core_matches_engine(self):
        """Replika dává stejná čísla jako živý engine se stejnými vstupy."""
        m = Core43SEv10()
        raw = fake_season()
        for g in self.games[:100]:
            m.update(g)
        g = self.games[100]
        p = m.predict(g)
        # nezávislý výpočet přes engine z API-tvaru dat
        before = [x for x in raw if x["startTimeUTC"] < g["start"]]
        st = {}
        for x in normalise(before):
            for t, gf, ga in ((x["home"], x["homeGoals"], x["awayGoals"]), (x["away"], x["awayGoals"], x["homeGoals"])):
                s = st.setdefault(t, {"gp": 0, "gf": 0, "ga": 0})
                s["gp"] += 1
                s["gf"] += gf
                s["ga"] += ga
        kick = E.parse(g["start"])
        sched = {t: [x for x in before if t in (x["homeTeam"]["abbrev"], x["awayTeam"]["abbrev"])] for t in TEAMS}
        rh, ra = E.recent_profile(sched[g["home"]], g["home"], kick), E.recent_profile(sched[g["away"]], g["away"], kick)
        la, lh, _ = E.base_lambdas(g["home"], g["away"], st, rh, ra)
        b2b = {t: bool(E.last_game_start(sched[t], kick) and (kick - E.last_game_start(sched[t], kick)).total_seconds() / 3600 < E.B2B_HOURS)
               for t in (g["home"], g["away"])}
        la2, lh2 = E.core43_lambdas(la, lh, None, None, b2b[g["away"]], b2b[g["home"]])
        self.assertAlmostEqual(p, E.outcome(la2, lh2)["winHome"], places=6)

    def test_elo_zero_sum_and_carry(self):
        m = Elo538()
        for g in self.games:
            m.update(g)
        self.assertAlmostEqual(sum(m.r.values()) / len(m.r), 1505, places=6)
        g = dict(self.games[0], season=20242025)
        m.predict(g)
        self.assertTrue(all(abs(v - 1505) < 60 for v in m.r.values()))

    def test_odds_parsing(self):
        self.assertAlmostEqual(american_to_dec(-150), 1 + 100 / 150)
        self.assertAlmostEqual(american_to_dec(130), 2.3)
        rows = [{"Date": 1012, "VH": "V", "Team": "NYRangers", "Close": 120},
                {"Date": 1012, "VH": "H", "Team": "Tampa Bay", "Close": -140}]
        odds = parse_sbr(rows, 2023)
        o = odds[("2023-10-12", "TBL", "NYR")]
        self.assertTrue(0.55 < o["pHome"] < 0.58 and 0 < o["vig"] < 0.05)

    def test_betting_and_metrics(self):
        rows = [(0.70, 0.60, 1.6, 2.4, 1), (0.40, 0.55, 1.75, 2.1, 1)]
        b = betting(rows, thresholds=(0.05,))[0]
        self.assertEqual(b["bets"], 2)
        self.assertAlmostEqual(b["profitUnits"], 0.6 - 1, places=6)
        self.assertAlmostEqual(logloss(0.5, 1), 0.693147, places=5)
        self.assertEqual(summary([(0.6, 1), (0.6, 0)])["accuracy"], 0.5)

    def test_evaluate_runs(self):
        models = [HomeRate(), Core43SEv10(), Elo538()]
        rows = walk(self.games, models)
        res = evaluate(rows, [m.name for m in models], 20232024, {})
        self.assertGreater(res["overall"]["elo538"]["games"], 100)


if __name__ == "__main__":
    unittest.main()


class TestV2(unittest.TestCase):
    def test_compact_pbp(self):
        from .pbp import compact
        game = {"id": 1, "homeTeam": {"id": 10, "abbrev": "HOM"}, "awayTeam": {"id": 20, "abbrev": "AWY"},
                "plays": [
                    {"periodDescriptor": {"number": 1, "periodType": "REG"}, "timeInPeriod": "01:00",
                     "situationCode": "1551", "homeTeamDefendingSide": "left", "typeDescKey": "shot-on-goal",
                     "details": {"xCoord": 79, "yCoord": 0, "shotType": "wrist", "eventOwnerTeamId": 10,
                                 "goalieInNetId": 99, "zoneCode": "O"}},
                    {"periodDescriptor": {"number": 1, "periodType": "REG"}, "timeInPeriod": "01:02",
                     "situationCode": "1451", "homeTeamDefendingSide": "left", "typeDescKey": "goal",
                     "details": {"xCoord": 85, "yCoord": 3, "shotType": "tip-in", "eventOwnerTeamId": 10,
                                 "goalieInNetId": 99, "zoneCode": "O"}},
                ]}
        c = compact(game)
        self.assertEqual(len(c["shots"]), 2)
        a, b = c["shots"]
        self.assertEqual((a["dist"], a["h"], a["goal"]), (10.0, 1, 0))
        self.assertEqual((b["reb"], b["goal"], b["own"], b["opp"]), (1, 1, 5, 4))   # dorážka v přesilovce
        self.assertEqual(c["starters"], {"away": 99})
        self.assertEqual((a["rx"], a["ry"]), (79, 0))

    def test_goalie_alternatives(self):
        from .shadow import goalie_alternatives

        class M:
            name = "core43se_v2_5_sestavy"
            def __init__(self, xg): self.xg = xg
            def predict(self, g): return 0.6 if self.xg[g["id"]]["starters"]["home"] == 1 else 0.4
        g = {"id": 5, "home": "HOM", "away": "AWY"}
        xg = {5: {"starters": {"home": 1, "away": 9}}}
        rosters = {"teams": {"x": {"abbrev": "HOM", "goalies": ["A", "B"], "playerIds": {"A": 1, "B": 2}},
                             "y": {"abbrev": "AWY", "goalies": ["C", "D"], "playerIds": {"C": 9, "D": 8}}}}
        alt = goalie_alternatives(g, {"h": 1, "a": 9}, {"HOM": "projected", "AWY": "confirmed"}, [M(xg)], xg, rosters, {1: "A", 2: "B"})
        self.assertEqual(alt, {"HOM": {"id": 2, "jmeno": "B", "pHome": 0.4, "jmenoHlavni": "A"}})   # potvrzený brankář hostů bez alternativy
        self.assertEqual(xg[5]["starters"]["home"], 1)   # model vrácen na hlavního brankáře

    def test_playoff_sim(self):
        from .playoff import DIVIZE, simuluj
        rows = [{"team": t, "gp": 30, "gf": 90 + (40 if t == "BOS" else 0), "ga": 90, "pts": 30 + (20 if t == "BOS" else 0)}
                for d in DIVIZE.values() for t in d]
        zap = [("BOS", "TOR"), ("TOR", "BOS")] * 10 + [("EDM", "VAN")] * 4
        r = simuluj(rows, zap, n=2000)
        self.assertGreater(r["BOS"]["playoff"], 0.99)
        self.assertAlmostEqual(sum(v["playoff"] for v in r.values()), 16, places=1)   # vždy 16 týmů

    def test_shotmap_record(self):
        from .shotmap import record
        game = {"id": 7, "homeTeam": {"id": 10, "abbrev": "HOM"}, "awayTeam": {"id": 20, "abbrev": "AWY"},
                "rosterSpots": [{"playerId": 5, "teamId": 20, "firstName": {"default": "Jan"},
                                 "lastName": {"default": "Novák"}}],
                "plays": [{"periodDescriptor": {"number": 2, "periodType": "REG"}, "timeInPeriod": "05:00",
                           "situationCode": "1551", "homeTeamDefendingSide": "left", "typeDescKey": "goal",
                           "details": {"xCoord": -80, "yCoord": 4, "shotType": "snap", "eventOwnerTeamId": 20,
                                       "scoringPlayerId": 5, "goalieInNetId": 99}}]}

        class M:
            def predict_proba(self, X):
                return [[0.8, 0.2] for _ in X]
        r = record(game, M())
        self.assertEqual(r["xg"], {"h": 0.0, "a": 0.2})
        self.assertEqual(r["shots"][0][:5], [80, -4, 0, 1, 0.2])   # hosté útočí doleva -> otočeno doprava
        self.assertEqual(r["jmena"], {"5": "J. Novák"})
        self.assertEqual(r["brankari"], {"h": [], "a": []})
        self.assertEqual(r["brankariId"], {"h": [99], "a": []})   # gól hostů -> brankář domácích 99 (není na soupisce v testu)

    def test_v2_no_future_leak(self):
        from .models_v2 import build_models
        games = normalise(fake_season(n=900, seed=3))
        rnd = random.Random(5)
        xg = {g["id"]: {"h_xg_ev": rnd.random() * 3, "a_xg_ev": rnd.random() * 3, "h_xg_pp": rnd.random(),
                        "a_xg_pp": rnd.random(), "starters": {"home": "1", "away": "2"},
                        "goalies": {"1": [2.0, 2, 28], "2": [2.5, 3, 30]}} for g in games}
        k = 800
        base = walk(games, build_models(xg))
        changed = [dict(g) for g in games]
        for g in changed[k:]:
            g["homeWin"] = 1 - g["homeWin"]
            g["homeGoals"], g["awayGoals"] = g["awayGoals"], g["homeGoals"]
            g["homeScore"], g["awayScore"] = g["awayScore"], g["homeScore"]
        other = walk(changed, build_models(xg))
        self.assertIsNotNone(base[k]["p"]["core43se_v2_kandidat"])
        for i in range(k + 1):
            self.assertEqual(base[i]["p"], other[i]["p"])


class TestEspn(unittest.TestCase):
    def test_parse_espn(self):
        from .odds import parse_espn_day
        data = {"events": [{"competitions": [{"competitors": [
            {"homeAway": "home", "team": {"abbreviation": "TB"}}, {"homeAway": "away", "team": {"abbreviation": "NYR"}}],
            "odds": [{"provider": {"name": "ESPN BET"}, "moneyline": {"home": {"close": {"odds": "-140"}},
                                                                     "away": {"close": {"odds": "+120"}}}}]}]}]}
        o = parse_espn_day(data, "2024-01-05")[("2024-01-05", "TBL", "NYR")]
        self.assertTrue(0.55 < o["pHome"] < 0.58)
        old = {"events": [{"competitions": [{"competitors": [
            {"homeAway": "home", "team": {"abbreviation": "SJ"}}, {"homeAway": "away", "team": {"abbreviation": "LA"}}],
            "odds": [{"homeTeamOdds": {"moneyLine": 150}, "awayTeamOdds": {"moneyLine": -170}}]}]}]}
        self.assertIn(("2023-01-05", "SJS", "LAK"), parse_espn_day(old, "2023-01-05"))


class TestEspnSummary(unittest.TestCase):
    def test_summary(self):
        from .odds import parse_espn_summary
        data = {"header": {"competitions": [{"competitors": [
            {"homeAway": "home", "team": {"abbreviation": "NJ"}}, {"homeAway": "away", "team": {"abbreviation": "UTAH"}}]}]},
            "pickcenter": [{"provider": {"name": "DraftKings"}, "homeTeamOdds": {"moneyLine": -125},
                            "awayTeamOdds": {"moneyLine": 105}}]}
        teams, o = parse_espn_summary(data)
        self.assertEqual(teams, {"home": "NJD", "away": "UTA"})
        self.assertTrue(0.52 < o["pHome"] < 0.55)


def test_standings_body_a_poradi():
    """shadow-v1.5: tabulka z odehraných zápasů – 2 body výhra, 1 bod prohra v prodloužení / nájezdech."""
    from datetime import datetime, timezone
    from backtest.shadow import standings
    g = lambda d, h, a, hg, ag, hw, p, s=20262027: dict(season=s, start=d, home=h, away=a, homeGoals=hg, awayGoals=ag, homeWin=hw, period=p)
    st = standings([g("2026-10-10T23:00:00Z", "BOS", "TOR", 3, 2, 1, "REG"), g("2026-10-11T23:00:00Z", "TOR", "BOS", 2, 2, 1, "SO"),
                    g("2026-10-12T23:00:00Z", "MTL", "BOS", 2, 3, 0, "OT"), g("2026-01-12T23:00:00Z", "MTL", "BOS", 9, 3, 1, "REG", 20252026)],
                   datetime.now(timezone.utc))
    t = {r["team"]: r for r in st["teams"]}
    assert [r["team"] for r in st["teams"]] == ["BOS", "TOR", "MTL"]          # stará sezóna se nepočítá
    assert (t["BOS"]["pts"], t["BOS"]["w"], t["BOS"]["otl"], t["BOS"]["form"]) == (5, 2, 1, "VPV")
    assert (t["TOR"]["pts"], t["MTL"]["pts"], t["MTL"]["otl"]) == (2, 1, 1)


def test_strelci_scorers_v1():
    """backtest-v2.9 / shadow-v1.6: šance na gól se učí jen z minulosti a celá sestava dá dohromady očekávané góly týmu."""
    import math
    import random
    from backtest.scorers import ScorersV1, evaluate_scorers, scored, walk_scorers
    from backtest.shadow import scorer_tips
    rnd = random.Random(3)
    hvezda, ostatni = "1", [str(i) for i in range(2, 19)]
    xg, rows = {}, []
    for i in range(300):
        gid = 1000 + i
        ro = {"h": [int(hvezda)] + [int(x) for x in ostatni], "a": list(range(100, 118))}
        ig = {}
        if rnd.random() < 0.6:
            ig[hvezda] = 1                                   # hvězda dává gól v 60 % zápasů
        for _ in range(2):
            ig[str(rnd.choice(ostatni + [str(x) for x in range(100, 118)]))] = 1
        xg[gid] = {"roster": ro, "igoal": ig, "ixg": {hvezda: 0.55, "2": 0.1},
                   "toi": {"h": {"F": {hvezda: 1100}, "D": {"18": 1300}}, "a": {"F": {}, "D": {}}}}
        rows.append({"g": {"id": gid, "season": 20232024 if i < 150 else 20242025, "homeScore": 3, "awayScore": 2},
                     "goals": {"goals_v1": {"mu": (3.2, 2.8)}}})
    m = ScorersV1(xg)
    prvni = m.predict(rows[0]["g"], (3.2, 2.8))["h"]
    assert abs(prvni[hvezda] - prvni["2"]) < 1e-9                   # bez historie jsou si útočníci rovni
    for r in rows[:200]:
        m.update(r["g"])
    p = m.predict(rows[200]["g"], (3.2, 2.8))["h"]
    assert p[hvezda] > 0.35 > p["3"]                                  # hvězdu se model naučil
    assert abs(sum(-math.log(1 - x) for x in p.values()) - 3.2) < 1e-6   # součet λ = očekávané góly týmu
    assert m.pos["18"] == "D"
    assert scored(xg, 1000) == set(xg[1000]["igoal"])
    res = evaluate_scorers(walk_scorers(rows, xg), 20242025)
    o = res["overall"]
    assert o["scorers_v1"]["logLoss"] < o["jen_pozice"]["logLoss"]
    assert 0 <= res["top1"] <= 1 and res["kalibrace"]
    tips = scorer_tips(m, [int(hvezda), 2, 3], 3.0, {1: "Hvězda"}, top=2)
    assert tips[0][:2] == [1, "Hvězda"] and len(tips) == 2
