using System.Diagnostics;
using System.Diagnostics.Metrics;
using OpenTelemetry;
using OpenTelemetry.Context.Propagation;
using OpenTelemetry.Exporter;
using OpenTelemetry.Metrics;
using OpenTelemetry.Resources;
using OpenTelemetry.Trace;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Onboarding.API.Extensions;

public static class OpenTelemetryExtensions
{
    public const string ActivitySourceName = "Agrovesto.Onboarding.Operations";
    public const string MeterName = ActivitySourceName;
    public static readonly ActivitySource ActivitySource = new(ActivitySourceName);
    public static readonly Meter Meter = new(MeterName);

    public static WebApplicationBuilder AddOpenTelemetryObservability(this WebApplicationBuilder builder)
    {
        builder.Services.AddSingleton(ActivitySource);
        builder.Services.AddSingleton(Meter);
        builder.Services.AddSingleton<Observability.AppMetrics>();
        // Apply effective IConfiguration (including Vault) BEFORE the SDK reads standard settings.
        // Configuration is a startup snapshot; changing exporters requires a restart.
        foreach (var pair in builder.Configuration.AsEnumerable().Where(p => p.Key.StartsWith("OTEL_", StringComparison.Ordinal) && !p.Key.Contains(':')))
            Environment.SetEnvironmentVariable(pair.Key, pair.Value);
        if (string.Equals(builder.Configuration["OTEL_SDK_DISABLED"], "true", StringComparison.OrdinalIgnoreCase)) return builder;

        Activity.DefaultIdFormat = ActivityIdFormat.W3C;
        Activity.ForceDefaultIdFormat = true;
        // Empty baggage allowlist until an owner approves a finite, non-sensitive vocabulary.
        // Tracecontext still propagates; arbitrary inbound baggage is never forwarded.
        var propagators = builder.Configuration["OTEL_PROPAGATORS"] ?? "tracecontext,baggage";
        if (propagators != "tracecontext,baggage" && propagators != "tracecontext" && propagators != "none")
            throw new InvalidOperationException("Unsupported OTEL_PROPAGATORS");
        Sdk.SetDefaultTextMapPropagator(propagators == "none" ? new CompositeTextMapPropagator([]) : new TraceContextPropagator());

        var identity = BuildIdentity.From(builder.Configuration, builder.Environment.EnvironmentName);
        builder.Services.AddOpenTelemetry().ConfigureResource(resource => resource
            .AddEnvironmentVariableDetector()
            .AddService(identity.Name, identity.Namespace, identity.Version, serviceInstanceId: identity.Instance)
            .AddAttributes(new Dictionary<string, object>
            {
                ["deployment.environment"] = identity.Environment, ["deployment.environment.name"] = identity.Environment,
                ["host.name"] = Environment.MachineName, ["vcs.ref.head.revision"] = identity.Commit,
                ["deployment.slot"] = identity.Slot
            }))
            .WithTracing(tracing =>
            {
                tracing.AddSource(ActivitySourceName)
                    .AddAspNetCoreInstrumentation(o =>
                    {
                        o.RecordException = false;
                        o.Filter = c => !OperationalConfiguration.ExcludeTrace(c.Request.Path);
                    })
                    .AddHttpClientInstrumentation(o =>
                    {
                        o.RecordException = false;
                        o.FilterHttpRequestMessage = r => !OperationalConfiguration.ExcludeTrace(r.RequestUri?.AbsolutePath);
                    })
                    .AddSqlClientInstrumentation(o =>
                    {
                        // SetDbStatementForText is the only db.statement switch in
                        // OpenTelemetry.Instrumentation.SqlClient 1.11.0-beta.2; earlier releases had a
                        // separate one for stored procedures. Leaving it off keeps command text out of
                        // spans, which is what the surrounding options are for.
                        o.SetDbStatementForText = false;
                        o.RecordException = false;
                    })
                    .AddRedisInstrumentation(o => o.SetVerboseDatabaseStatements = false)
                    .AddProcessor(new SafeSpanProcessor());
                if (HasEndpoint(builder.Configuration, "TRACES") &&
                    !string.Equals(builder.Configuration["OTEL_TRACES_EXPORTER"], "none", StringComparison.OrdinalIgnoreCase))
                    tracing.AddOtlpExporter();
            })
            .WithMetrics(metrics =>
            {
                metrics.AddMeter(MeterName).AddAspNetCoreInstrumentation().AddHttpClientInstrumentation()
                    .AddRuntimeInstrumentation().AddProcessInstrumentation();
                if (HasEndpoint(builder.Configuration, "METRICS") &&
                    !string.Equals(builder.Configuration["OTEL_METRICS_EXPORTER"], "none", StringComparison.OrdinalIgnoreCase))
                    metrics.AddOtlpExporter();
            });
        // Logs use JSON stdout -> collector filelog -> Loki OTLP. No second OTLP log provider.
        return builder;
    }

    public static bool HasEndpoint(IConfiguration config, string signal)
    {
        var endpoint = config[$"OTEL_EXPORTER_OTLP_{signal}_ENDPOINT"] ?? config["OTEL_EXPORTER_OTLP_ENDPOINT"];
        if (string.IsNullOrWhiteSpace(endpoint)) return false;
        if (!Uri.TryCreate(endpoint, UriKind.Absolute, out var uri) || (uri.Scheme != "http" && uri.Scheme != "https") || !string.IsNullOrEmpty(uri.UserInfo))
            throw new InvalidOperationException("Invalid OTLP endpoint configuration");
        return true;
    }
}

internal sealed class SafeSpanProcessor : BaseProcessor<Activity>
{
    public override void OnEnd(Activity activity)
    {
        foreach (var tag in activity.TagObjects.ToArray())
            if (tag.Key is "url.full" or "url.query" or "url.path" or "http.url" or "http.target" or "db.statement" or "db.query.text" or "db.redis.flags" ||
                tag.Key.StartsWith("http.request.header.") || tag.Key.StartsWith("http.response.header."))
                activity.SetTag(tag.Key, null);
        if (activity.Kind == ActivityKind.Client) activity.DisplayName = "dependency.request";
        if (activity.Status == ActivityStatusCode.Error) activity.SetStatus(ActivityStatusCode.Error);
    }
}
