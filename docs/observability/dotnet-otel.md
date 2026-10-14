> Historical documentation: use `docs/operations.md` and `docs/operational-parity.md` for the current operational contract and verification limits.

# .NET OpenTelemetry Instrumentation — NomaOS Onboarding API

Production-ready OpenTelemetry (OTel) wiring for the Agrovesto ASP.NET Core API.
Telemetry is exported over OTLP to the **Grafana Alloy** edge collector inside the AWS VPC,
which routes:

| Signal   | Backend    |
|----------|------------|
| Traces   | Grafana Tempo |
| Metrics  | Prometheus    |
| Logs     | Grafana Loki  |

End-to-end distributed tracing uses **W3C TraceContext** (`traceparent` / `tracestate`) so a
user action in the React UI connects through the API controller, outbound `HttpClient` calls,
SQL Server queries, and Redis cache operations.

---

## 1. Required NuGet packages

Add these to the API project (`.csproj`). Versions below are verified against **.NET 8**
and remain compatible with .NET 9/10 hosts.

```xml
<!-- OpenTelemetry core + hosting -->
<PackageReference Include="OpenTelemetry.Extensions.Hosting" Version="1.11.2" />
<PackageReference Include="OpenTelemetry.Exporter.OpenTelemetryProtocol" Version="1.11.2" />

<!-- Auto-instrumentation -->
<PackageReference Include="OpenTelemetry.Instrumentation.AspNetCore" Version="1.11.1" />
<PackageReference Include="OpenTelemetry.Instrumentation.Http" Version="1.11.1" />
<PackageReference Include="OpenTelemetry.Instrumentation.SqlClient" Version="1.11.0-beta.2" />
<PackageReference Include="OpenTelemetry.Instrumentation.StackExchangeRedis" Version="1.11.0-beta.2" />
<PackageReference Include="OpenTelemetry.Instrumentation.Runtime" Version="1.11.1" />
<PackageReference Include="OpenTelemetry.Instrumentation.Process" Version="1.11.0-beta.2" />
```

| Package | What it instruments |
|---------|---------------------|
| `AspNetCore` | Incoming HTTP requests (controllers / minimal APIs) |
| `Http` | Outgoing `HttpClient` / `IHttpClientFactory` calls |
| `SqlClient` | `Microsoft.Data.SqlClient` + EF Core SQL (sanitized text) |
| `StackExchangeRedis` | Redis commands via `IConnectionMultiplexer` / distributed cache |
| `Runtime` | GC collections, heap size, thread-pool, exception counts |
| `Process` | Process CPU time, RSS / virtual memory |
| `Exporter.OpenTelemetryProtocol` | OTLP export over gRPC (`:4317`) or HTTP (`:4318`) |

---

## 2. Environment variables (no appsettings hardcoding)

All configuration is **environment-driven** via the standard `OTEL_*` variables.
The OpenTelemetry .NET SDK reads these automatically when `AddOtlpExporter()` is called
with no explicit options.

```bash
# ── Service identity ──────────────────────────────────────────────
OTEL_SERVICE_NAME=nomaos-onboarding-api
OTEL_SERVICE_VERSION=1.0.0
OTEL_RESOURCE_ATTRIBUTES=deployment.environment=production,service.namespace=agrovesto

# ── OTLP exporter → Grafana Alloy edge collector (AWS VPC) ────────
# gRPC (preferred)
OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy.monitoring.internal:4317
OTEL_EXPORTER_OTLP_PROTOCOL=grpc

# OR HTTP/protobuf on :4318
# OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy.monitoring.internal:4318
# OTEL_EXPORTER_OTLP_PROTOCOL=http/protobuf

# ── Which signals to export ───────────────────────────────────────
OTEL_TRACES_EXPORTER=otlp
OTEL_METRICS_EXPORTER=otlp
OTEL_LOGS_EXPORTER=otlp

# ── W3C TraceContext propagation (React UI ↔ API ↔ downstream) ───
OTEL_PROPAGATORS=tracecontext,baggage

# ── Sampling (optional) ───────────────────────────────────────────
# parentbased_always_on | always_on | always_off | traceidratio | parentbased_traceidratio
OTEL_TRACES_SAMPLER=parentbased_always_on
# OTEL_TRACES_SAMPLER=parentbased_traceidratio
# OTEL_TRACES_SAMPLER_ARG=0.1
```

> **Local / docker-compose tip:** point `OTEL_EXPORTER_OTLP_ENDPOINT` at
> `http://localhost:4317` when running Alloy (or the OTel Collector) on your workstation.

---

## 3. Program.cs integration

```csharp
var builder = WebApplication.CreateBuilder(args);

// ... existing Serilog / Vault / DbContext registration ...

// OpenTelemetry: traces + metrics + logs (OTLP → Alloy)
builder.AddOpenTelemetryObservability();

// ... AddControllers, auth, health checks, etc. ...

var app = builder.Build();
// ... middleware pipeline ...
app.Run();
```

The extension method lives in
[`API/Extensions/OpenTelemetryExtensions.cs`](../../API/Extensions/OpenTelemetryExtensions.cs)
and configures:

