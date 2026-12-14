using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.HealthChecks;
using System.Diagnostics;
using System.Reflection;

namespace NomaOS.Onboarding.API.Controllers;

/// <summary>
/// Supplementary health endpoints that are NOT mapped via MapHealthChecks.
///
/// Canonical probe routes live in <c>HealthCheckExtensions.MapNomaOsHealthEndpoints</c>:
///   GET /health/live   — liveness
///   GET /health/ready  — readiness
///   GET /health        — legacy summary
///   GET /status        — detailed status
///   GET /health/status — back-compat alias
///
/// This controller only keeps the richer dashboard-style paths that pre-existed
/// under /health/detailed, /health/database, etc., so they do not collide.
/// </summary>
[ApiController]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Authorize(Policy = "OperationsRead")]
[Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("operations")]
public class HealthController : ControllerBase
{
    private readonly HealthCheckService _healthCheckService;
    private readonly ILogger<HealthController> _logger;
    private static readonly DateTime ProcessStartUtc =
        Process.GetCurrentProcess().StartTime.ToUniversalTime();

    public HealthController(
        HealthCheckService healthCheckService,
        ILogger<HealthController> logger)
    {
        _healthCheckService = healthCheckService;
        _logger = logger;
    }

    /// <summary>Detailed multi-section dashboard (operators / internal tools).</summary>
    [HttpGet("/health/detailed")]
    public async Task<IActionResult> DetailedHealth(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _healthCheckService.CheckHealthAsync(cancellationToken: cancellationToken);
            var process = Process.GetCurrentProcess();
            var uptime = DateTime.UtcNow - ProcessStartUtc;

            var response = new
            {
                status = HealthCheckJsonResponseWriter.ToStatusString(result.Status),
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                application = new
                {
                    name = Environment.GetEnvironmentVariable("OTEL_SERVICE_NAME") ?? "nomaos-onboarding-api",
                    version = GetApplicationVersion(),
                    gitSha = Environment.GetEnvironmentVariable("GIT_SHA") ?? "unknown",
                    environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown",
                    uptime = $"{(int)uptime.TotalDays}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s",
                },
                summary = new
                {
                    totalChecks = result.Entries.Count,
                    healthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                    degraded = result.Entries.Count(e => e.Value.Status == HealthStatus.Degraded),
                    unhealthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy),
                    totalDurationMs = Math.Round(result.TotalDuration.TotalMilliseconds, 2),
                },
                services = result.Entries.Select(entry => new
                {
                    name = entry.Key,
                    status = HealthCheckJsonResponseWriter.ToStatusString(entry.Value.Status),
                    durationMs = Math.Round(entry.Value.Duration.TotalMilliseconds, 2),
                    description = "See component status",
                    error = entry.Value.Exception is null ? null : "Dependency check failed",
                }).ToArray(),
                system = new
                {
                    server = Environment.MachineName,
                    processId = Environment.ProcessId,
                    memoryWorkingSetMb = Math.Round(Environment.WorkingSet / 1024d / 1024d, 2),
                    cpuTimeMs = Math.Round(process.TotalProcessorTime.TotalMilliseconds, 0),
                },
            };

