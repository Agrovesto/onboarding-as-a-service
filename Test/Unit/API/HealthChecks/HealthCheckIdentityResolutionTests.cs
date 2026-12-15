using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.API.Operations;
using NomaOS.Test.Unit.API.Observability;

namespace NomaOS.Test.Unit.API.HealthChecks;

/// <summary>
/// The uptime payload is what an operator reads to answer "which build, which slot, which
/// environment is this process", so every field is asserted from both sides: with a build identity
/// registered, and with the process-level fallbacks that apply when none is. The resolvers behind
/// the fallbacks are driven directly because they run once, at type initialization, and the order
/// they prefer is the contract.
/// </summary>
[Collection("Environment")]
public sealed class HealthCheckIdentityResolutionTests
{
    private static readonly BuildIdentity Identity = new(
        "onboarding-api", "agrovesto.onboarding", "1.4.2", "abc123def456", "staging", "host-7", "blue");

    private static HealthReport HealthyReport() => new(
        new Dictionary<string, HealthReportEntry>
        {
            ["uptime"] = new(HealthStatus.Healthy, "up", TimeSpan.FromSeconds(3), null,
                new Dictionary<string, object>()),
        },
        TimeSpan.FromSeconds(3));

    private static DefaultHttpContext Http(IServiceProvider? services = null)
    {
        var context = new DefaultHttpContext { RequestServices = services };
        context.Response.Body = new MemoryStream();
        return context;
    }

    /// <summary>Writes the uptime payload under the given environment; the caller owns the document.</summary>
    private static async Task<JsonDocument> Write(IServiceProvider? services, params (string Key, string? Value)[] environment)
    {
        using var _ = new EnvironmentOverride(environment);
        var context = Http(services);
        await HealthCheckJsonResponseWriter.WriteUptimeAsync(context, HealthyReport());
        context.Response.Body.Seek(0, SeekOrigin.Begin);
        return await JsonDocument.ParseAsync(context.Response.Body);
    }

    [Fact]
    public async Task Uptime_ReportsTheRegisteredBuildIdentity_WhenOneIsResolved()
    {
        using var provider = new ServiceCollection().AddSingleton(Identity).BuildServiceProvider();

        using var document = await Write(provider,
            ("ASPNETCORE_ENVIRONMENT", "production"),
            ("GIT_SHA", "ffffffffffffffff"),
            ("OTEL_SERVICE_NAME", "from-the-environment"));
        var json = document.RootElement;

        json.GetProperty("status").GetString().Should().Be("Healthy");
        json.GetProperty("service").GetString().Should().Be("onboarding-api");
        json.GetProperty("version").GetString().Should().Be("1.4.2");
        json.GetProperty("gitSha").GetString().Should().Be("abc123def456");
        json.GetProperty("slot").GetString().Should().Be("blue");
        // The registered identity wins over the ambient environment: a process reporting someone
        // else's environment or commit sends an operator to the wrong build during an incident.
        json.GetProperty("environment").GetString().Should().Be("staging");
    }

    /// <summary>Dispatches to the writer under test; the switch keeps the theory readable.</summary>
    private static Task Invoke(string writer, HttpContext context, HealthReport report) => writer switch
    {
        "compact" => HealthCheckJsonResponseWriter.WriteCompactAsync(context, report),
        "readiness" => HealthCheckJsonResponseWriter.WriteReadinessAsync(context, report),
        "status" => HealthCheckJsonResponseWriter.WriteStatusAsync(context, report),
        "uptime" => HealthCheckJsonResponseWriter.WriteUptimeAsync(context, report),
        _ => throw new ArgumentOutOfRangeException(nameof(writer), writer, "unknown writer"),
    };

    [Theory]
    [InlineData("compact")]
    [InlineData("readiness")]
    [InlineData("status")]
    [InlineData("uptime")]
    public async Task EveryWriter_ReportsTheRegisteredBuildIdentity(string writer)
    {
        using var provider = new ServiceCollection().AddSingleton(Identity).BuildServiceProvider();
        using var _ = new EnvironmentOverride(
            ("ASPNETCORE_ENVIRONMENT", "production"),
            ("GIT_SHA", "ffffffffffffffff"),
            ("OTEL_SERVICE_NAME", "from-the-environment"));
        var context = Http(provider);

        await Invoke(writer, context, HealthyReport());

        context.Response.Body.Seek(0, SeekOrigin.Begin);
        using var document = await JsonDocument.ParseAsync(context.Response.Body);
        var root = document.RootElement;
        // /status nests the identity under "service"; the other writers put it at the top level.
        var nested = writer == "status" ? root.GetProperty("service") : root;
        nested.GetProperty(writer == "status" ? "name" : "service").GetString().Should().Be("onboarding-api");
        nested.GetProperty("gitSha").GetString().Should().Be("abc123def456");
        nested.GetProperty("slot").GetString().Should().Be("blue");
        if (writer is "status" or "uptime")
        {
            nested.GetProperty("version").GetString().Should().Be("1.4.2");
            nested.GetProperty("environment").GetString().Should()
                .Be("staging", "a registered identity outranks the ambient environment");
        }
    }

