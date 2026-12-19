using Microsoft.Extensions.DependencyInjection;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Test.Unit.API.HealthChecks;

// Sets GIT_SHA and OTEL_SERVICE_NAME to prove the payload's identity fields, so it runs in the
// collection that owns process-wide environment state instead of racing whoever reads it next.
[Collection("Environment")]
public class HealthCheckJsonResponseWriterTests
{
    private static HealthReport BuildReport(params (string name, HealthStatus status, double ms)[] entries)
    {
        var dict = entries.ToDictionary(
            e => e.name,
            e => new HealthReportEntry(
                e.status,
                description: $"{e.name} desc",
                duration: TimeSpan.FromMilliseconds(e.ms),
                exception: null,
                data: new Dictionary<string, object> { ["k"] = "v" }));

        // Status is derived from the worst entry by the HealthReport constructor.
        return new HealthReport(dict, TimeSpan.FromMilliseconds(entries.Sum(e => e.ms)));
    }

    private static DefaultHttpContext Http()
    {
        var ctx = new DefaultHttpContext();
        ctx.Response.Body = new MemoryStream();
        return ctx;
    }

    private static async Task<JsonDocument> ReadJsonAsync(HttpContext ctx)
    {
        ctx.Response.Body.Seek(0, SeekOrigin.Begin);
        return await JsonDocument.ParseAsync(ctx.Response.Body);
    }

    [Fact]
    public async Task WriteCompactAsync_Returns200_WhenHealthy()
    {
        var report = BuildReport(("self", HealthStatus.Healthy, 1));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteCompactAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
        ctx.Response.ContentType.Should().StartWith("application/json");
        json.RootElement.GetProperty("status").GetString().Should().Be("Healthy");
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeTrue();
        json.RootElement.GetProperty("version").GetString().Should().NotBeNullOrWhiteSpace();
        json.RootElement.GetProperty("environment").GetString().Should().NotBeNullOrWhiteSpace();
        json.RootElement.GetProperty("totalDurationMs").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        json.RootElement.GetProperty("checks").EnumerateArray().Single().GetProperty("status").GetString()
            .Should().Be("Healthy");
    }

    [Fact]
    public async Task WriteCompactAsync_Returns200_WhenDegraded()
    {
        var report = BuildReport(("redis", HealthStatus.Degraded, 2));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteCompactAsync(ctx, report);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
    }

