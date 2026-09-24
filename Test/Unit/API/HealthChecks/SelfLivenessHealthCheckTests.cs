using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Unit.API.HealthChecks;

public class SelfLivenessHealthCheckTests
{
    [Fact]
    public async Task CheckHealthAsync_AlwaysReturnsHealthy_WithoutTouchingDependencies()
    {
        var sut = new SelfLivenessHealthCheck();
        var context = new HealthCheckContext
        {
            Registration = new HealthCheckRegistration(
                "self",
                sut,
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { "live" }),
        };

        var result = await sut.CheckHealthAsync(context);

        result.Status.Should().Be(HealthStatus.Healthy);
        result.Description.Should().Contain("alive");
        result.Data.Should().ContainKey("process_id");
        result.Data.Should().ContainKey("machine");
    }
}
