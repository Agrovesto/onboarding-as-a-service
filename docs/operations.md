# Onboarding operational runbook

**State: implementation in progress; NOT approved for production deployment.** See
[operational-parity.md](operational-parity.md) for evidence and release blockers. No cloud
resources, deployments, migrations, restores or live data operations were performed.

## Architecture and authoritative paths

The active solution is `NomaOS.Onboarding.slnx`: `API/API.csproj`, `Core/Core.csproj`,
`Infrastructure/Infrastructure.csproj`, `Test/Test.csproj`, all .NET 10. SDK is pinned by
`global.json` (10.0.401); image SDK matches and runtime is 10.0.12. The older
`NomaOS.Onboarding.*.csproj` files are not the build graph. `API/Dockerfile` is authoritative.
There is no root Dockerfile. Root `dotnet-api.yml` is an inactive, historical workflow
(outside `.github/workflows`); do not enable it. `API/deploy-staging.sh` now refuses execution.

SQL Server and Redis are existing required dependencies, not additions. Vault is required
outside explicit Development. Hangfire uses the existing SQL database; the existing
`FarmerOrganizationSyncService` also writes data on startup. No business controller,
entity/schema, integration or authentication policy was copied from Nomaos.

Proposed delivery: immutable ECR candidate → isolated staging EC2 Docker Compose slots →
exact digest promotion → ECS **rolling** service with circuit-breaker rollback. ECS is not
called blue/green. The supplied files do not prove any AWS account, region, VPC, ALB,
cluster, host, collector or registry exists. Actual infrastructure repository is unknown.

Default identity: `onboarding-api` / `agrovesto.onboarding`. Operators must approve this
namespace, port allocation (edge 18080, blue 18081, green 18082), architecture and private
DNS before deployment. No actual customer-facing hostname is baked in.

## Configuration and secrets

The Vault KV location is declared in `appsettings` per environment as one combined value,
`"Vault": { "Path": "<mount>/<secret-path>" }`. The first segment is the KV mount and the
remainder is the secret path, so `kv/onboarding/staging/appsetting` means mount `kv`, secret
path `onboarding/staging/appsetting`. Declared values are
`kv/onboarding/production/appsetting` (`appsettings.json`, the base/production file),
`kv/onboarding/staging/appsetting` (`appsettings.Staging.json`) and
`kv/onboarding/dev/appsetting` (`appsettings.Development.json`, `appsettings.dev.json`).
Resolution is implemented in `API/Operations/VaultSettings.cs`; precedence is
`Vault:Path`, then `Vault:Mount` + `Vault:SecretPath`, then the legacy
`VAULT_KV_MOUNT` + `VAULT_SECRET_PATH` pair. Because the value is read from
`IConfiguration`, an environment variable `Vault__Path` overrides appsettings through the
normal provider order, so operators can retarget a slot without rebuilding the image. A
malformed declaration is a fail-closed startup error naming the key; it never echoes the
value, because that message reaches the fatal log line.

AppRole credentials are **not** appsettings values. `VAULT_ADDR`, `VAULT_ROLE_ID` and
`VAULT_SECRET_ID` are resolved from the protected environment first and from Development
user-secrets second; committing them to an appsettings file is blocked by a source contract
test. Once a location is declared, the address and both credentials are mandatory in
**every** environment — Development included — so a path cannot be declared and then
silently ignored.

Precedence: ASP.NET defaults (`appsettings.json`, environment-specific file, Development
user secrets, process env, command line), then Vault wherever it is connected. **Vault wins**
when the same key is present. Runtime telemetry settings are copied from effective
`IConfiguration` to standard OTEL process settings before SDK construction, so a Vault
endpoint is not merely used as an exporter enable flag. Providers reload every 60s;
exporters, Redis connection, DB options and logging are startup snapshots: restart to
apply changes. Credential renewal/lease behavior and bounded Vault startup require
integration verification; do not assume reload implies AppRole secret renewal.

No implicit fake production mode exists. Development must be explicitly selected and still
requires SQL, Redis and JWT settings. Disposable tests turn workers off; they never use
production data. Production missing Vault variables fails before host startup.

Vault now connects in every environment in which a location is declared, Development
included. `"Vault": { "Enabled": false }` is the only supported way to run without Vault and
is accepted **only** in Development; anywhere else it is a startup error, so no hosted
environment can be switched into a no-secrets mode by configuration. Local `dotnet run` in
Development therefore needs `VAULT_ADDR`, `VAULT_ROLE_ID` and `VAULT_SECRET_ID` (environment
or user-secrets) or an explicit `Enabled: false`. `Test/Integration/ActualStartupTests` sets
`Vault:Enabled=false` in-memory: it is a disposable run with no server or AppRole, and it is
not a substitute for verifying KV authorization. After Vault
loads, configuration validation checks SQL/Redis/JWT key presence without printing values.
Checking Vault `/sys/health` alone does not demonstrate KV authorization: startup provider
loading and required payload validation are necessary. Payload types/credentials, AppRole
permission denial, renewal and timeout failures remain integration test blockers.

