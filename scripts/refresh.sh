#!/usr/bin/env bash
# One refresh cycle. Decides per source whether it is due, runs it, repairs per
# team and computes CORE 4.3. No git here – publishing is done by the workflow.
# Every source may fail on its own; the previous good data then stays.
set -u
cd "$(dirname "$0")/.."
STATE=.state; mkdir -p "$STATE"
NOW=$(date -u +%s)

# Game window (US evening incl. matinees): 15:00–06:00 UTC -> denser updates.
H=$((10#$(date -u +%H)))
if [ "$H" -ge 15 ] || [ "$H" -lt 6 ]; then WINDOW=1; else WINDOW=0; fi

due() { # due <name> <seconds>
  local f="$STATE/last_$1"; local last=0
  [ -f "$f" ] && last=$(cat "$f")
  [ $((NOW - last)) -ge "$2" ]
}
done_() { echo "$NOW" > "$STATE/last_$1"; }
step() { local name="$1"; shift; local t0=$SECONDS
  if "$@" >/tmp/step.log 2>&1; then echo "  ok   $name ($((SECONDS-t0))s)"; return 0
  else echo "  FAIL $name ($((SECONDS-t0))s)"; tail -n 4 /tmp/step.log | sed 's/^/       /'; return 1; fi; }

# Snapshot of what is published now = fallback for anything that fails below.
PUB="$(mktemp -d)"
for f in lineups.json lineup_core_report.json starting_goalies.json rotowire_goalies.json nhl_goalies.json; do
  [ -f "$f" ] && cp "$f" "$PUB/$f"
done

if due news 1800;    then step news    python scripts/update_nhl_news.py && done_ news; fi
if due rosters 1800; then step rosters python scripts/update_rosters.py  && done_ rosters; fi

LINEUP_EVERY=$([ "$WINDOW" = 1 ] && echo 300 || echo 900)
if due lineups "$LINEUP_EVERY"; then
  step lineups  bash -c 'python scripts/update_lineups.py && python scripts/lineup_core_v2.py' && done_ lineups
  step coverage python scripts/check_lineups_coverage.py
fi
if due lastlines 3600; then step "last-game lines" python scripts/update_last_game_lines.py && done_ lastlines; fi

GOALIE_EVERY=$([ "$WINDOW" = 1 ] && echo 60 || echo 600)
if due goalies "$GOALIE_EVERY"; then
  step "goalies RotoWire" bash -c 'python scripts/update_starting_goalies.py || true; python scripts/parse_rotowire_goalies.py && python scripts/publish_rotowire_goalies.py' && done_ goalies
  step "goalie catalog"   python scripts/build_goalie_catalog.py
fi

step "publish gate" python scripts/publish_gate.py --baseline-dir "$PUB"
step "CORE 4.3 SE"  python core43se/engine.py
# Factor Lab: hourly, or immediately when the report is missing or its code changed.
FL_HASH=$(cat factorlab/*.py | sha1sum | cut -c1-12)
if due factorlab 3600 || [ ! -f FACTOR_LAB.md ] || [ "$(cat "$STATE/factorlab_code" 2>/dev/null)" != "$FL_HASH" ]; then
  step "Factor Lab" python -m factorlab && done_ factorlab && echo "$FL_HASH" > "$STATE/factorlab_code"
fi
rm -rf "$PUB"
echo "$WINDOW" > "$STATE/window"
exit 0
