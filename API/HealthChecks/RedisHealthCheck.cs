using Microsoft.Extensions.Diagnostics.HealthChecks;
using StackExchange.Redis;

namespace NomaOS.Onboarding.API.HealthChecks;

public sealed class RedisHealthCheck(IConfiguration configuration, IServiceProvider services,
    ILogger<RedisHealthCheck> logger) : IHealthCheck
{
    public async Task<HealthCheckResult> CheckHealthAsync(HealthCheckContext context, CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(configuration["Redis:ConnectionString"]))
            return HealthCheckResult.Unhealthy("Required cache configuration missing");
        try
        {
            var mux = services.GetRequiredService<IConnectionMultiplexer>();
            if (!mux.IsConnected) return HealthCheckResult.Unhealthy("Cache unavailable");
            var latency = await mux.GetDatabase().PingAsync().WaitAsync(TimeSpan.FromSeconds(5), cancellationToken);
            return latency.TotalMilliseconds > 500 ? HealthCheckResult.Degraded("Cache slow") : HealthCheckResult.Healthy();
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (Exception e)
        {
            logger.LogWarning("Operational: cache probe failed {ExceptionType}", e.GetType().Name);
            return HealthCheckResult.Unhealthy("Cache unavailable");
        }
    }
}