| Setting | Contract |
|---|---|
| `ASPNETCORE_ENVIRONMENT` | Explicit Development only for local/CI. Staging/Production require Vault. |
| `ASPNETCORE_HTTP_PORTS` | Single port, default image 8080, binds all interfaces in container. Slot Compose forces 8080. No `ASPNETCORE_URLS` override in the env file. |
| `DEPLOYMENT_ENVIRONMENT`, `DEPLOYMENT_SLOT` | Signal/status identity. Image is built with `GIT_SHA` and `SERVICE_VERSION`. |
| `GIT_SHA` / `COMMIT_SHA` | GIT_SHA wins. Never override the immutable image revision in host/Vault config. Probe admission checks it against release metadata. |
| `SERVICE_VERSION` / `OTEL_SERVICE_VERSION` | Falls back to assembly informational version. |
| `OTEL_SERVICE_NAME`, `OTEL_SERVICE_NAMESPACE`, `OTEL_SERVICE_INSTANCE_ID` | Defaults above; instance defaults to hostname. |
| `OTEL_RESOURCE_ATTRIBUTES` | SDK standard additional resources. Explicit service identity overrides conflicting identity fields. Do not put secrets or user identifiers here. |
| `OTEL_EXPORTER_OTLP_ENDPOINT` | Optional. No endpoint means NO exporter, rather than localhost. |
| `OTEL_EXPORTER_OTLP_TRACES_ENDPOINT`, `OTEL_EXPORTER_OTLP_METRICS_ENDPOINT` | Signal overrides; HTTP/protobuf signal endpoints include `/v1/traces` or `/v1/metrics`. |
| `OTEL_EXPORTER_OTLP_PROTOCOL`, `*_HEADERS`, `*_TIMEOUT` | SDK-native settings, including supported per-signal variants. HTTP/protobuf or gRPC; TLS/auth required outside local profile. Test effective exporter settings before admission. |
| `OTEL_TRACES_SAMPLER`, `OTEL_TRACES_SAMPLER_ARG` | SDK-native; template parent-based ratio 0.1. |
| `OTEL_BSP_MAX_QUEUE_SIZE`, `OTEL_BSP_MAX_EXPORT_BATCH_SIZE` | Template 2048 / 512; bound app export buffer; failure does not gate readiness. |
| `OTEL_METRIC_EXPORT_INTERVAL` | Template 30s. |
| `OTEL_SDK_DISABLED=true` | No SDK automatic instrumentation/export registration. Manual metrics/helpers remain safe. |
| `OTEL_PROPAGATORS` | `tracecontext,baggage`, `tracecontext`, or `none`; other propagators rejected. Baggage allowlist is **empty** until safe finite values are approved; no incoming baggage is propagated. |
| `LOG_LEVEL` | Serilog level (default Information); framework/HttpClient noise Warning. |
| `LOG_FILE_PATH` | Opt-in JSON file mirror, 20MiB size limit, rolling daily/size, seven retained files. Requires approved writable mount. Do NOT scrape this mirror as well as stdout. |
| `VAULT_ADDR`, `VAULT_ROLE_ID`, `VAULT_SECRET_ID` | TLS address and AppRole credentials injected from protected host file / task secret references. |
| `Vault:Path` (env form `Vault__Path`) | Declared in appsettings per environment as one combined `<mount>/<secret-path>`, e.g. `kv/onboarding/staging/appsetting`. Overridable by environment. Mandatory outside Development. |
| `Vault:Mount` + `Vault:SecretPath` | Optional split form; used when `Vault:Path` is absent. |
| `VAULT_SECRET_PATH`, `VAULT_KV_MOUNT` | Legacy pair, still honoured when neither form above is present. Prefer `Vault:Path`. |
| `Vault:Enabled` | Optional. Only `false` disables Vault, and only in Development; rejected elsewhere. |
| `Vault:ReloadOnChange`, `Vault:ReloadCheckIntervalSeconds` | Optional; default `true` and `60`. Startup snapshots still need a restart. |
| `ConnectionStrings__DefaultConnection`, `Redis__ConnectionString` | Env representations of required application keys; normally supplied through Vault. |
| `Jwt__Key`, `Jwt__Issuer`, `Jwt__Audience` | Existing business JWT configuration preserved; no values checked in by this work. |
| `TRUSTED_PROXIES` | Comma-separated approved IPs. Existing loopback trust retained, no trust-all. Must match actual edge IP. |
| `WORKERS_ENABLED` | Defaults true to retain normal app startup behavior. Slot release tooling requires explicit false. See worker blocker below. |
| `OPERATIONS_RATE_LIMIT_PER_MINUTE` | Shared fixed-window budget, default 60, zero queue, 429 on operator endpoint rejection. Probes/business endpoints not put behind this limit. |

Complete the **existing app's vendor configuration** in Vault; this work does not invent
credentials or change integration contracts. Production images exclude checked-in
`appsettings*.json`, Google credentials, local data dumps, stale projects, tests and source
artifacts. Local `dotnet run` still follows the normal file-provider precedence: do not run
against historical checked-in config without overriding it with disposable values.

