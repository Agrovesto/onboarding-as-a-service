#!/usr/bin/env bash
set -euo pipefail
mkdir -p ops-results
# Raw scanner output may contain pre-existing secrets; never display or upload it.
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
result=0
secret=0; iac=0; sast=0; fs=0
# The secret gate scans the working tree, not git history. History cannot be cleaned by deleting a
# file: a key committed once lives in every earlier commit forever, so a history scan fails on a
# leak nobody can act on any more. Coverage of history is knowingly dropped in exchange for a gate
# that still refuses every new leak; anything committed before this change must be rotated.
# Scanning a copy of the tree rather than the checkout also keeps the runner's own credentials out
# of scope -- actions/checkout leaves its token in .git/config as an http extraheader, which a
# whole-directory or history scan reports as a finding.
tree="$work/tree"
mkdir -p "$tree"
# Tracked files plus untracked-but-not-ignored ones: exactly what a developer could commit next.
# gitignored output (ops-results/, build artefacts) stays out of both the list and the scan.
git ls-files -z --cached --others --exclude-standard >"$work/scan-list"
# tar rather than cp: the list is NUL-delimited, so paths with spaces survive. --null is a GNU
# extension, so the NUL list is translated to lines for the tar both Linux and macOS accept.
tr '\0' '\n' <"$work/scan-list" | sed '/^$/d' >"$work/scan-lines"
if ! tar -T "$work/scan-lines" -cf - 2>"$work/copy.err" | tar -xf - -C "$tree" 2>>"$work/copy.err"; then
  echo "secret scan refused: could not copy the working tree" >&2
  cat "$work/copy.err" >&2
  secret=1
fi
expected=$(tr -dc '\0' <"$work/scan-list" | wc -c)
copied=$(find "$tree" -type f | wc -l)
if [[ $secret -ne 0 ]]; then
  :
elif [[ $copied -eq 0 || $copied -lt $expected ]]; then
  # A quietly short copy would make the gate pass by scanning nothing.
  echo "secret scan refused: copied $copied of $expected working-tree files" >&2
  secret=1
else
  docker run --rm -v "$tree:/tree:ro" trufflesecurity/trufflehog:3.88.23 \
    filesystem /tree --no-update --fail --json >"$work/secrets.json" 2>"$work/secrets.err" || secret=$?
fi
# The deployment definitions are compiled into the tool, so they are emitted into the scratch
# directory before scanning. Checkov cannot read a C# string literal, and dropping the scan would
# silently remove the only misconfiguration check the Compose files have ever had.
bash scripts/operations.sh emit-deploy-tree --output "$work/iac" >/dev/null
checkov -d "$work/iac" -f API/Dockerfile --quiet --output json >"$work/iac.json" 2>"$work/iac.err" || iac=$?
# semgrep's C# grammar does not cover every C# 12 construct this repository uses -- a class primary
# constructor (API/Operations/OperationalLogging.cs:13) is one -- and it reports those gaps as WARN
# level PartialParsing errors. --strict makes every WARN fatal, which would fail this gate on the
# parser's limits rather than on the code. Strictness is kept where it changes a verdict: an invalid
# rule or config exits non-zero by itself (InvalidRuleSchemaError, exit 7) and findings exit non-zero
# through --error. What neither covers is a scan that quietly saw nothing, hence the file-count floor.
semgrep scan --config scripts/security-rules.yml --error --json . >"$work/sast.json" 2>"$work/sast.err" || sast=$?
if [[ $sast -eq 0 ]]; then
  # All four rules are C# rules, so paths.scanned has to account for essentially every tracked .cs
  # file. Without this, a target or rule regression that scans nothing would pass silently.
  python3 - "$work/sast.json" "$(git ls-files '*.cs' | wc -l)" <<'PY' || sast=$?
import json, sys
report = json.load(open(sys.argv[1]))
scanned = report.get("paths", {}).get("scanned", [])
tracked = int(sys.argv[2])
warns = [e for e in report.get("errors", []) if e.get("level") == "warn"]
print(f"sast: scanned {len(scanned)} of {tracked} tracked C# files, "
      f"{len(warns)} partial-parsing warning(s) tolerated", file=sys.stderr)
if tracked == 0 or len(scanned) * 10 < tracked * 9:
    print(f"sast refused: the scan covered {len(scanned)} files but {tracked} are tracked",
          file=sys.stderr)
    sys.exit(1)
PY
fi
docker run --rm -v "$PWD:/repo:ro" aquasec/trivy:0.61.1 fs --scanners vuln,misconfig --exit-code 1 --severity HIGH,CRITICAL /repo >"$work/fs.txt" 2>"$work/fs.err" || fs=$?
# The summary is the four exit codes plus, when the secret gate fires, where it fired: detector
# name, file and line. A trufflehog record also carries Raw and Redacted, which is the secret
# itself, so neither is ever copied out of the scanner's output. An operator needs the location to
# rotate the value; publishing the value would turn the gate into the leak. If python3 is missing or
# the scanner wrote nothing parseable, the plain four-code summary is used instead.
if ! python3 - "$secret" "$iac" "$sast" "$fs" "$work/secrets.json" >"$work/summary.json" <<'PY'
import json, sys

codes = [int(code) for code in sys.argv[1:5]]
findings = []
try:
    with open(sys.argv[5], encoding="utf-8", errors="replace") as handle:
        for line in handle:
            line = line.strip()
            if not line:
                continue
            try:
                record = json.loads(line)
            except ValueError:
                continue
            data = (record.get("SourceMetadata") or {}).get("Data") or {}
            source = next(iter(data.values()), {}) if isinstance(data, dict) else {}
            if not isinstance(source, dict):
                source = {}
            findings.append({
                "detector": record.get("DetectorName"),
                "file": source.get("file") or source.get("path") or source.get("link"),
                "line": source.get("line"),
                "verified": bool(record.get("Verified")),
            })
except OSError:
    pass
print(json.dumps({
    "secret_exit": codes[0],
    "iac_exit": codes[1],
    "sast_exit": codes[2],
    "filesystem_exit": codes[3],
    "secret_findings_total": len(findings),
    "secret_findings": findings[:20],
}))
PY
then
  printf '{"secret_exit":%s,"iac_exit":%s,"sast_exit":%s,"filesystem_exit":%s}\n' \
    "$secret" "$iac" "$sast" "$fs" >"$work/summary.json"
fi
cp "$work/summary.json" ops-results/security-summary.json
[[ $secret == 0 && $iac == 0 && $sast == 0 && $fs == 0 ]]
