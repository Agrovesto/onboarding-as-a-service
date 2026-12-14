using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;
using NomaOS.Onboarding.API.Extensions;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// Registration-level contract for the health endpoints. Complements the pipeline-level assertions in
/// <c>Test/Integration/ActualStartupTests</c>, and covers the branch where no SQL connection is declared.
/// </summary>
public sealed class HealthCheckRegistrationTests
{
    private static HealthCheckServiceOptions Register(params (string Key, string? Value)[] pairs)
    {
        var services = new ServiceCollection();
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value))
            .Build();

        services.AddNomaOsHealthChecks(configuration);

        return services.BuildServiceProvider()
            .GetRequiredService<IOptions<HealthCheckServiceOptions>>().Value;
    }

    private static IReadOnlyList<string> Names(HealthCheckServiceOptions options) =>
        [.. options.Registrations.Select(r => r.Name)];

    [Fact]
    public void RegistersLivenessUptimeAndReadinessChecks()
    {
        var options = Register(("ConnectionStrings:DefaultConnection", "Server=sentinel;Database=d"));

        Names(options).Should().BeEquivalentTo("self", "uptime", "sqlserver", "redis", "vault");
    }

    [Fact]
    public void LivenessAndUptimeTags_NeverIncludeADependencyTag()
    {
        var options = Register(("ConnectionStrings:DefaultConnection", "Server=sentinel;Database=d"));

        options.Registrations.Single(r => r.Name == "self").Tags.Should().Equal(HealthCheckExtensions.Tags.Live);
        options.Registrations.Single(r => r.Name == "uptime").Tags.Should().Equal(HealthCheckExtensions.Tags.Uptime);
        options.Registrations.Where(r => r.Tags.Contains(HealthCheckExtensions.Tags.Ready))
            .Select(r => r.Name).Should().BeEquivalentTo("sqlserver", "redis", "vault");
    }

    [Fact]
    public void MissingSqlConnection_RegistersAnUnhealthyPlaceholderInsteadOfSkippingTheCheck()
    {
        var options = Register();

        var sql = options.Registrations.Single(r => r.Name == "sqlserver");
        sql.FailureStatus.Should().Be(HealthStatus.Unhealthy);
        sql.Tags.Should().Contain(HealthCheckExtensions.Tags.Ready)
            .And.Contain(HealthCheckExtensions.Tags.Critical)
            .And.Contain(HealthCheckExtensions.Tags.Database);
    }

    [Fact]
    public async Task MissingSqlConnection_ExecutesTheUnhealthyPlaceholder()
    {
        var services = new ServiceCollection();
        services.AddNomaOsHealthChecks(new ConfigurationBuilder().Build());
        using var provider = services.BuildServiceProvider();
        var registration = provider.GetRequiredService<IOptions<HealthCheckServiceOptions>>()
            .Value.Registrations.Single(r => r.Name == "sqlserver");
        var check = registration.Factory(provider);

        var result = await check.CheckHealthAsync(
            new HealthCheckContext { Registration = registration }, CancellationToken.None);

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Description.Should().Contain("ConnectionStrings:DefaultConnection");
    }

    [Fact]
    public void MissingSqlConnection_StillLeavesReadinessNonEmpty()
    {
        // An empty readiness set would make /health/ready report Healthy while nothing was checked.
        var options = Register();

        options.Registrations.Where(r => r.Tags.Contains(HealthCheckExtensions.Tags.Ready))
            .Should().HaveCount(3);
    }

    [Fact]
    public void BlankSqlConnection_IsTreatedAsMissing()
    {
        var options = Register(("ConnectionStrings:DefaultConnection", "   "));

        options.Registrations.Single(r => r.Name == "sqlserver").Should().NotBeNull();
        options.Registrations.Should().HaveCount(5);
    }

    [Fact]
    public void RegistersTheVaultProbeHttpClientWithABoundedTimeout()
    {
        var services = new ServiceCollection();
        services.AddNomaOsHealthChecks(new ConfigurationBuilder().Build());

        var provider = services.BuildServiceProvider();
        var factory = provider.GetRequiredService<IHttpClientFactory>();

        factory.CreateClient(nameof(NomaOS.Onboarding.API.HealthChecks.VaultHealthCheck))
            .Timeout.Should().Be(TimeSpan.FromSeconds(3));
    }
}
