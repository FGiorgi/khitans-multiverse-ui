#!/usr/bin/env bash
# Every automated check, in order. Run from anywhere: tools/check.sh [--update-baseline]
#   1 agnostic audit · 2 smoke tests (bare/full × 2 fake systems × GM-EN/player-IT, + theme off)
#   3 Italian audit · 4 visual + contrast checks (real browser) with build-to-build screenshot compare
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/.." && pwd); T="$ROOT/tools"; FAIL=0
[ -d "$T/node_modules/jsdom" ] || (cd "$T" && npm i --silent)
step() { echo; echo "──── $1"; }
smoke() { local out rc; out=$(node "$T/smoke.mjs" "$ROOT" "$@" 2>&1); rc=$?; echo "$out" | grep -E "^==|^built-in|PROBLEMS|^  \[|^OK|unmocked"; [ $rc -eq 0 ] || FAIL=1; }
step "1 agnostic audit";  node "$T/agnostic-audit.mjs" "$ROOT" || FAIL=1
step "2 smoke tests"
for SYS in test-system-alpha test-system-beta; do for MODE in "" --full; do
  smoke --system $SYS $MODE
  smoke --system $SYS $MODE --player --lang it
done; done
smoke --off
step "3 Italian audit";   node "$T/i18n-audit.mjs" "$ROOT" --prefix KMUI || FAIL=1
step "4 visual + contrast"; node "$T/visual.mjs" "$ROOT" ${1:+--update} || FAIL=1
echo; [ $FAIL -eq 0 ] && echo "ALL CHECKS PASSED" || echo "SOME CHECKS FAILED"
exit $FAIL
