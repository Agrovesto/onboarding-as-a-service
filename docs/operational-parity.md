# Operational parity implementation and evidence

Date: 2026-10-14. Destination baseline: `Agrovesto/onboarding-as-a-service`,
`a72a936c24fb8b9a843a2a3016041d33ab400e1b`; working branch
`arena/abaf0009-onboarding-as-a-service`. Requested reference:
`Agrovesto/Nomaos@665bd1f4e5e924fcf6e289bd34a0bfcd1524c69f`.

> **Addendum, 2026-12-08 — paths in this document.** The `deploy/` tree this audit inspected was
> removed from the repository after the audit was written, so the `deploy/...` paths below no longer
> resolve. They are left as written because they record what was actually inspected at the time;
> rewriting them would falsify the evidence. Where those things live now:
>
> - `deploy/compose/{slot,edge}.yml`, `deploy/nginx/nginx.conf` and `deploy/ecs/task.template.json`
>   are compiled into `Tools/Operations/DeployDefinitions.cs` and written out by
>   `operations emit-deploy-tree`. A release kit carries them as `definitions/...`.
> - `deploy/scripts/*.sh` moved to `scripts/*.sh`, unchanged in behaviour.
> - `deploy/monitoring/*`, `deploy/env/app.env.example` and `deploy/ecs/service-contract.json` were
>   not reproduced. Nothing in a build, test or release read them; `docs/operations.md` records what
>   an operator now has to supply instead.
>
> The rows describing verification that was *not* performed still stand, and are not weakened by the
> move: the relocation changed where definitions live, not whether they were executed.

> **Addendum, 2026-12-14 — script-free CI workflows.** The legacy top-level `scripts/*.sh`
> wrappers described in the earlier audit were removed from the active `devops` tree. The current
> `dev.yml`, `staging.yml` and `prod.yml` workflows now invoke the tested .NET Operations project
> directly, use inline AWS CLI for ECS task registration/update/rollback and perform CI validation
> in workflow run blocks. The staging kit contains the self-contained `host/operations` binary and
> embedded deployment definitions, not a bootstrap script. Earlier mentions in this file of
> `scripts/validate.sh`, `scripts/operations.sh` or other shell wrappers describe the historical
> implementation at the date of the original validation; they are not current workflow dependencies.
>
## Executive status

**Partial implementation, not production acceptance.** Destination source was inspected and
changed; deterministic local operator tests pass. No .NET build/test, container run, cloud
provisioning/deployment, telemetry delivery or real data operation was performed. No branch
switch, commit or push was needed. Business tests/contracts are not claimed to pass.

Reference access attempt: `gh api repos/Agrovesto/Nomaos/commits/<requested-sha>` returned
HTTP 403 **Resource not accessible by integration**. The user must grant the Arena GitHub
connection access to that repository. The reference was NOT downloaded, modified or executed.
It is therefore impossible to honestly provide the requested fully verified reference
call-site inventory. Reference statements below are **prompt-reported, provisional**, not
source review findings. Once access is granted, read every requested reference file and
follow its real registrations/call sites before changing their source-status classification.

Destination execution blockers: neither `dotnet` nor `docker` is installed. The sandbox's
allowed outbound hosts do not include NuGet or Microsoft container/SDK registries. Local
Python tests are not substitutes for .NET/runtime or disposable integration tests.

## Inventory and initial plan

1. Read active solution, startup/middleware, app/service registrations, cache/SQL clients,
   workers, health/status/demo, exception/logging implementations, tests/coverage, Docker,
   root workflow and old deploy entrypoint. Avoid printing credential file contents.
2. Correct startup health, identity, secret handling, JSON logging, single cache instrumentation,
   telemetry privacy/exporter defaults and admin exposure without domain/schema changes.
3. Supply immutable container, coherent fail-closed slot transaction, cloud integration
   templates and local telemetry profile. Require explicit authorization for operator mutations.
4. Enforce real coverage filters and blocking CI; provide actual-startup and disposable-image
   tests plus deterministic transaction tests. Record unavailable execution honestly.
5. Publish operations/runbook and matrix; leave production blocked for unimplemented mandatory
   components, not just for missing AWS credentials.

