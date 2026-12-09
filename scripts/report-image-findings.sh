#!/usr/bin/env bash
# Explains an image scan that did not pass.
#
# The scan runs trivy with --exit-code 1, so a failure reaches the check run as "Process completed
# with exit code 1" and nothing else: the findings table goes to the console log, which a completed
# run does not expose through the API. Whether the cause is an operating system package with a
# published fix, an application package under advisory, a secret baked into a layer, or the scanner
# itself failing to load its database is exactly the distinction the remedy depends on, so it has to
# travel in the annotation rather than stay in a log nobody can read.
#
#   report-image-findings.sh <trivy-json-report> <trivy-exit-status> [<trivy-stderr-log>]
#
# Always exits 0. The caller owns the verdict and re-raises the scanner's own status; a reporter that
# could fail would replace the reason it exists to publish with one of its own.
set -euo pipefail

report=${1:?usage: report-image-findings.sh <trivy-json-report> <trivy-exit-status> [<trivy-stderr-log>]}
status=${2:?usage: report-image-findings.sh <trivy-json-report> <trivy-exit-status> [<trivy-stderr-log>]}
log=${3:-}

[[ $status =~ ^[0-9]+$ ]] || status=1

if ! command -v python3 >/dev/null 2>&1; then
  printf '::error title=image scan findings could not be parsed::trivy exited %s and this host has no python3, so the report at %s was not read\n' \
    "$status" "$report"
  exit 0
fi

python3 - "$report" "$status" "$log" <<'PY' || true
import json
import os
import sys

report_path, status, log_path = sys.argv[1], sys.argv[2], sys.argv[3]

# The check run shows only the first annotations of a level, and a base image can carry hundreds of
# lower-severity findings that --severity already filtered out. What matters is the failing set.
MAX_FINDINGS = 15
MAX_FIELD = 220

SEVERITY_ORDER = {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3, "UNKNOWN": 4}


def escape(text):
    """GitHub reads %, a carriage return and a newline in an annotation as structure, not content."""
    return str(text).replace("%", "%25").replace("\r", "%0D").replace("\n", "%0A")


def clip(text, limit=MAX_FIELD):
    """One line, bounded: a finding title is context, never the payload of the annotation."""
    flat = " ".join(str(text).split())
    return flat if len(flat) <= limit else flat[:limit - 1] + "…"


def annotation(level, title, message):
    # A title ends at the first "::", so the separator cannot survive inside one.
    print("::%s title=%s::%s" % (level, escape(clip(title, 110)).replace("::", ":"), escape(message)))


def scanner_log(limit=12):
    if not log_path or not os.path.exists(log_path):
        return ""
    try:
        with open(log_path, encoding="utf-8", errors="replace") as handle:
            lines = [line for line in handle.read().splitlines() if line.strip()]
    except OSError:
        return ""
    if not lines:
        return ""
    return " Scanner log: " + " | ".join(clip(line, 180) for line in lines[-limit:])


payload = None
problem = None
try:
    with open(report_path, encoding="utf-8", errors="replace") as handle:
        body = handle.read()
    if not body.strip():
        problem = "wrote an empty report"
    else:
        payload = json.loads(body)
except ValueError as error:
    problem = "its report was not JSON: " + clip(error, 160)
except OSError as error:
    problem = "its report could not be read: " + clip(error, 160)

if not isinstance(payload, dict):
    annotation("error", "image scan produced no findings report",
               "trivy exited %s and %s.%s"
               % (status, problem or "wrote a report this script does not understand", scanner_log()))
    sys.exit(0)

findings = []
for result in payload.get("Results") or []:
    if not isinstance(result, dict):
        continue
    target = result.get("Target") or "unattributed target"
    kind = result.get("Class") or "?"

    for vuln in result.get("Vulnerabilities") or []:
        if not isinstance(vuln, dict):
            continue
        findings.append({
            "severity": str(vuln.get("Severity") or "UNKNOWN").upper(),
            "class": kind,
            "target": target,
            "package": vuln.get("PkgName") or "unnamed package",
            "installed": vuln.get("InstalledVersion") or "?",
            "fixed": vuln.get("FixedVersion") or "none published",
            "identifier": vuln.get("VulnerabilityID") or vuln.get("PrimaryURL") or "?",
            "detail": vuln.get("Title") or "",
        })

    for misconfiguration in result.get("Misconfigurations") or []:
        if not isinstance(misconfiguration, dict):
            continue
        findings.append({
            "severity": str(misconfiguration.get("Severity") or "UNKNOWN").upper(),
            "class": kind,
            "target": target,
            "package": misconfiguration.get("ID") or "misconfiguration",
            "installed": str(misconfiguration.get("Status") or "?"),
            "fixed": misconfiguration.get("Resolution") or "see the referenced policy",
            "identifier": misconfiguration.get("ID") or "?",
            "detail": misconfiguration.get("Title") or "",
        })

    # A secret finding carries the matched text. It is never annotated: the point of the annotation
    # is to name the leak, and repeating the value would move it into the check run, its API
    # response and every notification the run sends.
    for secret in result.get("Secrets") or []:
        if not isinstance(secret, dict):
            continue
        findings.append({
            "severity": str(secret.get("Severity") or "CRITICAL").upper(),
            "class": kind,
            "target": target,
            "package": secret.get("RuleID") or "secret rule",
            "installed": "line " + str(secret.get("StartLine") or "?"),
            "fixed": "remove it from the image and rotate it",
            "identifier": secret.get("Category") or "secret",
            "detail": secret.get("Title") or "",
        })

