#!/usr/bin/env bash
set -euo pipefail
mkdir -p ops-results
# Raw scanner output may contain pre-existing secrets; never display or upload it.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
result=0
secret=0; iac=0; sast=0; fs=0
docker run --rm -v "$PWD:/repo:ro" trufflesecurity/trufflehog:3.88.23 \
  git file:///repo --no-update --fail --json >"$work/secrets.json" 2>"$work/secrets.err" || secret=$?
# The deployment definitions are compiled into the tool, so they are emitted into the scratch
# directory before scanning. Checkov cannot read a C# string literal, and dropping the scan would
# silently remove the only misconfiguration check the Compose files have ever had.
bash scripts/operations.sh emit-deploy-tree --output "$work/iac" >/dev/null
checkov -d "$work/iac" -f API/Dockerfile --quiet --output json >"$work/iac.json" 2>"$work/iac.err" || iac=$?
semgrep scan --config scripts/security-rules.yml --error --strict --json . >"$work/sast.json" 2>"$work/sast.err" || sast=$?
docker run --rm -v "$PWD:/repo:ro" aquasec/trivy:0.61.1 fs --scanners vuln,misconfig --exit-code 1 --severity HIGH,CRITICAL /repo >"$work/fs.txt" 2>"$work/fs.err" || fs=$?
printf '{"secret_exit":%s,"iac_exit":%s,"sast_exit":%s,"filesystem_exit":%s}\n' "$secret" "$iac" "$sast" "$fs" > ops-results/security-summary.json
[[ $secret == 0 && $iac == 0 && $sast == 0 && $fs == 0 ]]
