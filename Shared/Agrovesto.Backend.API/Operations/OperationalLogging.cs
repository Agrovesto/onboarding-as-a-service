using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Serilog;
using Serilog.Core;
using Serilog.Events;
using Serilog.Formatting;
using Serilog.Sinks.OpenTelemetry;

namespace NomaOS.Onboarding.API.Operations;

// Intentionally allowlist structured fields: legacy call sites sometimes pass entire provider payloads.
// Only explicitly prefixed operational templates are retained; other raw/interpolated text is suppressed.
public sealed class SafeJsonFormatter(BuildIdentity identity) : ITextFormatter
{
    // RequestMethod / RequestRoute / StatusCode / Elapsed come from Serilog request logging
    // (see Extensions/RequestLoggingExtensions). RequestRoute is the matched route template, never the
    // raw path; Serilog's own RequestPath property is deliberately NOT allowlisted so it cannot leak
    // identifiers, and neither are headers, query strings or bodies.
    private static readonly HashSet<string> Safe = new(StringComparer.OrdinalIgnoreCase)
    {
        "SourceContext", "EventId", "Operation", "Outcome", "DurationMs", "StatusCode",
        "ExceptionType", "ErrorCode", "RequestMethod", "RequestRoute", "Elapsed",
    };
    public void Format(LogEvent e, TextWriter output)
    {
        var fields = e.Properties.Where(p => Safe.Contains(p.Key)).ToDictionary(p => p.Key,
            p => p.Value is ScalarValue scalar ? scalar.Value : null);
        var activity = Activity.Current;
        var template = e.MessageTemplate.Text;
        // Only operational event templates may contain literal text; arbitrary business messages are not safe.
        var safeTemplate = template.StartsWith("Operational:", StringComparison.Ordinal) ? template : "Application event (payload suppressed)";
        output.WriteLine(JsonSerializer.Serialize(new
        {
            timestamp = e.Timestamp.UtcDateTime, severity = e.Level.ToString(), message = safeTemplate,
            service = identity.Name, service_namespace = identity.Namespace, environment = identity.Environment,
            version = identity.Version, commit = identity.Commit, instance = identity.Instance, slot = identity.Slot,
            trace_id = activity?.IdFormat == ActivityIdFormat.W3C ? activity.TraceId.ToHexString() : null,
            span_id = activity?.IdFormat == ActivityIdFormat.W3C ? activity.SpanId.ToHexString() : null,
            exception_type = e.Exception?.GetType().FullName, properties = fields
        }));
    }
}

public static class OperationalLogging
{
    public static Logger Create(BuildIdentity identity, IConfiguration config, TextWriter output)
    {
        var level = Enum.TryParse<LogEventLevel>(config["LOG_LEVEL"], true, out var parsed) ? parsed : LogEventLevel.Information;
        var formatter = new SafeJsonFormatter(identity);
        Logger? otlpLogger = null;
        if (string.Equals(config["OTEL_LOGS_EXPORTER"], "otlp", StringComparison.OrdinalIgnoreCase))
        {
            var endpoint = config["OTEL_EXPORTER_OTLP_LOGS_ENDPOINT"] ?? config["OTEL_EXPORTER_OTLP_ENDPOINT"];
            if (string.IsNullOrWhiteSpace(endpoint))
                throw new InvalidOperationException("OTEL_LOGS_EXPORTER=otlp requires an OTLP endpoint.");

            var protocol = config["OTEL_EXPORTER_OTLP_PROTOCOL"] ?? "grpc";
            var otlpProtocol = protocol.Equals("http/protobuf", StringComparison.OrdinalIgnoreCase)
                ? OtlpProtocol.HttpProtobuf
                : protocol.Equals("grpc", StringComparison.OrdinalIgnoreCase)
                    ? OtlpProtocol.Grpc
                    : throw new InvalidOperationException("Unsupported OTEL_EXPORTER_OTLP_PROTOCOL.");

            if (otlpProtocol == OtlpProtocol.HttpProtobuf && !endpoint.TrimEnd('/').EndsWith("/v1/logs", StringComparison.OrdinalIgnoreCase))
                endpoint = $"{endpoint.TrimEnd('/')}/v1/logs";

            otlpLogger = new LoggerConfiguration().MinimumLevel.Is(level)
                .WriteTo.OpenTelemetry(options =>
                {
                    options.Endpoint = endpoint;
                    options.Protocol = otlpProtocol;
                    options.OnBeginSuppressInstrumentation = OpenTelemetry.SuppressInstrumentationScope.Begin;
                    options.ResourceAttributes = new Dictionary<string, object>
                    {
                        ["service.name"] = identity.Name,
                        ["service.namespace"] = identity.Namespace,
                        ["deployment.environment.name"] = identity.Environment
                    };
                })
                .CreateLogger();
        }

        var logger = new LoggerConfiguration().MinimumLevel.Is(level)
            .MinimumLevel.Override("Microsoft", LogEventLevel.Warning)
            .MinimumLevel.Override("System.Net.Http", LogEventLevel.Warning)
            .Enrich.FromLogContext().WriteTo.Sink(new SafeSink(output, formatter, otlpLogger));
        if (!string.IsNullOrWhiteSpace(config["LOG_FILE_PATH"]))
            logger.WriteTo.File(new SafeJsonFormatter(identity), config["LOG_FILE_PATH"]!,
                rollingInterval: RollingInterval.Day, retainedFileCountLimit: 7,
                fileSizeLimitBytes: 20 * 1024 * 1024, rollOnFileSizeLimit: true);
        return logger.CreateLogger();
    }
}

// Legacy Console.WriteLine sites must not bypass JSON formatting or disclose interpolated secrets.
public sealed class SuppressedConsoleWriter : TextWriter
{
    public override Encoding Encoding => Encoding.UTF8;
    public override void Write(char value) { }
    public override void Write(string? value) { }
    public override void WriteLine(string? value) => Log.Warning("Operational: legacy console payload suppressed");
}

internal sealed class SafeSink(TextWriter output, ITextFormatter formatter, Logger? otlpLogger) : ILogEventSink, IDisposable
{
    private readonly object gate = new();

    public void Emit(LogEvent logEvent)
    {
        using var writer = new StringWriter();
        formatter.Format(logEvent, writer);
        var safeRecord = writer.ToString().TrimEnd('\r', '\n');

        lock (gate)
            output.WriteLine(safeRecord);

        // Only the same allowlisted JSON record written to stdout is sent to OTLP.
        // This prevents raw message templates, exception text, request paths,
        // headers or provider payloads from bypassing SafeJsonFormatter.
        otlpLogger?.Information("Sanitized application log {SanitizedRecord}", safeRecord);
    }

    public void Dispose() => otlpLogger?.Dispose();
}
