using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Logging.Abstractions;
using NomaOS.Onboarding.API.Controllers;

namespace NomaOS.Test.Unit.API.Controllers;

/// <summary>
/// Test double for <see cref="HealthCheckService"/> — avoids Moq constructor issues
/// on the abstract framework type.
/// </summary>
file sealed class FakeHealthCheckService : HealthCheckService
{
    private readonly HealthReport _report;
    private readonly Exception? _throw;

    public FakeHealthCheckService(HealthReport report, Exception? throwOnCheck = null)
    {
        _report = report;
        _throw = throwOnCheck;
    }

    public override Task<HealthReport> CheckHealthAsync(
        Func<HealthCheckRegistration, bool>? predicate,
        CancellationToken cancellationToken = default)
    {
        if (_throw is not null)
        {
            throw _throw;
        }

        return Task.FromResult(_report);
    }
}

public class HealthControllerTests
{
    private static HealthReport Report(params (string name, HealthStatus status)[] entries)
    {
        var dict = entries.ToDictionary(
            e => e.name,
            e => new HealthReportEntry(
                e.status,
                description: e.name,
                duration: TimeSpan.FromMilliseconds(5),
                exception: null,
                data: new Dictionary<string, object>()));
        return new HealthReport(dict, TimeSpan.FromMilliseconds(10));
    }

    private static HealthController Create(HealthReport report, Exception? throwOnCheck = null)
        => new(new FakeHealthCheckService(report, throwOnCheck), NullLogger<HealthController>.Instance);

    [Fact]
    public async Task DetailedHealth_ReturnsOk_WithSummary()
    {
        var result = await Create(Report(
            ("self", HealthStatus.Healthy),
            ("sqlserver", HealthStatus.Healthy))).DetailedHealth(CancellationToken.None);

        var ok = result.Should().BeOfType<OkObjectResult>().Subject;
        ok.StatusCode.Should().Be(StatusCodes.Status200OK);
        var json = System.Text.Json.JsonSerializer.Serialize(ok.Value);
        json.Should().Contain("Healthy");
        json.Should().Contain("summary");
    }

    [Fact]
    public async Task DatabaseHealth_Returns503_WhenUnhealthy()
    {
        var result = await Create(Report(("sqlserver", HealthStatus.Unhealthy)))
            .DatabaseHealth(CancellationToken.None);

        var obj = result.Should().BeOfType<ObjectResult>().Subject;
        obj.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
    }

    [Fact]
    public async Task ExternalServicesHealth_AlwaysReturns200()
    {
        var result = await Create(Report(("sendgrid", HealthStatus.Unhealthy)))
            .ExternalServicesHealth(CancellationToken.None);

        result.Should().BeOfType<OkObjectResult>();
    }

    [Fact]
    public async Task CriticalSystemsHealth_Returns503_WhenUnhealthy()
    {
        var result = await Create(Report(("redis", HealthStatus.Unhealthy)))
            .CriticalSystemsHealth(CancellationToken.None);

        var obj = result.Should().BeOfType<ObjectResult>().Subject;
        obj.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
    }

    [Fact]
    public async Task DetailedHealth_Returns503_WhenServiceThrows()
    {
        var result = await Create(
                Report(("self", HealthStatus.Healthy)),
                throwOnCheck: new InvalidOperationException("boom"))
            .DetailedHealth(CancellationToken.None);

        var obj = result.Should().BeOfType<ObjectResult>().Subject;
        obj.StatusCode.Should().Be(StatusCodes.Status503ServiceUnavailable);
    }

    [Fact]
    public async Task DatabaseHealth_Returns200_WhenHealthy()
    {
        var result = await Create(Report(("sqlserver", HealthStatus.Healthy), ("efcore", HealthStatus.Healthy)))
            .DatabaseHealth(CancellationToken.None);

        var ok = result.Should().BeOfType<ObjectResult>().Subject;
        ok.StatusCode.Should().Be(StatusCodes.Status200OK);
    }
}