```csharp
builder.Logging.AddOpenTelemetry(...);   // ILogger → OTel (trace-correlated)

builder.Services.AddOpenTelemetry()
    .ConfigureResource(...)              // service.name from OTEL_SERVICE_NAME
    .WithTracing(t => t
        .AddAspNetCoreInstrumentation()  // inbound HTTP
        .AddHttpClientInstrumentation()  // outbound HTTP
        .AddSqlClientInstrumentation()   // MSSQL (sanitized)
        .AddRedisInstrumentation(...)    // StackExchange.Redis
        .AddSource("NomaOS.Onboarding.API"))
    .WithMetrics(m => m
        .AddAspNetCoreInstrumentation()
        .AddHttpClientInstrumentation()
        .AddRuntimeInstrumentation()     // GC / memory / thread pool
        .AddProcessInstrumentation()     // CPU / RSS
        .AddMeter("NomaOS.Onboarding.API"))
    .WithLogging()
    .UseOtlpExporter();                  // reads OTEL_EXPORTER_OTLP_* env vars
```

### Instrumentation covered

| Signal path | Instrumentation |
|-------------|-----------------|
| Incoming HTTP | `AddAspNetCoreInstrumentation` (filters `/health*`, `/hangfire`) |
| Outgoing HTTP | `AddHttpClientInstrumentation` |
| MSSQL | `AddSqlClientInstrumentation` with `SetDbStatementForText = true` (sanitized) |
| Redis | `AddRedisInstrumentation` |
| Runtime metrics | `AddRuntimeInstrumentation` (GC, memory, thread pool) |
| Process metrics | `AddProcessInstrumentation` (CPU, RSS) |
| Custom spans | `ActivitySource("NomaOS.Onboarding.API")` |
| Custom metrics | `Meter("NomaOS.Onboarding.API")` → Counter / Histogram |
| Logs | `builder.Logging.AddOpenTelemetry` with trace correlation |

### W3C `traceparent` propagation

Enabled explicitly via:

```csharp
OpenTelemetry.Sdk.SetDefaultTextMapPropagator(
    new CompositeTextMapPropagator([
        new TraceContextPropagator(),
        new BaggagePropagator(),
    ]));
```

ASP.NET Core instrumentation **extracts** inbound `traceparent` from the React UI.
`HttpClient` instrumentation **injects** `traceparent` on outbound calls.

---

## 4. Manual spans & custom metrics (example)

See [`API/Controllers/ObservabilityDemoController.cs`](../../API/Controllers/ObservabilityDemoController.cs).

```csharp
// Start a child span under the current ASP.NET request
using var activity = activitySource.StartActivity("demo.work", ActivityKind.Internal);
activity?.SetTag("demo.feature", "otel-reference");

// Record custom metrics
metrics.RecordOperation("observability.demo", "success", elapsedMs);
//  → Counter  nomaos.operations{operation,result}
//  → Histogram nomaos.operation.duration{operation}
```

### Try it

```bash
# With a synthetic W3C traceparent (as the React UI would send)
curl -s http://localhost:5000/api/observability/demo \
  -H 'traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01' | jq

curl -s http://localhost:5000/api/observability/trace-context \
  -H 'traceparent: 00-0af7651916cd43dd8448eb211c80319c-b7ad6b7169203331-01' | jq
```

Then open **Grafana → Tempo** and search for trace id `0af7651916cd43dd8448eb211c80319c`.

---

## 5. ECS / task-definition snippet

```json
{
  "environment": [
    { "name": "OTEL_SERVICE_NAME",            "value": "nomaos-onboarding-api" },
    { "name": "OTEL_RESOURCE_ATTRIBUTES",     "value": "deployment.environment=production,service.namespace=agrovesto" },
    { "name": "OTEL_EXPORTER_OTLP_ENDPOINT",  "value": "http://alloy.monitoring.internal:4317" },
    { "name": "OTEL_EXPORTER_OTLP_PROTOCOL",  "value": "grpc" },
    { "name": "OTEL_TRACES_EXPORTER",         "value": "otlp" },
    { "name": "OTEL_METRICS_EXPORTER",        "value": "otlp" },
    { "name": "OTEL_LOGS_EXPORTER",           "value": "otlp" },
    { "name": "OTEL_PROPAGATORS",             "value": "tracecontext,baggage" },
    { "name": "OTEL_TRACES_SAMPLER",          "value": "parentbased_traceidratio" },
    { "name": "OTEL_TRACES_SAMPLER_ARG",      "value": "0.25" }
  ]
}
```

---

## 6. File map

```
API/
├── Extensions/
│   └── OpenTelemetryExtensions.cs   # AddOpenTelemetryObservability()
├── Observability/
│   └── AppMetrics.cs                # Counter / Histogram / UpDownCounter
├── Controllers/
│   └── ObservabilityDemoController.cs
├── Program.cs                       # builder.AddOpenTelemetryObservability()
└── env.otel.example                 # copy-paste env template
docs/observability/
└── dotnet-otel.md                   # this document
```
