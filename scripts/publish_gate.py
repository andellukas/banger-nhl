"""Per-team publish gate: repair instead of blocking.

The old gate (lineups_reliability.py) rejected the whole 32-team refresh when a
single team looked suspicious, so nothing reached the web for days.

This gate checks every team separately. A team that fails keeps its last
published entry (from the baseline = version in git HEAD); all other teams are
published. Goalie files are checked separately and never block lineups.

Usage:  python scripts/publish_gate.py --baseline-dir <dir with HEAD copies>
Writes publish_gate.json with what was kept and why. Exit code is always 0
unless the input files are unreadable.
"""
import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

LINEUP_FILES = ("lineups.json", "lineup_core_report.json")
GOALIE_FILES = ("starting_goalies.json", "rotowire_goalies.json", "nhl_goalies.json")


def parse_time(value):
    stamp = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    if stamp.tzinfo is None:
        raise ValueError("timestamp without timezone")
    return stamp


def team_problem(team, diag, previous, now):
    """Return a reason string when this team must keep its previous entry."""
    if not isinstance(team, dict) or not isinstance(diag, dict):
        return "missing entry"
    players = []
    for group, size, limit in (("forwards", 3, 4), ("defense", 2, 3)):
        lines = team.get(group)
        if not isinstance(lines, list) or len(lines) > limit:
            return f"invalid {group}"
        for line in lines:
            if not isinstance(line, list) or len(line) != size or any(not isinstance(p, str) or not p.strip() for p in line):
                return f"malformed {group} line"
            players.extend(p.strip().casefold() for p in line)
    if len(players) != len(set(players)):
        return "duplicate player"
    if diag.get("forwardLines") != len(team["forwards"]) or diag.get("defensePairs") != len(team["defense"]):
        return "report mismatch"
    try:
        published = parse_time(team.get("publishedAt"))
    except (TypeError, ValueError):
        return "invalid publishedAt"
    if published > now + timedelta(minutes=5):
        return "publishedAt in the future"
    if previous and previous.get("publishedAt"):
        try:
            if published < parse_time(previous["publishedAt"]):
                return "older source than published"
        except (TypeError, ValueError):
            pass
    return None


def complete(team, diag):
    return diag.get("complete") is True


def gate_lineups(root, base, now):
    new_l = json.loads((root / "lineups.json").read_text(encoding="utf-8"))
    new_r = json.loads((root / "lineup_core_report.json").read_text(encoding="utf-8"))
    old_l = json.loads((base / "lineups.json").read_text(encoding="utf-8")) if (base / "lineups.json").exists() else {"teams": {}}
    old_r = json.loads((base / "lineup_core_report.json").read_text(encoding="utf-8")) if (base / "lineup_core_report.json").exists() else {"teams": {}}
    kept = {}
    teams, diags = new_l.get("teams", {}), new_r.get("teams", {})
    if len(teams) < 30:  # structurally broken export: keep everything as it was
        return old_l, old_r, {"*": f"only {len(teams)} teams in export"}
    for key in sorted(set(teams) | set(old_l.get("teams", {}))):
        previous = old_l.get("teams", {}).get(key)
        reason = team_problem(teams.get(key), diags.get(key), previous, now)
        if reason:
            kept[key] = reason
            if previous is not None:
                teams[key] = previous
                if key in old_r.get("teams", {}):
                    diags[key] = old_r["teams"][key]
            else:
                teams.pop(key, None)
                diags.pop(key, None)
    done = sum(1 for k in teams if complete(teams[k], diags.get(k, {})))
    new_r["summary"] = {**new_r.get("summary", {}), "teams": len(teams), "complete": done,
                        "incomplete": len(teams) - done, "missing": max(0, 32 - len(teams))}
    return new_l, new_r, kept


def gate_goalies(root, base, now):
    """Keep the previous goalie files when the new ones are missing or broken."""
    kept = {}
    for name in GOALIE_FILES:
        path = root / name
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            if name != "nhl_goalies.json":
                parse_time(data["updatedAt"])
        except (OSError, ValueError, KeyError, TypeError) as err:
            kept[name] = f"{type(err).__name__}"
            if (base / name).exists():
                path.write_bytes((base / name).read_bytes())
    return kept


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=Path("."))
    ap.add_argument("--baseline-dir", type=Path, required=True)
    a = ap.parse_args()
    now = datetime.now(timezone.utc)
    lineups, report, kept_teams = gate_lineups(a.root, a.baseline_dir, now)
    (a.root / "lineups.json").write_text(json.dumps(lineups, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (a.root / "lineup_core_report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    kept_goalies = gate_goalies(a.root, a.baseline_dir, now)
    result = {"checkedAt": now.isoformat(), "keptPreviousTeams": kept_teams, "keptPreviousGoalieFiles": kept_goalies,
              "publishedTeams": len(lineups.get("teams", {})), "complete": report["summary"]["complete"]}
    (a.root / "publish_gate.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(result, ensure_ascii=False))


if __name__ == "__main__":
    main()