### Observed destination findings

- Active projects target .NET 10; stale .NET 8 named projects have broken historical paths.
  Prior Docker default was .NET 8, despite active net10.0 and SDK 10.0.401.
- Startup did register destination health helpers (different from reported reference defect).
  SQL fallback existed; Redis/Vault missing required config degraded and did not gate.
  Status/legacy diagnostics and demo were anonymous; writers exposed raw errors/data.
- Root workflow file was inactive; no authoritative `.github/workflows` existed. Old deploy
  script included unresolved merge markers, traced commands and changed host firewall/packages.
- OTel registration called `UseOtlpExporter()` unconditionally, created an extra unused cache
  connection, enabled SQL statement text, used overly broad `/health*` prefix filtering and
  enriched user/tenant/network identity. The active cache used its own multiplexer.
- Logging had JSON console + Serilog console + CloudWatch and a separate Elasticsearch
  `ILogService`. A startup Console statement printed the DB connection string. Service
  registration added another console provider. File retention was not bounded to seven.
- Forwarded proxies/networks were cleared (trust-all); public Swagger/Hangfire/static health
  surfaces existed. A second form configuration overrode 50MiB with effectively unlimited limits.
- Existing isolated health integration tests constructed a separate host, not Program.cs.
  Coverage filters named `[NomaOS.Onboarding.API]`, but the active assembly is `API`.
- Hangfire and a startup synchronization worker exist. No EF migrations directory was found.
  Worker coexistence and ASP.NET data-protection key persistence are not rollout-safe by proof.

## Traceability matrix

Source status legend (requested categories): **IW** implemented-and-wired; **IU** implemented-
but-unwired; **DO** documented-only; **EI** external infrastructure; **L** legacy; **M** missing.
An asterisk means provisional classification **solely from the user's prompt**. A question
mark means unclassified because access is blocked; it must NOT be treated as M. Destination
verification is independent of source status. Every row has the common reference-access
blocker in addition to its specific blockers.

