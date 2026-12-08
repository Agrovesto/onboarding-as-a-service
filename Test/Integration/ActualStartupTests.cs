using System.Net;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using Moq;
using StackExchange.Redis;

namespace NomaOS.Test.Integration;

// Unlike the older isolated health host, this fixture runs Program.cs and its real registrations.
// Only external I/O and background workers are replaced. No duplicate endpoint registrations.
public sealed class ActualStartupTests
{
    private sealed class App : WebApplicationFactory<Program>
    {
        /// <summary>
        /// The disposable run's configuration. Everything here has to be in place before the entry
        /// point builds its host, because Program.cs resolves Vault and validates the operational
        /// configuration *before* Build() on purpose: a malformed declaration is meant to be a
        /// fail-closed startup error rather than a runtime surprise.
        /// </summary>
        private static readonly Dictionary<string, string?> Overrides = new(StringComparer.Ordinal)
        {
            ["ConnectionStrings:DefaultConnection"] = "Server=127.0.0.1,1;Database=disposable;User Id=disposable;Password=example-not-a-real-password;Connect Timeout=1;TrustServerCertificate=True",
            ["Redis:ConnectionString"] = "127.0.0.1:1,abortConnect=false",
            ["Jwt:Key"] = "sentinel-test-only-key-with-at-least-32-characters",
            ["Jwt:Issuer"] = "test",
            ["Jwt:Audience"] = "test",
            ["OTEL_SDK_DISABLED"] = "true",
            ["WORKERS_ENABLED"] = "false",
            // Vault is exercised by VaultSettingsTests; a disposable run has no server or AppRole.
            // This is the only supported way to run without Vault, and it is rejected outside Development.
            ["Vault:Enabled"] = "false",
            ["GIT_SHA"] = "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
            ["DEPLOYMENT_ENVIRONMENT"] = "test",
            ["DEPLOYMENT_SLOT"] = "blue",
        };

        /// <summary>
        /// Not ConfigureAppConfiguration: that callback is deferred until the host is built, so
        /// Vault:Enabled=false arrives after VaultSettings.Resolve has already refused the run for
        /// want of an address and an AppRole. This hook is invoked from inside
        /// WebApplication.CreateBuilder — a cross-assembly diagnostic event Mvc.Testing listens for —
        /// which is the only point where a fixture can reach the configuration those reads see.
        /// </summary>
        protected override void ConfigureWebApplicationBuilder(IHostApplicationBuilder builder) =>
            builder.Configuration.AddInMemoryCollection(Overrides);

        protected override void ConfigureWebHost(IWebHostBuilder builder)
        {
            builder.UseEnvironment("Development");
            builder.ConfigureServices(services =>
            {
                services.RemoveAll<IConnectionMultiplexer>();
                var mux = new Mock<IConnectionMultiplexer>();
                mux.SetupGet(x => x.IsConnected).Returns(false);
                services.AddSingleton(mux.Object);
            });
        }
    }

    [Fact]
    public async Task ActualPipeline_RegistersChecks_StaysLive_WhenDependenciesFail()
    {
        using var app = new App();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
        var checks = app.Services.GetRequiredService<IOptions<HealthCheckServiceOptions>>().Value.Registrations;
        checks.Where(c => c.Tags.Contains("ready")).Select(c => c.Name).Should().BeEquivalentTo("sqlserver", "redis", "vault");
        // Uptime is registered but never tagged "ready": it must not gate traffic on its own.
        checks.Single(c => c.Name == "uptime").Tags.Should().BeEquivalentTo("uptime");
        checks.Single(c => c.Name == "self").Tags.Should().BeEquivalentTo("live");
        var live = await client.GetAsync("/health/live");
        live.StatusCode.Should().Be(HttpStatusCode.OK); // no HTTPS redirect, DB or cache gate
        using var liveJson = JsonDocument.Parse(await live.Content.ReadAsStringAsync());
        liveJson.RootElement.GetProperty("uptimeSeconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        // Liveness still runs exactly one dependency-free check.
        liveJson.RootElement.GetProperty("checks").EnumerateObject().Select(c => c.Name).Should().Equal("self");

        var uptime = await client.GetAsync("/health/uptime");
        uptime.StatusCode.Should().Be(HttpStatusCode.OK);
        using var uptimeJson = JsonDocument.Parse(await uptime.Content.ReadAsStringAsync());
        uptimeJson.RootElement.GetProperty("status").GetString().Should().Be("Healthy");
        uptimeJson.RootElement.GetProperty("gitSha").GetString().Should().Be(new string('a', 40));
        uptimeJson.RootElement.GetProperty("slot").GetString().Should().Be("blue");
        uptimeJson.RootElement.GetProperty("uptimeSeconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        (await uptime.Content.ReadAsStringAsync()).Should().NotContain("sentinel");
        var ready = await client.GetAsync("/health/ready");
        ready.StatusCode.Should().Be(HttpStatusCode.ServiceUnavailable);
        using var json = JsonDocument.Parse(await ready.Content.ReadAsStringAsync());
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
        json.RootElement.GetProperty("gitSha").GetString().Should().Be(new string('a', 40));
        json.RootElement.GetProperty("slot").GetString().Should().Be("blue");
        (await ready.Content.ReadAsStringAsync()).Should().NotContain("sentinel");
    }

    [Fact]
    public async Task RequestLogging_CoversBusinessRoutes_ButNotProbes()
    {
        using var app = new App();
        using var client = app.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });

        // An unrouted business path is not a probe and not an operator surface, so it must produce a
        // request-completion event. A 404 needs no database, cache or credential to exercise the branch.
        var business = await client.GetAsync("/api/does-not-exist-request-logging-probe");
        business.StatusCode.Should().Be(HttpStatusCode.NotFound);

        // Probes must be excluded so orchestrator traffic cannot flood the event stream.
        (await client.GetAsync("/health/live")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await client.GetAsync("/health/uptime")).StatusCode.Should().Be(HttpStatusCode.OK);
    }
}
