#!/usr/bin/env bash
set -euo pipefail
image=${1:?built image required}
name="onboarding-smoke-$RANDOM"
trap 'docker rm -f "$name" >/dev/null 2>&1 || true' EXIT
# Explicit disposable mode; workers cannot touch real data. No cloud or real credentials.
# Vault__Enabled=false is required: appsettings.Development.json declares a KV location, and a
# declared location makes VAULT_ADDR and the AppRole credentials mandatory in every environment.
# Disabling is accepted only in Development, which is exactly what this disposable run is.
docker run -d --name "$name" -p 127.0.0.1::9090 \
  -e ASPNETCORE_ENVIRONMENT=Development -e ASPNETCORE_HTTP_PORTS=9090 -e WORKERS_ENABLED=false \
  -e OTEL_SDK_DISABLED=true -e 'ConnectionStrings__DefaultConnection=Server=127.0.0.1,1;Database=disposable;User Id=test;Password=example-not-a-real-password;Connect Timeout=1;TrustServerCertificate=True' \
  -e Redis__ConnectionString=127.0.0.1:1,abortConnect=false \
  -e Jwt__Key=disposable-test-only-signing-key-at-least-32-bytes -e Jwt__Issuer=test -e Jwt__Audience=test \
  -e Vault__Enabled=false "$image" >/dev/null
port=$(docker port "$name" 9090/tcp | cut -d: -f2)
for attempt in $(seq 1 90); do
  if curl -fsS "http://127.0.0.1:$port/health/live" > /tmp/onboarding-live.json; then break; fi
  [[ $attempt -lt 90 ]] || exit 1
  sleep 2
done
[[ $(docker exec "$name" id -u) == 1654 ]]
[[ $(curl -s -o /tmp/onboarding-ready.json -w '%{http_code}' "http://127.0.0.1:$port/health/ready") == 503 ]]
operations=${OPERATIONS_COMMAND:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/scripts/operations.sh}
"$operations" smoke-assert --live /tmp/onboarding-live.json --ready /tmp/onboarding-ready.json
docker exec "$name" sh -c 'curl -fsS "http://127.0.0.1:${ASPNETCORE_HTTP_PORTS}/health/live" >/dev/null'
# Each line, including startup logs, must be valid JSON. No raw logs are printed.
docker logs "$name" 2>&1 | "$operations" logs-assert
