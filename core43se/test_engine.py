import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

import core43se.engine as E

NOW = datetime(2026, 12, 4, 20, 0, tzinfo=timezone.utc)


def game(gid, away, home, start, state="FUT", sa=None, sh=None, period="REG"):
    g = {"id": gid, "gameType": 2, "gameDate": "2026-12-04", "startTimeUTC": E.iso(start), "gameState": state,
         "awayTeam": {"abbrev": away}, "homeTeam": {"abbrev": home}}
    if sa is not None:
        g["awayTeam"]["score"], g["homeTeam"]["score"] = sa, sh
        g["gameOutcome"] = {"lastPeriodType": period}
    return g


def history(team, opp, last_start, n=5, base=100):
    return [game(base + i, opp, team, last_start - timedelta(days=2 * i), "OFF", 2, 3) for i in range(n)]


STANDINGS = {"AAA": {"gp": 20, "gf": 70, "ga": 50}, "BBB": {"gp": 20, "gf": 55, "ga": 65}}


class Model(unittest.TestCase):
    def test_probabilities_sum_to_one(self):
        o = E.outcome(3.1, 2.7)
        self.assertAlmostEqual(o["regAway"] + o["regDraw"] + o["regHome"], 1.0, places=3)
        self.assertAlmostEqual(o["winAway"] + o["winHome"], 1.0, places=3)

    def test_home_advantage(self):
        la, lh, _ = E.base_lambdas("AAA", "BBB", {"AAA": STANDINGS["AAA"], "BBB": STANDINGS["AAA"]}, None, None)
        self.assertGreater(lh, la)

    def test_good_home_goalie_lowers_away_goals(self):
        good = {"status": "confirmed", "gsaxPerShot": 0.03, "shots": 600}
        la, lh = E.core43_lambdas(3.0, 3.0, None, good, False, False)
        self.assertLess(la, 3.0)
        self.assertEqual(lh, 3.0)

    def test_projected_goalie_counts_half_unknown_none(self):
        g = {"gsaxPerShot": 0.03, "shots": 600}
        full = E.goalie_effect({**g, "status": "confirmed"})
        self.assertAlmostEqual(E.goalie_effect({**g, "status": "projected"}), full / 2)
        self.assertEqual(E.goalie_effect({**g, "status": "unknown"}), 0.0)
        self.assertEqual(E.goalie_effect({"status": "confirmed", "gsaxPerShot": None}), 0.0)

    def test_back_to_back_penalty(self):
        la, lh = E.core43_lambdas(3.0, 3.0, None, None, True, False)
        self.assertLess(la, 3.0)
        self.assertGreater(lh, 3.0)


