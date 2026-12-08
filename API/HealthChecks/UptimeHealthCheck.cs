using System.Diagnostics;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Process uptime, exposed as <c>GET /health/uptime</c> and as top-level fields on the liveness payload.
///
/// Never touches a downstream dependency: uptime is a property of this process, so it stays meaningful
/// while SQL, Redis or Vault are down. Elapsed time comes from <see cref="Environment.TickCount64"/>,
/// which is monotonic and therefore immune to NTP steps and host clock changes.
/// </summary>
public sealed class UptimeHealthCheck : IHealthCheck
{
    private static readonly DateTime ProcessStartUtc =
        Process.GetCurrentProcess().StartTime.ToUniversalTime();

    /// <summary>Wall-clock process start, UTC. Absolute timestamp for dashboards and incident timelines.</summary>
    public static DateTime StartUtc => ProcessStartUtc;

    /// <summary>Monotonic elapsed time since process start.</summary>
    public static TimeSpan Elapsed => TimeSpan.FromMilliseconds(Environment.TickCount64);

    public Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        var uptime = Elapsed;
        var data = new Dictionary<string, object>
        {
            ["process_start_utc"] = ProcessStartUtc.ToString("o"),
            ["uptime_seconds"] = Math.Round(uptime.TotalSeconds, 3),
            ["uptime"] = Format(uptime),
            ["process_id"] = Environment.ProcessId,
            ["machine"] = Environment.MachineName,
        };

        return Task.FromResult(HealthCheckResult.Healthy($"Up {Format(uptime)}", data));
    }

    /// <summary>Human-readable duration, e.g. <c>0d 4h 12m 7s</c>.</summary>
    public static string Format(TimeSpan uptime) =>
        $"{(int)uptime.TotalDays}d {uptime.Hours}h {uptime.Minutes}m {uptime.Seconds}s";
}
