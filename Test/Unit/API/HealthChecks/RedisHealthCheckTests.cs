using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging.Abstractions;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Unit.API.HealthChecks;

public class RedisHealthCheckTests
{
    private static RedisHealthCheck CreateSut(IConfiguration config)
    {
        var services = new ServiceCollection().BuildServiceProvider();
        return new RedisHealthCheck(config, services, NullLogger<RedisHealthCheck>.Instance);
    }

    private static HealthCheckContext Context(IHealthCheck check) => new()
    {
        Registration = new HealthCheckRegistration("redis", check, HealthStatus.Unhealthy, new[] { "ready" }),
    };

    [Fact]
    public async Task CheckHealthAsync_ReturnsDegraded_WhenConnectionStringMissing()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection().Build();
        var sut = CreateSut(config);

        var result = await sut.CheckHealthAsync(Context(sut));

        result.Status.Should().Be(HealthStatus.Degraded);
        result.Description.Should().Contain("not configured");
        result.Data["configured"].Should().Be(false);
    }

    [Fact]
    public async Task CheckHealthAsync_ReturnsUnhealthy_WhenRedisUnreachable()
    {
        // Point at a black-hole port — no real Redis required (zero flakiness).
        var config = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Redis:ConnectionString"] = "127.0.0.1:1,abortConnect=false,connectTimeout=100,syncTimeout=100",
            })
            .Build();
        var sut = CreateSut(config);

        var result = await sut.CheckHealthAsync(Context(sut));

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Description.Should().Contain("unreachable");
    }
}
