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


if __name__ == "__main__":
    unittest.main()
