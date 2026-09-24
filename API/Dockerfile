# syntax=docker/dockerfile:1.7
# =============================================================================
# NomaOS Onboarding API — production multi-stage Dockerfile
# -----------------------------------------------------------------------------
# Targets:
#   • AWS ECS Fargate on Graviton  → linux/arm64
#   • AWS EC2 (dev) / local        → linux/amd64
#
# Build (from repository root — context must include API/, Core/, Infrastructure/):
#
#   # Multi-arch → ECR (native BUILDPLATFORM SDK, no QEMU)
#   docker buildx build \
#     --platform linux/amd64,linux/arm64 \
#     --build-arg BUILD_CONFIGURATION=Release \
#     --build-arg DOTNET_VERSION=8.0 \
#     -f API/Dockerfile \
#     -t ${ECR}/nomaos-onboarding-api:${GIT_SHA} \
#     --push .
#
#   # Dev EC2 (amd64)
#   docker buildx build --platform linux/amd64 -f API/Dockerfile \
#     -t nomaos-onboarding-api:dev --load .
#
# CIS / Trivy / Checkov:
#   non-root UID 1654 · Alpine runtime · no SDK in final · HEALTHCHECK ·
#   exec-form ENTRYPOINT (PID 1 / SIGTERM) · BuildKit cache mounts ·
#   layer-cached restore before source copy
# =============================================================================

# Microsoft image tag series: "8.0" (production standard) or "10.0" (this branch TFM)
ARG DOTNET_VERSION=8.0

# ---------------------------------------------------------------------------
# Stage 1 — restore (layer-cached; only *.csproj)
# BUILDPLATFORM: run the SDK on the builder's native arch (fast, no QEMU).
# TARGETARCH:    restore/publish graphs for the destination arch (amd64|arm64).
# ---------------------------------------------------------------------------
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:${DOTNET_VERSION}-alpine AS restore

ARG TARGETARCH
ARG BUILD_CONFIGURATION=Release

# Map Docker TARGETARCH (amd64|arm64) → .NET arch flag (x64|arm64)
RUN arch="${TARGETARCH}" \
 && if [ "${arch}" = "amd64" ]; then arch="x64"; fi \
 && printf 'DOTNET_ARCH=%s\n' "${arch}" > /tmp/dotnet-arch \
 && cat /tmp/dotnet-arch

WORKDIR /src

# Copy project manifests ONLY — maximises restore cache hits on code-only changes
COPY API/API.csproj                         API/
COPY Core/Core.csproj                       Core/
COPY Infrastructure/Infrastructure.csproj   Infrastructure/

RUN --mount=type=cache,id=nuget-${TARGETARCH},target=/root/.nuget/packages,sharing=locked \
    . /tmp/dotnet-arch \
 && dotnet restore API/API.csproj -a "${DOTNET_ARCH}"

# ---------------------------------------------------------------------------
# Stage 2 — publish (source + build; still on BUILDPLATFORM SDK)
# ---------------------------------------------------------------------------
FROM restore AS publish

ARG TARGETARCH
ARG BUILD_CONFIGURATION=Release

# Copy only the projects required to compile the API (exclude Test/, docs/, .git)
COPY API/            API/
COPY Core/           Core/
COPY Infrastructure/ Infrastructure/

# Framework-dependent publish:
#   -a $DOTNET_ARCH     → correct arch assets without QEMU
#   UseAppHost=false    → no native apphost; runtime image provides `dotnet`
#   DebugType=None      → strip PDBs from production layers
# ReadyToRun is intentionally OFF: R2R cross-gen is unreliable across amd64↔arm64.
RUN --mount=type=cache,id=nuget-${TARGETARCH},target=/root/.nuget/packages,sharing=locked \
    . /tmp/dotnet-arch \
 && dotnet publish API/API.csproj \
        -c "${BUILD_CONFIGURATION}" \
        -a "${DOTNET_ARCH}" \
        -o /app/publish \
        --no-restore \
        /p:UseAppHost=false \
        /p:DebugType=None \
        /p:DebugSymbols=false

# ---------------------------------------------------------------------------
# Stage 3 — runtime (minimal Alpine, non-root, zero build tooling)
# Buildx selects the TARGET platform variant of this base automatically.
# ---------------------------------------------------------------------------
ARG DOTNET_VERSION=8.0
FROM mcr.microsoft.com/dotnet/aspnet:${DOTNET_VERSION}-alpine AS final

# OCI labels (Checkov / inventory friendly)
LABEL org.opencontainers.image.title="nomaos-onboarding-api" \
      org.opencontainers.image.description="Agrovesto NomaOS Onboarding ASP.NET Core API" \
      org.opencontainers.image.vendor="Agrovesto"

# Runtime deps only:
#   icu-libs        — SqlClient / non-invariant globalization
#   tzdata          — TimeZoneInfo
#   ca-certificates — TLS to Alloy, SQL, external APIs
#   curl            — HEALTHCHECK (not in bare aspnet alpine)
RUN apk add --no-cache \
        icu-libs \
        tzdata \
        ca-certificates \
        curl \
 && update-ca-certificates \
 # Dedicated unprivileged user — NEVER root (CIS 4.1 / CKV_DOCKER_3)
 && addgroup -g 1654 -S app \
 && adduser  -u 1654 -S -G app -H -D -s /sbin/nologin app \
 && mkdir -p /app /tmp/app \
 && chown -R app:app /app /tmp/app

ENV \
    ASPNETCORE_URLS=http://+:8080 \
    ASPNETCORE_HTTP_PORTS=8080 \
    DOTNET_SYSTEM_GLOBALIZATION_INVARIANT=false \
    DOTNET_NOLOGO=true \
    DOTNET_CLI_TELEMETRY_OPTOUT=1 \
    DOTNET_RUNNING_IN_CONTAINER=true \
    TZ=UTC \
    TMPDIR=/tmp/app \
    # In-VPC Grafana Alloy defaults (override in ECS task definition)
    OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy.monitoring.internal:4317 \
    OTEL_EXPORTER_OTLP_PROTOCOL=grpc \
    OTEL_SERVICE_NAME=nomaos-onboarding-api \
    OTEL_PROPAGATORS=tracecontext,baggage

WORKDIR /app

# Published output only — no SDK, no NuGet credentials, no source
COPY --from=publish --chown=app:app /app/publish .

# Drop privileges for the remainder of the image lifetime
USER 1654:1654

EXPOSE 8080

# ECS rolling deploys send SIGTERM to PID 1 — exec form ensures dotnet receives it
STOPSIGNAL SIGTERM

# Liveness probe — process only, NO dependency checks (avoids restart loops)
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
    CMD curl -fsS http://127.0.0.1:8080/health/live || exit 1

# exec-form ENTRYPOINT: `dotnet` is PID 1 → graceful SIGTERM on scale-in
ENTRYPOINT ["dotnet", "API.dll"]
