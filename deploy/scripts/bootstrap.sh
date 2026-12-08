#!/usr/bin/env bash
set -euo pipefail
# Idempotent preparation only: no package installs, firewall edits or automatic restarts.
[[ ${1:-} == --execute ]] || { echo 'Review docs/operations.md; explicit --execute required' >&2; exit 1; }
[[ $EUID == 0 ]] || { echo 'Run via approved privileged operator context' >&2; exit 1; }
: "${VHOST:?approved ingress hostname required}"
state=/var/lib/onboarding/staging
install -d -m 0700 "$state" "$state/secrets"
# Nginx unprivileged process must traverse/read the route directory (contains no secrets).
install -d -m 0755 "$state/routes"
# The kit root holds deploy/ and host/; host/operations is the self-contained tool, so nothing here
# installs a runtime, a package or a language interpreter. The seeded route points at no slot, which
# is what lets `nginx -t` pass before the first release.
kit=$(cd "$(dirname "$0")/../.." && pwd)
"$kit/host/operations" seed-route --vhost "$VHOST" --state "$state"

docker network inspect onboarding-staging-edge >/dev/null 2>&1 || docker network create onboarding-staging-edge >/dev/null
printf '%s\n' 'Prepared state/network only. Install env (0600); review ingress and explicitly start edge Compose.'
