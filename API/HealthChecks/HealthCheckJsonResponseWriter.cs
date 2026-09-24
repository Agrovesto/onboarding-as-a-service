using System.Diagnostics;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Shared JSON formatters for liveness / readiness / legacy /status endpoints.
/// Kept allocation-light: static options, no reflection on the hot path beyond
/// one-time version resolution.
/// </summary>
public static class HealthCheckJsonResponseWriter
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        WriteIndented = false,
    };

    private static readonly string ServiceName =
        Environment.GetEnvironmentVariable("OTEL_SERVICE_NAME")
        ?? "nomaos-onboarding-api";

    private static readonly string ServiceVersion = ResolveVersion();
    private static readonly string GitSha = ResolveGitSha();
    private static readonly DateTime ProcessStartUtc =
        Process.GetCurrentProcess().StartTime.ToUniversalTime();

    /// <summary>
    /// Compact writer for /health/live and /health — minimal payload, fast.
    /// </summary>
    public static async Task WriteCompactAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";
        context.Response.StatusCode = report.Status == HealthStatus.Healthy
            ? StatusCodes.Status200OK
            : StatusCodes.Status503ServiceUnavailable;

        var payload = new
        {
            status = ToStatusString(report.Status),
            timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
            service = ServiceName,
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            checks = report.Entries.ToDictionary(
                e => e.Key,
                e => new
                {
                    status = ToStatusString(e.Value.Status),
                    durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                    description = e.Value.Description,
                }),
        };

        await context.Response.WriteAsync(
            JsonSerializer.Serialize(payload, JsonOptions),
            context.RequestAborted);
    }

    /// <summary>
    /// Readiness writer for /health/ready — includes per-dependency latency.
    /// HTTP 200 when Healthy/Degraded (traffic ok), 503 only when Unhealthy.
    /// Degraded still returns 200 so ALB keeps routing while ops is alerted.
    /// </summary>
    public static async Task WriteReadinessAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";

        // Only Unhealthy withholds traffic. Degraded = soft warning (slow Redis, etc.).
        var withholdTraffic = report.Status == HealthStatus.Unhealthy;
        context.Response.StatusCode = withholdTraffic
            ? StatusCodes.Status503ServiceUnavailable
            : StatusCodes.Status200OK;

        var payload = new
        {
            status = ToStatusString(report.Status),
            ready = !withholdTraffic,
            timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
            service = ServiceName,
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            checks = report.Entries.Select(e => new
            {
                name = e.Key,
                status = ToStatusString(e.Value.Status),
                durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                description = e.Value.Description,
                error = e.Value.Exception?.Message,
                data = e.Value.Data.Count == 0 ? null : e.Value.Data,
            }).ToArray(),
        };

        await context.Response.WriteAsync(
            JsonSerializer.Serialize(payload, JsonOptions),
            context.RequestAborted);
    }

    /// <summary>
    /// Detailed /status payload: identity + runtime + every registered check.
    /// </summary>
    public static async Task WriteStatusAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";
        // /status is informational — always 200 so dashboards can read degraded state
        // without treating the probe itself as a hard failure. Operators should key off
        // the "status" field. Use /health/ready for traffic gating.
        context.Response.StatusCode = StatusCodes.Status200OK;

        var process = Process.GetCurrentProcess();
        var uptime = DateTime.UtcNow - ProcessStartUtc;

        var payload = new
        {
            status = ToStatusString(report.Status),
            timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
            service = new
            {
                name = ServiceName,
                version = ServiceVersion,
                gitSha = GitSha,
                environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
                              ?? "Unknown",
                host = Environment.MachineName,
                framework = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
            },
            runtime = new
            {
                uptime = FormatUptime(uptime),
                uptimeSeconds = Math.Round(uptime.TotalSeconds, 1),
                processId = Environment.ProcessId,
                memory = new
                {
                    workingSetMb = Math.Round(process.WorkingSet64 / 1024d / 1024d, 2),
                    privateMemoryMb = Math.Round(process.PrivateMemorySize64 / 1024d / 1024d, 2),
                    gcHeapMb = Math.Round(GC.GetTotalMemory(forceFullCollection: false) / 1024d / 1024d, 2),
                    gen0 = GC.CollectionCount(0),
                    gen1 = GC.CollectionCount(1),
                    gen2 = GC.CollectionCount(2),
                },
                threadPool = GetThreadPoolSnapshot(),
                cpuTimeMs = Math.Round(process.TotalProcessorTime.TotalMilliseconds, 0),
            },
            summary = new
            {
                totalChecks = report.Entries.Count,
                healthy = report.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                degraded = report.Entries.Count(e => e.Value.Status == HealthStatus.Degraded),
                unhealthy = report.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy),
                totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            },
            components = report.Entries.Select(e => new
            {
                name = e.Key,
                status = ToStatusString(e.Value.Status),
                durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                description = e.Value.Description,
                error = e.Value.Exception?.Message,
                data = e.Value.Data.Count == 0 ? null : e.Value.Data,
                tags = Array.Empty<string>(), // tags not on HealthReportEntry; filled by endpoint if needed
            }).ToArray(),
        };

        await context.Response.WriteAsync(
            JsonSerializer.Serialize(payload, JsonOptions),
            context.RequestAborted);
    }

    public static string ToStatusString(HealthStatus status) => status switch
    {
        HealthStatus.Healthy => "Healthy",
        HealthStatus.Degraded => "Degraded",
        HealthStatus.Unhealthy => "Unhealthy",
        _ => status.ToString(),
    };

    private static object GetThreadPoolSnapshot()
    {
        ThreadPool.GetAvailableThreads(out var workerAvail, out var ioAvail);
        ThreadPool.GetMaxThreads(out var workerMax, out var ioMax);
        return new
        {
            workerAvailable = workerAvail,
            workerMax,
            ioAvailable = ioAvail,
            ioMax,
        };
    }

    private static string FormatUptime(TimeSpan uptime)
        => $"{(int)uptime.TotalDays}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s";

    private static string ResolveVersion()
    {
        var fromEnv = Environment.GetEnvironmentVariable("OTEL_SERVICE_VERSION")
                      ?? Environment.GetEnvironmentVariable("SERVICE_VERSION");
        if (!string.IsNullOrWhiteSpace(fromEnv))
        {
            return fromEnv;
        }

        return Assembly.GetExecutingAssembly()
                   .GetCustomAttribute<AssemblyInformationalVersionAttribute>()
                   ?.InformationalVersion
               ?? Assembly.GetExecutingAssembly().GetName().Version?.ToString()
               ?? "0.0.0";
    }

    private static string ResolveGitSha()
    {
        return Environment.GetEnvironmentVariable("GIT_SHA")
               ?? Environment.GetEnvironmentVariable("COMMIT_SHA")
               ?? Environment.GetEnvironmentVariable("SOURCE_COMMIT")
               ?? "unknown";
    }
}
