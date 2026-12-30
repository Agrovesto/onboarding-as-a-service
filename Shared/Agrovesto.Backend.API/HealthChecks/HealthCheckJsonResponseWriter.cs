using NomaOS.Onboarding.API.Operations;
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
        ?? "onboarding-api";

    private static readonly string ServiceVersion = ResolveVersion();
    private static readonly string GitSha = ResolveGitSha();

    /// <summary>
    /// Compact writer for /health/live and /health — minimal payload, fast.
    /// Carries uptime so a liveness probe answers "is it up, and for how long" in one call.
    /// </summary>
    public static async Task WriteCompactAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";
        context.Response.Headers.CacheControl = "no-store, no-cache";
        context.Response.Headers.Pragma = "no-cache";
        context.Response.StatusCode = report.Entries.Count > 0 && report.Status != HealthStatus.Unhealthy
            ? StatusCodes.Status200OK
            : StatusCodes.Status503ServiceUnavailable;

        var payload = new
        {
            status = report.Entries.Count == 0 ? "Unhealthy" : ToStatusString(report.Status),
            timestamp = DateTimeOffset.UtcNow.ToString("O"),
            ready = report.Entries.Count > 0 && report.Status != HealthStatus.Unhealthy,
            service = context.RequestServices?.GetService<BuildIdentity>()?.Name ?? ServiceName,
            version = context.RequestServices?.GetService<BuildIdentity>()?.Version ?? ServiceVersion,
            environment = context.RequestServices?.GetService<BuildIdentity>()?.Environment
                ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown",
            gitSha = context.RequestServices?.GetService<BuildIdentity>()?.Commit ?? GitSha,
            slot = context.RequestServices?.GetService<BuildIdentity>()?.Slot ?? "standalone",
            processStartUtc = UptimeHealthCheck.StartUtc.ToString("o"),
            uptimeSeconds = Math.Round(UptimeHealthCheck.Elapsed.TotalSeconds, 3),
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            checks = report.Entries.Select(e => new
            {
                name = e.Key,
                status = ToStatusString(e.Value.Status),
                durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                description = e.Value.Status == HealthStatus.Healthy ? "Check passed" : "Check requires attention",
            }).ToArray(),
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
        context.Response.Headers.CacheControl = "no-store, no-cache";
        context.Response.Headers.Pragma = "no-cache";

        // Only Unhealthy withholds traffic. Degraded = soft warning (slow Redis, etc.).
        var withholdTraffic = report.Entries.Count == 0 || report.Status == HealthStatus.Unhealthy;
        context.Response.StatusCode = withholdTraffic
            ? StatusCodes.Status503ServiceUnavailable
            : StatusCodes.Status200OK;

        var payload = new
        {
            status = report.Entries.Count == 0 ? "Unhealthy" : ToStatusString(report.Status),
            ready = !withholdTraffic,
            timestamp = DateTimeOffset.UtcNow.ToString("O"),
            service = context.RequestServices?.GetService<BuildIdentity>()?.Name ?? ServiceName,
            version = context.RequestServices?.GetService<BuildIdentity>()?.Version ?? ServiceVersion,
            environment = context.RequestServices?.GetService<BuildIdentity>()?.Environment
                ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown",
            gitSha = context.RequestServices?.GetService<BuildIdentity>()?.Commit ?? GitSha,
            slot = context.RequestServices?.GetService<BuildIdentity>()?.Slot ?? "standalone",
            uptimeSeconds = Math.Round(UptimeHealthCheck.Elapsed.TotalSeconds, 3),
            totalDurationMs = Math.Round(report.TotalDuration.TotalMilliseconds, 2),
            checks = report.Entries.Select(e => new
            {
                name = e.Key,
                status = ToStatusString(e.Value.Status),
                durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                description = e.Value.Status == HealthStatus.Healthy ? "Check passed" : "Check requires attention",
                error = e.Value.Exception is null ? null : "Dependency check failed",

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
        context.Response.Headers.CacheControl = "no-store, no-cache";
        context.Response.Headers.Pragma = "no-cache";
        // /status is informational — always 200 so dashboards can read degraded state
        // without treating the probe itself as a hard failure. Operators should key off
        // the "status" field. Use /health/ready for traffic gating.
        context.Response.StatusCode = StatusCodes.Status200OK;

        using var process = Process.GetCurrentProcess();
        var identity = context.RequestServices?.GetService<BuildIdentity>();
        var uptime = UptimeHealthCheck.Elapsed;

        var payload = new
        {
            status = report.Entries.Count == 0 ? "Unhealthy" : ToStatusString(report.Status),
            timestamp = DateTimeOffset.UtcNow.ToString("O"),
            service = new
            {
                name = identity?.Name ?? ServiceName,
                version = identity?.Version ?? ServiceVersion,
                gitSha = identity?.Commit ?? GitSha,
                slot = identity?.Slot ?? "standalone",
                environment = identity?.Environment ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
                              ?? "Unknown",
                host = Environment.MachineName,
                framework = System.Runtime.InteropServices.RuntimeInformation.FrameworkDescription,
            },
            ready = report.Entries.Values.Any(e => e.Tags.Contains("ready")) &&
                report.Entries.Values.Where(e => e.Tags.Contains("ready")).All(e => e.Status != HealthStatus.Unhealthy),
            runtime = new
            {
                processStartUtc = UptimeHealthCheck.StartUtc,
                uptime = UptimeHealthCheck.Format(uptime),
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
                description = e.Value.Status == HealthStatus.Healthy ? "Check passed" : "Check requires attention",
                error = e.Value.Exception is null ? null : "Dependency check failed",

                tags = Array.Empty<string>(), // tags not on HealthReportEntry; filled by endpoint if needed
            }).ToArray(),
        };

        await context.Response.WriteAsync(
            JsonSerializer.Serialize(payload, JsonOptions),
            context.RequestAborted);
    }

    /// <summary>
    /// Uptime writer for /health/uptime — process lifetime plus build identity, and nothing else.
    /// Deliberately reports no dependency state: uptime stays meaningful while SQL, Redis or Vault are
    /// down, which is exactly when an operator needs to know how long this process has been up.
    /// Anonymous and cheap enough to poll.
    /// </summary>
    public static async Task WriteUptimeAsync(HttpContext context, HealthReport report)
    {
        context.Response.ContentType = "application/json; charset=utf-8";
        context.Response.Headers.CacheControl = "no-store, no-cache";
        context.Response.Headers.Pragma = "no-cache";
        context.Response.StatusCode = report.Entries.Count > 0 && report.Status != HealthStatus.Unhealthy
            ? StatusCodes.Status200OK
            : StatusCodes.Status503ServiceUnavailable;

        var uptime = UptimeHealthCheck.Elapsed;
        var identity = context.RequestServices?.GetService<BuildIdentity>();

        var payload = new
        {
            status = report.Entries.Count == 0 ? "Unhealthy" : ToStatusString(report.Status),
            timestamp = DateTimeOffset.UtcNow.ToString("O"),
            service = identity?.Name ?? ServiceName,
            version = identity?.Version ?? ServiceVersion,
            gitSha = identity?.Commit ?? GitSha,
            slot = identity?.Slot ?? "standalone",
            environment = identity?.Environment
                          ?? Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT")
                          ?? "Unknown",
            host = Environment.MachineName,
            processId = Environment.ProcessId,
            processStartUtc = UptimeHealthCheck.StartUtc.ToString("o"),
            uptime = UptimeHealthCheck.Format(uptime),
            uptimeSeconds = Math.Round(uptime.TotalSeconds, 3),
            uptimeMilliseconds = Math.Round(uptime.TotalMilliseconds, 1),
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

    /// <summary>
    /// The version reported by the health payload. Internal rather than private because it runs once,
    /// when this type is first touched, so a test can observe the precedence it applies only by
    /// calling it; see Test/Unit/API/HealthChecks/HealthCheckIdentityResolutionTests.cs.
    /// </summary>
    internal static string ResolveVersion()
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

    /// <summary>The commit reported by the health payload, resolved the same way as the version.</summary>
    internal static string ResolveGitSha()
    {
        return Environment.GetEnvironmentVariable("GIT_SHA")
               ?? Environment.GetEnvironmentVariable("COMMIT_SHA")
               ?? Environment.GetEnvironmentVariable("SOURCE_COMMIT")
               ?? "unknown";
    }
}
