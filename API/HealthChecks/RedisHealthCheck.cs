using System.Diagnostics;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using StackExchange.Redis;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Readiness check for Redis. Prefer a shared <see cref="IConnectionMultiplexer"/>
/// when registered; otherwise opens a short-lived connection from configuration.
/// </summary>
public sealed class RedisHealthCheck : IHealthCheck
{
    private readonly IConfiguration _configuration;
    private readonly IServiceProvider _services;
    private readonly ILogger<RedisHealthCheck> _logger;

    public RedisHealthCheck(
        IConfiguration configuration,
        IServiceProvider services,
        ILogger<RedisHealthCheck> logger)
    {
        _configuration = configuration;
        _services = services;
        _logger = logger;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        var connectionString = _configuration["Redis:ConnectionString"];
        if (string.IsNullOrWhiteSpace(connectionString))
        {
            // Missing config is degraded for readiness (ops should notice) but not a hard
            // crash — some environments may intentionally run without cache.
            return HealthCheckResult.Degraded(
                "Redis:ConnectionString is not configured",
                data: new Dictionary<string, object> { ["configured"] = false });
        }

        var sw = Stopwatch.StartNew();
        try
        {
            // Prefer shared multiplexer (registered by OTel / app startup) when present.
            var shared = _services.GetService<IConnectionMultiplexer>();
            IConnectionMultiplexer mux = shared
                ?? await ConnectionMultiplexer.ConnectAsync(connectionString);
            var owned = shared is null;

            try
            {
                if (!mux.IsConnected)
                {
                    return HealthCheckResult.Unhealthy(
                        "Redis multiplexer reports IsConnected=false",
                        data: BuildData(sw, connected: false));
                }

                var db = mux.GetDatabase();
                // PING is the cheapest round-trip that proves the server is reachable.
                var latency = await db.PingAsync();
                sw.Stop();

                var data = BuildData(sw, connected: true);
                data["ping_ms"] = latency.TotalMilliseconds;

                // Soft threshold: slow Redis is degraded (ALB still serves traffic),
                // hard failure only when the command fails.
                if (latency.TotalMilliseconds > 500)
                {
                    return HealthCheckResult.Degraded(
                        $"Redis PING slow ({latency.TotalMilliseconds:F0} ms)",
                        data: data);
                }

                return HealthCheckResult.Healthy(
                    $"Redis PING ok ({latency.TotalMilliseconds:F0} ms)",
                    data: data);
            }
            finally
            {
                if (owned)
                {
                    mux.Dispose();
                }
            }
        }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogWarning(ex, "Redis readiness check failed");
            return HealthCheckResult.Unhealthy(
                "Redis is unreachable",
                exception: ex,
                data: BuildData(sw, connected: false));
        }
    }

    private static Dictionary<string, object> BuildData(Stopwatch sw, bool connected) => new()
    {
        ["configured"] = true,
        ["connected"] = connected,
        ["duration_ms"] = sw.Elapsed.TotalMilliseconds,
    };
}
