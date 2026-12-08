#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"

# Two phases, run separately so a failure names itself: collecting coverage and running the suite is
# a different kind of failure from the gate rejecting the report it produced.
#
# Under CI the failing phase and the tail of its output are re-emitted as a workflow annotation. A
# test host that dies during discovery writes no results directory and no trx, which otherwise leaves
# nothing to read but a multi-thousand-line log.
log=$(mktemp)
trap 'rm -f "$log"' EXIT

run_phase() {
  local title=$1
  shift
  local status=0
  printf '\n== %s\n' "$title"
  : >"$log"
  set +e
  "$@" 2>&1 | tee "$log"
  status=${PIPESTATUS[0]}
  set -e
  if [[ $status -ne 0 ]]; then
    if [[ -n ${GITHUB_ACTIONS:-} ]]; then
      # A 660-test run ends with a single stack trace, not with the list of what failed, and the
      # console tail is the least useful part of it. When the trx exists it is the authority, so the
      # failed test names go out as their own annotation: names only, never values, capped to stay
      # inside GitHub's annotation limit, and silent when nothing failed or nothing was written.
      if [[ -f Test/TestResults/tests.trx ]]; then
        python3 - Test/TestResults/tests.trx <<'PY' || true
import sys
import xml.etree.ElementTree as ET

NS = '{http://microsoft.com/schemas/VisualStudio/TeamTest/2010}'
try:
    root = ET.parse(sys.argv[1]).getroot()
except (OSError, ET.ParseError):
    raise SystemExit(0)
failed = [r.get('testName') or '?' for r in root.iter(f'{NS}UnitTestResult')
          if r.get('outcome') == 'Failed']
if not failed:
    raise SystemExit(0)
lines = [f'{len(failed)} failed test(s):']
budget = 900 - len(lines[0]) - 4
shown = 0
for name in failed:
    short = name.split('.')[-1] if len(name) > 60 else name
    if budget - (len(short) + 4) < 0:
        break
    lines.append(f' - {short}')
    budget -= len(short) + 4
    shown += 1
if shown < len(failed):
    lines.append(f' ... {len(failed) - shown} more')
# GitHub terminates a workflow command at a real newline, so the list travels as %0A escapes;
# the percent escaping has to happen per line first or it would mangle the escapes themselves.
body = '%0A'.join(line.replace('%', '%25') for line in lines)
print('::error title=failed tests::' + body)
PY
      fi
      local message
      message=$(tail -c 1400 "$log" | tr '\n\r' '  ')
      printf '::error title=%s (exit %s)::%s\n' "$title" "$status" "$message"
    fi
    exit "$status"
  fi
}

rm -rf Test/TestResults/coverage

# MSBuild coverage settings in Test.csproj are the single authority. No swallowed collector rerun.
# Note that Test.csproj sets Threshold=95, so coverlet itself fails this command when the rate is
# below the gate; the explicit gate below is what produces the diagnostic when it does.
run_phase "test run with coverage collection" \
  dotnet test Test/Test.csproj -c Release --logger 'trx;LogFileName=tests.trx' \
    --results-directory Test/TestResults \
    /p:CollectCoverage=true

run_phase "operational coverage gate, 95 percent line and branch" \
  bash scripts/operations.sh coverage-gate Test/TestResults/coverage/coverage.cobertura.xml
