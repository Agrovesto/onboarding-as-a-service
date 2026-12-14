#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# The operational suite and the API suite are one test project now, so there is no interpreter-free
# fast path any more: the .NET SDK is a prerequisite for validating this repository at all.
command -v dotnet >/dev/null || { echo 'BLOCKED: .NET SDK required' >&2; exit 1; }

# Runs every suite, including Test/Unit/Operations, and enforces the 95% coverlet threshold.
bash Test/run-tests-with-coverage.sh

# Every shell entry point in the repository, not just the ones under scripts/.
find scripts Test API -name '*.sh' -exec bash -n {} \;
# Structural YAML/JSON validation. C# syntax is no longer checked separately: the build above
# compiled the whole tree, which is a strictly stronger check than a grammar parse.
bash scripts/operations.sh validate-syntax

if [[ ${1:-} == --static ]]; then exit 0; fi
command -v docker >/dev/null || { echo 'BLOCKED: Docker required' >&2; exit 1; }
docker build --platform "${PLATFORM:-linux/amd64}" -f API/Dockerfile \
  --build-arg GIT_SHA="$(git rev-parse HEAD)" --build-arg BUILD_TIME="$(date -u +%FT%TZ)" -t onboarding-ops:test .
echo 'Build complete. Run disposable container/telemetry verification in docs/operations.md before release.'
