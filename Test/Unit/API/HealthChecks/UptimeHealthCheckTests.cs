using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Unit.API.HealthChecks;

/// <summary>
/// Uptime is a property of this process alone, so these tests assert it stays healthy and dependency-free.
/// </summary>
public class UptimeHealthCheckTests
{
    private static HealthCheckContext Ctx(IHealthCheck check) => new()
    {
        Registration = new HealthCheckRegistration("uptime", check, HealthStatus.Unhealthy, new[] { "uptime" }),
    };

    [Fact]
    public async Task CheckHealthAsync_ReturnsHealthyWithUptimeData()
    {
        var sut = new UptimeHealthCheck();

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Healthy);
        result.Description.Should().StartWith("Up ");
        result.Exception.Should().BeNull();
        result.Data.Should().ContainKeys(
            "process_start_utc", "uptime_seconds", "uptime", "process_id", "machine");
    }

    [Fact]
    public async Task CheckHealthAsync_CompletesWithACancelledToken_BecauseItPerformsNoIo()
    {
        // The check performs no I/O, so it completes even when a caller passes a cancelled token;
        // it must not throw and must not report a dependency failure.
        var sut = new UptimeHealthCheck();
        using var cancelled = new CancellationTokenSource();
        await cancelled.CancelAsync();

        var result = await sut.CheckHealthAsync(Ctx(sut), cancelled.Token);

        result.Status.Should().Be(HealthStatus.Healthy);
    }

    [Fact]
    public async Task CheckHealthAsync_UptimeSecondsIsNonNegativeAndParsableAsRoundTripTimestamp()
    {
        var sut = new UptimeHealthCheck();

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Data["uptime_seconds"].Should().BeOfType<double>()
            .Which.Should().BeGreaterThanOrEqualTo(0);
        var start = (string)result.Data["process_start_utc"];
        DateTimeOffset.Parse(start).UtcDateTime.Should().BeCloseTo(
            UptimeHealthCheck.StartUtc, TimeSpan.FromSeconds(5));
    }

    [Fact]
    public void StartUtc_IsInThePastAndMonotonicElapsedIsNonNegative()
    {
        UptimeHealthCheck.StartUtc.Should().BeOnOrBefore(DateTime.UtcNow);
        UptimeHealthCheck.Elapsed.Should().BeGreaterThanOrEqualTo(TimeSpan.Zero);
    }

    [Fact]
    public void Elapsed_AdvancesBetweenCalls()
    {
        var first = UptimeHealthCheck.Elapsed;
        Thread.Sleep(15);

        UptimeHealthCheck.Elapsed.Should().BeGreaterThan(first);
    }

    [Theory]
    [InlineData(0, 0, 0, 0, "0d 0h 0m 0s")]
    [InlineData(0, 0, 0, 42, "0d 0h 0m 42s")]
    [InlineData(0, 0, 7, 5, "0d 0h 7m 5s")]
    [InlineData(0, 4, 0, 0, "0d 4h 0m 0s")]
    [InlineData(2, 3, 4, 5, "2d 3h 4m 5s")]
    public void Format_RendersDaysHoursMinutesSeconds(int days, int hours, int minutes, int seconds, string expected) =>
        UptimeHealthCheck.Format(new TimeSpan(days, hours, minutes, seconds)).Should().Be(expected);

    [Fact]
    public void Format_CollapsesLargeDurationsWithoutOverflow()
    {
        // 400 days exceeds the TimeSpan.Hours/Minutes/Seconds component ranges, which stay 0-23/0-59.
        UptimeHealthCheck.Format(TimeSpan.FromDays(400)).Should().Be("400d 0h 0m 0s");
    }

    [Fact]
    public void Format_DoesNotRoundUpSubSecondValues() =>
        UptimeHealthCheck.Format(TimeSpan.FromMilliseconds(999)).Should().Be("0d 0h 0m 0s");
}