Store actual host settings at `/var/lib/onboarding/staging/secrets/app.env`, root-owned
0600, parent 0700. No example file ships: the slot Compose definition takes it through
`env_file` and refuses to start when it is absent, so a missing or misnamed file is a hard
failure at release time rather than a silent empty environment. Compose `env_file`
passes every variable through; Compose's explicit slot/port assignments win **until Vault**
overrides matching keys. `docker compose config` can print secrets; use `config --quiet`,
never publish expanded config/`docker inspect`/env dumps. Flat JSON env files are not
supported (not needed for the selected env_file contract). No nested/flat JSON confusion.

Vault policy must grant only read access to `kv/data/onboarding/<environment>/appsetting`
and metadata needed by the selected configuration provider's reload implementation;
verify that exact behavior in a disposable Vault. Do not grant wildcard access to other
applications. Rotate AppRole secret IDs by issuing a new limited-use ID, replacing the
protected host/task secret reference, restarting the candidate, verifying configuration
access, then revoking the previous ID. Define token TTL/renewal explicitly in Vault.

**Security incident follow-up:** existing tracked environment/service-account files and
historical comments appear to contain credentials. No values are reproduced here. Owners
must inventory and revoke/rotate affected values and coordinate repository-history cleanup.

**Google Drive service-account key:** `API/googledrive.json` was tracked in this repository and is
now deleted, so the key it carried is in history and must be revoked and reissued. `GoogleDriveService`
no longer reads a repository-relative path. It takes the credential inline from
`GoogleDrive:CredentialsJson` — a Vault KV value under `kv/onboarding/<environment>/appsetting` or
the environment variable `GoogleDrive__CredentialsJson` — and otherwise reads a mounted key file at
`GoogleDrive:CredentialsPath`, which the appsettings files now point at
`/var/secrets/onboarding/googledrive.json` (root-owned 0600, mounted into the task; an absolute path
is used as given and a relative one resolves against the content root). With neither key present the
service refuses to construct and names both. The service is registered scoped, so a missing
credential surfaces on the first Drive-backed request rather than at startup.

**Tracked appsettings carry placeholders only.** `API/appsettings.Development.json`,
`API/appsettings.Staging.json` and `API/appsettings.dev.json` used to hold live vendor credentials —
AWS access/secret key pairs, SendGrid, Twilio SID and auth token, Termii and WhisperSMS keys,
IdentityPass public/secret keys, AES key material, a JWT signing key and SQL connection strings with
passwords — including second copies left in `//` comments beside the live values, which a text
scanner reads just as readily. Every one of those values is now a placeholder. Most are empty
strings; three keep a shape the code requires:

* `AesOptions:Key` and `Jwt:Key` are runs of zeros, because `EncryptionService` does
  `Array.Copy(Encoding.UTF8.GetBytes(Key), keyBytes, 32)` — and the same for a 16-byte `Iv` — so a
  short value throws rather than degrades, and `Program.cs` feeds `Jwt:Key` to a
  `SymmetricSecurityKey` that HS256 requires to be at least 32 bytes. `OperationalConfiguration.Validate`
  also refuses to start the host when `Jwt:Key` is blank.
* `ConnectionStrings:DefaultConnection` stays a syntactically valid connection string with an empty
  password, for the same startup reason.

A run of zeros is used deliberately: it satisfies the length requirement and it is one of
trufflehog's `DefaultFalsePositives` (matched by substring), so a placeholder can never be reported
as a finding and mask a real one.

Supply real values from Vault — `kv/onboarding/<environment>/appsetting`, which
`AddVaultConfiguration` appends after the file providers, so **Vault wins** — or from environment
variables in `Section__Key` form: `AWS__AccessKey`, `AWS__SecretKey`, `SendGrid__key`,
`Twilio__sid`, `Twilio__authToken`, `TermiSMS__livekey`, `WhisperSMS__apikey`, `Location__apiKey`,
`AesOptions__Key`, `AesOptions__Iv`, `Jwt__Key`, `Receipt__HmacSecret`,
`ConnectionStrings__DefaultConnection`, `GoogleDrive__CredentialsJson`. Every value that was ever
committed remains in git history and **must be rotated**; deleting it only stops it being redeployed.
A local `dotnet run` in Development therefore starts with placeholder credentials and any vendor
call fails until the matching value is supplied. That is the intended trade: the alternative was a
repository full of live keys.
Removing a line or excluding it from an image is not credential rotation. The blocking
secret/dependency scans may fail on this pre-existing debt; no exceptions are pre-approved.

## Health, errors and admin access

| Route | Policy | Semantics |
|---|---|---|
| `/health/live` | infrastructure anonymous | Nonempty self-only; no dependencies; 200/503. Carries `uptimeSeconds` and `processStartUtc`. |
| `/health/uptime` | infrastructure anonymous | Process uptime plus build identity; no dependency state; 200/503. Exempt from HTTPS redirection and tracing. |
| `/health/ready` | infrastructure anonymous | SQL `SELECT 1`, shared Redis ping, Vault; nonempty, 200 Healthy/Degraded, otherwise 503. |
| `/health` | infrastructure anonymous | Combined live + ready; Degraded remains 200. |
| `/health/status` | legacy compatibility | Liveness alias only. Do not use for release admission. |
| `/status` | Development anonymous; hosted `OperationsRead` | 200 once authorized, even unhealthy. Build/runtime/check summaries; readiness uses ready-tag checks only. |
| `/health/detailed`, `/health/database`, `/health/external`, `/health/critical` | `OperationsRead` | Legacy diagnostics sanitized and kept out of ingress. |
| `/internal/telemetry/demo` | `OperationsRead`; edge denies | Parent/child spans, correlated log, counter/histogram, trace identity; no vendor calls or cache writes. |
| `/__edge_health` | edge only | Nginx responsiveness, NOT application readiness. |