    [Fact]
    public async Task Uptime_FallsBackToTheProcessIdentity_WhenNoBuildIdentityIsRegistered()
    {
        using var provider = new ServiceCollection().BuildServiceProvider();

        using var document = await Write(provider, ("ASPNETCORE_ENVIRONMENT", "production"));
        var json = document.RootElement;

        json.GetProperty("environment").GetString().Should().Be("production");
        json.GetProperty("host").GetString().Should().Be(Environment.MachineName);
        json.GetProperty("processId").GetInt32().Should().Be(Environment.ProcessId);
        json.GetProperty("uptimeSeconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
    }

    [Fact]
    public async Task Uptime_ReportsUnknownEnvironment_WhenNothingDeclaresOne()
    {
        using var document = await Write(null, ("ASPNETCORE_ENVIRONMENT", null));

        document.RootElement.GetProperty("environment").GetString().Should().Be("Unknown");
    }

    [Fact]
    public async Task Uptime_StillReportsUptime_WhenNoCheckRan()
    {
        using var _ = new EnvironmentOverride(("ASPNETCORE_ENVIRONMENT", null));
        var context = Http();

        await HealthCheckJsonResponseWriter.WriteUptimeAsync(
            context, new HealthReport(new Dictionary<string, HealthReportEntry>(), TimeSpan.Zero));

        context.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        context.Response.Body.Seek(0, SeekOrigin.Begin);
        using var document = await JsonDocument.ParseAsync(context.Response.Body);
        document.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
        document.RootElement.GetProperty("uptime").GetString().Should().NotBeNullOrWhiteSpace();
    }

    [Fact]
    public void ToStatusString_FallsBackToTheEnumText_ForAStatusOutsideTheKnownSet()
    {
        HealthCheckJsonResponseWriter.ToStatusString(HealthStatus.Healthy).Should().Be("Healthy");
        HealthCheckJsonResponseWriter.ToStatusString(HealthStatus.Degraded).Should().Be("Degraded");
        HealthCheckJsonResponseWriter.ToStatusString(HealthStatus.Unhealthy).Should().Be("Unhealthy");
        // A future or corrupt enum value must still render as text rather than throw inside a
        // response writer that is on the path of every probe.
        HealthCheckJsonResponseWriter.ToStatusString((HealthStatus)999).Should().Be("999");
    }

    [Theory]
    [InlineData("9.9.9", "8.8.8", "9.9.9")]
    [InlineData(null, "8.8.8", "8.8.8")]
    [InlineData("9.9.9", null, "9.9.9")]
    public void ResolveVersion_PrefersTheOtelVariable_ThenTheServiceVersion(
        string? otelVersion, string? serviceVersion, string expected)
    {
        using var _ = new EnvironmentOverride(
            ("OTEL_SERVICE_VERSION", otelVersion),
            ("SERVICE_VERSION", serviceVersion));

        HealthCheckJsonResponseWriter.ResolveVersion().Should().Be(expected);
    }

    [Fact]
    public void ResolveVersion_FallsBackToTheAssembly_WhenNoVariableDeclaresOne()
    {
        using var _ = new EnvironmentOverride(("OTEL_SERVICE_VERSION", null), ("SERVICE_VERSION", null));

        HealthCheckJsonResponseWriter.ResolveVersion().Should().NotBeNullOrWhiteSpace();
    }

    [Theory]
    [InlineData("aaaaaaa", "bbbbbbb", "ccccccc", "aaaaaaa")]
    [InlineData(null, "bbbbbbb", "ccccccc", "bbbbbbb")]
    [InlineData(null, null, "ccccccc", "ccccccc")]
    [InlineData(null, null, null, "unknown")]
    public void ResolveGitSha_PrefersGitSha_ThenCommitSha_ThenSourceCommit(
        string? gitSha, string? commitSha, string? sourceCommit, string expected)
    {
        using var _ = new EnvironmentOverride(
            ("GIT_SHA", gitSha), ("COMMIT_SHA", commitSha), ("SOURCE_COMMIT", sourceCommit));

        HealthCheckJsonResponseWriter.ResolveGitSha().Should().Be(expected);
    }
}
