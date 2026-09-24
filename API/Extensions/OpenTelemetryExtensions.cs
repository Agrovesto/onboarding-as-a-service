using System.Diagnostics;
using System.Diagnostics.Metrics;
using System.Reflection;
using OpenTelemetry;
using OpenTelemetry.Context.Propagation;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using StackExchange.Redis;

namespace NomaOS.Onboarding.API.Extensions;

/// <summary>
/// Production OpenTelemetry registration for the Agrovesto / NomaOS API.
///
/// All endpoints, service identity, and exporter settings are driven by standard
/// OTEL_* environment variables (no hardcoded collector URLs in appsettings).
///
/// Expected runtime configuration (set by the deployment / ECS task definition):
///   OTEL_SERVICE_NAME=nomaos-onboarding-api
///   OTEL_SERVICE_VERSION=1.0.0          (optional; falls back to assembly version)
///   OTEL_RESOURCE_ATTRIBUTES=deployment.environment=prod,service.namespace=agrovesto
///   OTEL_EXPORTER_OTLP_ENDPOINT=http://alloy.monitoring.internal:4317
///   OTEL_EXPORTER_OTLP_PROTOCOL=grpc     # or "http/protobuf" for :4318
///   OTEL_TRACES_EXPORTER=otlp
///   OTEL_METRICS_EXPORTER=otlp
///   OTEL_LOGS_EXPORTER=otlp
///   OTEL_PROPAGATORS=tracecontext,baggage
/// </summary>
public static class OpenTelemetryExtensions
{
    /// <summary>Shared ActivitySource name — use this for manual spans in app code.</summary>
    public const string ActivitySourceName = "NomaOS.Onboarding.API";

    /// <summary>Shared Meter name — use this for custom application metrics.</summary>
    public const string MeterName = "NomaOS.Onboarding.API";

    public static readonly ActivitySource ActivitySource = new(ActivitySourceName);
    public static readonly Meter Meter = new(MeterName, GetServiceVersion());

    public static WebApplicationBuilder AddOpenTelemetryObservability(this WebApplicationBuilder builder)
    {
        var serviceName = Environment.GetEnvironmentVariable("OTEL_SERVICE_NAME")
            ?? builder.Configuration["OTEL_SERVICE_NAME"]
            ?? "nomaos-onboarding-api";

        var serviceVersion = Environment.GetEnvironmentVariable("OTEL_SERVICE_VERSION")
            ?? GetServiceVersion();

        var environment = builder.Environment.EnvironmentName;

        // Honour OTEL_PROPAGATORS when set by the platform; otherwise force W3C TraceContext + Baggage
        // so React UI → API → HttpClient / SQL / Redis traces stay connected end-to-end.
        ConfigurePropagators();

        // Optionally share a Redis multiplexer so StackExchange.Redis spans are captured.
        // AddStackExchangeRedisCache keeps its own connection; registering IConnectionMultiplexer
        // lets OTel hook command profiling without changing cache behaviour.
        var redisConnectionString = builder.Configuration["Redis:ConnectionString"];
        IConnectionMultiplexer? redisMultiplexer = null;
        if (!string.IsNullOrWhiteSpace(redisConnectionString))
        {
            try
            {
                redisMultiplexer = ConnectionMultiplexer.Connect(redisConnectionString);
                builder.Services.AddSingleton<IConnectionMultiplexer>(redisMultiplexer);
            }
            catch (Exception ex)
            {
                // Do not block API startup if Redis is temporarily unreachable at boot.
                Console.WriteLine($"[OTEL] Redis multiplexer not connected at startup: {ex.Message}");
            }
        }

        // ILogger → OpenTelemetry (correlated with active trace_id / span_id)
        builder.Logging.AddOpenTelemetry(logging =>
        {
            logging.IncludeFormattedMessage = true;
            logging.IncludeScopes = true;
            logging.ParseStateValues = true;
        });

        builder.Services.AddOpenTelemetry()
            .ConfigureResource(resource => resource
                .AddService(
                    serviceName: serviceName,
                    serviceVersion: serviceVersion,
                    serviceInstanceId: Environment.MachineName)
                .AddAttributes(new Dictionary<string, object>
                {
                    ["deployment.environment"] = environment,
                    ["service.namespace"] = "agrovesto",
                    ["host.name"] = Environment.MachineName,
                })
                .AddTelemetrySdk()
                .AddEnvironmentVariableDetector())
            .WithTracing(tracing =>
            {
                tracing
                    .AddSource(ActivitySourceName) // custom / manual spans
                    .AddAspNetCoreInstrumentation(options =>
                    {
                        options.RecordException = true;
                        // Filter noisy probe traffic out of Tempo / metrics cardinality.
                        // Covers /health, /health/live, /health/ready, /health/status, /status.
                        options.Filter = httpContext =>
                        {
                            var path = httpContext.Request.Path.Value ?? string.Empty;
                            if (path.StartsWith("/health", StringComparison.OrdinalIgnoreCase))
                                return false;
                            if (path.Equals("/status", StringComparison.OrdinalIgnoreCase))
                                return false;
                            if (path.StartsWith("/hangfire", StringComparison.OrdinalIgnoreCase))
                                return false;
                            return true;
                        };
                        options.EnrichWithHttpRequest = (activity, request) =>
                        {
                            activity.SetTag(
                                "http.request.client_ip",
                                request.HttpContext.Connection.RemoteIpAddress?.ToString());
                            if (request.Headers.TryGetValue("X-Tenant-Id", out var tenantId))
                            {
                                activity.SetTag("tenant.id", tenantId.ToString());
                            }
                        };
                        options.EnrichWithHttpResponse = (activity, response) =>
                        {
                            activity.SetTag("http.response.content_length", response.ContentLength);
                        };
                    })
                    .AddHttpClientInstrumentation(options =>
                    {
                        options.RecordException = true;
                        options.EnrichWithHttpRequestMessage = (activity, request) =>
                        {
                            activity.SetTag("http.request.method", request.Method.Method);
                        };
                    })
                    // Microsoft.Data.SqlClient — EF Core and ADO.NET (SQL text sanitized / no param values)
                    .AddSqlClientInstrumentation(options =>
                    {
                        options.SetDbStatementForText = true;
                        options.RecordException = true;
                        options.EnableConnectionLevelAttributes = true;
                    })
                    .SetSampler(CreateSampler());

                if (redisMultiplexer is not null)
                {
                    tracing.AddRedisInstrumentation(redisMultiplexer, options =>
                    {
                        // Avoid leaking full key payloads / values into Tempo
                        options.SetVerboseDatabaseStatements = false;
                    });
                }
            })
            .WithMetrics(metrics =>
            {
                metrics
                    .AddMeter(MeterName) // custom application meters
                    .AddAspNetCoreInstrumentation()
                    .AddHttpClientInstrumentation()
                    .AddRuntimeInstrumentation()  // GC, heap, exceptions, ThreadPool
                    .AddProcessInstrumentation(); // CPU, memory (RSS / virtual)
            })
            .WithLogging()
            // Single OTLP exporter for traces + metrics + logs.
            // Reads OTEL_EXPORTER_OTLP_ENDPOINT / OTEL_EXPORTER_OTLP_PROTOCOL automatically.
            // Default target in AWS VPC: http://alloy.monitoring.internal:4317 (gRPC).
            .UseOtlpExporter();

        // Shared ActivitySource / Meter for DI consumers (controllers, domain services)
        builder.Services.AddSingleton(ActivitySource);
        builder.Services.AddSingleton(Meter);
        builder.Services.AddSingleton<Observability.AppMetrics>();

        return builder;
    }

