import copy
import math
import random
import unittest
from datetime import datetime, timedelta, timezone

from factorlab import factors as F
from factorlab import report as R
from factorlab import stats as S

T0 = datetime(2026, 10, 7, 23, 0, tzinfo=timezone.utc)
VENUES = F.load_venues()


def g(gid, home, away, start, hs=None, as_=None, period="REG", venue=None, tz="America/Toronto"):
    rec = {"id": gid, "date": start.date().isoformat(), "start": start.isoformat().replace("+00:00", "Z"),
           "home": home, "away": away, "state": "OFF" if hs is not None else "FUT",
           "venue": venue or F.HOME_ARENA[home], "tz": tz, "neutral": False, "period": period}
    if hs is not None:
        rec["hs"], rec["as"] = hs, as_
    return rec


class NoLookahead(unittest.TestCase):
    def setUp(self):
        self.h = [g(1, "TOR", "MTL", T0, 3, 2), g(2, "BOS", "TOR", T0 + timedelta(days=1), 1, 4),
                  g(3, "TOR", "BOS", T0 + timedelta(days=3), 2, 5), g(4, "MTL", "TOR", T0 + timedelta(days=5), 0, 1)]

    def test_target_and_future_results_do_not_change_factors(self):
        target = self.h[2]
        before = F.game_factors(target, self.h, VENUES)
        changed = copy.deepcopy(self.h)
        changed[2]["hs"], changed[2]["as"] = 9, 0           # target result
        changed[3]["hs"], changed[3]["as"] = 8, 0           # later game
        self.assertEqual(F.game_factors(changed[2], changed, VENUES), before)

    def test_schedule_factors(self):
        fx = F.side_factors(self.h[1], "TOR", self.h, VENUES)   # TOR at BOS, 24 h after home game
        self.assertTrue(fx["b2b"])
        self.assertEqual(fx["rest_days"], 0)
        self.assertEqual(fx["road_streak"], 1)
        self.assertGreater(fx["travel_km"], 600)                  # Toronto -> Boston ~ 690 km
        self.assertLess(fx["travel_km"], 800)
        fx3 = F.side_factors(self.h[2], "TOR", self.h, VENUES)
        self.assertFalse(fx3["b2b"])
        self.assertEqual(fx3["rest_days"], 1)
        self.assertEqual(fx3["gp"], 2)
        self.assertAlmostEqual(fx3["gf_pg"], 3.5)
        self.assertEqual(fx3["h2h_gd"], 3)                        # won 4:1 at BOS

    def test_three_in_four_and_points(self):
        h = [g(1, "TOR", "MTL", T0, 2, 3, "OT"), g(2, "TOR", "BOS", T0 + timedelta(days=1), 1, 0),
             g(3, "TOR", "OTT", T0 + timedelta(days=3))]
        fx = F.side_factors(h[2], "TOR", h, VENUES)
        self.assertTrue(fx["three_in_four"])
        self.assertAlmostEqual(fx["pts_pct"], 3 / 4)               # OT loss = 1 point, win = 2

    def test_missing_is_none_not_zero(self):
        fx = F.side_factors(self.h[0], "TOR", self.h, VENUES)
        self.assertIsNone(fx["gf_pg"])
        self.assertIsNone(fx["travel_km"])
        self.assertEqual(F.game_factors(self.h[0], self.h, VENUES)["diff"]["gf_pg"], None)


class Stats(unittest.TestCase):
    def test_logistic_recovers_sign(self):
        rnd = random.Random(1)
        X = [[rnd.gauss(0, 1)] for _ in range(600)]
        y = [int(rnd.random() < S.sigmoid(1.2 * x[0])) for x in X]
        w = S.fit_logistic(X, y, l2=0.01)
        self.assertGreater(w[1], 0.8)

    def test_pearson_ci(self):
        rnd = random.Random(2)
        xs = [rnd.gauss(0, 1) for _ in range(400)]
        c = S.pearson(xs, [x + rnd.gauss(0, 1) for x in xs])
        self.assertGreater(c["lo"], 0.5)
        n = S.pearson(xs, [rnd.gauss(0, 1) for _ in xs])
        self.assertLess(n["lo"], 0)
        self.assertGreater(n["hi"], 0)


def simulated_league(seed=3, days=150):
    """32 teams with hidden strength; back-to-back costs 0.5 goals. Factor Lab must find both."""
    rnd = random.Random(seed)
    teams = sorted(F.HOME_ARENA)
    strength = {t: rnd.gauss(0, 0.35) for t in teams}
    hist, gid, last = [], 1, {}
    for day in range(days):
        rnd.shuffle(teams)
        for i in range(0, 12, 2):
            home, away = teams[i], teams[i + 1]
            start = T0 + timedelta(days=day)
            lh = 3.0 + strength[home] - strength[away] + 0.15
            la = 3.0 + strength[away] - strength[home]
            if last.get(home) == day - 1:
                lh -= 0.5
            if last.get(away) == day - 1:
                la -= 0.5
            hs = sum(1 for _ in range(200) if rnd.random() < max(0.2, lh) / 200)
            as_ = sum(1 for _ in range(200) if rnd.random() < max(0.2, la) / 200)
            period = "REG"
            if hs == as_:
                period = "OT"
                hs += rnd.random() < 0.52
                as_ += hs == as_
            hist.append(g(gid, home, away, start, hs, as_, period))
            last[home] = last[away] = day
            gid += 1
    return hist


class EndToEnd(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.rows = F.backfill(simulated_league(), VENUES)
        cls.rep = R.build(cls.rows)

    def test_finds_real_effects(self):
        by = {f["id"]: f for f in self.rep["factors"]}
        self.assertGreater(self.rep["games"], 800)
        self.assertGreater(by["gd_pg"]["corr"]["lo"], 0)          # team strength matters
        self.assertGreater(by["b2b"]["corr"]["hi"] * -1, -0.2)     # sign: home b2b - away b2b -> worse
        self.assertLess(by["b2b"]["corr"]["r"], 0)
        self.assertGreater(by["b2b"]["gainOverCore"], 0)          # CORE 3.1 knows nothing about fatigue

    def test_no_effect_for_noise(self):
        by = {f["id"]: f for f in self.rep["factors"]}
        self.assertIn(by["tz_shift_h"]["verdict"], ("bez prokázaného vlivu", "slabá souvislost", "málo dat"))

    def test_combined_beats_home_rate(self):
        ll = self.rep["combined"]["logLoss"]
        self.assertLess(ll["core31"], ll["homeRateOnly"])

    def test_markdown(self):
        md = R.markdown(self.rep)
        self.assertIn("Factor Lab", md)
        self.assertIn("Kombinovaný model", md)


if __name__ == "__main__":
    unittest.main()
