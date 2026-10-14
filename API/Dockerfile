# syntax=docker/dockerfile:1.7
FROM --platform=$BUILDPLATFORM mcr.microsoft.com/dotnet/sdk:10.0.401 AS build
ARG TARGETARCH
WORKDIR /src
COPY global.json ./
COPY API/API.csproj API/
COPY Core/Core.csproj Core/
COPY Infrastructure/Infrastructure.csproj Infrastructure/
RUN arch="$TARGETARCH"; if [ "$arch" = amd64 ]; then arch=x64; fi; dotnet restore API/API.csproj -a "$arch"
COPY API/ API/
COPY Core/ Core/
COPY Infrastructure/ Infrastructure/
ARG GIT_SHA
ARG SERVICE_VERSION=0.0.0
RUN arch="$TARGETARCH"; if [ "$arch" = amd64 ]; then arch=x64; fi; test -n "$GIT_SHA" && dotnet publish API/API.csproj --no-restore -c Release \
    -a "$arch" -o /publish /p:UseAppHost=false \
    /p:Version=$SERVICE_VERSION /p:SourceRevisionId=$GIT_SHA /p:DebugType=None

FROM mcr.microsoft.com/dotnet/aspnet:10.0.12-noble AS runtime
ARG GIT_SHA
ARG SERVICE_VERSION=0.0.0
ARG BUILD_TIME
LABEL org.opencontainers.image.title="onboarding-api" \
      org.opencontainers.image.revision=$GIT_SHA \
      org.opencontainers.image.version=$SERVICE_VERSION \
      org.opencontainers.image.created=$BUILD_TIME
USER root
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build --chown=1654:1654 /publish/ ./
ENV ASPNETCORE_HTTP_PORTS=8080 DOTNET_NOLOGO=true \
    GIT_SHA=$GIT_SHA SERVICE_VERSION=$SERVICE_VERSION
USER 1654:1654
EXPOSE 8080
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=6s --start-period=60s --retries=3 \
    CMD curl --fail --silent --max-time 5 "http://127.0.0.1:${ASPNETCORE_HTTP_PORTS}/health/live" > /dev/null || exit 1
ENTRYPOINT ["dotnet", "API.dll"]