| Capability | Reference files + actual wiring | Source status | Destination implementation | Intentional adaptation | Verification evidence | Remaining blocker |
|---|---|---|---|---|---|---|
| Baseline / SDK | Program.cs, API.csproj, global.json; actual wiring unread | ? | Active slnx / API.csproj retained; matching Docker SDK/runtime | .NET 10 destination, not copied SDK | Python SDK/image contract test | Reference access; restore/build |
| JSON logs / identity | Observability Serilog + Program registration; prompt says pipeline exists | IW* | Operations/OperationalLogging, Program, ILogService adapter | One allowlisted JSON sink; remove secondary CloudWatch/Elastic/plain providers | Source inspection; sentinel C# tests added, NOT run | Compile/runtime; full legacy logging review |
| Startup failure / errors | Program bootstrap + error middleware; unread | ? | Bootstrap before builder; generic exception response sanitized; cancellation preserved | Keep business error envelope and known exception messages | C# tests added; raw startup connection output removed | Early-host execution; business message privacy audit |
| Files / log rotation | Docker + deploy log policy; prompt reports 20m×5 | IW* | File daily/size rolling seven; Compose json-file 20m×5 | Stdout canonical; file mirror never double-ingested | Config parse only | File permissions/runtime rotation |
| Traces / metrics | Observability registration/manual helpers + call sites unread | IW* | OpenTelemetryExtensions; AppMetrics; demo | No SQL text, raw URLs or tenant labels; finite operation/outcome labels | Source contract tests pass; .NET tests pending | Actual export/propagation/outage/privacy tests |
| Redis instrumentation | Observability + client registrations unread | ? | DI multiplexer shared by distributed cache/checks/OTel | Remove extra telemetry-only connection | Source inspection + source contract test | Real cache profiling/disposal/shutdown |
| OTel configuration | Options + Vault wiring unread | ? | Effective config copied to OTEL before SDK; conditional signal exporters; disabled SDK | No implicit localhost; log exporter omitted intentionally | Source test; endpoint C# tests NOT run | Effective protocol/headers/sampler/resource export capture |
| Baggage/filtering | Trace enrichment/path helper unread | IW* | Boundary-matched inbound/outbound polling filters; W3C | Empty baggage allowlist; deny unsupported propagators | Boundary C# tests added | .NET request/dependency propagation test |
| Telemetry backend path | Alloy/Loki/Tempo/Prometheus referenced; prompt says backend configs absent | EI* / M* | deploy/monitoring collector, local Compose, datasources/dashboard/alerts | Explicit new local stack; stdout filelog for logs | 14 YAML files + JSON parsed (syntax only) | Collector/backend container validation, access/TLS/ingress |
| Trace links / exemplars | No reference datasource files per prompt | M* | Loki TraceID + Tempo, Prometheus exemplar mapping | Our JSON layout, not assumed Serilog Properties | Dashboard JSON parses | Links/exemplars not observed; metric names need actual confirmation |
| Alerts / ownership | External backends/alert rules absent per prompt | EI* / M* | Alert templates + provisioning runbook | Explicit contact/series/retention prerequisites | YAML parse | Alertmanager/contact/probes/worker/backup series and delivery drill |
| Live/ready startup | Health helpers, Program; prompt reports helper calls missing and SQL untagged | IU* | Actual Program calls existing helpers; self/SQL/shared Redis/Vault; no expensive EF duplicate | Required missing deps unhealthy; empty readiness 503; nonempty admission | Source test; actual Program factory test added | .NET healthy/failure/cancellation tests, real SQL/Redis/Vault |
| Status / build info | Controllers/Health + health.html + build service unread | IU* (build registration reported missing) | DI BuildIdentity; required-tag readiness; process/memory/thread/start/durations | Protected status, sanitized data; existing compatibility liveness alias | Code inspection; C# status tests pending | Auth/proxy execution; immutable identity verification |
| Vault / precedence | Provider + deploy env; missing secret path reported | IW* / DO* | Required env-scoped AppRole/KV path/mount and config validation | No reference path/credential reuse; Vault wins explicitly | Source inspection only | KV denial/timeouts/renewal; payload schema; rotation |
| Configuration delivery | compose/env pipeline reported incomplete | DO* | External env_file + explicit slot/port; placeholders only; image excludes config payloads | No JSON-env deploy helper; all app env forwarded | YAML parse | Effective runtime verification; complete vendor payload inventory |
| Authentication / middleware | Program, CORS, rate limits, headers unread | ? | Existing JWT/Identity kept; operations claim policy; trusted proxies; admin 429; form limit | No business password/auth policy copied | Source inspection | Existing business tests; HTTP429/proxy/TLS/body-limit tests |
| Workers | Startup, scheduler, registrations unread | ? | Existing services retained, opt-out flag added; candidate workers-off required | Do not copy jobs/seeds or allow unproven duplicate workers | Source inventory | **Separate worker architecture/guard/coexistence not implemented** |
| Token/key continuity | Cross-cutting destination concern | ? | Runbook blocker, no key store implementation | Avoid pretending ephemeral container keys are rollout-safe | Source inventory | **Shared encrypted DataProtection repository not implemented** |
| Container / architecture | Root vs alternate Dockerfile; CI build unread, green-port defect prompt-reported | IW* (defective) | API/Dockerfile .NET10, non-root, real labels/app revision, port-relative live probe | Destination authoritative Dockerfile; no default collector; configs excluded | SDK/source tests; smoke script + native CI architectures added | Docker build/user/port/arch/resource tests |
| Edge / network | deploy/nginx/compose/scripts; map vs upstream mismatch reported | IW* (inconsistent) | One variable proxy_pass renderer used bootstrap/deploy/recover/rollback | Per-app edge, deferred Docker DNS, loopback ports | Routing unit tests pass | `nginx -t`, absent-slot/unrelated-app live drill, trusted stable IP/TLS ingress |
| Host bootstrap / secrets | deploy/scripts/bootstrap; actual effects unread | IW* | Idempotent app-specific directories/network only, explicit execute | No host package/firewall/restart surprises | bash syntax only | Disposable host permissions/network bootstrap |
| Blue/green transaction | deploy.sh defaults fail-open per prompt | IW* (unsafe) | flock, immutable admission, real checks/body, edge path, atomic route, journal, rollback | Fail closed; retain old running slot; no silent health bypass | **10 Python release tests pass with fake DockerHost** | Real Docker/Nginx failure matrix; resource preflight; outer ingress/drain |
| Manual rollback / interrupted release | rollback/bootstrap static-upstream mismatch reported | IW* (inconsistent) | Same route contract + previous digest/state, pending recovery | Nonzero failures, never recreate live slot; protected state outside repo | Mock rollback/concurrency/interrupt tests pass | Real image/routing restore; versioned config snapshot |
| ECS production | image promotion/ECS workflows mentioned | IW* / EI* | Task/service templates, digest promotion, ECS wait/restore helpers, task renderer, external verifier, operator rollback script, `prod.yml` | Rolling service explicitly; private ALB ready/task live contract; render-and-register, not the ECS deploy action; rollback derives the target commit from its digest | Renderer/verifier/rollback tests pass with stubbed AWS and HTTP; YAML parsed; embedded scripts `bash -n` | Execution against real ECS/ALB/ECR; artifact provenance (prod rebuilds rather than promoting) |
| ECR candidate pipeline | workflows unread; overlapping/report-only gates reported | IW* / L* | `dev.yml` (PR gates + push publication) and `prod.yml` (PR build+push), replacing the deleted validation/publish pair; no `workflow_run` chaining | Scan/smoke the exact published build; revision/digest manifest; `--provenance=false` so the digest is one image; publication is not acceptance | Full action SHA/source checks; 55 workflow contract tests; YAML parse | CI execution, IAM/ECR/GitHub environment provisioning, Sonar credentials |
| Staging SSM / promotion approvals | EC2 SSM + prod promotion workflows unread | IW* / EI* | `staging.yml` + the `ssm-deploy` command + checksummed `make_kit.sh` kit transport; standalone promote helper retained | SSM instead of SSH; one instance id; host must report `verified`; kit excludes protected state; blue 5011 / green 5012 / edge 18080 | 27 SSM orchestration + 10 kit tests pass with a stubbed AWS CLI; injected shell metacharacters refused | Live SSM/EC2 rehearsal, approved target inventory, host preflight, evidence-bound promotion approvals |
| Tests / scoped coverage | NomaOS.Test/Observability, Health, runsettings, scripts; reported 95% scope | IW* (isolated-host limitation) | API assembly filters include new operations/health/OTel wiring; independent nonempty gate | No unrelated business 95% requirement; no swallowed rerun/missing report | **5 Python coverage gate tests pass**; C# tests added | **95% achieved coverage unverified; tests not run** |
| Security quality gates | workflows scans/tests commented/nonblocking per prompt | IW* (incomplete) | Blocking secret, audit, Trivy, Checkov, minimum local SAST; sanitized scan summary | No continue-on-error; missing artifacts fail | Source checks + YAML syntax | Scans not run; historical debt; full approved SAST/quality ruleset |
| Governance / approvals | CODEOWNERS, PR template unread | ? / EI* | PR template + explicit owner placeholders; branch/environment requirements | Do not invent destination teams | Text/source inspection | Actual owners, branch protection, required reviewers, action review |
| Migrations / seeds | legacy scripts and migration runners unread | L* / ? | No domain migrations/seeds copied; out-of-band runbook | No EF history found; schema owner must identify approved runner | Destination inventory only | **Migration artifact/compatibility tests not implemented** |
| Backup / restore / cutover | legacy transfer/backup scripts unread | L* / ? | SQL encryption/integrity/restore/cutover runbook, provisional RPO/RTO | No data access or destructive helper enabled | Documentation only | **Backup automation + disposable restore tests not implemented** |
| SQL/Redis/Hangfire dependency equivalence | Program/deploy/test call sites unread | ? | Retain destination's already-existing equivalents | These are applicable, not newly introduced | Destination source inspection | Required/optional vendor and Redis-state classification approval |

