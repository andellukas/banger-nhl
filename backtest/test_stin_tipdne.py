"""Kontroly stínového Tipu dne (stin-tipdne-v1.0): python -m unittest backtest.test_stin_tipdne"""
import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from backtest import stin_tipdne as S


def _g(gid, start, home, away, hs, as_, season=20262027):
    return {"id": gid, "season": season, "start": start, "date": start[:10], "home": home, "away": away,
            "homeScore": hs, "awayScore": as_, "homeWin": int(hs > as_)}


def _rec(gid, day, start, home, away, p, pa, ph=0.6, gk=None, pg=0.6):
    return {"gameId": gid, "gameDate": day, "start": start, "home": home, "away": away, "predictedAt": pa,
            "probs": {S.MODEL: p, S.GOLY: pg}, "goalies": gk or {home: [1, "confirmed"], away: [2, "confirmed"]},
            "market": {"pHome": ph, "decHome": round(0.95 / ph, 3), "decAway": round(0.95 / (1 - ph), 3), "source": "test"}}


class StinTipDne(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        root = Path(self.tmp.name)
        self.old = (S.SHADOW, S.OUT, S.KURZY_RAW, S.START)
        S.SHADOW = root / "data" / "shadow"; S.OUT = S.SHADOW / "tip_dne_stin"; S.KURZY_RAW = S.SHADOW / "kurzy_cz"
        S.START = "2027-01-10"
        S.SHADOW.mkdir(parents=True)

    def tearDown(self):
        S.SHADOW, S.OUT, S.KURZY_RAW, S.START = self.old
        self.tmp.cleanup()

    def _pis(self, den, recs):
        with (S.SHADOW / f"{den}.jsonl").open("w") as fh:
            for r in recs:
                fh.write(json.dumps(r) + "\n")

    def test_podklady_elo_bez_uniku(self):
        games = [_g(i, f"2026-12-{10 + i:02d}T00:00:00Z", "AAA", "BBB", 5, 1) for i in range(1, 8)]
        xg = {g["id"]: {"starters": {"home": 11 if g["id"] != 7 else 12, "away": 21}} for g in games}
        S.zapis_podklady(games, xg, datetime(2026, 12, 20, tzinfo=timezone.utc))
        pod = json.loads((S.OUT / "podklady.json").read_text())
        k7 = datetime(2026, 12, 17, tzinfo=timezone.utc)
        # Elo před 7. zápasem nesmí obsahovat jeho výsledek
        self.assertLess(S.elo_pred(pod, "AAA", k7), pod["tymy"]["AAA"]["elo"])
        self.assertEqual(S.jednicka(pod, "AAA", k7), 11)
        self.assertIsNone(S.jednicka(pod, "AAA", datetime(2026, 12, 14, tzinfo=timezone.utc)))   # < 5 startů

    def test_vyber_a_vyhodnoceni(self):
        den = "2027-01-10"
        # A: 70 %, ale tým hrál včera večer (b2b) → R2 ho přeskočí; B: 66 % → Tip dne; C: 60 % pod prahem
        self._pis("2027-01-09", [_rec(1, "2027-01-09", "2027-01-10T00:00:00Z", "AAA", "XXX", 0.5, "2027-01-09T15:00:00+00:00")])
        self._pis(den, [
            _rec(2, den, "2027-01-11T00:00:00Z", "AAA", "YYY", 0.70, "2027-01-10T14:00:00+00:00"),
            _rec(3, den, "2027-01-11T00:30:00Z", "CCC", "BBB", 0.34, "2027-01-10T14:00:00+00:00", ph=0.40),   # hosté BBB 66 %
            _rec(3, den, "2027-01-11T00:30:00Z", "CCC", "BBB", 0.34, "2027-01-10T23:00:00+00:00", ph=0.37),   # kurz se pohnul k nám
            _rec(4, den, "2027-01-11T01:00:00Z", "DDD", "EEE", 0.60, "2027-01-10T14:00:00+00:00"),
        ])
        now = datetime(2027, 1, 11, 12, tzinfo=timezone.utc)
        with (S.SHADOW / "results.jsonl").open("w") as fh:
            for gid, hw in ((2, 1), (3, 0), (4, 1)):
                fh.write(json.dumps({"gameId": gid, "homeWin": hw, "homeScore": 3 if hw else 1, "awayScore": 1 if hw else 3}) + "\n")
        s = S.beh(now)
        d = json.loads((S.OUT / f"{den}.json").read_text())
        t = d["vyber"]["R2"]["zaver"]["tip"]
        self.assertEqual(t["tym"], "BBB")
        self.assertTrue(t["trefa"])
        self.assertAlmostEqual(t["zisk"], round(100 * (round(0.95 / 0.63, 3) - 1), 1))
        self.assertFalse(t["zruseno"])
        self.assertTrue(d["zapasy"]["2"]["zaver"]["b2b"])
        self.assertEqual(d["vyber"]["T0"]["zaver"]["tip"]["tym"], "AAA")   # T0: výhoda 70 − 60 = 10 b. (b2b T0 nehlídá)
        self.assertEqual(s["souhrn"]["R2"]["zaver"]["tipu"], 1)
        self.assertTrue(d["uzavreno"])

    def test_zruseno_pri_pohybu_proti(self):
        den = "2027-01-10"
        self._pis(den, [
            _rec(5, den, "2027-01-11T00:00:00Z", "AAA", "BBB", 0.72, "2027-01-10T14:00:00+00:00", ph=0.70),
            _rec(5, den, "2027-01-11T00:00:00Z", "AAA", "BBB", 0.72, "2027-01-10T23:00:00+00:00", ph=0.67),
        ])
        S.beh(datetime(2027, 1, 10, 23, 30, tzinfo=timezone.utc))
        t = json.loads((S.OUT / f"{den}.json").read_text())["vyber"]["R2"]["zaver"]["tip"]
        self.assertTrue(t["zruseno"])
        self.assertAlmostEqual(t["pohyb"], -0.03, places=4)


if __name__ == "__main__":
    unittest.main()
