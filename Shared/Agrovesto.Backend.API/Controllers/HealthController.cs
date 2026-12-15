using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Diagnostics.HealthChecks;
<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Controllers/HealthController.cs
using System.Diagnostics;
using System.Reflection;

namespace Agrovesto.Backend.API.Controllers
=======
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
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Controllers/HealthController.cs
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
<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Controllers/HealthController.cs
                    uptime = GetUptime(),
                    checks = result.Entries.Select(e => new
                    {
                        service = e.Key,
                        status = e.Value.Status.ToString(),
                        responseTime = $"{e.Value.Duration.TotalMilliseconds:F0}ms"
                    }).ToArray()
                };

                // A Degraded status means some non-critical dependency is flaky but the
                // app itself is still serving traffic. Treat it as success (200) and let
                // monitoring pick up the per-check statuses from the response body. Only
                // Unhealthy (critical systems down) returns 503.
                var statusCode = result.Status == HealthStatus.Unhealthy ? 503 : 200;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Health check failed with exception");
                return StatusCode(503, new
=======
                    gitSha = Environment.GetEnvironmentVariable("GIT_SHA") ?? "unknown",
                    environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown",
                    uptime = $"{(int)uptime.TotalDays}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s",
                },
                summary = new
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Controllers/HealthController.cs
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
<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Controllers/HealthController.cs
                var result = await _healthCheckService.CheckHealthAsync();
                var process = Process.GetCurrentProcess();
                
                var response = new
                {
                    status = result.Status.ToString(),
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    application = new
                    {
                        name = "Agrovesto Backend API",
                        version = GetApplicationVersion(),
                        environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") ?? "Unknown",
                        uptime = GetUptime()
                    },
                    summary = new
                    {
                        totalChecks = result.Entries.Count,
                        healthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                        degraded = result.Entries.Count(e => e.Value.Status == HealthStatus.Degraded),
                        unhealthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy),
                        totalDuration = $"{result.TotalDuration.TotalMilliseconds:F0}ms"
                    },
                    services = result.Entries.Select(entry => new
                    {
                        name = entry.Key,
                        status = entry.Value.Status.ToString(),
                        responseTime = $"{entry.Value.Duration.TotalMilliseconds:F0}ms",
                        description = entry.Value.Description,
                        error = entry.Value.Exception?.Message
                    }).ToArray(),
                    system = new
                    {
                        server = Environment.MachineName,
                        processId = Environment.ProcessId,
                        memoryUsage = $"{Environment.WorkingSet / 1024 / 1024} MB",
                        cpuTime = $"{process.TotalProcessorTime.TotalMilliseconds:F0}ms"
                    }
                };

                var statusCode = result.Status == HealthStatus.Unhealthy ? 503 : 200;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Detailed health check failed with exception");
                return StatusCode(503, new
                {
                    status = "Unhealthy",
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    error = "Health check system error",
                    details = ex.Message
                });
            }
        }

        /// <summary>
        /// Quick status check - accessible at /health/status
        /// </summary>
        [HttpGet("/health/status")]
        public IActionResult QuickStatus()
        {
            return Ok(new
            {
                status = "Healthy",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                application = "Agrovesto Backend API",
                version = GetApplicationVersion(),
                uptime = GetUptime(),
                message = "API is running"
=======
                status = "Unhealthy",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "Health check system error",
                details = "Dependency check failed",
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Controllers/HealthController.cs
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

<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Controllers/HealthController.cs
                var statusCode = result.Status == HealthStatus.Unhealthy ? 503 : 200;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
=======
            var dbChecks = result.Entries.Where(e =>
                e.Key.Contains("sql", StringComparison.OrdinalIgnoreCase)
                || e.Key.Contains("efcore", StringComparison.OrdinalIgnoreCase)
                || e.Key.Contains("database", StringComparison.OrdinalIgnoreCase)).ToArray();

            var response = new
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Controllers/HealthController.cs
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
<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Controllers/HealthController.cs
                var result = await _healthCheckService.CheckHealthAsync(check => 
                    check.Tags.Contains("external"));
                
                var response = new
                {
                    status = "Checked", // Always return "Checked" to avoid cascading failures
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    externalServices = result.Entries.Select(e => new
                    {
                        name = e.Key,
                        status = e.Value.Status.ToString(),
                        available = e.Value.Status == HealthStatus.Healthy,
                        responseTime = $"{e.Value.Duration.TotalMilliseconds:F0}ms",
                        description = e.Value.Description
                    }).ToArray(),
                    summary = new
                    {
                        total = result.Entries.Count,
                        available = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                        unavailable = result.Entries.Count(e => e.Value.Status != HealthStatus.Healthy)
                    }
                };

                return Ok(response); // Always return 200 OK for external services
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "External services health check failed");
                return Ok(new
                {
                    status = "Error",
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    error = "External services health check failed"
                });
            }
        }

        /// <summary>
        /// API endpoints health check - accessible at /health/endpoints
        /// </summary>
        [HttpGet("/health/endpoints")]
        public async Task<IActionResult> ApiEndpointsHealth()
        {
            try
            {
                var result = await _healthCheckService.CheckHealthAsync(check => 
                    check.Tags.Contains("api") || check.Tags.Contains("endpoints"));
                
                var response = new
                {
                    status = result.Status.ToString(),
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    apiEndpoints = result.Entries.SelectMany(e => 
                        e.Value.Data?.Select(d => new
                        {
                            endpoint = d.Key,
                            details = d.Value
                        }) ?? new[] { new { endpoint = e.Key, details = (object)new { status = e.Value.Status.ToString() } } }
                    ).ToArray(),
                    summary = new
                    {
                        totalChecks = result.Entries.Count,
                        healthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                        issues = result.Entries.Count(e => e.Value.Status != HealthStatus.Healthy)
                    }
                };

                var statusCode = result.Status == HealthStatus.Unhealthy ? 503 : 200;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "API endpoints health check failed");
                return StatusCode(503, new
                {
                    status = "Error",
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    error = "API endpoints health check failed"
                });
            }
        }

        /// <summary>
        /// Application components health check - accessible at /health/components
        /// </summary>
        [HttpGet("/health/components")]
        public async Task<IActionResult> ApplicationComponentsHealth()
        {
            try
            {
                var result = await _healthCheckService.CheckHealthAsync(check => 
                    check.Tags.Contains("components"));
                
                var response = new
                {
                    status = result.Status.ToString(),
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    components = result.Entries.SelectMany(e => 
                        e.Value.Data?.Select(d => new
                        {
                            component = d.Key,
                            details = d.Value
                        }) ?? new[] { new { component = e.Key, details = (object)new { status = e.Value.Status.ToString() } } }
                    ).ToArray(),
                    summary = new
                    {
                        totalComponents = result.Entries.SelectMany(e => e.Value.Data ?? new Dictionary<string, object>()).Count(),
                        available = result.Entries.SelectMany(e => e.Value.Data ?? new Dictionary<string, object>())
                            .Count(d => d.Value.ToString().Contains("Available") || d.Value.ToString().Contains("true")),
                        issues = result.Entries.Count(e => e.Value.Status != HealthStatus.Healthy)
                    }
                };

                var statusCode = result.Status == HealthStatus.Unhealthy ? 503 : 200;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Application components health check failed");
                return StatusCode(503, new
                {
                    status = "Error",
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    error = "Application components health check failed"
                });
            }
        }

        /// <summary>
        /// Critical systems health check - accessible at /health/critical
        /// </summary>
        [HttpGet("/health/critical")]
        public async Task<IActionResult> CriticalSystemsHealth()
        {
            try
            {
                var result = await _healthCheckService.CheckHealthAsync(check => 
                    check.Tags.Contains("critical"));
                
                var response = new
                {
                    status = result.Status.ToString(),
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    criticalSystems = result.Entries.Select(e => new
                    {
                        name = e.Key,
                        status = e.Value.Status.ToString(),
                        healthy = e.Value.Status == HealthStatus.Healthy,
                        responseTime = $"{e.Value.Duration.TotalMilliseconds:F0}ms",
                        description = e.Value.Description,
                        error = e.Value.Exception?.Message
                    }).ToArray(),
                    summary = new
                    {
                        allCriticalHealthy = result.Status == HealthStatus.Healthy,
                        totalCritical = result.Entries.Count,
                        healthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Healthy),
                        unhealthy = result.Entries.Count(e => e.Value.Status == HealthStatus.Unhealthy)
                    }
                };

                // Critical systems endpoint is used by orchestrators and ALBs; keep it
                // strict — any failure (Degraded or Unhealthy) returns 503.
                var statusCode = result.Status == HealthStatus.Healthy ? 200 : 503;
                return StatusCode(statusCode, response);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Critical systems health check failed");
                return StatusCode(503, new
                {
                    status = "Error",
                    timestamp = DateTime.UtcNow.ToString("yyyy-MM-dd HH:mm:ss UTC"),
                    error = "Critical systems health check failed"
                });
            }
        }

        private string GetApplicationVersion()
        {
            return Assembly.GetExecutingAssembly()
                .GetCustomAttribute<AssemblyInformationalVersionAttribute>()
                ?.InformationalVersion ?? "1.0.0";
        }

        private string GetUptime()
        {
            try
            {
                var process = Process.GetCurrentProcess();
                var uptime = DateTime.UtcNow.Subtract(process.StartTime.ToUniversalTime());
                return $"{uptime.Days}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s";
            }
            catch
            {
                return "Unknown";
            }
=======
                status = "Unhealthy",
                timestamp = DateTime.UtcNow.ToString("yyyy-MM-ddTHH:mm:ssZ"),
                error = "Database health check failed",
            });
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Controllers/HealthController.cs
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