## Intentional improvements and changes in scope

1. Correct destination defects rather than reproduce prompt-reported reference omissions:
   startup checks stay wired; readiness does not pass an empty selection; DI build identity
   is registered; health selection is independent of optional diagnostics.
2. Blue/green fail-closed semantics, transaction journal, body/revision/slot validation,
   consistent routing and same-filesystem atomic writes replace fail-open/historical scripts.
3. Docker uses active runtime/SDK, existing built-in non-root UID, dynamic app port and
   no default collector endpoint; configurations/secrets never enter Docker build context.
4. Remove duplicate/unsafe logging providers and restrict payload fields. This intentionally
   reduces legacy diagnostics; sanitized event type/context survives, not arbitrary text.
5. SQL text, arbitrary URL/query/tenant capture, arbitrary baggage and unsafe active vendor
   probes are removed. The demo is protected and performs no business/vendor side effects.
6. Production deployment is not enabled while worker and identity-token continuity are
   unresolved. Configuration templates are not mislabeled as deployed infrastructure.
7. New local monitoring configuration is an **addition**, not copied/proven reference setup.
8. No database schema, business controllers, authentication rules or third-party credentials
   were imported. Existing generic error leak removed while preserving response envelope.

## Validation log

Executed successfully in this sandbox:

- `bash scripts/validate.sh --static`: **201 tests passed** — 55 workflow contracts, 27 SSM
  orchestration, 22 ECS rollback, 22 build metadata, 20 task rendering, 20 ECS external
  verification, 10 release transaction, 10 kit build, 10 source contracts, 5 coverage gate.
  Includes the positive and negative branches described above.
