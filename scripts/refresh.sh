#!/usr/bin/env bash
# One refresh cycle: fetch everything, repair per team, CORE 4.3, commit + push.
# Every fetch step may fail on its own; nothing here stops the whole update.
set -u
cd "$(dirname "$0")/.."
CYCLE="${1:-0}"
step() { local name="$1"; shift; local t0=$SECONDS; if "$@" >"/tmp/step.log" 2>&1; then echo "  ok   ${name} ($((SECONDS-t0))s)"; else echo "  FAIL ${name} ($((SECONDS-t0))s)"; tail -n 5 /tmp/step.log | sed 's/^/       /'; fi; }

# Copy of what is published now = fallback for anything that fails below.
PUB="$(mktemp -d)"
for f in lineups.json lineup_core_report.json starting_goalies.json rotowire_goalies.json nhl_goalies.json; do
  git show "HEAD:$f" > "$PUB/$f" 2>/dev/null || true
done

# Slow-changing sources only every 10th cycle (~30 min); goalies + lineups every cycle.
if [ $((CYCLE % 10)) -eq 0 ]; then
  step "news"    python scripts/update_nhl_news.py
  step "rosters" python scripts/update_rosters.py
fi
step "lineups"           bash -c 'python scripts/update_lineups.py && python scripts/lineup_core_v2.py'
[ $((CYCLE % 10)) -eq 0 ] && step "last-game lines" python scripts/update_last_game_lines.py
step "coverage"          python scripts/check_lineups_coverage.py
step "goalies RotoWire"  bash -c 'python scripts/update_starting_goalies.py || true; python scripts/parse_rotowire_goalies.py && python scripts/publish_rotowire_goalies.py'
step "goalie catalog"    python scripts/build_goalie_catalog.py
step "publish gate"      python scripts/publish_gate.py --baseline-dir "$PUB"
step "CORE 4.3"          python core43/engine.py
rm -rf "$PUB"

# Publish: only data files, always on top of the newest remote commit.
# The bot is the only writer of data files, so this never conflicts and never
# reverts code that someone pushed in the meantime.
publish() {
  git fetch -q origin "$BRANCH" || return 1
  git reset -q --soft "origin/$BRANCH"      # move onto remote, keep our files
  git reset -q                              # index = remote
  git add -A -- '*.json'; [ -d data ] && git add -A -- data
  if git diff --cached --quiet; then echo "  no changes"; git checkout -q -- . 2>/dev/null; return 0; fi
  git -c user.name=banger-bot -c user.email=banger-bot@users.noreply.github.com commit -q -m "data: $(date -u +%Y-%m-%dT%H:%MZ)"
  git push -q origin "HEAD:$BRANCH"
}
for i in 1 2 3; do
  if publish; then echo "  published"; git checkout -q -- . 2>/dev/null; exit 0; fi
  sleep 5
done
echo "  push failed (will retry next cycle)"
