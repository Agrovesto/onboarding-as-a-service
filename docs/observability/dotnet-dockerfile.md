# Production Dockerfile — NomaOS Onboarding API (.NET 8)

Multi-stage, multi-arch image for:

| Environment | Platform | Compute |
|-------------|----------|---------|
| Production  | `linux/arm64` | AWS ECS Fargate on **Graviton** |
| Development | `linux/amd64` | AWS EC2 / local workstations |

Path: [`API/Dockerfile`](../../API/Dockerfile)

> **TFM note:** The Dockerfile defaults to `DOTNET_VERSION=8.0` (`aspnet:8.0-alpine`).
> This branch’s `API.csproj` currently targets `net10.0` — pass
> `--build-arg DOTNET_VERSION=10.0` until the TFM is aligned to `net8.0`.

---

## Compliance checklist

| Control | Implementation |
|---------|----------------|
| Non-root | `USER 1654:1654` (`app` group) |
| Minimal base | `mcr.microsoft.com/dotnet/aspnet:8.0-alpine` |
| No build tooling in runtime | SDK only in `restore` / `publish` stages |
| Signal handling (PID 1) | `ENTRYPOINT ["dotnet", "API.dll"]` + `STOPSIGNAL SIGTERM` |
| Health check | `HEALTHCHECK` → `GET /health/live` |
| Layer caching | `*.csproj` restore **before** source copy |
| BuildKit caches | `--mount=type=cache` on NuGet packages |
| Multi-arch w/o QEMU | `FROM --platform=$BUILDPLATFORM` + `dotnet publish -a $ARCH` |
| Structured logs | `AddJsonConsole` in `Program.cs` (stdout JSON) |

---

## Build

**Always run from the repository root** (build context must see `API/`, `Core/`, `Infrastructure/`).

### Multi-platform (CI → ECR)

```bash
docker buildx create --name agrovesto --use 2>/dev/null || docker buildx use agrovesto

docker buildx build \
  --platform linux/amd64,linux/arm64 \
  --build-arg BUILD_CONFIGURATION=Release \
  --build-arg DOTNET_VERSION=8.0 \
  -f API/Dockerfile \
  -t ${ECR_REGISTRY}/nomaos-onboarding-api:${GIT_SHA} \
  -t ${ECR_REGISTRY}/nomaos-onboarding-api:latest \
  --push .

# This branch (net10.0 TFM):
#   --build-arg DOTNET_VERSION=10.0
```

### Single platform (dev EC2 amd64)

```bash
docker buildx build \
  --platform linux/amd64 \
  -f API/Dockerfile \
  -t nomaos-onboarding-api:dev \
  --load .
```

### Graviton-only (prod Fargate)

```bash
docker buildx build \
  --platform linux/arm64 \
  -f API/Dockerfile \
  -t nomaos-onboarding-api:arm64 \
  --load .
```

---

## Run (local smoke test)

```bash
docker run --rm -p 8080:8080 \
  -e ASPNETCORE_ENVIRONMENT=Development \
  -e OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:4317 \
  -e OTEL_SERVICE_NAME=nomaos-onboarding-api \
  nomaos-onboarding-api:dev

curl -s http://localhost:8080/health/live | jq
```

---

## ECS task definition (snippet)

```json
{
  "family": "nomaos-onboarding-api",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "512",
  "memory": "1024",
  "runtimePlatform": {
    "cpuArchitecture": "ARM64",
    "operatingSystemFamily": "LINUX"
  },
  "containerDefinitions": [
    {
      "name": "api",
      "image": "${ECR_REGISTRY}/nomaos-onboarding-api:latest",
      "essential": true,
      "user": "1654:1654",
      "portMappings": [
        { "containerPort": 8080, "protocol": "tcp" }
      ],
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -fsS http://127.0.0.1:8080/health/live || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 25
      },
      "environment": [
        { "name": "ASPNETCORE_URLS", "value": "http://+:8080" },
        { "name": "ASPNETCORE_ENVIRONMENT", "value": "Production" },
        { "name": "OTEL_SERVICE_NAME", "value": "nomaos-onboarding-api" },
        { "name": "OTEL_EXPORTER_OTLP_ENDPOINT", "value": "http://alloy.monitoring.internal:4317" },
        { "name": "OTEL_EXPORTER_OTLP_PROTOCOL", "value": "grpc" },
        { "name": "OTEL_PROPAGATORS", "value": "tracecontext,baggage" }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/nomaos-onboarding-api",
          "awslogs-region": "eu-west-1",
          "awslogs-stream-prefix": "api"
        }
      }
    }
  ]
}
```

> JSON console logs from `AddJsonConsole` land in CloudWatch as one JSON object per line — ideal for Logs Insights and Alloy scrape.

---

## How multi-arch avoids QEMU

```
┌──────────────────────────────┐
│  Builder host (any arch)     │
│  SDK image @ BUILDPLATFORM   │  ← native, fast
│  dotnet publish -a arm64     │  ← cross-compile IL/R2R
└──────────────┬───────────────┘
               │ copy /app/publish
               ▼
┌──────────────────────────────┐
│  aspnet:8.0-alpine @ arm64   │  ← final image arch = TARGET
│  USER 1654 · ENTRYPOINT      │
└──────────────────────────────┘
```

`FROM --platform=$BUILDPLATFORM` keeps restore/publish on the builder CPU.
`dotnet publish -a <x64|arm64>` emits architecture-correct ReadyToRun assets
without booting an arm64 emulator.

---

## Image size / scan tips

```bash
# Size
docker image ls nomaos-onboarding-api

# Trivy
trivy image --severity HIGH,CRITICAL nomaos-onboarding-api:dev

# Confirm non-root
docker run --rm nomaos-onboarding-api:dev id
# uid=1654(app) gid=1654(app)
```

Expected runtime footprint (Alpine + ICU + curl): typically **~80–110 MB** compressed depending on dependency graph. Pure framework-dependent publish keeps the app layer small; the aspnet base carries the shared framework.
