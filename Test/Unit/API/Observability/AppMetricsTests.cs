using System.Diagnostics.Metrics;
using NomaOS.Onboarding.API.Observability;

namespace NomaOS.Test.Unit.API.Observability;

public class AppMetricsTests
{
    [Fact]
    public void Constructor_CreatesAllInstruments()
    {
        using var meter = new Meter("test.nomaos.metrics", "1.0.0");
        var metrics = new AppMetrics(meter);

        metrics.OperationCounter.Should().NotBeNull();
        metrics.OperationDurationMs.Should().NotBeNull();
        metrics.BatchItemsProcessed.Should().NotBeNull();
        metrics.InFlightOperations.Should().NotBeNull();
    }

    [Fact]
    public void RecordOperation_DoesNotThrow_AndAcceptsTags()
    {
        using var meter = new Meter("test.nomaos.metrics.record", "1.0.0");
        var metrics = new AppMetrics(meter);

        var act = () => metrics.RecordOperation("wallet.transfer", "success", 12.5);

        act.Should().NotThrow();
    }

    [Fact]
    public void InFlightOperations_CanIncrementAndDecrement()
    {
        using var meter = new Meter("test.nomaos.metrics.inflight", "1.0.0");
        var metrics = new AppMetrics(meter);

        metrics.InFlightOperations.Add(1);
        metrics.InFlightOperations.Add(-1);
    }
}
