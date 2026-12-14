using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Process-level liveness probe. NEVER touches downstream dependencies.
/// Used by ECS / Docker HEALTHCHECK via GET /health/live.
/// </summary>
public sealed class SelfLivenessHealthCheck : IHealthCheck
{
    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        // If this code is executing, the process is alive and the request pipeline works.
        var data = new Dictionary<string, object>
        {
            ["process_id"] = Environment.ProcessId,
            ["machine"] = Environment.MachineName,
            ["thread_id"] = Environment.CurrentManagedThreadId,
            ["gc_latency_mode"] = System.Runtime.GCSettings.LatencyMode.ToString(),
        };

        return Task.FromResult(
            HealthCheckResult.Healthy("Process is alive and responsive", data));
    }
}
