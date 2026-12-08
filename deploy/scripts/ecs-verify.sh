#!/usr/bin/env bash
set -euo pipefail
# External verification for the ECS rolling release. deploy/scripts/ecs-release.sh invokes this as
# EDGE_VERIFY_COMMAND once `aws ecs wait services-stable` has returned.
#
# Service stability is not proof of a correct release, so two independent things are checked:
#   1. Public readiness. GET $PUBLIC_READY_URL must report ready AND carry the build identity of the
#      revision being released. A stable service running the wrong commit is a failure, and this is
#      the check that catches a task definition pointing at a stale digest.
#   2. Authenticated /status. The operator surface must report the same commit. Readiness alone
#      cannot prove identity to an operator, because /health/ready is anonymous by design.
#
# Credential discipline: the bearer token is piped to curl through --config on stdin. It is never an
# argv element (so it never appears in a process listing), never written to disk, and never printed.
# Only a small sanitized JSON summary is emitted.

: "${PUBLIC_READY_URL:?public readiness URL of the load balancer required}"
: "${EXPECTED_COMMIT:?full 40-character source revision required}"
EXPECTED_SLOT="${EXPECTED_SLOT:-ecs}"
ATTEMPTS="${ATTEMPTS:-10}"
INTERVAL="${INTERVAL:-6}"
MAX_TIME="${MAX_TIME:-10}"

[[ $EXPECTED_COMMIT =~ ^[0-9a-f]{40}$ ]] || {
  printf '{"result":"refused","reason":"expected commit must be 40 lowercase hex characters"}\n'; exit 2; }
[[ $EXPECTED_SLOT =~ ^[a-z0-9-]{1,32}$ ]] || {
  printf '{"result":"refused","reason":"expected slot is not in the accepted form"}\n'; exit 2; }
# https for any real ingress. Plain http is accepted only for a loopback target, so this script can
# be exercised against a local stub in CI without weakening the production contract.
if [[ ! $PUBLIC_READY_URL =~ ^https://[a-zA-Z0-9._-]+(:[0-9]+)?/ \
   && ! $PUBLIC_READY_URL =~ ^http://(127\.0\.0\.1|localhost)(:[0-9]+)?/ ]]; then
  printf '{"result":"refused","reason":"public readiness URL must be https, or http for loopback only"}\n'
  exit 2
fi

# The verification heredocs read these through os.environ, so they must be exported: EXPECTED_SLOT
# may have been defaulted by this script rather than supplied by the caller.
export EXPECTED_COMMIT EXPECTED_SLOT

fetch() { # url [token]
  local url=$1 token=${2:-}
  if [[ -n $token ]]; then
    # Header supplied on stdin: keeps the credential out of argv and out of any process listing.
    printf 'header = "Authorization: Bearer %s"\n' "$token" \
      | curl --config - --silent --show-error --fail --max-time "$MAX_TIME" "$url"
  else
    curl --silent --show-error --fail --max-time "$MAX_TIME" "$url"
  fi
}

summarize() { # label json
  python3 - "$1" "$2" <<'PY'
import json, sys
label, raw = sys.argv[1], sys.argv[2]
try:
    body = json.loads(raw)
except json.JSONDecodeError:
    body = None
if not isinstance(body, dict):
    print(json.dumps({'result': 'failed', 'reason': f'{label} did not return a JSON object'}))
    raise SystemExit(1)
service = body.get('service') if isinstance(body.get('service'), dict) else {'name': body.get('service')}
print(json.dumps({
    'probe': label,
    'status': body.get('status'),
    'ready': body.get('ready'),
    'gitSha': service.get('gitSha') or body.get('gitSha'),
    'slot': service.get('slot') or body.get('slot'),
}))
PY
}

readiness=''
for attempt in $(seq 1 "$ATTEMPTS"); do
  if readiness=$(fetch "$PUBLIC_READY_URL"); then break; fi
  [[ $attempt -eq $ATTEMPTS ]] || sleep "$INTERVAL"
done
[[ -n $readiness ]] || { printf '{"result":"failed","reason":"public readiness never answered"}\n'; exit 1; }

verdict=$(summarize readiness "$readiness") || { echo "$verdict"; exit 1; }
python3 - "$verdict" <<'PY' || exit 1
import json, os, sys
probe = json.loads(sys.argv[1])
expected_commit, expected_slot = os.environ['EXPECTED_COMMIT'], os.environ['EXPECTED_SLOT']
problems = []
if probe.get('ready') is not True:
    problems.append('readiness did not report ready')
if probe.get('gitSha') != expected_commit:
    problems.append('readiness commit does not match the released revision')
if probe.get('slot') != expected_slot:
    problems.append('readiness slot does not match the released slot')
print(json.dumps({'result': 'failed' if problems else 'passed',
                  'probe': 'readiness', 'problems': problems}))
raise SystemExit(1 if problems else 0)
PY

if [[ -n ${STATUS_URL:-} && -n ${OPERATIONS_TOKEN:-} ]]; then
  status_body=$(fetch "$STATUS_URL" "$OPERATIONS_TOKEN") || {
    printf '{"result":"failed","reason":"authenticated /status did not answer"}\n'; exit 1; }
  verdict=$(summarize status "$status_body") || { echo "$verdict"; exit 1; }
  python3 - "$verdict" <<'PY' || exit 1
import json, os, sys
probe = json.loads(sys.argv[1])
problems = []
if probe.get('gitSha') != os.environ['EXPECTED_COMMIT']:
    problems.append('/status commit does not match the released revision')
if probe.get('slot') != os.environ['EXPECTED_SLOT']:
    problems.append('/status slot does not match the released slot')
print(json.dumps({'result': 'failed' if problems else 'passed',
                  'probe': 'status', 'problems': problems}))
raise SystemExit(1 if problems else 0)
PY
else
  # Not a silent pass: /status identity is part of the contract, so say it was not checked.
  printf '{"result":"skipped","probe":"status","reason":"STATUS_URL or OPERATIONS_TOKEN not configured"}\n'
  # Not `[[ ... ]] && exit 1`: under set -e a false test in the last command of an && list would
  # abort the script with a nonzero status and turn a documented skip into a release failure.
  if [[ ${STATUS_REQUIRED:-false} == true ]]; then exit 1; fi
fi

printf '{"result":"verified","commit":"%s","slot":"%s"}\n' "$EXPECTED_COMMIT" "$EXPECTED_SLOT"