- `bash -n` across new operator/validation shell scripts, and — because no `run` block in the
  three workflows contains an inline `${{ }}` expression — across every embedded workflow script
  and every embedded Python heredoc as well. No script was deployed or executed against a host:
  the AWS CLI, the SSM command channel, ECR and the ECS API are stubbed in all of these tests,
  and the release transaction uses a fake `IReleaseHost`.
- PyYAML 6.0.2 in an isolated ignored `.venv`: **14 YAML files parsed** (monitoring, Compose,
  workflows, local SAST rules). JSON task/service/dashboard files parsed. Parsing alone
  does not validate Compose interpolation, Collector schema, Nginx syntax or AWS task validity.
- C# syntax parsing: tree-sitter 0.25.2 / C# grammar 0.23.1, 20 changed/added C# files
  parsed without syntax errors. This is not type checking or package compatibility verification.
  the `validate-syntax` command provides the repeatable operational-scope equivalent.
- `git diff --check`: passed after removing two trailing-whitespace findings.
- GitHub API resolution of action release refs to full SHAs; action internals/security review
  not claimed. No GitHub workflow run or branch-protection change performed.

Not executed / not achieved:

- `dotnet restore/build/test`, actual Program factory, old business tests, scoped 95%
  coverage, container build/smoke, CPU architecture execution: missing SDK/Docker/registries.
- Security scans: scanner runtimes not installed/executed; historical credential/dependency
  debt must be remediated. Enforcing workflow configuration is not a passing gate result.
- Real SQL/Redis/Vault failure tests, real exporter settings/sanitization/delivery and links,
  network/cancellation/outage tests, Nginx/Compose health/rollback/drain: no runtimes/backends.
- Reference review: HTTP403; exact commit source/wiring unknown.
- Cloud ECR/SSM/ECS/ALB/OIDC/Grafana/alert routing, promotion/rollback and backup/restore:
  no approved environment/configuration/access or execution authorization.

## Acceptance checklist (one status per requested acceptance item)

