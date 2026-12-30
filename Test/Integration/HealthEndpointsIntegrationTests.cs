using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Integration;

/// <summary>
/// Lightweight TestServer host that maps the production health endpoints without
/// booting the full Program.cs (no SQL, Redis, Vault, Hangfire, Serilog AWS).
/// Dependencies are substituted with deterministic fake IHealthCheck implementations.
/// </summary>
public class HealthEndpointsIntegrationTests : IAsyncLifetime
{
    private WebApplication _app = null!;
    private HttpClient _client = null!;

    public async Task InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = Environments.Development,
        });

        builder.WebHost.UseTestServer();

        // Deterministic fakes — zero network I/O
        builder.Services.AddSingleton<SelfLivenessHealthCheck>();
        builder.Services.AddHealthChecks()
            .AddCheck<SelfLivenessHealthCheck>("self", tags: new[] { HealthCheckExtensions.Tags.Live })
            .AddCheck("sqlserver", () => HealthCheckResult.Healthy("ok"),
                tags: new[] { HealthCheckExtensions.Tags.Ready, HealthCheckExtensions.Tags.Database })
            .AddCheck("redis", () => HealthCheckResult.Healthy("ok"),
                tags: new[] { HealthCheckExtensions.Tags.Ready })
            .AddCheck("vault", () => HealthCheckResult.Healthy("ok"),
                tags: new[] { HealthCheckExtensions.Tags.Ready })
            .AddCheck("sendgrid", () => HealthCheckResult.Degraded("skipped"),
                tags: new[] { HealthCheckExtensions.Tags.Status, HealthCheckExtensions.Tags.External });

        _app = builder.Build();
        _app.MapNomaOsHealthEndpoints();
        await _app.StartAsync();
        _client = _app.GetTestClient();
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _app.StopAsync();
        await _app.DisposeAsync();
    }

    [Theory]
    [InlineData("/health/live")]
    [InlineData("/health/status")]
    [InlineData("/health")]
    [InlineData("/health/ready")]
    [InlineData("/status")]
    public async Task ProbeEndpoints_ReturnSuccess_WhenDependenciesHealthy(string path)
    {
        var response = await _client.GetAsync(path);

        response.StatusCode.Should().Be(HttpStatusCode.OK);
        response.Content.Headers.ContentType!.MediaType.Should().Be("application/json");

        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        doc.RootElement.GetProperty("status").GetString().Should().BeOneOf("Healthy", "Degraded");
    }

    [Fact]
    public async Task Live_DoesNotIncludeReadyChecks()
    {
        var response = await _client.GetAsync("/health/live");
        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);

        // Compact writer emits checks as an array of named health-check results.
        var names = doc.RootElement.GetProperty("checks").EnumerateArray()
            .Select(check => check.GetProperty("name").GetString())
            .ToArray();
        names.Should().Contain("self");
        names.Should().NotContain("sqlserver");
        names.Should().NotContain("redis");
    }

    [Fact]
    public async Task Ready_IncludesDependencyChecks_AndSetsReadyTrue()
    {
        var response = await _client.GetAsync("/health/ready");
        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);

        doc.RootElement.GetProperty("ready").GetBoolean().Should().BeTrue();
        var names = doc.RootElement.GetProperty("checks").EnumerateArray()
            .Select(e => e.GetProperty("name").GetString())
            .ToArray();
        names.Should().Contain(new[] { "sqlserver", "redis", "vault" });
        names.Should().NotContain("self");
        names.Should().NotContain("sendgrid"); // status-only, not ready
    }

    [Fact]
    public async Task Status_IncludesAllComponents_AndRuntimeIdentity()
    {
        var response = await _client.GetAsync("/status");
        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);

        doc.RootElement.GetProperty("service").TryGetProperty("version", out _).Should().BeTrue();
        doc.RootElement.GetProperty("runtime").TryGetProperty("memory", out _).Should().BeTrue();
        doc.RootElement.GetProperty("components").GetArrayLength().Should().BeGreaterThanOrEqualTo(4);
    }
}

/// <summary>
/// Separate fixture where readiness dependencies are unhealthy → ALB must get 503.
/// </summary>
public class HealthEndpointsUnhealthyIntegrationTests : IAsyncLifetime
{
    private WebApplication _app = null!;
    private HttpClient _client = null!;

    public async Task InitializeAsync()
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = Environments.Development,
        });
        builder.WebHost.UseTestServer();

        builder.Services.AddSingleton<SelfLivenessHealthCheck>();
        builder.Services.AddHealthChecks()
            .AddCheck<SelfLivenessHealthCheck>("self", tags: new[] { HealthCheckExtensions.Tags.Live })
            .AddCheck("sqlserver",
                () => HealthCheckResult.Unhealthy("db down"),
                tags: new[] { HealthCheckExtensions.Tags.Ready, HealthCheckExtensions.Tags.Database })
            .AddCheck("redis",
                () => HealthCheckResult.Unhealthy("cache down"),
                tags: new[] { HealthCheckExtensions.Tags.Ready });

        _app = builder.Build();
        _app.MapNomaOsHealthEndpoints();
        await _app.StartAsync();
        _client = _app.GetTestClient();
    }

    public async Task DisposeAsync()
    {
        _client.Dispose();
        await _app.StopAsync();
        await _app.DisposeAsync();
    }

    [Fact]
    public async Task Live_Stays200_EvenWhenDependenciesAreDown()
    {
        // Critical: dependency failure must NOT flip liveness (no restart loops)
        var response = await _client.GetAsync("/health/live");
        response.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Ready_Returns503_WhenDependenciesUnhealthy()
    {
        var response = await _client.GetAsync("/health/ready");
        response.StatusCode.Should().Be(HttpStatusCode.ServiceUnavailable);

        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        doc.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
        doc.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
    }

    [Fact]
    public async Task Status_Returns200_WithUnhealthyStatusField()
    {
        var response = await _client.GetAsync("/status");
        response.StatusCode.Should().Be(HttpStatusCode.OK);

        var body = await response.Content.ReadAsStringAsync();
        using var doc = JsonDocument.Parse(body);
        doc.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
    }

    [Fact]
    public async Task LegacyHealth_Returns503_WhenReadyChecksFail()
    {
        var response = await _client.GetAsync("/health");
        response.StatusCode.Should().Be(HttpStatusCode.ServiceUnavailable);
    }
}
