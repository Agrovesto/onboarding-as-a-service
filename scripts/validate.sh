#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 -m unittest discover -s tests/operations -v
find deploy/scripts scripts -name '*.sh' -exec bash -n {} \;
if [[ ${1:-} == --static ]]; then exit 0; fi
command -v dotnet >/dev/null || { echo 'BLOCKED: .NET SDK required' >&2; exit 1; }
command -v docker >/dev/null || { echo 'BLOCKED: Docker required' >&2; exit 1; }
bash Test/run-tests-with-coverage.sh
docker build --platform "${PLATFORM:-linux/amd64}" -f API/Dockerfile \
  --build-arg GIT_SHA="$(git rev-parse HEAD)" --build-arg BUILD_TIME="$(date -u +%FT%TZ)" -t onboarding-ops:test .
echo 'Build complete. Run disposable container/telemetry verification in docs/operations.md before release.'