`OperationsRead` requires the existing authenticated JWT plus claim `operations=read`.
This is an additional operator-only policy, not a replacement for business authorization.
Swagger and Hangfire UI are Development-only; the static health dashboard is denied outside
Development. Detailed diagnostics/demo are blocked by the edge even for authenticated users;
use a private operator connection. Probes bypass application HTTPS redirects; other traffic
retains the original HTTPS behavior. Probe responses use no-store/no-cache headers and never
include connection strings, raw exception messages or arbitrary health data.

Missing required SQL/Redis config fails startup; missing Redis/Vault and failed required
probes do not pass as Degraded. Slow but functioning Redis can degrade. Optional vendor
probes were removed from registration: guessed URLs, paid calls, heavy queries and self-calls
are not a safe diagnostic contract. Observe real vendor calls instead; optional health
reporting for each vendor still needs an approved side-effect-free design.

Generic unexpected exceptions retain `{succeeded,message,traceId}` and safe generic text;
explicit business exception messages and existing SQL error mappings remain. Request aborts
are rethrown. Review business-provided exception text separately for sensitive content.

## Logging and telemetry verification

Canonical path: JSON stdout → Docker json-file → collector filelog → Loki OTLP.
Traces/metrics: app OTLP → collector → Tempo/Prometheus remote write. **No app OTLP log
provider**, Elasticsearch logger, CloudWatch Serilog sink or duplicate console provider.
An ECS awslogs subscription/collector bridge is an external requirement, not supplied here;
never ingest the same stdout event through both that bridge and a second application log exporter.

Logger schema is top-level `timestamp,severity,message,service,service_namespace,environment,
version,commit,instance,slot,trace_id,span_id,exception_type,properties`. Unlike Serilog's
standard formatter, structured fields are intentionally restricted to an allowlist.
Arbitrary business/interpolated message payloads and exception messages/stacks are suppressed;
operational templates use `Operational:` prefix. This is a deliberate diagnostic tradeoff
until legacy logging call sites are reviewed. Legacy direct Console output is suppressed and
replaced with a safe event. Do not put secrets into approved operation/outcome/type fields.
Logs outside spans have null IDs, never invented identifiers. The collector first unwraps
Docker JSON, then parses this schema; it does NOT assume Serilog `Properties` layout.

Request logging emits exactly one event per business request through
`API/Extensions/RequestLoggingExtensions.cs`, registered after `UseRouting` so the matched
endpoint is known. The allowlisted request fields are `RequestMethod`, `RequestRoute`,
`StatusCode`, `Elapsed` and `Operation=http.request`. `RequestRoute` is the **route template**
(`/api/user/{id}`), never the raw path, and Serilog's own `RequestPath` property is
deliberately absent from the formatter allowlist so identifiers in URL segments cannot reach
the event stream. This mirrors `SafeSpanProcessor`, which strips `url.path` from spans for the
same reason. Headers, query strings, bodies and cookies are never read. Probes and operator
surfaces (`/health*`, `/status`, `/swagger`, `/hangfire`) are excluded from the branch
entirely, so orchestrator polling cannot flood Loki. Unmatched paths are reported as
`unrouted` rather than echoed.

Process uptime is reported three ways, all dependency-free: top-level `uptimeSeconds` and
`processStartUtc` on the liveness payload, the dedicated `/health/uptime` endpoint, and the
`onboarding.process.uptime` observable gauge (seconds). Elapsed time uses
`Environment.TickCount64`, which is monotonic, so an NTP step or host clock change cannot
produce a misleading value or a false restart signal. The gauge is deliberately **not** named
`process.uptime`: OpenTelemetry process instrumentation already emits that name and a second
instrument with it would be a duplicate-instrument conflict.

Local profile (disposable host with Docker; not run in this sandbox):

The collector, Loki, Tempo, Prometheus, alert-rule and Grafana provisioning files that used to sit
under `deploy/monitoring/` were removed from the repository, and this toolchain does not reproduce
them — nothing in a build, test or release reads them. Standing up the local stack therefore needs
operator-supplied configuration. What is still enforced here, and what the procedure below verifies,
is the **application side** of the contract: the exporter configuration, the sanitizing processors
and the metric and span names the app emits.

```sh
# Set password securely in your session, never paste it into source/history.
docker compose -f <operator-supplied monitoring compose> config --quiet
docker compose -f <operator-supplied monitoring compose> up -d
# Non-container app: explicit OTEL_EXPORTER_OTLP_ENDPOINT=http://127.0.0.1:4317
# Container app: join approved private collector network and use collector DNS, not localhost.
```

Grafana binds loopback 3000; OTLP binds loopback 4317/4318. All storage is in named volumes.
The filelog profile assumes rootful Linux Docker json-file paths; set `DOCKER_LOG_ROOT` for
the host. On rootless/Desktop/ECS this needs an approved log source adaptation. The collector
must be authorized to read container log files and write its offset storage; this is not
verified. Only the configured `onboarding-api` service is selected; update the filter if the
service name is changed. Images are version-pinned, not digest-reviewed yet.

