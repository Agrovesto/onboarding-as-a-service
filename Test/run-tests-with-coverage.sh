#!/usr/bin/env bash
# =============================================================================
# NomaOS Onboarding API — unit/integration tests with Coverlet 95% gate
# -----------------------------------------------------------------------------
# Exit codes:
#   0  all tests passed AND coverage ≥ 95% (line + branch on included modules)
#   1  test failure OR coverage below threshold
#
# Outputs (under Test/TestResults/):
#   coverage/coverage.cobertura.xml
#   coverage/coverage.json
#   coverage/coverage.info          (LCOV)
#   coverage-summary.md             (PR-friendly markdown)
# =============================================================================
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TEST_DIR="${ROOT}/Test"
OUT_DIR="${TEST_DIR}/TestResults"
COV_DIR="${OUT_DIR}/coverage"
THRESHOLD="${COVERAGE_THRESHOLD:-95}"

mkdir -p "${COV_DIR}"
rm -rf "${OUT_DIR:?}/"* 2>/dev/null || true
mkdir -p "${COV_DIR}"

echo "==> Running tests with Coverlet (threshold=${THRESHOLD}% line+branch)"
echo "    Project: ${TEST_DIR}/Test.csproj"

# msbuild Coverlet (Threshold property lives in Test.csproj)
dotnet test "${TEST_DIR}/Test.csproj" \
  --configuration Release \
  --logger "trx;LogFileName=test-results.trx" \
  --logger "console;verbosity=normal" \
  --results-directory "${OUT_DIR}" \
  /p:CollectCoverage=true \
  /p:CoverletOutputFormat=cobertura%2cjson%2clcov \
  /p:CoverletOutput="${COV_DIR}/" \
  /p:Threshold="${THRESHOLD}" \
  /p:ThresholdType=line%2cbranch \
  /p:ThresholdStat=total \
  /p:ExcludeByAttribute=Obsolete%2cGeneratedCodeAttribute%2cCompilerGeneratedAttribute \
  /p:SkipAutoProps=true

# Also emit collector-based report (used by some CI dashboards)
dotnet test "${TEST_DIR}/Test.csproj" \
  --configuration Release \
  --no-build \
  --collect:"XPlat Code Coverage" \
  --settings "${TEST_DIR}/coverlet.runsettings" \
  --results-directory "${OUT_DIR}/collector" \
  --verbosity minimal || true

# Locate cobertura
COBERTURA="$(find "${OUT_DIR}" -name 'coverage.cobertura.xml' | head -n1 || true)"
if [[ -z "${COBERTURA}" ]]; then
  # msbuild coverlet writes next to CoverletOutput
  COBERTURA="$(find "${COV_DIR}" -name '*.cobertura.xml' -o -name 'coverage.cobertura.xml' 2>/dev/null | head -n1 || true)"
fi

echo "==> Coverage artifact: ${COBERTURA:-<none>}"

# Markdown summary for PR comments
SUMMARY="${OUT_DIR}/coverage-summary.md"
{
  echo "# .NET Coverage Summary"
  echo
  echo "| Metric | Threshold | Result |"
  echo "|--------|-----------|--------|"
  echo "| Line + Branch (included modules) | ${THRESHOLD}% | see Coverlet gate above |"
  echo
  echo "- Cobertura: \`${COBERTURA:-n/a}\`"
  echo "- Generated: $(date -u +%Y-%m-%dT%H:%M:%SZ)"
  echo
  echo "Included modules (gate scope):"
  echo "- \`NomaOS.Onboarding.API.HealthChecks.*\`"
  echo "- \`NomaOS.Onboarding.API.Observability.*\`"
  echo "- \`DebugController\`"
  echo "- \`ConfigurationValidator\`, \`ProviderMapStatus\`, \`HashingHelper\`, \`EncryptionUtil\`, \`NumberUtil\`"
  echo "- \`ApiResponse<>\`, \`BaseException\`"
} > "${SUMMARY}"

echo "==> Wrote ${SUMMARY}"
echo "==> DONE"