class Pipeline(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.old_data, self.old_root = E.DATA, E.ROOT
        E.DATA, E.ROOT = self.tmp / "data", self.tmp
        self.df = {}

    def tearDown(self):
        E.DATA, E.ROOT = self.old_data, self.old_root

    def fetch(self, games, starters=None):
        return {"standings": STANDINGS, "goalies": {"1": {"gsax": 9.0, "shots": 500, "gsaxPerShot": 0.018, "name": "G", "team": "AAA"}},
                "starters": (starters or {}, "2026-12-04T19:00:00Z"), "df": self.df,
                ("score", "2026-12-04"): {"games": games}, ("score", "2026-12-05"): {"games": []},
                "schedules": {"AAA": history("AAA", "CCC", NOW - timedelta(hours=20)),
                              "BBB": history("BBB", "DDD", NOW - timedelta(days=3), base=200)}}

    def test_archive_only_before_kickoff_and_only_on_change(self):
        start = NOW + timedelta(hours=3)
        f = self.fetch([game(1, "BBB", "AAA", start)])
        _, written, _, _ = E.predict(NOW, f)
        self.assertEqual(written, 1)
        _, written, _, _ = E.predict(NOW + timedelta(minutes=10), f)
        self.assertEqual(written, 0)  # same prediction, no new revision
        f2 = self.fetch([game(1, "BBB", "AAA", start)], {(1, "AAA"): {"status": "confirmed", "goalie": "G", "goalieId": "1"}})
        _, written, _, _ = E.predict(NOW + timedelta(minutes=20), f2)
        self.assertEqual(written, 1)  # goalie confirmed -> new revision
        live = self.fetch([game(1, "BBB", "AAA", start, "LIVE")])
        preds, written, _, _ = E.predict(start + timedelta(minutes=5), live)
        self.assertEqual(written, 0)
        self.assertTrue(preds[0]["locked"])
        self.assertEqual(len(E.read_jsonl(E.archive_path("2026-12-04"))), 2)

    def test_factors_captured_with_prediction(self):
        start = NOW + timedelta(hours=3)
        f = self.fetch([game(1, "BBB", "AAA", start)])
        f["schedules"]["AAA"].append(game(1, "BBB", "AAA", start))
        preds, _, _, _ = E.predict(NOW, f)
        fx = preds[0]["factors"]
        self.assertEqual(fx["version"], "factorlab-v1")
        self.assertTrue(fx["home"]["b2b"])
        self.assertEqual(fx["diff"]["b2b"], 1)

    def test_back_to_back_detected(self):
        f = self.fetch([game(1, "BBB", "AAA", NOW + timedelta(hours=3))])
        preds, _, _, _ = E.predict(NOW, f)
        self.assertTrue(preds[0]["inputs"]["b2bHome"])   # AAA played 23 h before
        self.assertFalse(preds[0]["inputs"]["b2bAway"])

    def test_finalize_scores_last_pregame_revision(self):
        start = NOW + timedelta(hours=1)
        E.predict(NOW, self.fetch([game(1, "BBB", "AAA", start)]))
        after = start + timedelta(hours=3)
        final = {("score", d): {"games": [game(1, "BBB", "AAA", start, "OFF", 2, 4)]}
                 for d in ("2026-12-04", "2026-12-03", "2026-12-02", "2026-12-01")}
        self.assertEqual(E.finalize(after, final), 1)
        self.assertEqual(E.finalize(after, final), 0)  # no duplicates
        [res] = E.read_jsonl(E.DATA / "results.jsonl")
        self.assertEqual(res["score"], "2:4")
        self.assertIn(res["core43se"]["pick"], ("home", "away"))
        acc = E.summarize([res])
        self.assertEqual(acc["core43se"]["games"], 1)

    def test_overtime_counts_as_regulation_draw(self):
        rec = {"gameId": 1, "gameDate": "d", "away": "A", "home": "H", "predictionAt": "x", "kickoff": "y", "sha256": "z",
               "core31": E.outcome(3, 3), "core43se": E.outcome(3, 3)}
        res = E.score_game(rec, game(1, "A", "H", NOW, "OFF", 3, 4, "OT"))
        self.assertAlmostEqual(res["core43se"]["brier"], E.brier3(rec["core43se"], "regDraw"), places=4)


class TwoSources(unittest.TestCase):
    RW = {"name": "Joel Hofer", "status": "projected", "source": "rotowire"}

    def test_agreeing_sources_take_confirmation_from_either(self):
        m = E.merge_starter(self.RW, {"name": "Joel Hofer", "status": "confirmed", "source": "dailyfaceoff"})
        self.assertEqual((m["status"], m["sources"]), ("confirmed", ["dailyfaceoff", "rotowire"]))

    def test_names_normalised(self):
        m = E.merge_starter({"name": "Leevi Meriläinen", "status": "projected", "source": "rotowire"},
                            {"name": "Leevi Merilainen", "status": "projected", "source": "dailyfaceoff"})
        self.assertEqual(m["status"], "projected")

    def test_disagreement_without_confirmation_is_unknown(self):
        m = E.merge_starter(self.RW, {"name": "Jordan Binnington", "status": "projected", "source": "dailyfaceoff"})
        self.assertEqual(m["status"], "unknown")

    def test_confirmed_beats_other_sources_guess(self):
        m = E.merge_starter(self.RW, {"name": "Jordan Binnington", "status": "confirmed", "source": "dailyfaceoff"})
        self.assertEqual((m["name"], m["status"]), ("Jordan Binnington", "confirmed"))

    def test_only_second_source_available(self):
        g = {"id": 7, "gameDate": "2026-12-04", "awayTeam": {"abbrev": "CHI"}, "homeTeam": {"abbrev": "STL"}}
        goalies = {"99": {"name": "Joel Hofer", "gsax": 10.0, "shots": 500, "gsaxPerShot": 0.02}}
        df = {("2026-12-04", "CHI", "STL", "STL"): {"name": "Joel Hofer", "status": "confirmed", "source": "dailyfaceoff"}}
        info = E.starter_for(g, "STL", {}, goalies, df)
        self.assertEqual((info["status"], info["goalieId"], info["gsax"]), ("confirmed", "99", 10.0))


class Cache(unittest.TestCase):
    def test_cache_and_fallback(self):
        tmp = Path(tempfile.mkdtemp()); old = E.CACHE; E.CACHE = tmp
        try:
            calls = []
            self.assertEqual(E.cached("k", 600, lambda: calls.append(1) or {"v": 1}), {"v": 1})
            self.assertEqual(E.cached("k", 600, lambda: calls.append(1) or {"v": 2}), {"v": 1})
            self.assertEqual(len(calls), 1)
            def boom():
                raise OSError("down")
            self.assertEqual(E.cached("k", 0, boom), {"v": 1})   # expired + source down -> last good
        finally:
            E.CACHE = old


class Starters(unittest.TestCase):
    def test_stale_starters_ignored(self):
        tmp = Path(tempfile.mkdtemp()); old = E.ROOT; E.ROOT = tmp
        try:
            (tmp / "rotowire_goalies.json").write_text(json.dumps({"updatedAt": "2026-11-30T10:00:00Z", "games": [{"gameId": 1, "team": "AAA", "status": "confirmed"}]}))
            starters, at = E.load_starters(NOW)
            self.assertEqual(starters, {})
            self.assertEqual(at, "2026-11-30T10:00:00Z")
            (tmp / "rotowire_goalies.json").write_text(json.dumps({"updatedAt": "2026-12-04T19:30:00Z", "games": [{"gameId": 1, "team": "AAA", "status": "confirmed"}]}))
            starters, _ = E.load_starters(NOW)
            self.assertIn((1, "AAA"), starters)
        finally:
            E.ROOT = old


if __name__ == "__main__":
    unittest.main()
