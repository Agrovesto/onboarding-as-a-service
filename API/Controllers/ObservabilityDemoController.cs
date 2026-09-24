using System.Diagnostics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Caching.Distributed;
using NomaOS.Onboarding.API.Observability;
using OpenTelemetry;

namespace NomaOS.Onboarding.API.Controllers;

/// <summary>
/// Reference endpoint demonstrating manual OTel spans and custom metrics.
///
/// Call flow (end-to-end W3C TraceContext):
///   React UI  --traceparent-->  ASP.NET Core (auto span)
///                            └─ manual child span: demo.work
///                               ├─ Redis GET/SET (auto via StackExchange.Redis instrumentation)
///                               └─ outbound HttpClient (auto via HttpClient instrumentation)
///
/// In Grafana Tempo you will see a single trace connecting the UI click through this handler.
/// </summary>
[ApiController]
[Route("api/observability")]
[AllowAnonymous]
public sealed class ObservabilityDemoController : ControllerBase
{
    private readonly ILogger<ObservabilityDemoController> _logger;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IDistributedCache _cache;
    private readonly AppMetrics _metrics;
    private readonly ActivitySource _activitySource;

    public ObservabilityDemoController(
        ILogger<ObservabilityDemoController> logger,
        IHttpClientFactory httpClientFactory,
        IDistributedCache cache,
        AppMetrics metrics,
        ActivitySource activitySource)
    {
        _logger = logger;
        _httpClientFactory = httpClientFactory;
        _cache = cache;
        _metrics = metrics;
        _activitySource = activitySource;
    }

    /// <summary>
    /// GET /api/observability/demo
    /// Exercises manual spans, custom Counter/Histogram, Redis, and outbound HTTP.
    /// </summary>
    [HttpGet("demo")]
    [ProducesResponseType(typeof(object), StatusCodes.Status200OK)]
    public async Task<IActionResult> Demo(CancellationToken cancellationToken)
    {
        var stopwatch = Stopwatch.StartNew();
        _metrics.InFlightOperations.Add(1);

        // Manual child span under the incoming ASP.NET Core request span.
        // Because W3C TraceContext propagation is active, this span's trace_id
        // matches the React UI's root span when the browser sent `traceparent`.
        using var activity = _activitySource.StartActivity(
            "demo.work",
            ActivityKind.Internal);

        activity?.SetTag("demo.feature", "otel-reference");
        activity?.SetTag("enduser.id", User.Identity?.Name ?? "anonymous");

        try
        {
            // ── Redis (auto-instrumented by AddRedisInstrumentation) ────────
            // Best-effort: demo still succeeds if Redis is unreachable in local dev.
            const string cacheKey = "otel:demo:ping";
            bool? cacheHit = null;
            using (var cacheSpan = _activitySource.StartActivity("demo.cache_roundtrip", ActivityKind.Client))
            {
                cacheSpan?.SetTag("cache.key", cacheKey);
                cacheSpan?.SetTag("cache.system", "redis");

                try
                {
                    await _cache.SetStringAsync(
                        cacheKey,
                        DateTime.UtcNow.ToString("O"),
                        new DistributedCacheEntryOptions
                        {
                            AbsoluteExpirationRelativeToNow = TimeSpan.FromMinutes(5),
                        },
                        cancellationToken);

                    var cached = await _cache.GetStringAsync(cacheKey, cancellationToken);
                    cacheHit = cached is not null;
                    cacheSpan?.SetTag("cache.hit", cacheHit);
                }
                catch (Exception cacheEx)
                {
                    cacheSpan?.SetStatus(ActivityStatusCode.Error, cacheEx.Message);
                    cacheSpan?.SetTag("cache.error", cacheEx.Message);
                    _logger.LogWarning(cacheEx, "Observability demo: Redis cache round-trip skipped");
                }
            }

            // ── Outbound HTTP (auto-instrumented by AddHttpClientInstrumentation)
            // Propagates W3C traceparent to the downstream service automatically.
            string? downstreamStatus;
            using (var httpSpan = _activitySource.StartActivity("demo.downstream_http", ActivityKind.Client))
            {
                var client = _httpClientFactory.CreateClient();
                client.Timeout = TimeSpan.FromSeconds(5);

                // Example call — replace with a real internal dependency in production demos.
                using var response = await client.GetAsync(
                    "https://httpbin.org/status/200",
                    cancellationToken);

                downstreamStatus = ((int)response.StatusCode).ToString();
                httpSpan?.SetTag("http.status_code", (int)response.StatusCode);
            }

            // Structured log — OpenTelemetry logging exporter attaches trace_id / span_id
            _logger.LogInformation(
                "Observability demo completed. DownstreamStatus={DownstreamStatus} TraceId={TraceId}",
                downstreamStatus,
                Activity.Current?.TraceId.ToString());

            activity?.SetStatus(ActivityStatusCode.Ok);
            _metrics.RecordOperation("observability.demo", "success", stopwatch.Elapsed.TotalMilliseconds);

            return Ok(new
            {
                status = "ok",
                message = "OpenTelemetry demo span + metrics emitted",
                traceId = Activity.Current?.TraceId.ToString(),
                spanId = Activity.Current?.SpanId.ToString(),
                cacheHit,
                downstreamStatus,
                durationMs = stopwatch.Elapsed.TotalMilliseconds,
            });
        }
        catch (Exception ex)
        {
            activity?.SetStatus(ActivityStatusCode.Error, ex.Message);
            activity?.AddTag("exception.type", ex.GetType().FullName);
            activity?.AddTag("exception.message", ex.Message);
            activity?.AddEvent(new ActivityEvent(
                "exception",
                tags: new ActivityTagsCollection
                {
                    ["exception.type"] = ex.GetType().FullName,
                    ["exception.message"] = ex.Message,
                    ["exception.stacktrace"] = ex.StackTrace,
                }));
            _metrics.RecordOperation("observability.demo", "failure", stopwatch.Elapsed.TotalMilliseconds);
            _logger.LogError(ex, "Observability demo failed");
            throw;
        }
        finally
        {
            _metrics.InFlightOperations.Add(-1);
            stopwatch.Stop();
        }
    }

    /// <summary>
    /// GET /api/observability/trace-context
    /// Returns the active W3C trace context so the React UI (or curl) can verify propagation.
    /// </summary>
    [HttpGet("trace-context")]
    public IActionResult TraceContext()
    {
        var activity = Activity.Current;
        Request.Headers.TryGetValue("traceparent", out var inboundTraceparent);

        return Ok(new
        {
            inboundTraceparent = inboundTraceparent.ToString(),
            active = activity is null ? null : new
            {
                traceId = activity.TraceId.ToString(),
                spanId = activity.SpanId.ToString(),
                traceFlags = activity.ActivityTraceFlags.ToString(),
                // W3C traceparent representation of the CURRENT span (for debugging)
                traceparent = $"00-{activity.TraceId}-{activity.SpanId}-{(activity.ActivityTraceFlags.HasFlag(ActivityTraceFlags.Recorded) ? "01" : "00")}",
                baggage = BaggageAsDictionary(),
            },
            propagator = "W3C TraceContext + Baggage",
            collectorHint = "OTEL_EXPORTER_OTLP_ENDPOINT → Grafana Alloy (Tempo/Prometheus/Loki)",
        });
    }

    private static Dictionary<string, string> BaggageAsDictionary()
    {
        var result = new Dictionary<string, string>();
        foreach (var item in Baggage.Current)
        {
            result[item.Key] = item.Value ?? string.Empty;
        }
        return result;
    }
}
