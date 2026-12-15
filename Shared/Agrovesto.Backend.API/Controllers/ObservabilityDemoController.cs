using System.Diagnostics;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.Observability;

namespace NomaOS.Onboarding.API.Controllers;

[ApiController]
[Route("internal/telemetry")]
[Authorize(Policy = "OperationsRead")]
[Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("operations")]
public sealed class ObservabilityDemoController(AppMetrics metrics, ILogger<ObservabilityDemoController> logger) : ControllerBase
{
    [HttpGet("demo")]
    public async Task<IActionResult> Demo(CancellationToken cancellationToken)
    {
        return await metrics.ObserveAsync<IActionResult>("telemetry.demo", async token =>
        {
            using var child = OpenTelemetryExtensions.ActivitySource.StartActivity("telemetry.demo.child");
            await Task.Delay(1, token);
            logger.LogInformation("Operational: telemetry verification {Operation} {Outcome}", "telemetry.demo", "success");
            return Ok(new { traceId = Activity.Current?.TraceId.ToHexString(), spanId = Activity.Current?.SpanId.ToHexString() });
        }, cancellationToken);
    }
}