if status == "0" and not findings:
    sys.exit(0)

findings.sort(key=lambda item: (SEVERITY_ORDER.get(item["severity"], 5),
                                item["target"], item["package"], item["identifier"]))

counts = {}
for finding in findings:
    counts[finding["severity"]] = counts.get(finding["severity"], 0) + 1
classes = {}
for finding in findings:
    classes[finding["class"]] = classes.get(finding["class"], 0) + 1

severity_text = ", ".join("%s %d" % (name, counts[name])
                          for name in sorted(counts, key=lambda key: SEVERITY_ORDER.get(key, 5)))
class_text = ", ".join("%s %d" % (name, classes[name]) for name in sorted(classes))

annotation("error", "image scan findings",
           "%d finding(s) in %s (%s) across %d target(s); trivy exited %s with --ignore-unfixed."
           % (len(findings),
              payload.get("ArtifactName") or "the scanned image",
              severity_text or "no severity recorded",
              len({finding["target"] for finding in findings}) or 0,
              status)
           + (" By class: " + class_text + "." if class_text else "")
           + scanner_log())

for index, finding in enumerate(findings[:MAX_FINDINGS], start=1):
    annotation("error", "image scan finding %d of %d" % (index, len(findings)),
               "%s %s %s, fixed in %s, %s [%s in %s]%s"
               % (finding["severity"], clip(finding["package"], 90), clip(finding["installed"], 60),
                  clip(finding["fixed"], 60), clip(finding["identifier"], 60),
                  clip(finding["class"], 40), clip(finding["target"], 90),
                  (" " + clip(finding["detail"])) if finding["detail"] else ""))

if len(findings) > MAX_FINDINGS:
    annotation("warning", "image scan findings omitted",
               "%d further finding(s) are in the scan but not annotated; the counts above are the"
               " whole set." % (len(findings) - MAX_FINDINGS))

# The remedy differs by class, and the class names in a report are opaque to anyone who has not read
# trivy's source, so say plainly what has to change.
upgrades = sorted({(finding["package"], finding["installed"], finding["fixed"])
                   for finding in findings if finding["class"] == "os-pkgs"})
packages = sorted({(finding["package"], finding["installed"], finding["fixed"])
                   for finding in findings if finding["class"] == "lang-pkgs"})
secrets = [finding for finding in findings if "secret" in finding["class"]]
notes = []
if upgrades:
    notes.append("%d operating system package(s) have a published fix, so the image's packages are"
                 " behind the base layer it was built from: %s."
                 % (len(upgrades), ", ".join("%s %s to %s" % (name, installed, fixed)
                                             for name, installed, fixed in upgrades[:12])
                    + ("…" if len(upgrades) > 12 else "")))
if packages:
    notes.append("%d application package(s) are under advisory, so a PackageReference version has to"
                 " move: %s."
                 % (len(packages), ", ".join("%s %s to %s" % (name, installed, fixed)
                                             for name, installed, fixed in packages[:12])
                    + ("…" if len(packages) > 12 else "")))
if secrets:
    notes.append("%d secret(s) are inside the image. Every one of them is exposed to anyone who can"
                 " pull it and has to be rotated, not just removed." % len(secrets))
if not notes:
    notes.append("no finding names a published fix, so the scanner's own configuration is the thing"
                 " to read before changing the image.")
annotation("notice", "image scan remedy", " ".join(clip(note, 900) for note in notes))

if status != "0" and not findings:
    annotation("error", "image scan failed without a finding",
               "trivy exited %s and reported nothing at the failing severities, so the exit code is"
               " the scanner's own and not a verdict on the image.%s" % (status, scanner_log()))
PY

exit 0
