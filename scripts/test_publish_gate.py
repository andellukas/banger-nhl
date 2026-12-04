import json
import tempfile
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from scripts.publish_gate import gate_goalies, gate_lineups

NOW = datetime(2026, 12, 4, 15, 0, tzinfo=timezone.utc)


def team(pub, fwd=4, dfn=3, tag="x"):
    return {"publishedAt": pub.isoformat(),
            "forwards": [[f"{tag}F{i}a", f"{tag}F{i}b", f"{tag}F{i}c"] for i in range(fwd)],
            "defense": [[f"{tag}D{i}a", f"{tag}D{i}b"] for i in range(dfn)]}


def diag(t):
    return {"forwardLines": len(t["forwards"]), "defensePairs": len(t["defense"]),
            "complete": len(t["forwards"]) == 4 and len(t["defense"]) == 3}


def write(folder, teams):
    folder.mkdir(parents=True, exist_ok=True)
    (folder / "lineups.json").write_text(json.dumps({"teams": teams}))
    (folder / "lineup_core_report.json").write_text(json.dumps({"teams": {k: diag(v) for k, v in teams.items()}, "summary": {}}))


class Gate(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.root, self.base = self.tmp / "new", self.tmp / "old"
        old = NOW - timedelta(days=5)
        self.old = {f"t{i}": team(old, tag=f"o{i}") for i in range(32)}
        write(self.base, self.old)

    def test_one_bad_team_does_not_block_others(self):
        new = {k: team(NOW - timedelta(hours=1), tag="n" + k) for k in self.old}
        new["t3"]["forwards"][0] = ["only", "two"]
        write(self.root, new)
        lineups, report, kept = gate_lineups(self.root, self.base, NOW)
        self.assertEqual(kept, {"t3": "malformed forwards line"})
        self.assertEqual(lineups["teams"]["t3"], self.old["t3"])
        self.assertEqual(lineups["teams"]["t4"], new["t4"])
        self.assertEqual(report["summary"]["complete"], 32)

    def test_old_team_unchanged_is_fine(self):
        new = {k: team(NOW - timedelta(hours=1), tag="n" + k) for k in self.old}
        new["t5"] = self.old["t5"]  # 5 days old source, nothing newer: published as is
        write(self.root, new)
        _, _, kept = gate_lineups(self.root, self.base, NOW)
        self.assertEqual(kept, {})

    def test_older_source_than_published_is_rejected(self):
        new = {k: team(NOW - timedelta(hours=1), tag="n" + k) for k in self.old}
        new["t1"] = team(NOW - timedelta(days=9), tag="stale")
        write(self.root, new)
        lineups, _, kept = gate_lineups(self.root, self.base, NOW)
        self.assertEqual(kept["t1"], "older source than published")
        self.assertEqual(lineups["teams"]["t1"], self.old["t1"])

    def test_duplicate_player(self):
        new = {k: team(NOW, tag="n" + k) for k in self.old}
        new["t2"]["defense"][0] = ["nt2F0a", "x"]
        write(self.root, new)
        _, _, kept = gate_lineups(self.root, self.base, NOW)
        self.assertEqual(kept, {"t2": "duplicate player"})

    def test_broken_export_keeps_everything(self):
        write(self.root, {"t1": team(NOW)})
        lineups, _, kept = gate_lineups(self.root, self.base, NOW)
        self.assertIn("*", kept)
        self.assertEqual(lineups["teams"], self.old)

    def test_broken_goalie_file_restored(self):
        self.root.mkdir(parents=True, exist_ok=True)
        (self.base / "rotowire_goalies.json").write_text('{"updatedAt":"2026-12-04T10:00:00Z","games":[]}')
        (self.root / "rotowire_goalies.json").write_text("{broken")
        kept = gate_goalies(self.root, self.base, NOW)
        self.assertIn("rotowire_goalies.json", kept)
        self.assertEqual(json.loads((self.root / "rotowire_goalies.json").read_text())["games"], [])


if __name__ == "__main__":
    unittest.main()
