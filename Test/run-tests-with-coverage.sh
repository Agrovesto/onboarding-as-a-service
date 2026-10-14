#!/usr/bin/env bash
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
cd "$root"
rm -rf Test/TestResults/coverage
# MSBuild coverage settings in Test.csproj are the single authority. No swallowed collector rerun.
dotnet test Test/Test.csproj -c Release --logger 'trx;LogFileName=tests.trx' --results-directory Test/TestResults \
  /p:CollectCoverage=true
python3 scripts/coverage_gate.py Test/TestResults/coverage/coverage.cobertura.xml
