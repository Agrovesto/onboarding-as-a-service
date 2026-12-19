using System.Diagnostics;
using Microsoft.Extensions.Configuration;
using NomaOS.Onboarding.API.Operations;
using Serilog;
using Serilog.Core;
using Serilog.Events;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// The operational logger is what an incident is reconstructed from, so its two failure modes matter:
/// a level or a file path that is silently ignored, and a legacy console call that escapes JSON
/// formatting and takes an interpolated payload with it.
/// </summary>
[Collection("Environment")]
public sealed class OperationalLoggingTests
{
    private static readonly BuildIdentity Identity = new(
        "onboarding-api", "agrovesto.onboarding", "1.4.2", "abc123def456", "staging", "host-7", "blue");

    private static IConfiguration Config(params (string Key, string? Value)[] pairs) =>
        new ConfigurationBuilder().AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value)).Build();

    private static string TemporaryDirectory()
    {
        var path = Path.Combine(Path.GetTempPath(), "nomaos-operational-logging", Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(path);
        return path;
    }

    [Fact]
    public void Create_HonoursTheConfiguredLevel_AndWritesTheSameJsonToTheFile()
    {
        var directory = TemporaryDirectory();
        try
        {
            var output = new StringWriter();
            var config = Config(
                ("LOG_LEVEL", "debug"),
                ("LOG_FILE_PATH", Path.Combine(directory, "operations.log")));

            using (var logger = OperationalLogging.Create(Identity, config, output))
            {
                logger.Debug("Operational: debug event {Operation}", "startup");
                logger.Information("Operational: information event {Operation}", "ready");
            }

            // RollingInterval.Day puts the date in the name, so the file is found, not guessed.
            var files = Directory.GetFiles(directory);
            files.Should().HaveCount(1, "a single rolling file is opened for the configured path");

            var written = File.ReadAllText(files[0]);
            written.Should().Contain("Operational: debug event {Operation}", "the configured level admits debug");
            written.Should().Contain("Operational: information event {Operation}");
            written.Should().Contain("\"service\":\"onboarding-api\"");
            written.Should().Contain("\"commit\":\"abc123def456\"");
            written.Should().Contain("\"slot\":\"blue\"");
            written.Should().Contain("\"Operation\":\"ready\"", "Operation is on the allowlist");
            written.Should().NotContain("RequestPath", "a property outside the allowlist is never written");

            output.ToString().Should().Contain("Operational: debug event {Operation}",
                "the supplied writer and the file receive the same events");
        }
        finally
        {
            Directory.Delete(directory, true);
        }
    }

    [Fact]
    public void Create_FallsBackToInformation_WhenTheLevelIsNotAName()
    {
        var output = new StringWriter();
        var config = Config(("LOG_LEVEL", "chatty"), ("LOG_FILE_PATH", "   "));

        using (var logger = OperationalLogging.Create(Identity, config, output))
        {
            logger.Debug("Operational: debug event");
            logger.Information("Operational: information event");
        }

        var written = output.ToString();
        written.Should().Contain("Operational: information event");
        written.Should().NotContain("debug event", "an unrecognised level must not open the floodgates");
    }

    [Fact]
    public void Create_AttachesNoFileSink_WhenThePathIsBlank()
    {
        var output = new StringWriter();
        var config = Config(("LOG_LEVEL", "information"), ("LOG_FILE_PATH", ""));

        // Serilog's file sink refuses an empty path, so reaching the returned logger at all is the
        // evidence that a blank configuration value means "no file", not "broken logger".
        var act = () => OperationalLogging.Create(Identity, config, output);

        act.Should().NotThrow();
        using var logger = act();
        logger.Information("Operational: information event");
        output.ToString().Should().Contain("Operational: information event");
    }

    [Fact]
    public void SuppressedConsoleWriter_SwallowsThePayload_AndWarnsThroughTheStaticLogger()
    {
        var captured = new List<LogEvent>();
        var previous = Log.Logger;
        Log.Logger = new LoggerConfiguration().WriteTo.Sink(new CapturingSink(captured)).CreateLogger();
        try
        {
            var writer = new SuppressedConsoleWriter();

            writer.Encoding.Should().Be(System.Text.Encoding.UTF8);
            writer.Write('x');
            writer.Write("FAKE_SENTINEL_SECRET_ABC123");
            writer.Write(new[] { 'a', 'b' });
            writer.WriteLine("legacy interpolated payload");

            captured.Should().HaveCount(1, "only WriteLine reports; the character and string writes are dropped");
            captured[0].Level.Should().Be(LogEventLevel.Warning);
            captured[0].MessageTemplate.Text.Should().Be("Operational: legacy console payload suppressed");
            captured[0].RenderMessage().Should().NotContain("FAKE_SENTINEL_SECRET_ABC123");
            captured[0].RenderMessage().Should().NotContain("legacy interpolated payload");
        }
        finally
        {
            Log.Logger = previous;
        }
    }

    [Fact]
    public void Create_RequiresAnEndpoint_WhenOtlpLogsAreEnabled()
    {
        var act = () => OperationalLogging.Create(Identity, Config(("OTEL_LOGS_EXPORTER", "otlp")), new StringWriter());

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("OTEL_LOGS_EXPORTER=otlp requires an OTLP endpoint.");
    }

    [Fact]
    public void Create_RejectsUnsupportedOtlpProtocol()
    {
        var config = Config(
            ("OTEL_LOGS_EXPORTER", "otlp"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", "http://collector:4317"),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", "http/json"));

        var act = () => OperationalLogging.Create(Identity, config, new StringWriter());

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("Unsupported OTEL_EXPORTER_OTLP_PROTOCOL.");
    }

    [Theory]
    [InlineData("grpc", "http://collector:4317")]
    [InlineData("http/protobuf", "http://collector:4318")]
    [InlineData("http/protobuf", "http://collector:4318/v1/logs")]
    public void Create_AcceptsSupportedOtlpProtocols(string protocol, string endpoint)
    {
        var config = Config(
            ("OTEL_LOGS_EXPORTER", "otlp"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", protocol));

        var act = () => OperationalLogging.Create(Identity, config, new StringWriter());

        using var logger = act();
        logger.Should().NotBeNull();
    }

    [Fact]
    public void SafeSink_ForwardsOnlyTheAlreadyRedactedJsonRecord()
    {
        var forwarded = new List<LogEvent>();
        var forwardLogger = new LoggerConfiguration().WriteTo.Sink(new CapturingSink(forwarded)).CreateLogger();
        var output = new StringWriter();
        var safeSink = new SafeSink(output, new SafeJsonFormatter(Identity), forwardLogger);

        using (var source = new LoggerConfiguration().WriteTo.Sink(safeSink).CreateLogger())
        {
            source.Information("Operational: safe event {Operation} {RequestPath}", "refresh", "/private/farmer/123");
            source.Information("User payload {Payload}", "FAKE_SENTINEL_SECRET_ABC123");
        }

        var stdout = output.ToString();
        stdout.Should().Contain("Operational: safe event");
        stdout.Should().Contain("Application event (payload suppressed)");
        stdout.Should().NotContain("/private/farmer/123");
        stdout.Should().NotContain("FAKE_SENTINEL_SECRET_ABC123");

        forwarded.Should().HaveCount(2);
        forwarded[0].RenderMessage().Should().Contain("Sanitized application log");
        forwarded[0].RenderMessage().Should().Contain("\\\"Operation\\\":\\\"refresh\\\"");
        forwarded[0].RenderMessage().Should().NotContain("/private/farmer/123");
        forwarded[1].RenderMessage().Should().Contain("Application event (payload suppressed)");
        forwarded[1].RenderMessage().Should().NotContain("FAKE_SENTINEL_SECRET_ABC123");
    }

    [Fact]
    public void SafeJsonFormatter_IncludesTraceAndSpanIdsForW3cActivity()
    {
        var output = new StringWriter();
        using var activity = new Activity("request").SetIdFormat(ActivityIdFormat.W3C).Start();
        using (var logger = OperationalLogging.Create(Identity, Config(), output))
            logger.Information("Operational: correlated event");

        using var json = System.Text.Json.JsonDocument.Parse(output.ToString());
        json.RootElement.GetProperty("trace_id").GetString().Should().Be(activity.TraceId.ToHexString());
        json.RootElement.GetProperty("span_id").GetString().Should().Be(activity.SpanId.ToHexString());
    }

    private sealed class CapturingSink(List<LogEvent> events) : ILogEventSink
    {
        public void Emit(LogEvent logEvent) => events.Add(logEvent);
    }
}
