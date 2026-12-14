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

      coverage_shortfall

      local message
      message=$(tail -c 1400 "$log" | tr '\n\r' '  ' | sed 's/%/%25/g')
      printf '::error title=%s (exit %s)::%s\n' "$title" "$status" "$message"
    fi
    exit "$status"
  fi
}

# When the coverage gate refuses a report, "total line coverage is below 95" says nothing an engineer can
# act on: the fix is always a specific class and a specific line. The cobertura report already carries
# both, so a failure publishes the worst-scoped classes with the lines no test reached and the lines
# whose branches were only partly taken. Silent when there is no report, which keeps a compile error or
# a host that died during discovery from printing a second, empty diagnosis.
coverage_shortfall() {
  local report=Test/TestResults/coverage/coverage.cobertura.xml
  [[ -s $report ]] || return 0
  [[ -n ${GITHUB_ACTIONS:-} ]] || return 0
  python3 - "$report" <<'PY' || true
import re
import sys
import xml.etree.ElementTree as ET

CHUNK = 1250
MAX_ANNOTATIONS = 10
MAX_CLASSES = 30

try:
    root = ET.parse(sys.argv[1]).getroot()
except Exception:
    sys.exit(0)


def numbers(values):
    """Collapse a sorted list of line numbers into comma-separated runs."""
    out, start, previous = [], None, None
    for value in values:
        if start is None:
            start = previous = value
        elif value == previous + 1:
            previous = value
        else:
            out.append(str(start) if start == previous else f'{start}-{previous}')
            start = previous = value
    if start is not None:
        out.append(str(start) if start == previous else f'{start}-{previous}')
    return ','.join(out)


def counts(element, kind):
    """The report's own covered/valid pair for lines or branches."""
    try:
        return int(element.get(f'{kind}-covered') or 0), int(element.get(f'{kind}-valid') or 0)
    except ValueError:
        return 0, 0


def share(element, kind):
    """line-rate or branch-rate as coverlet computed it, which is the number the gate compares."""
    raw = element.get(f'{kind}-rate')
    try:
        return float(raw) if raw is not None else 1.0
    except ValueError:
        return 1.0


def conditions(line):
    """(taken, total) for a branching line, or None when the line carries no branch."""
    if (line.get('branch') or '') != 'true':
        return None
    match = re.search(r'\((\d+)\s*/\s*(\d+)\)', line.get('condition-coverage') or '')
    return (int(match.group(1)), int(match.group(2))) if match else None


rows = []
for klass in root.iter('class'):
    name = (klass.get('name') or '').split('/')[-1] or '(unnamed)'
    source = klass.get('filename') or ''
    reached = klass.findall('lines/line')
    missed = sorted({int(l.get('number')) for l in reached
                     if (l.get('hits') or '0') == '0' and (l.get('number') or '').isdigit()})
    taken = total = 0
    partial = []
    for line in reached:
        found = conditions(line)
        if found is None:
            continue
        taken += found[0]
        total += found[1]
        if found[0] < found[1] and (line.get('number') or '').isdigit():
            partial.append((int(line.get('number')), found[0], found[1]))
    line_rate, branch_rate = share(klass, 'line'), share(klass, 'branch')
    # A class is short whenever the report says so, even when no single line explains it: coverlet
    # counts branch points a line-level read can miss, and a gate that only trusts its own parse goes
    # quiet exactly when it is needed. Both numbers are printed so a disagreement is visible.
    if not missed and line_rate >= 1.0 and branch_rate >= 1.0 and taken == total:
        continue
    partial.sort()
    rows.append((total - taken, len(missed), name, source, line_rate, branch_rate,
                 taken, total, missed, partial))

rows.sort(key=lambda r: (-r[0], -r[1], r[2]))
line_covered, line_valid = counts(root, 'lines')
branch_covered, branch_valid = counts(root, 'branches')
percent = lambda covered, valid: round(100.0 * covered / valid, 1) if valid else 0
lines = [f'{len(rows)} class(es) short of the gate; '
         f'total line {percent(line_covered, line_valid)}% ({line_covered}/{line_valid}), '
         f'branch {percent(branch_covered, branch_valid)}% ({branch_covered}/{branch_valid})']
for short, _, name, source, line_rate, branch_rate, taken, total, missed, partial in rows[:MAX_CLASSES]:
    body = (f'{name} {source} line-rate {round(line_rate * 100, 1)}%'
            f' branch-rate {round(branch_rate * 100, 1)}%'
            f' conditions {taken}/{total} short {short}')
    if missed:
        body += f' unreached: {numbers(missed)}'
    if partial:
        body += ' partial-branch: ' + ','.join(f'{n}:{a}/{b}' for n, a, b in partial[:12])
        if len(partial) > 12:
            body += f' +{len(partial) - 12} more'
    lines.append(body)
if len(rows) > MAX_CLASSES:
    lines.append(f'+{len(rows) - MAX_CLASSES} more class(es)')

chunks, current = [], ''
for line in lines:
    candidate = line if not current else f'{current}|{line}'
    if len(candidate) > CHUNK and current:
        chunks.append(current)
        current = line
    else:
        current = candidate
if current:
    chunks.append(current)

for index, chunk in enumerate(chunks[:MAX_ANNOTATIONS], 1):
    title = 'coverage shortfall' if len(chunks) == 1 else f'coverage shortfall {index}/{len(chunks)}'
    print(f'::error title={title}::{chunk.replace("%", "%25").replace("|", "%0A")}')
if len(chunks) > MAX_ANNOTATIONS:
    print('::error title=coverage shortfall::report truncated')

# What the report does contain is the other half of reconciling a filter against an assembly: a
# required module can be absent because it was excluded, renamed, or folded into a generated type.
inventory = sorted({(klass.get('name') or '?') for klass in root.iter('class')})
listed = ','.join(inventory)
if len(listed) > CHUNK:
    kept = 0
    while kept < len(inventory) and len(','.join(inventory[:kept + 1])) <= CHUNK:
        kept += 1
    listed = ','.join(inventory[:kept]) + f',+{len(inventory) - kept} more'
print(f'::warning title=coverage report scope::{len(inventory)} class(es): '
      f'{listed.replace("%", "%25")}')
PY
}

rm -rf Test/TestResults/coverage

# MSBuild coverage settings in Test.csproj are the single authority. The compiled .NET operations tool validates the emitted report.
# Note that NomaOS.Test.csproj sets Threshold=95, so coverlet itself fails this command when the rate is
# below the gate, and this phase therefore reports the shortfall; the explicit gate below re-checks
# the report it produced, because a threshold over an empty or mis-scoped report proves nothing.
run_phase "test run with coverage collection" \
  dotnet test Test/NomaOS.Test.csproj -c Release --logger 'trx;LogFileName=tests.trx' \
    --results-directory Test/TestResults \
    /p:CollectCoverage=true

run_phase "operational coverage gate, 95 percent line and branch" \
  dotnet run --project Tools/Operations/Operations.csproj --configuration Release -- coverage-gate Test/TestResults/coverage/coverage.cobertura.xml