    /// <summary>
    /// Sampler selection via OTEL_TRACES_SAMPLER / OTEL_TRACES_SAMPLER_ARG.
    /// Defaults to parent-based always-on (honours upstream React sampling decisions).
    /// </summary>
    private static Sampler CreateSampler()
    {
        var sampler = Environment.GetEnvironmentVariable("OTEL_TRACES_SAMPLER") ?? "parentbased_always_on";
        var arg = Environment.GetEnvironmentVariable("OTEL_TRACES_SAMPLER_ARG");

        return sampler.ToLowerInvariant() switch
        {
            "always_on" => new AlwaysOnSampler(),
            "always_off" => new AlwaysOffSampler(),
            "traceidratio" when double.TryParse(arg, out var ratio)
                => new TraceIdRatioBasedSampler(ratio),
            "parentbased_traceidratio" when double.TryParse(arg, out var parentRatio)
                => new ParentBasedSampler(new TraceIdRatioBasedSampler(parentRatio)),
            "parentbased_always_off" => new ParentBasedSampler(new AlwaysOffSampler()),
            _ => new ParentBasedSampler(new AlwaysOnSampler()),
        };
    }

    private static void ConfigurePropagators()
    {
        // When OTEL_PROPAGATORS is unset, the SDK default is already W3C TraceContext + Baggage.
        // We set it explicitly so a blank/misconfigured env var cannot drop React → API linkage.
        var propagators = Environment.GetEnvironmentVariable("OTEL_PROPAGATORS");
        if (string.IsNullOrWhiteSpace(propagators)
            || propagators.Contains("tracecontext", StringComparison.OrdinalIgnoreCase))
        {
            Sdk.SetDefaultTextMapPropagator(new CompositeTextMapPropagator(
            [
                new TraceContextPropagator(),
                new BaggagePropagator(),
            ]));
        }
    }

    private static string GetServiceVersion()
    {
        return Assembly.GetExecutingAssembly()
                   .GetCustomAttribute<AssemblyInformationalVersionAttribute>()
                   ?.InformationalVersion
               ?? Assembly.GetExecutingAssembly().GetName().Version?.ToString()
               ?? "1.0.0";
    }
}