Verification procedure (save sanitized evidence):
1. Generate an approved operator JWT through the existing auth flow; call demo over private
   HTTPS with a known W3C `traceparent`. Confirm returned trace ID matches incoming context.
2. Search Loki `{service_name="onboarding-api"} | json | trace_id="<trace>"`; ensure one
   event, then follow Grafana's TraceID derived link and find parent/child spans in Tempo.
3. Inspect `onboarding_operations_total`, `onboarding_operation_duration_milliseconds_bucket`,
   HTTP/runtime/process series. Prometheus translation names depend on exporter versions;
   validate dashboard queries against actual `/api/v1/metadata` before production.
4. Check p50/p95/p99 and metrics exemplars link to a retained trace. Datasource files are
   configuration, **not proof the links work**. SQL/Redis dependency timing comes from spans;
   a trace-to-metrics generator and worker instrumentation are not yet provided.
5. Stop collector; app probes/business calls must remain unaffected. Unset all signal/general
   endpoints, then test SDK-disabled mode. Check no automatic localhost exporter flood.
6. Fail SQL, Redis and Vault separately; readiness fails and liveness remains responsive.
   Revoke AppRole KV permission to test startup validation. Capture durations/cancellation.
7. Send sentinel secrets via exception messages, log payloads, query strings and SQL values;
   assert none appear in logs, spans or response bodies. Unit tests cover a subset, not all
   instrumentation internals/framework tag shapes.

Production monitoring must supply TLS and authenticated receivers, private network policy,
export queues/memory limits, backend object storage and retention, collector self-scraping,
Alertmanager/contact routing, private readiness/liveness probes and node/worker metrics.
Local retention: Tempo 24h, Prometheus/Loki 7d; approve production retention and storage limits.
Bound Docker app logs 20MiB × five files; optional file mirror seven × 20MiB. Monitoring
containers also require production log rotation and resource policy, not just these local defaults.

Alert templates: readiness down 2m; 5xx >5% for 5m; p95 >2s for 10m; memory >850MB for 10m;
collector export errors 5m/down 2m; backup age >25h for 15m. `team=onboarding` is a routing
label, not an actual on-call contact. Configure receiver/contact ownership and verify a test
page before release. External backup/worker/readiness series are prerequisites, not present
just because rules mention them. Failed deployment alarms must ingest failed CI/SSM/ECS events.

## Staging operator workflow (authorization required)

**Do not use until worker/key-store/ingress approvals and container failure drills pass.**

1. Install Docker Compose v2, Python 3, AWS CLI and approved CA/host tooling outside this kit.
   Reserve all three loopback ports; capacity must hold two 1GiB apps plus edge/monitoring.
   Configure application-specific VPC access to SQL/Redis/Vault; no container-localhost deps.
2. Authorized bootstrap only prepares app state/network; no firewall/package changes/restarts:
   `sudo VHOST=<approved-host> bash /var/lib/onboarding/kit/host/bootstrap.sh --execute`.
   The script ships inside the kit beside the tool it invokes, so a host needs no repository
   checkout to prepare itself; `KIT_ROOT` overrides that path if the kit was unpacked elsewhere.
3. Install 0600 env file; verify all variables without printing values. Keep slots workers-off.
   Set `STATE_DIR=/var/lib/onboarding/staging`, `EDGE_NETWORK=onboarding-staging-edge`,
   `EDGE_PORT=18080`; validate then explicitly start the edge definition the kit carries at
   `/var/lib/onboarding/kit/definitions/compose/edge.yml`.
4. Configure **TLS-only trusted local ingress** to loopback edge; the template stamps forwarded
   scheme HTTPS. A remote ALB cannot reach a loopback port directly: approve/reconfigure a
   private listener/SG or local proxy. Set `TRUSTED_PROXIES` to the actual edge container IP.
   Dynamic IP trust and direct real external-vhost verification are not solved by host probes;
   approve stable networking and run the external ingress verification before admission.
5. Use a revision-bound validated ECR digest and explicitly authorize:

```sh
# On the host the tool is the kit's self-contained binary; in a checkout use the `dotnet run --project Tools/Operations/Operations.csproj --` command.
sudo /var/lib/onboarding/kit/host/operations release deploy --execute \
  --host <approved-host> --platform linux/amd64 \
  --image <account>.dkr.ecr.<region>.amazonaws.com/onboarding@sha256:<digest> \
  --commit <40-character-source-revision>
# Same host/platform flags are required for the following:
sudo /var/lib/onboarding/kit/host/operations release status --host <approved-host> --platform linux/amd64
sudo /var/lib/onboarding/kit/host/operations release rollback --execute --host <approved-host> --platform linux/amd64
sudo /var/lib/onboarding/kit/host/operations release recover --execute --host <approved-host> --platform linux/amd64
```

The release uses flock; verifies image digest/revision/architecture; starts idle slot; admits
nonempty SQL/Redis/Vault + self checks with expected commit/slot, both host and edge-container
paths; atomically swaps one route; runs `nginx -t` then reload; checks actual vhost on host
edge port. Failure restores route/state and validates previous identity. Durable pending
journal blocks further releases after SIGKILL until `recover`. Failed recovery retains the
journal and both slots, exits nonzero and requires operator investigation. Never delete
pending state to bypass a failed recovery.

