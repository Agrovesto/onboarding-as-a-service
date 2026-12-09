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
        metrics.ProcessUptimeSeconds.Should().NotBeNull();
    }

    [Fact]
    public void ProcessUptimeSeconds_ObservesNonNegativeSeconds()
    {
        using var meter = new Meter("test.nomaos.metrics.uptime", "1.0.0");
        var metrics = new AppMetrics(meter);

        double? observed = null;
        string? observedName = null;
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, l) =>
        {
            if (instrument.Name != "onboarding.process.uptime") return;
            observedName = instrument.Name;
            instrument.Unit.Should().Be("s");
            l.EnableMeasurementEvents(instrument);
        };
        listener.SetMeasurementEventCallback<double>((_, value, _, _) => observed = value);
        listener.Start();
        listener.RecordObservableInstruments();

        observedName.Should().Be("onboarding.process.uptime");
        observed.Should().NotBeNull();
        observed!.Value.Should().BeGreaterThanOrEqualTo(0);
    }

    [Fact]
    public void ProcessUptimeSeconds_DoesNotCollideWithOtelProcessInstrumentation()
    {
        // OpenTelemetry's process instrumentation already emits "process.uptime"; a second instrument
        // with that exact name would be a duplicate-instrument conflict.
        using var meter = new Meter("test.nomaos.metrics.naming", "1.0.0");
        var metrics = new AppMetrics(meter);

        metrics.ProcessUptimeSeconds.Name.Should().Be("onboarding.process.uptime");
    }

    [Fact]
    public void RecordOperation_DoesNotThrow_AndAcceptsTags()
    {
        using var meter = new Meter("test.nomaos.metrics.record", "1.0.0");
        var metrics = new AppMetrics(meter);

        var act = () => metrics.RecordOperation("wallet.transfer", "success", 12.5);

        act.Should().NotThrow();
    }

    [Theory]
    [InlineData("telemetry.demo", "success", "telemetry.demo", "success")]
    [InlineData("background.work", "failure", "background.work", "failure")]
    [InlineData("background.work", "cancelled", "background.work", "cancelled")]
    [InlineData("wallet.transfer", "cancelled", "other", "cancelled")]
    [InlineData("telemetry.demo", "timeout", "telemetry.demo", "other")]
    [InlineData("wallet.transfer", "success", "other", "success")]
    public void RecordOperation_LabelsOnlyTheApprovedOperationsAndResults(
        string operation, string result, string expectedOperation, string expectedResult)
    {
        using var meter = new Meter("test.nomaos.metrics.labels", "1.0.0");
        var metrics = new AppMetrics(meter);
        string? observedOperation = null;
        string? observedResult = null;
        using var listener = new MeterListener();
        listener.InstrumentPublished = (instrument, l) =>
        {
            if (instrument.Name == "onboarding.operations") l.EnableMeasurementEvents(instrument);
        };
        listener.SetMeasurementEventCallback<long>((_, _, tags, _) =>
        {
            foreach (var tag in tags)
            {
                if (tag.Key == "operation") observedOperation = tag.Value as string;
                if (tag.Key == "result") observedResult = tag.Value as string;
            }
        });
        listener.Start();

        metrics.RecordOperation(operation, result, 12.5);

        // Only a known vocabulary may reach Prometheus. A caller-supplied operation name that became
        // its own series would let any request path create unbounded cardinality in the metric store.
        observedOperation.Should().Be(expectedOperation);
        observedResult.Should().Be(expectedResult);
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
