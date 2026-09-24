using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Unit.API.HealthChecks;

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
        json.RootElement.GetProperty("checks").GetProperty("self").GetProperty("status").GetString()
            .Should().Be("Healthy");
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

    [Theory]
    [InlineData(HealthStatus.Healthy, "Healthy")]
    [InlineData(HealthStatus.Degraded, "Degraded")]
    [InlineData(HealthStatus.Unhealthy, "Unhealthy")]
    public void ToStatusString_MapsEnum(HealthStatus status, string expected)
    {
        HealthCheckJsonResponseWriter.ToStatusString(status).Should().Be(expected);
    }
}
