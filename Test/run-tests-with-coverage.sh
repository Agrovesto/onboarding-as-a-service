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
      # failures go out as annotations grouped by test class, each with the first reason for that
      # class: which classes broke is what decides whether the cause is shared. Theory arguments are
      # kept, truncated, because a case name alone is often the whole diagnosis. The list is chunked
      # to stay inside GitHub's annotation limit, and the reporter stays silent when nothing failed
      # or when no trx was written, so a passing run and a host that died during discovery are both
      # left to the phase annotation.
      if [[ -f Test/TestResults/tests.trx ]]; then
        python3 - Test/TestResults/tests.trx <<'PY' || true
import sys
import xml.etree.ElementTree as ET
from collections import OrderedDict

NS = '{http://microsoft.com/schemas/VisualStudio/TeamTest/2010}'
CHUNK = 1250          # GitHub stores far more, but the UI shows only the first few annotations
MAX_ANNOTATIONS = 6
PER_CLASS = 40        # a class that breaks widely is when its names matter most; chunking absorbs the rest

try:
    root = ET.parse(sys.argv[1]).getroot()
except (OSError, ET.ParseError):
    raise SystemExit(0)

groups = OrderedDict()
for result in root.iter(f'{NS}UnitTestResult'):
    if result.get('outcome') != 'Failed':
        continue
    name = result.get('testName') or '?'
    head, _, args = name.partition('(')
    parts = head.split('.')
    klass = parts[-2] if len(parts) > 1 else '?'
    method = parts[-1] + (('(' + args[:40]) if args else '')
    message = result.find(f'{NS}Output/{NS}ErrorInfo/{NS}Message')
    reason = ' '.join((message.text or '').split())[:150] if message is not None else ''
    groups.setdefault(klass, []).append((method, reason))

if not groups:
    raise SystemExit(0)
total = sum(len(v) for v in groups.values())

# One line per class, carrying its own first reason: chunking can then drop names without ever
# dropping the diagnosis, which is the part that says whether a cause is shared or independent.
lines = [f'{total} failed test(s) in {len(groups)} class(es):']
for klass, items in groups.items():
    names = ', '.join(method for method, _ in items[:PER_CLASS])
    if len(items) > PER_CLASS:
        names += f' ... +{len(items) - PER_CLASS} more'
    reason = next((text for _, text in items if text), '')
    lines.append(f'{klass} ({len(items)}): {names}' + (f' | first: {reason}' if reason else ''))

chunks, current = [], []
size = 0
for line in lines:
    if size + len(line) + 4 > CHUNK and current:
        chunks.append(current); current = []; size = 0
    current.append(line); size += len(line) + 4
if current:
    chunks.append(current)
for index, chunk in enumerate(chunks[:MAX_ANNOTATIONS], 1):
    title = 'failed tests' if len(chunks) == 1 else f'failed tests {index}/{len(chunks)}'
    body = '%0A'.join(l.replace('%', '%25') for l in chunk)
    print(f'::error title={title}::{body}')
if len(chunks) > MAX_ANNOTATIONS:
    print(f'::error title=failed tests::report truncated at {MAX_ANNOTATIONS} annotations')
PY
      fi
      # The application's own fatal markers, when the log carries any. A startup that dies inside
      # Program.cs's catch block logs "Operational: ..." and then returns normally, which the test
      # host can only report as "the entry point exited without ever building an IHost": the reason
      # is in the log, and the log is the one channel this runner cannot be read back from.
      if grep -q 'Operational: ' "$log" 2>/dev/null; then
        operational=$(grep -o 'Operational: .*' "$log" | head -4 | tr '\n' '|' | cut -c1-900 | sed 's/%/%25/g')
        printf '::error title=startup or operational failure::%s\n' "$operational"
      fi

      local message
      message=$(tail -c 1400 "$log" | tr '\n\r' '  ' | sed 's/%/%25/g')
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
