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
            name: "nomaos.operations",
            unit: "{operation}",
            description: "Count of application business operations by type and result");

        OperationDurationMs = meter.CreateHistogram<double>(
            name: "nomaos.operation.duration",
            unit: "ms",
            description: "Duration of application business operations in milliseconds");

        BatchItemsProcessed = meter.CreateCounter<long>(
            name: "nomaos.batch.items",
            unit: "{item}",
            description: "Number of items processed in batch/bulk operations");

        InFlightOperations = meter.CreateUpDownCounter<long>(
            name: "nomaos.operations.in_flight",
            unit: "{operation}",
            description: "Number of currently in-flight business operations");
    }

    /// <summary>Convenience helper used by controllers / services.</summary>
    public void RecordOperation(string operation, string result, double durationMs)
    {
        var tags = new KeyValuePair<string, object?>[]
        {
            new("operation", operation),
            new("result", result),
        };

        OperationCounter.Add(1, tags);
        OperationDurationMs.Record(durationMs, new KeyValuePair<string, object?>("operation", operation));
    }
}
