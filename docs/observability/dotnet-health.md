# Health / Liveness / Readiness / Status — NomaOS Onboarding API

Production probe surface for ECS Fargate (prod) and Docker on EC2 (dev).

## Endpoints

| Path | Purpose | Checks | HTTP codes | Consumer |
|------|---------|--------|------------|----------|
| `GET /health/live` | **Liveness** — is the process alive? | `self` only (tag `live`) | 200 / 503 | ECS task health, Docker `HEALTHCHECK` |
| `GET /health/ready` | **Readiness** — can it take traffic? | SQL, EF, Redis, Vault (tag `ready`) | 200 (Healthy/Degraded) / 503 (Unhealthy) | ALB target group |
| `GET /health` | Legacy summary | `live` + `ready` | 200 / 503 | Back-compat scrapers |
| `GET /status` | Detailed ops report | **all** checks | always 200 (read `status` field) | Dashboards, on-call |
| `GET /health/status` | Alias of liveness | `self` | 200 / 503 | Older scripts |

> **Rule:** liveness **never** touches SQL/Redis/Vault/external APIs.  
> A dependency outage must return 503 on `/health/ready` (ALB drains) **without**
> killing the container via a failed liveness probe.

## Tags

```
live     → SelfLivenessHealthCheck
ready    → sqlserver, efcore, redis, vault
status   → identitypass, termii, sendgrid, s3, components (non-gating)
```

## Example responses

### `GET /health/live`

```json
{
  "status": "Healthy",
  "timestamp": "2026-09-24T12:00:00Z",
  "service": "nomaos-onboarding-api",
  "totalDurationMs": 0.4,
  "checks": {
    "self": { "status": "Healthy", "durationMs": 0.2, "description": "Process is alive and responsive" }
  }
}
```

### `GET /health/ready`

```json
{
  "status": "Healthy",
  "ready": true,
  "timestamp": "2026-09-24T12:00:00Z",
  "service": "nomaos-onboarding-api",
  "totalDurationMs": 42.5,
  "checks": [
    { "name": "sqlserver", "status": "Healthy", "durationMs": 12.1, "description": "..." },
    { "name": "redis",     "status": "Healthy", "durationMs": 3.4,  "data": { "ping_ms": 2.8 } },
    { "name": "vault",     "status": "Healthy", "durationMs": 18.0 }
  ]
}
```

### `GET /status` (truncated)

```json
{
  "status": "Healthy",
  "service": {
    "name": "nomaos-onboarding-api",
    "version": "1.2.3",
    "gitSha": "a1b2c3d4e5f6",
    "environment": "Production"
  },
  "runtime": {
    "uptime": "2d 4h 11m 3s",
    "memory": { "workingSetMb": 186.4, "gcHeapMb": 64.2 }
  },
  "summary": { "totalChecks": 9, "healthy": 8, "degraded": 1, "unhealthy": 0 },
  "components": [ /* … */ ]
}
```

Identity fields come from env:

| Env | Field |
|-----|-------|
| `OTEL_SERVICE_NAME` | `service.name` |
| `OTEL_SERVICE_VERSION` / assembly | `service.version` |
| `GIT_SHA` / `COMMIT_SHA` | `service.gitSha` |
| `ASPNETCORE_ENVIRONMENT` | `service.environment` |

## Wiring (`Program.cs`)

```csharp
builder.Services.AddNomaOsHealthChecks(builder.Configuration);
// …
app.MapNomaOsHealthEndpoints();
```

Implementation:

- `API/Extensions/HealthCheckExtensions.cs` — registration + route map  
- `API/HealthChecks/SelfLivenessHealthCheck.cs`  
- `API/HealthChecks/RedisHealthCheck.cs`  
- `API/HealthChecks/VaultHealthCheck.cs`  
- `API/HealthChecks/HealthCheckJsonResponseWriter.cs`

## OpenTelemetry exclusion

`OpenTelemetryExtensions` filters probe paths so high-frequency checks never
pollute Tempo:

```csharp
options.Filter = httpContext =>
{
    var path = httpContext.Request.Path.Value ?? "";
    if (path.StartsWith("/health", ...)) return false;
    if (path.Equals("/status", ...)) return false;
    if (path.StartsWith("/hangfire", ...)) return false;
    return true;
};
```

## AWS wiring

### ECS task definition (liveness)

```json
"healthCheck": {
  "command": ["CMD-SHELL", "curl -fsS http://127.0.0.1:8080/health/live || exit 1"],
  "interval": 30,
  "timeout": 5,
  "retries": 3,
  "startPeriod": 25
}
```

### ALB target group (readiness)

| Setting | Value |
|---------|-------|
| Health check path | `/health/ready` |
| Healthy threshold | 2 |
| Unhealthy threshold | 3 |
| Interval | 15 s |
| Timeout | 5 s |
| Success codes | `200` |

### Dockerfile

```dockerfile
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD curl -fsS http://127.0.0.1:8080/health/live || exit 1
```
