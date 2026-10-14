using System.Diagnostics.Metrics;
using NomaOS.Onboarding.API.Extensions;

namespace NomaOS.Onboarding.API.Observability;

/// <summary>
/// Application-level custom metrics exported via OTLP to Grafana Alloy → Prometheus.
///
/// Metric naming follows the OpenTelemetry / Prometheus convention:
///   {namespace}_{name}_{unit_plural}
/// </summary>
public sealed class AppMetrics
{
    /// <summary>
    /// Counts business-level operations (e.g. farmer onboarded, OTP sent).
    /// Labels: operation, result (success|failure)
    /// </summary>
    public Counter<long> OperationCounter { get; }

    /// <summary>
    /// Histogram of business operation durations in milliseconds.
    /// Labels: operation
    /// Explicit buckets chosen for typical API work (1ms … 30s).
    /// </summary>
    public Histogram<double> OperationDurationMs { get; }

    /// <summary>
    /// Tracks items processed in bulk upload / batch jobs.
    /// Labels: batch_type, result
    /// </summary>
    public Counter<long> BatchItemsProcessed { get; }

    /// <summary>
    /// Gauge-like up-down counter for in-flight business operations.
    /// </summary>
    public UpDownCounter<long> InFlightOperations { get; }

    public AppMetrics(Meter meter)
    {
        OperationCounter = meter.CreateCounter<long>(
            name: "onboarding.operations",
            unit: "{operation}",
            description: "Count of application business operations by type and result");

        OperationDurationMs = meter.CreateHistogram<double>(
            name: "onboarding.operation.duration",
            unit: "ms",
            description: "Duration of application business operations in milliseconds");

        BatchItemsProcessed = meter.CreateCounter<long>(
            name: "onboarding.batch.items",
            unit: "{item}",
            description: "Number of items processed in batch/bulk operations");

        InFlightOperations = meter.CreateUpDownCounter<long>(
            name: "onboarding.operations.in_flight",
            unit: "{operation}",
            description: "Number of currently in-flight business operations");
    }

    public async Task<T> ObserveAsync<T>(string operation, Func<CancellationToken, Task<T>> work, CancellationToken cancellationToken)
    {
        var name = operation is "telemetry.demo" or "background.work" ? operation : "other";
        using var span = OpenTelemetryExtensions.ActivitySource.StartActivity(name);
        var started = System.Diagnostics.Stopwatch.StartNew();
        var outcome = "success";
        InFlightOperations.Add(1);
        try { return await work(cancellationToken); }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { outcome = "cancelled"; throw; }
        catch { outcome = "failure"; span?.SetStatus(System.Diagnostics.ActivityStatusCode.Error); throw; }
        finally { RecordOperation(name, outcome, started.Elapsed.TotalMilliseconds); InFlightOperations.Add(-1); }
    }

    /// <summary>Convenience helper used by controllers / services.</summary>
    public void RecordOperation(string operation, string result, double durationMs)
    {
        operation = operation is "telemetry.demo" or "background.work" ? operation : "other";
        result = result is "success" or "failure" or "cancelled" ? result : "other";
        var tags = new KeyValuePair<string, object?>[]
        {
            new("operation", operation),
            new("result", result),
        };

        OperationCounter.Add(1, tags);
        OperationDurationMs.Record(durationMs, new KeyValuePair<string, object?>("operation", operation));
    }
}
