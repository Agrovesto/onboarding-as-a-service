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