    [Fact]
    public async Task WriteStatusAsync_ReportsReady_WhenAllReadyDependenciesAreHealthy()
    {
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>
        {
            ["sqlserver"] = new(HealthStatus.Healthy, "ok", TimeSpan.Zero, null,
                new Dictionary<string, object>(), new[] { "ready" }),
            ["redis"] = new(HealthStatus.Healthy, "ok", TimeSpan.Zero, null,
                new Dictionary<string, object>(), new[] { "ready" }),
        }, TimeSpan.Zero);
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteStatusAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        json.RootElement.GetProperty("ready").GetBoolean().Should().BeTrue();
    }

    [Fact]
    public async Task WriteStatusAsync_ReportsNotReady_WhenAnyReadyDependencyIsUnhealthy()
    {
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>
        {
            ["sqlserver"] = new(HealthStatus.Healthy, "ok", TimeSpan.Zero, null,
                new Dictionary<string, object>(), new[] { "ready" }),
            ["redis"] = new(HealthStatus.Unhealthy, "down", TimeSpan.Zero, null,
                new Dictionary<string, object>(), new[] { "ready" }),
        }, TimeSpan.Zero);
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteStatusAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        json.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
    }

    [Fact]
    public async Task WriteCompactAsync_Returns503_WhenUnhealthy()
    {
        var report = BuildReport(("self", HealthStatus.Unhealthy, 1));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteCompactAsync(ctx, report);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
    }

    [Fact]
    public async Task WriteReadinessAsync_Returns200_WhenDegraded()
    {
        // Degraded must NOT withhold ALB traffic
        var report = BuildReport(("redis", HealthStatus.Degraded, 12));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteReadinessAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeTrue();
        json.RootElement.GetProperty("status").GetString().Should().Be("Degraded");
        json.RootElement.GetProperty("checks").EnumerateArray().Should().ContainSingle();
    }

    [Fact]
    public async Task WriteReadinessAsync_Returns503_WhenUnhealthy()
    {
        var report = BuildReport(("sqlserver", HealthStatus.Unhealthy, 5));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteReadinessAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
    }

    [Fact]
    public async Task WriteStatusAsync_AlwaysReturns200_AndIncludesIdentityAndRuntime()
    {
        Environment.SetEnvironmentVariable("GIT_SHA", "abc123deadbeef");
        Environment.SetEnvironmentVariable("OTEL_SERVICE_NAME", "nomaos-test");

        var report = BuildReport(
            ("self", HealthStatus.Healthy, 1),
            ("sqlserver", HealthStatus.Unhealthy, 9));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteStatusAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
        json.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
        // Identity fields are resolved once (static); assert structure is present.
        json.RootElement.GetProperty("service").TryGetProperty("gitSha", out _).Should().BeTrue();
        json.RootElement.GetProperty("service").TryGetProperty("name", out _).Should().BeTrue();
        json.RootElement.GetProperty("runtime").GetProperty("memory").GetProperty("workingSetMb")
            .GetDouble().Should().BeGreaterThan(0);
        json.RootElement.GetProperty("summary").GetProperty("unhealthy").GetInt32().Should().Be(1);
        json.RootElement.GetProperty("components").GetArrayLength().Should().Be(2);
    }

    [Fact]
    public async Task WriteCompactAsync_IncludesProcessUptimeFields()
    {
        var report = BuildReport(("self", HealthStatus.Healthy, 1));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteCompactAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        json.RootElement.GetProperty("uptimeSeconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        DateTimeOffset.Parse(json.RootElement.GetProperty("processStartUtc").GetString()!)
            .UtcDateTime.Should().BeCloseTo(UptimeHealthCheck.StartUtc, TimeSpan.FromSeconds(5));
        // Liveness keeps a single check entry: uptime is reported as top-level fields, not as a check.
        json.RootElement.GetProperty("checks").EnumerateArray().Should().ContainSingle();
    }

    [Fact]
    public async Task WriteUptimeAsync_Returns200WithIdentityAndUptime()
    {
        var report = BuildReport(("uptime", HealthStatus.Healthy, 0.2));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteUptimeAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status200OK);
        ctx.Response.Headers.CacheControl.ToString().Should().Contain("no-store");
        json.RootElement.GetProperty("status").GetString().Should().Be("Healthy");
        json.RootElement.GetProperty("uptime").GetString().Should().EndWith("s");
        json.RootElement.GetProperty("uptimeSeconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        json.RootElement.GetProperty("uptimeMilliseconds").GetDouble().Should().BeGreaterThanOrEqualTo(0);
        json.RootElement.GetProperty("processId").GetInt32().Should().Be(Environment.ProcessId);
        json.RootElement.GetProperty("host").GetString().Should().Be(Environment.MachineName);
        foreach (var property in new[] { "service", "version", "gitSha", "slot", "environment", "host" })
            json.RootElement.TryGetProperty(property, out _).Should().BeTrue($"because {property} is part of the uptime contract");
    }

    [Fact]
    public async Task WriteUptimeAsync_Returns503_WhenNoCheckRan()
    {
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteUptimeAsync(
            ctx, new HealthReport(new Dictionary<string, HealthReportEntry>(), TimeSpan.Zero));
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        json.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
    }

    [Fact]
    public async Task WriteUptimeAsync_Returns503_WhenUnhealthy()
    {
        var report = BuildReport(("uptime", HealthStatus.Unhealthy, 1));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteUptimeAsync(ctx, report);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
    }

    [Fact]
    public async Task WriteUptimeAsync_NeverLeaksDependencyOrSecretMaterial()
    {
        var secret = "FAKE_SENTINEL_SECRET_ABC123";
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>
        {
            ["vault"] = new(HealthStatus.Healthy, secret, TimeSpan.Zero, null,
                new Dictionary<string, object> { ["secret_id"] = secret }),
        }, TimeSpan.Zero);
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteUptimeAsync(ctx, report);

        (await ReadJsonAsync(ctx)).RootElement.GetRawText().Should().NotContain(secret);
    }

    [Theory]
    [InlineData(HealthStatus.Healthy, "Healthy")]
    [InlineData(HealthStatus.Degraded, "Degraded")]
    [InlineData(HealthStatus.Unhealthy, "Unhealthy")]
    public void ToStatusString_MapsEnum(HealthStatus status, string expected)
    {
        HealthCheckJsonResponseWriter.ToStatusString(status).Should().Be(expected);
    }

    [Fact]
    public void ToStatusString_UsesTheEnumNameForAnUnrecognisedStatus()
    {
        HealthCheckJsonResponseWriter.ToStatusString((HealthStatus)99).Should().Be("99");
    }

    [Fact]
    public async Task WriteCompactAsync_Returns503_WhenNoCheckRan()
    {
        var ctx = Http();
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>(), TimeSpan.Zero);

        await HealthCheckJsonResponseWriter.WriteCompactAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        json.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
        json.RootElement.GetProperty("checks").GetArrayLength().Should().Be(0);
    }

    [Fact]
    public async Task WriteReadinessAsync_Returns503_WhenNoCheckRan()
    {
        var ctx = Http();
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>(), TimeSpan.Zero);

        await HealthCheckJsonResponseWriter.WriteReadinessAsync(ctx, report);
        var json = await ReadJsonAsync(ctx);

        ctx.Response.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
        json.RootElement.GetProperty("ready").GetBoolean().Should().BeFalse();
        json.RootElement.GetProperty("status").GetString().Should().Be("Unhealthy");
    }

    [Fact]
    public async Task WriteReadinessAsync_UsesFixedErrorText_WhenDependencyThrows()
    {
        var report = new HealthReport(new Dictionary<string, HealthReportEntry>
        {
            ["vault"] = new(HealthStatus.Unhealthy, "unsafe provider detail", TimeSpan.FromMilliseconds(3),
                new TimeoutException("private endpoint and credential"), new Dictionary<string, object>()),
        }, TimeSpan.FromMilliseconds(3));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteReadinessAsync(ctx, report);
        var body = (await ReadJsonAsync(ctx)).RootElement;

        var check = body.GetProperty("checks").EnumerateArray().Single();
        check.GetProperty("error").GetString().Should().Be("Dependency check failed");
        body.GetRawText().Should().NotContain("private endpoint");
        body.GetRawText().Should().NotContain("credential");
        body.GetRawText().Should().NotContain("unsafe provider detail");
    }

    [Fact]
    public async Task Writers_UseInjectedBuildIdentity_AndStatusWithoutReadyTagsIsNotReady()
    {
        var identity = new BuildIdentity("onboarding", "agrovesto", "2.0.0", "abc123", "staging", "task-7", "green");
        using var services = new ServiceCollection().AddSingleton(identity).BuildServiceProvider();
        DefaultHttpContext NewContext()
        {
            var context = Http();
            context.RequestServices = services;
            return context;
        }

        var healthy = BuildReport(("self", HealthStatus.Healthy, 1));
        var compact = NewContext();
        await HealthCheckJsonResponseWriter.WriteCompactAsync(compact, healthy);
        (await ReadJsonAsync(compact)).RootElement.GetProperty("service").GetString().Should().Be("onboarding");

        var readiness = NewContext();
        await HealthCheckJsonResponseWriter.WriteReadinessAsync(readiness, healthy);
        (await ReadJsonAsync(readiness)).RootElement.GetProperty("service").GetString().Should().Be("onboarding");

        var status = NewContext();
        await HealthCheckJsonResponseWriter.WriteStatusAsync(status, BuildReport(("redis", HealthStatus.Degraded, 2)));
        using var statusJson = await ReadJsonAsync(status);
        var statusRoot = statusJson.RootElement;
        statusRoot.GetProperty("service").GetProperty("name").GetString().Should().Be("onboarding");
        statusRoot.GetProperty("ready").GetBoolean().Should().BeFalse("no check is tagged as a readiness dependency");
        statusRoot.GetProperty("summary").GetProperty("degraded").GetInt32().Should().Be(1);

        var uptime = NewContext();
        await HealthCheckJsonResponseWriter.WriteUptimeAsync(uptime, healthy);
        (await ReadJsonAsync(uptime)).RootElement.GetProperty("service").GetString().Should().Be("onboarding");
    }

    [Fact]
    public async Task WriteStatusAsync_ReportsAFixedErrorText_WhenADependencyThrew()
    {
        const string secret = "FAKE_SENTINEL_SECRET_ABC123";
        var report = new HealthReport(
            new Dictionary<string, HealthReportEntry>
            {
                ["self"] = new(HealthStatus.Healthy, "up", TimeSpan.FromMilliseconds(1), null,
                    new Dictionary<string, object>()),
                ["redis"] = new(HealthStatus.Unhealthy, "cache down", TimeSpan.FromMilliseconds(4),
                    new TimeoutException($"connect 10.0.0.5:6379 with {secret}"), new Dictionary<string, object>()),
            },
            TimeSpan.FromMilliseconds(5));
        var ctx = Http();

        await HealthCheckJsonResponseWriter.WriteStatusAsync(ctx, report);

        var body = (await ReadJsonAsync(ctx)).RootElement;
        var components = body.GetProperty("components").EnumerateArray()
            .ToDictionary(c => c.GetProperty("name").GetString()!, c => c);
        components["redis"].GetProperty("error").GetString().Should().Be("Dependency check failed");
        components["redis"].GetProperty("description").GetString().Should().Be("Check requires attention");
        components["self"].GetProperty("description").GetString().Should().Be("Check passed");
        components["self"].TryGetProperty("error", out _).Should()
            .BeFalse("a null error is omitted rather than written as null");
        // The exception is the one object here that a dependency controls: its message carries the
        // endpoint it failed against and, for some providers, the credential it was given.
        body.GetRawText().Should().NotContain(secret);
        body.GetRawText().Should().NotContain("10.0.0.5");
        body.GetRawText().Should().NotContain("TimeoutException");
        body.GetProperty("summary").GetProperty("unhealthy").GetInt32().Should().Be(1);
    }
}
