import unittest

from scripts.publish_rotowire_goalies import preserve_explicit_confirmation
from scripts.data_13_game_identity import reconcile_source_claims


class RotoWireConfirmed(unittest.TestCase):
    def test_status_page_confirmation_is_kept(self):
        r = preserve_explicit_confirmation({"status": "confirmed", "goalie": "Colten Ellis"})
        self.assertEqual(r["status"], "confirmed")
        self.assertEqual(r["confirmationBasis"], "rotowire_status_page")

    def test_projected_stays_projected(self):
        r = preserve_explicit_confirmation({"status": "projected", "confirmationBasis": "x"})
        self.assertEqual(r["status"], "projected")
        self.assertNotIn("confirmationBasis", r)

    def test_article_confirmation_untouched(self):
        r = preserve_explicit_confirmation({"status": "confirmed", "confirmationBasis": "explicit_pregame_report",
                                            "confirmationEvidence": "Ellis will start."})
        self.assertEqual(r["confirmationBasis"], "explicit_pregame_report")

    def test_reconcile_keeps_status_page_confirmation(self):
        base = {"gameId": 1, "date": "2026-12-04", "team": "BUF", "goalie": "Colten Ellis"}
        res, reason = reconcile_source_claims([
            {**base, "status": "projected"},
            {**base, "status": "confirmed", "confirmationBasis": "rotowire_status_page",
             "confirmationEvidence": "RotoWire Starting Goalies: Confirmed"}])
        self.assertIsNone(reason)
        self.assertEqual(res["status"], "confirmed")


    def test_confirmation_beats_projection(self):
        # goalies-v1.2 (Petr 11. 12.: Daccord potvrzený, u nás pořád Kokko z projekce NHL.com)
        import datetime, json, tempfile
        from pathlib import Path
        from zoneinfo import ZoneInfo
        import scripts.publish_rotowire_goalies as P
        now = datetime.datetime.now(datetime.timezone.utc)
        today = now.astimezone(ZoneInfo("America/New_York")).date().isoformat()
        start = (now + datetime.timedelta(hours=2)).isoformat().replace("+00:00", "Z")
        checked = (now - datetime.timedelta(minutes=5)).isoformat().replace("+00:00", "Z")
        with tempfile.TemporaryDirectory() as d:
            root = Path(d)
            teams = {f"T{i}": {"abbrev": f"T{i}", "goalies": [f"G{i}"], "playerIds": {f"G{i}": i}} for i in range(10)}
            teams["SEA"] = {"abbrev": "SEA", "goalies": ["Joey Daccord", "Nikke Kokko"], "playerIds": {"Joey Daccord": 1, "Nikke Kokko": 2}}
            matches = [{"team": f"T{i}", "goalie": f"G{i}", "status": "projected", "date": today, "gameId": 100 + i, "startTimeUTC": start} for i in range(10)]
            matches.append({"team": "SEA", "goalie": "Joey Daccord", "status": "confirmed", "date": today, "gameId": 7, "startTimeUTC": start})
            (root / "rotowire_goalies_diagnostic.json").write_text(json.dumps({"matchedCount": 11, "source": "rw", "checkedAt": checked, "matches": matches}))
            (root / "nhl_rosters.json").write_text(json.dumps({"teams": teams}))
            (root / "starting_goalies.json").write_text(json.dumps({"date": today, "teams": {"SEA": {"name": "Nikke Kokko", "status": "projected", "date": today, "gameId": 7, "sourceLabel": "NHL.com projected lineup"}}, "conflicts": []}))
            old_root = P.ROOT; P.ROOT = root
            try:
                P.main()
            finally:
                P.ROOT = old_root
            out = json.loads((root / "starting_goalies.json").read_text())
        self.assertEqual(out["teams"]["SEA"]["name"], "Joey Daccord")
        self.assertEqual(out["teams"]["SEA"]["status"], "confirmed")
        # stránky brankáře se sporem schovají – vyřešený spor proto nesmí zůstat v conflicts (goalies-v1.3)
        self.assertFalse([c for c in out["conflicts"] if c.get("team") == "SEA"])


if __name__ == "__main__":
    unittest.main()