| Requested acceptance capability | Status | Evidence / unmet condition |
|---|---|---|
| Business tests unchanged/pass; owned code >=95% coverage | **Blocked** | Business tests not edited; runtime unavailable; coverage target configured, not achieved evidence |
| Real startup nonempty checks/build identity | **Implemented but unverified** | Program wired; actual-startup test added; runtime unavailable |
| SQL/cache/Vault independent failure and safe missing config | **Implemented but unverified** | Fail-closed code and tests; dependency integrations not run |
| Optional degradation, useful protected sanitized status | **Implemented but unverified** | Optional probes removed intentionally; auth/health execution pending |
| W3C propagation, correlated logs/manual spans | **Implemented but unverified** | Single source, safe JSON, protected demo; trace capture pending |
| Metrics and bounded labels reach configured collector | **Implemented but unverified** | Counter/histogram, runtime/HTTP instrumentation and pipeline configured; no delivery evidence |
| Boundary-aware polling exclusions | **Implemented but unverified** | Source reviewed, C# boundary cases added but not run |
| Exporter-off/SDK-off/collector outage behavior | **Implemented but unverified** | Registration safeguards; .NET/outage tests pending |
| Consistent signals/no log duplication/redaction/Grafana links | **Implemented but unverified** | Canonical stdout route; unit tests/config only, production ECS bridge absent |
| Container user/port/arch/resources/network/persistence/rotation | **Implemented but unverified** | Docker/Compose and CI smoke; key persistence and data-service policies blocked |
| Compose/task/scripts/Nginx/workflow validation & env delivery | **Implemented but unverified** | Shell/YAML/JSON syntax verified; native schemas/runtime/env values unverified |
| Healthy/failing/interrupted/concurrent deploy and drain | **Implemented but unverified** | Mock transaction failure matrix verified; real Docker/Nginx/drain not run |
| Rollback real identity/routing/exit code/unrelated-app safety | **Implemented but unverified** | Mock identity/state/route isolation pass; actual image/network/exit execution pending |
| Migration compatibility and backup/restore on disposable data | **Blocked** | Operational migration/backup automation not implemented; owner/tool/data needed |
| CI enforces all gates; exact promotion artifact identity | **Implemented but unverified** | dev/staging/prod workflows and digest helpers implemented and contract-tested; no run has executed against GitHub, ECR, SSM or ECS, and production rebuilds instead of promoting the staging-verified digest |
| Dashboards/alerts/runbooks or exact external requirements | **Implemented but unverified** | Provisioning/config and requirements provided; no live dashboards/notifications |
| Transaction/coverage fail-closed unit logic | **Verified** | 201 deterministic local Python tests, not app/container/cloud verification |
| Copy Nomaos domain functionality/seeds/credentials | **Not applicable** | Explicitly excluded; none introduced |
| Add reference-only SQL/Redis/Hangfire dependencies | **Not applicable** | All three already exist in destination; no additions needed |
| Execute real provisioning/deployment/migration/restore | **Not applicable this turn** | Explicit authorization absent; none performed |

## Ordered remaining work / ownership

1. Repository owner: grant reference read access; rotate suspected historic credentials;
   approve real CODEOWNERS and branch/environment controls. Complete reference matrix from code.
2. App/platform owners: obtain SDK/Docker-enabled disposable CI; compile and fix any failures;
   expand operational tests to actually achieve 95% line/branch, passing unchanged business tests.
   Run all security scanners; approve full SAST rules/quality gate (no silent exceptions).
3. App/data owners: implement worker separation/lease and shared encrypted DataProtection
   store; approve Redis durability; identify schema migration artifact and backup/restore tool.
4. Platform owner: approve account/region/platform/infra repo, namespace, ports, TLS/private
   ingress/proxy IP allocation, env/Vault policy and runtime credential injection. Complete
   host preflight/recovery supervisor and native container/proxy failure drills.
5. Observability owner: validate collector/backend schemas, permissions, ingestion/resource
   identity, all exported names, trace links/exemplars, outage behavior, contacts and alerts;
   implement ECS log bridge and missing health/worker/backup/deploy metric sources.
6. Release owner: provision the GitHub environments/variables and the OIDC roles the three
   workflows name, then run one supervised rehearsal of each pipeline. SSM kit transport,
   single-target enforcement, bounded polling and the failure contract are implemented and
   contract-tested against a stubbed AWS CLI; ECS rollback prior-identity derivation and
   outer-ingress verification are implemented the same way. Neither has touched a real account.
   Still to implement: environment-approved production artifact promotion with provenance and
   staging evidence (today `prod.yml` rebuilds the commit instead of promoting the verified
   digest), host disk/memory/port preflight, SSM target inventory alerting, and Sonar
   credentials. Only then authorize release.

No item is upgraded from implemented to verified merely because a file or workflow exists.
