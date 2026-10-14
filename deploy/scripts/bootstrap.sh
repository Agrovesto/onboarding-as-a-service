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
root=$(cd "$(dirname "$0")/../.." && pwd)
if [[ ! -f "$state/routes/onboarding.conf" ]]; then
  PYTHONPATH="$root/deploy/scripts" python3 - "$VHOST" "$state" <<'PY'
import sys
from pathlib import Path
from release import route
p = Path(sys.argv[2]) / 'routes/onboarding.conf'
p.write_text(route(sys.argv[1], 'staging', 'unavailable'))
p.chmod(0o644)
PY
fi
docker network inspect onboarding-staging-edge >/dev/null 2>&1 || docker network create onboarding-staging-edge >/dev/null
printf '%s\n' 'Prepared state/network only. Install env (0600); review ingress and explicitly start edge Compose.'