Old slot stays running for drain/rollback; next release recreates only the idle slot with a
60s graceful stop. No image prune. This consumes two-slot capacity. Rollback uses previous
immutable image metadata, not mutable tags. Config/secret revisions are **not** snapshotted:
retain compatible protected configuration versions separately. App-owned edge prevents an
unrelated app's absent slot from preventing startup; a live shared-edge integration test is
still required. The routing contract consistently uses a variable proxy_pass and Docker DNS.

View logs/status with the exact per-slot Compose project and external env settings:
`docker compose -p onboarding-staging-blue -f /var/lib/onboarding/kit/definitions/compose/slot.yml logs --tail 100 app`.
Treat logs as access-controlled, even with sanitization. Compose `unless-stopped` restarts
exited processes, **not unhealthy running containers**. Add an approved liveness watchdog or
host supervisor before claiming automatic recovery. ALB/readiness controls traffic, not restarts.

Staging delivery is automated by `.github/workflows/staging.yml` through
the `ssm-deploy` command of `Tools/Operations`. The runner builds `the staging workflow's inline `dotnet publish` and archive steps`'s
checksummed kit (the self-contained host binary plus the deployment definitions that binary carries
inside itself), stages it in S3,
and asks SSM Run Command to verify that checksum on the host, swap the kit into
`/var/lib/onboarding/kit` and run `./host/operations release`.
The runner polls under a bounded deadline and treats a green invocation as a release only when the
host binary itself reported `result: verified`; remote stdout is echoed bounded and remote stderr
is reported by length only, so a connection string in an error cannot reach the log. Exactly one
instance id is accepted, and the protected state directory `/var/lib/onboarding/staging` is never
part of a kit and never overwritten by shipping one.

Still missing for staging: an approved SSM target inventory with a count assertion, disk/memory/
port/network preflight on the host, deployment alerting, and a live end-to-end rehearsal against a
real instance. the one-time host bootstrap procedure and the host's `secrets/app.env` remain one-off manual
prerequisites.

## ECR / ECS / governance

Three workflows replace the former `Operational validation` / `Publish validated candidate`
pair, which are deleted. `Test/Unit/Operations/WorkflowTests.cs` asserts the contracts below against
the parsed YAML, including that no rejected mechanism (mutable-tag force redeploy, the ECS deploy
action, SSH key material, static AWS credentials) reappears, that every `run` block is valid bash
and that no `run` block embeds an interpreted script.

The three pipelines are a promotion chain over three distinct branches, and no branch fires two of
them: `dev.yml` on `dev`, `staging.yml` on `staging`, `prod.yml` on `devops`. Each also accepts
`workflow_dispatch`, so an operator can run any single stage by hand. Only `devops` exists today;
creating `dev` and `staging` is part of the provisioning prerequisites above, and until they exist
those two pipelines run on dispatch only.

The kit that staging ships has two roots. `definitions/` holds the Compose, nginx and ECS task
definitions, and `host/` holds exactly two files: the `operations` binary published self-contained
for the target platform, and the host bootstrap procedure. The host therefore needs no .NET
runtime and no repository checkout, and `bootstrap.sh` installs nothing.

The definitions are not copied from a repository tree. the staging workflow kit-build step publishes the tool and then
*runs* it — `operations emit-deploy-tree` — so the files in the kit are written by the same binary
that will read them back on the host. They cannot disagree with it, and the checksum covers reviewed
source rather than a copy of it. That publish needs a reachable package feed on the runner for the
runtime pack, which is why it happens in CI and never on the host. Anything else the publish produces
(a pdb, a stray sidecar) is deleted before the archive is built. `IncludeNativeLibrariesForSelfExtract`
is what makes the single file genuinely standalone, so the runtime's own native libraries are inside
it and survive that scrub.

`Dev pipeline` (`dev.yml`) is authoritative for `dev`: a pull request runs git metadata
(`operations metadata`), unit tests with the 95% line/branch operational coverage gate,
SonarQube, dependency scanning (`operations dependency-gate` plus the Trivy filesystem scan inside
`the workflow's explicit TruffleHog, Checkov, Semgrep and Trivy steps`) and Trivy image scanning of both architectures; a push runs the same gates
and then publishes. Local SAST rules are a minimal initial ruleset, **not** an approved equivalent
to full SonarQube/CodeQL security analysis; expand/approve before release. Existing credential/
vulnerability/misconfiguration debt may fail gates. Raw scanner output may contain secrets; publish
only sanitized exit summaries; test/coverage artifacts retain 14d, release records 90d.
`Operational gate` is the single required status.

