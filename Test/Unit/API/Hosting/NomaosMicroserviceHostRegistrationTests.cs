using Agrovesto.Backend.API.Hosting;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Caching.Distributed;
using Microsoft.Extensions.Caching.StackExchangeRedis;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Options;
using Moq;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.API.Operations;
using StackExchange.Redis;

namespace NomaOS.Test.Unit.API.Hosting;

public sealed class NomaosMicroserviceHostRegistrationTests
{
    [Fact]
    public async Task RuntimeDependencies_ResolveVaultAndRedisReadinessChecks()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = "Development"
        });

        builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:DefaultConnection"] = "Server=127.0.0.1,1;Database=disposable",
            ["Redis:ConnectionString"] = "127.0.0.1:1,abortConnect=false",
            ["Jwt:Key"] = "sentinel-test-only-signing-key-with-more-than-32-bytes",
            ["Jwt:Issuer"] = "test",
            ["Jwt:Audience"] = "test",
            ["Vault:Enabled"] = "false"
        });

        NomaosMicroserviceHost.AddOperationalDependencies(builder);

        var multiplexerRegistration = builder.Services.Single(
            descriptor => descriptor.ServiceType == typeof(IConnectionMultiplexer));
        multiplexerRegistration.Lifetime.Should().Be(ServiceLifetime.Singleton);
        multiplexerRegistration.ImplementationFactory.Should().NotBeNull();

        // Replace the network-backed multiplexer with a mock so this is a deterministic DI test.
        var multiplexer = new Mock<IConnectionMultiplexer>();
        builder.Services.RemoveAll<IConnectionMultiplexer>();
        builder.Services.AddSingleton(multiplexer.Object);
        builder.Services.AddNomaOsHealthChecks(builder.Configuration);

        using var provider = builder.Services.BuildServiceProvider();

        provider.GetRequiredService<VaultSettings>().Connect.Should().BeFalse();
        provider.GetRequiredService<IDistributedCache>().Should().NotBeNull();

        var redisOptions = provider.GetRequiredService<IOptions<RedisCacheOptions>>().Value;
        redisOptions.ConnectionMultiplexerFactory.Should().NotBeNull();
        var cacheMultiplexer = await redisOptions.ConnectionMultiplexerFactory!();
        cacheMultiplexer.Should().BeSameAs(multiplexer.Object);

        var registrations = provider.GetRequiredService<IOptions<HealthCheckServiceOptions>>()
            .Value.Registrations;

        registrations.Single(registration => registration.Name == "redis")
            .Factory(provider).Should().BeOfType<RedisHealthCheck>();
        registrations.Single(registration => registration.Name == "vault")
            .Factory(provider).Should().BeOfType<VaultHealthCheck>();
    }
}
