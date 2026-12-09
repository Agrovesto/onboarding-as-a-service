using System.Diagnostics;
using OpenTelemetry;
using OpenTelemetry.Context.Propagation;

namespace NomaOS.Test.Unit.API.Observability;

/// <summary>
/// The observability wiring mutates state that belongs to the whole process: it copies every OTEL_*
/// configuration key into the environment, forces the W3C trace id format and replaces the default
/// text map propagator. A parallel suite in the same process could observe any of those half-applied,
/// so everything that drives the wiring lives in this collection, which xunit runs alone, and the
/// fixture puts the process back the way it found it when the collection finishes.
/// </summary>
[CollectionDefinition("Environment", DisableParallelization = true)]
public sealed class EnvironmentCollection : ICollectionFixture<ProcessState>
{
}

/// <summary>The process-wide state the observability suites touch, restored once per collection.</summary>
public sealed class ProcessState : IDisposable
{
    private readonly Dictionary<string, string?> environment = Snapshot();
    private readonly ActivityIdFormat idFormat = Activity.DefaultIdFormat;
    private readonly bool forceIdFormat = Activity.ForceDefaultIdFormat;
    private readonly TextMapPropagator propagator = Propagators.DefaultTextMapPropagator;

    private static Dictionary<string, string?> Snapshot()
    {
        var values = new Dictionary<string, string?>(StringComparer.Ordinal);
        foreach (System.Collections.DictionaryEntry entry in Environment.GetEnvironmentVariables())
        {
            if (entry.Key is string key)
            {
                values[key] = entry.Value as string;
            }
        }

        return values;
    }

    public void Dispose()
    {
        foreach (var key in Environment.GetEnvironmentVariables().Keys.Cast<string>().ToList())
        {
            if (!environment.ContainsKey(key))
            {
                Environment.SetEnvironmentVariable(key, null);
            }
        }

        foreach (var pair in environment)
        {
            Environment.SetEnvironmentVariable(pair.Key, pair.Value);
        }

        Activity.DefaultIdFormat = idFormat;
        Activity.ForceDefaultIdFormat = forceIdFormat;
        Sdk.SetDefaultTextMapPropagator(propagator);
    }
}

/// <summary>
/// Sets environment variables for the length of one test and puts back exactly what was there before,
/// including deleting a variable the test introduced. The wiring under test writes to the environment
/// itself, so a test cannot rely on its own bookkeeping alone to leave the process clean.
/// </summary>
internal sealed class EnvironmentOverride : IDisposable
{
    private readonly Dictionary<string, string?> previous = new(StringComparer.Ordinal);

    public EnvironmentOverride(params (string Key, string? Value)[] values)
    {
        foreach (var (key, value) in values)
        {
            if (!previous.ContainsKey(key))
            {
                previous[key] = Environment.GetEnvironmentVariable(key);
            }

            Environment.SetEnvironmentVariable(key, value);
        }
    }

    public void Dispose()
    {
        foreach (var pair in previous)
        {
            Environment.SetEnvironmentVariable(pair.Key, pair.Value);
        }
    }
}