The secret gate inside `the workflow's explicit TruffleHog, Checkov, Semgrep and Trivy steps` scans the **working tree**, not git history. A history
scan cannot be cleared by deleting a file: a key committed once stays in every earlier commit, so the
gate would fail forever on a leak nobody can act on any more. Coverage of history is knowingly
dropped. The gate still refuses every leak in the tracked tree and in untracked files that are not
gitignored, and it scans a copy of that tree rather than the checkout, so the runner's own
`actions/checkout` token in `.git/config` cannot be reported as a finding and gitignored output such
as `ops-results/` cannot be scanned back at the gate. A copy that comes up short is itself a refusal,
because a gate that scans nothing passes silently. When the gate does fire, the summary it writes to
`ops-results/security-summary.json` — and re-emits as a job annotation — lists the detector name,
file and line for up to 20 findings plus a total count. It never copies trufflehog's `Raw` or
`Redacted` fields, because those carry the secret itself; an operator needs the location to rotate
the value, and publishing the value would turn the gate into the leak. Anything committed before this
change must be rotated rather than merely deleted.

The SonarQube job is a hard gate when `SONAR_TOKEN`/`SONAR_HOST_URL` are configured and an
explicit, warning-emitting skip when they are not. No step in these workflows may soft-fail:
`continue-on-error` is forbidden by the source contracts, so an unconfigured gate is visible as a
skip rather than being quietly absorbed.

Publication happens in `dev.yml` itself: environment-scoped AWS OIDC, the exact revision checked
out, Trivy scan and container smoke of the exact artifact about to be pushed, `--provenance=false`
so the digest is a single image and never a manifest list, then a `release` artifact carrying
image/digest/commit/platform/run. Publishing is not staging acceptance. Configure immutable SHA
tags and an ECR lifecycle retaining current/previous and at least 90 days of rollback artifacts.
`BUILD_RUNNER` must match `DEV_PLATFORM`'s architecture.

`Production pipeline` (`prod.yml`) builds from `API/Dockerfile` and pushes to ECR for a pull
request as well as for a push, and on a push continues into the ECS release: `operations render-task`
fills the task template compiled into the tool with the immutable digest, `the inline transactional ECS release` captures the
revision currently deployed, registers the rendered one, updates the service and waits for
stability, and `the inline external readiness verifier` proves the release from outside the cluster — public readiness must
answer **and** report the released commit. Any failure re-applies the captured revision. The
rendered task holds the private Vault address, trusted proxy ranges and secret ARNs, so it is never
uploaded as an artifact; only a sanitized confirmation is. `Production gate` is the required status.

A production release that was verified and is later found defective is rolled back by an operator
through `prod.yml`'s `rollback` action, which runs `the inline verified rollback transaction`. It re-points
the service at an earlier registered revision (the previous one by default, or `--target`
family:revision), derives that revision's commit from its registry digest rather than accepting a
guess, re-verifies externally, and re-applies the pre-rollback revision if the rollback itself
fails. Rollback deliberately skips the build and quality jobs: an emergency rollback must not be
blocked by whatever state the branch is in. `PRODUCTION_PLATFORM` must stay `linux/arm64` to match
the FARGATE/ARM64 template, and `BUILD_RUNNER` must be an arm64 runner.

Set GitHub `dev`, `staging` and `production` environments with independent required reviewers, no
self-approval, approved deployment branch restrictions, and the variables each workflow header
lists. Protect `dev`, `staging`, `master` and `main` against direct unreviewed pushes; require
`Operational gate` on `dev`, `Staging gate` on `staging` and `Production gate` on `master`/`main`,
plus app/platform reviews and conversation resolution. Replace
commented CODEOWNERS placeholders with actual write-authorized teams/users. Action refs are
resolved full commit SHAs; dependency/action review and update ownership remain required.
OIDC trust: exact repo + staging/production environment subject, audience sts.amazonaws.com;
separate publish, SSM and ECS roles scoped to the approved repository/resources. No static AWS keys.
The SSM role needs `ssm:SendCommand` for one instance plus `ssm:GetCommandInvocation` and read
access to the kit prefix; the ECS role needs ECR push/describe, `ecs:RegisterTaskDefinition`,
`ecs:UpdateService`, `ecs:DescribeServices`, `ecs:DescribeTaskDefinition`, `ecs:ListTaskDefinitions`
and `iam:PassRole` for the two task roles only.

The ECS task template — compiled into `Tools/Operations`, emitted into a kit as
`definitions/ecs/task.template.json` — is an **incomplete template**, not a provisioned service. The
service contract note that used to accompany it was removed with the rest of that tree; the approved
cluster, service and container names live in the `production` environment's repository variables.
Render every REPLACE field using approved nonsecret config and secret
ARNs, preserve revision/version from the image, enforce ALB readiness and task liveness,
private subnets/SGs and no public admin routes. awslogs must have bounded CloudWatch retention
and exactly one approved forwarding path to Loki. Filesystem is writable in the template
because worker/key-store/runtime writable paths have not been validated; harden after testing.

`the inline transactional ECS release` requires a rendered digest-pinned task, captures the prior task, waits for
stability, invokes an approved external verifier, and restores the prior task on failure. AWS
waiter bounds apply. `the inline external readiness verifier` is that verifier: it retries public readiness under a bounded
attempt count, asserts `ready`, the released commit and the `ecs` slot, and — when `STATUS_URL` and
`OPERATIONS_TOKEN` are configured — asserts the same identity through authenticated `/status` with
the bearer token piped to curl on stdin so it never appears in a process listing or on disk. Set
`PRODUCTION_STATUS_REQUIRED=true` once that token exists, otherwise the `/status` check is reported
skipped rather than silently assumed. Neither helper has been exercised against AWS from this
repository; both are covered by local tests with stubbed AWS and HTTP endpoints only.