            // Informational — always 200; consumers key off `status`.
            return Ok(response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Detailed health check failed");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "Unhealthy",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "Health check system error",
                details = "Dependency check failed",
            });
        }
    }

    /// <summary>Database-only slice (SQL / EF).</summary>
    [HttpGet("/health/database")]
    public async Task<IActionResult> DatabaseHealth(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _healthCheckService.CheckHealthAsync(
                check => check.Tags.Contains(HealthCheckExtensions.Tags.Database)
                         || check.Tags.Contains(HealthCheckExtensions.Tags.Ready)
                            && (check.Name.Contains("sql", StringComparison.OrdinalIgnoreCase)
                                || check.Name.Contains("efcore", StringComparison.OrdinalIgnoreCase)
                                || check.Name.Contains("database", StringComparison.OrdinalIgnoreCase)),
                cancellationToken);

            var dbChecks = result.Entries.Where(e =>
                e.Key.Contains("sql", StringComparison.OrdinalIgnoreCase)
                || e.Key.Contains("efcore", StringComparison.OrdinalIgnoreCase)
                || e.Key.Contains("database", StringComparison.OrdinalIgnoreCase)).ToArray();

            var response = new
            {
                status = HealthCheckJsonResponseWriter.ToStatusString(result.Status),
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                databases = dbChecks.Select(e => new
                {
                    name = e.Key,
                    status = HealthCheckJsonResponseWriter.ToStatusString(e.Value.Status),
                    durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                    description = "See component status",
                }).ToArray(),
            };

            var statusCode = result.Status == HealthStatus.Unhealthy
                ? StatusCodes.Status503ServiceUnavailable
                : StatusCodes.Status200OK;
            return StatusCode(statusCode, response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Database health check failed");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "Unhealthy",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "Database health check failed",
            });
        }
    }

    /// <summary>External / non-gating dependency slice. Always HTTP 200.</summary>
    [HttpGet("/health/external")]
    public async Task<IActionResult> ExternalServicesHealth(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _healthCheckService.CheckHealthAsync(
                check => check.Tags.Contains(HealthCheckExtensions.Tags.External)
                         || check.Tags.Contains(HealthCheckExtensions.Tags.Status),
                cancellationToken);

            return Ok(new
            {
                status = "Checked",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                externalServices = result.Entries.Select(e => new
                {
                    name = e.Key,
                    status = HealthCheckJsonResponseWriter.ToStatusString(e.Value.Status),
                    available = e.Value.Status == HealthStatus.Healthy,
                    durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                    description = "See component status",
                }).ToArray(),
                summary = new
                {
                    total = result.Entries.Count,
                    available = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                    unavailable = result.Entries.Count(e => e.Value.Status != HealthStatus.Healthy),
                },
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "External services health check failed");
            return Ok(new
            {
                status = "Error",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "External services health check failed",
            });
        }
    }

    /// <summary>Critical systems only (ready-tagged).</summary>
    [HttpGet("/health/critical")]
    public async Task<IActionResult> CriticalSystemsHealth(CancellationToken cancellationToken)
    {
        try
        {
            var result = await _healthCheckService.CheckHealthAsync(
                check => check.Tags.Contains(HealthCheckExtensions.Tags.Ready)
                         || check.Tags.Contains(HealthCheckExtensions.Tags.Critical),
                cancellationToken);

            var response = new
            {
                status = HealthCheckJsonResponseWriter.ToStatusString(result.Status),
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                criticalSystems = result.Entries.Select(e => new
                {
                    name = e.Key,
                    status = HealthCheckJsonResponseWriter.ToStatusString(e.Value.Status),
                    healthy = e.Value.Status == HealthStatus.Healthy,
                    durationMs = Math.Round(e.Value.Duration.TotalMilliseconds, 2),
                    description = "See component status",
                    error = e.Value.Exception is null ? null : "Dependency check failed",
                }).ToArray(),
                summary = new
                {
                    allCriticalHealthy = result.Status == HealthStatus.Healthy,
                    totalCritical = result.Entries.Count,
                    healthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                    unhealthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy),
                },
            };

            var statusCode = result.Status == HealthStatus.Unhealthy
                ? StatusCodes.Status503ServiceUnavailable
                : StatusCodes.Status200OK;
            return StatusCode(statusCode, response);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Critical systems health check failed");
            return StatusCode(StatusCodes.Status503ServiceUnavailable, new
            {
                status = "Error",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "Critical systems health check failed",
            });
        }
    }

    private static string GetApplicationVersion()
    {
        return Environment.GetEnvironmentVariable("OTEL_SERVICE_VERSION")
               ?? Assembly.GetExecutingAssembly()
                   .GetCustomAttribute<AssemblyInformationalVersionAttribute>()
                   ?.InformationalVersion
               ?? "1.0.0";
    }
}