**Known artifact-provenance gap.** `prod.yml` rebuilds from `API/Dockerfile` and pushes, so the
production digest is a *fresh build of the same commit*, not the byte-identical artifact that
staging verified. Every gate runs against that build and the commit is asserted end to end, but
build reproducibility is not proven. `the staging-to-production image promotion flow` is the stronger path: after staging
acceptance is recorded against a digest, it copies that exact digest to the production repository
with `skopeo copy --all --preserve-digests` and re-verifies identity, with no rebuild. Switch
`prod.yml`'s `build-push` job to promotion once staging acceptance is being recorded
independently. Configure short-lived ECR authfiles via separate OIDC accounts; never pass
passwords as build arguments. Production deployment should stay disabled until artifact
provenance, workers, health, secrets and recovery acceptance are complete.

## Workers, data, backups and recovery — release blockers

- Hangfire automatic schema installation and schema-dependent auto-detection are disabled.
  The DBA must install/upgrade the approved Hangfire schema out-of-band before workers start.
- Preserve Hangfire SQL durability/retry semantics. Do not mix old/new jobs until compatibility,
  idempotency and cancellation are proven. `FarmerOrganizationSyncService` performs startup
  writes; merely sharing Hangfire storage does not serialize that worker.
- A separate worker role/process plus distributed startup guard/lease and worker health/failure
  telemetry is **not implemented**. Slots require workers-off rather than silently allowing
  duplicate writes. Do not deploy the application this way without an approved replacement
  worker service; that would change functionality. Worker cutover remains a release blocker.
- Shared ASP.NET data-protection key persistence/encryption is not configured. Multiple slots
  could invalidate Identity tokens/cookies. Approve a shared encrypted key repository (or
  appropriate external provider), retention/access and dual-slot tests before rolling release.
- No EF migration directory was found in the active checkout. Existing business migration
  services are not an operational schema history. Do not generate/apply a new schema baseline
  automatically. Identify the schema owner/tool, produce a reviewed out-of-band migration
  artifact, demonstrate expand/contract old+new compatibility on a disposable SQL instance.
- SQL backups/restores: database owner must approve FULL/COPY_ONLY and log-backup schedule,
  use least-privilege backup identity, encrypted private storage/KMS, immutable retention,
  `RESTORE VERIFYONLY` **plus actual isolated restore**, `DBCC CHECKDB`, critical-table counts,
  schema version and orphan-user checks. Do not restore over a live database. Cut over only
  after write quiescence, lag/integrity validation and explicit approval; retain untouched
  old database until rollback deadline. No backup/restore helper or disposable drill is claimed.
- Redis rebuild/persistence semantics must be classified from business usage, not assumed to
  be disposable cache. Choose AOF/snapshot or rebuild policy accordingly; verify no auth/job/
  idempotency state is lost during restore. Do not flush the cache to test recovery.
- Proposed planning assumptions (not achieved SLAs): RPO 24h with daily backups, RTO 4h after
  successful timed restore; SQL log backups/PITR may improve this. Owner must approve and test.
  Staging single-host blue/green has a shared host/edge failure domain, not high availability.
- Backup failures/overdue restore drills require a real scheduled owner, alert receiver and
  external metric emitter. None is proven by the alert template.
- PDF rendering (payment receipts and commitment forms) needs SkiaSharp's native library, and no
  package in the graph supplies it for Linux: a plain build output has no `libSkiaSharp.so`. The
  QuestPDF license declaration therefore moved out of API startup and into the two generators, so a
  missing native library now fails the request that renders a PDF rather than stopping the host from
  serving everything else. Before those endpoints are enabled in a container, add a
  `SkiaSharp.NativeAssets.Linux` (or `.NoDependencies`) package matched to the SkiaSharp version
  QuestPDF 2023.12.0 resolves, and prove one render end-to-end on the target image.

## Repeatable validation and troubleshooting

```sh
dotnet run --project Tools/Operations/Operations.csproj -- validate-syntax
dotnet test Test/NomaOS.Test.csproj --configuration Release
Run the disposable container smoke-test steps in the dev workflow.
```

CI tests both amd64 and arm64 native runners. The smoke script uses disposable env settings,
workers-off, SDK-off, a nondefault port and broken SQL/cache; verifies liveness independently,
required readiness failure, non-root UID and JSON-only logs. Healthy standalone/both-slot,
real proxy, collector, producer/outage, workers, dependency permission, restore and cloud
failure drills remain required. Never call a mocked transaction test a real deployment test.

Common issues: startup exits → check **key names**, Vault permission and missing environment
without printing values; ready 503/live 200 → fix required dependency, don't restart-loop;
301/307 on probes → ensure probe middleware/path exact and no upstream redirect; edge 502 →
private DNS/alias/network/trusted proxy, never switch to a superficially healthy wrong build;
no traces → SDK flag, explicit endpoints/protocol, sampler and private routing; no logs →
Docker log path/permissions and service filter; failed coverage → active assembly must be
`API`, missing reports are failures, never lower 95 or exclude new branches just to publish.
