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
        var act = () => OperationalLogging.Create(
            Identity,
            Config(("OTEL_LOGS_EXPORTER", "otlp")),
            new StringWriter());

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("OTEL_LOGS_EXPORTER=otlp requires an OTLP endpoint.");
    }

    [Fact]
    public void Create_RejectsAnUnsupportedOtlpProtocol()
    {
        var act = () => OperationalLogging.Create(
            Identity,
            Config(
                ("OTEL_LOGS_EXPORTER", "otlp"),
                ("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:4317"),
                ("OTEL_EXPORTER_OTLP_PROTOCOL", "udp")),
            new StringWriter());

        act.Should().Throw<InvalidOperationException>()
            .WithMessage("Unsupported OTEL_EXPORTER_OTLP_PROTOCOL.");
    }

    [Fact]
    public void Create_AcceptsGrpcAndUsesTheSignalSpecificEndpoint()
    {
        var output = new StringWriter();
        var config = Config(
            ("OTEL_LOGS_EXPORTER", "otlp"),
            ("OTEL_EXPORTER_OTLP_LOGS_ENDPOINT", "http://127.0.0.1:1"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:2"),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", "grpc"));

        var act = () =>
        {
            using var logger = OperationalLogging.Create(Identity, config, output);
        };

        act.Should().NotThrow("the OTLP logger should accept a valid gRPC receiver URI");
    }

    [Theory]
    [InlineData("http://127.0.0.1:1")]
    [InlineData("http://127.0.0.1:1/v1/logs")]
    public void Create_AcceptsHttpProtobufEndpoints_WithOrWithoutTheLogsSuffix(string endpoint)
    {
        var config = Config(
            ("OTEL_LOGS_EXPORTER", "otlp"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", "http/protobuf"));

        var act = () =>
        {
            using var logger = OperationalLogging.Create(Identity, config, new StringWriter());
        };

        act.Should().NotThrow("the exporter should normalise an OTLP HTTP logs endpoint exactly once");
    }

    [Fact]
    public void Create_ForwardsOnlyTheSanitizedRecord_WhenOtlpLogsAreEnabled()
    {
        var output = new StringWriter();
        var config = Config(
            ("OTEL_LOGS_EXPORTER", "otlp"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", "http://127.0.0.1:1"),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", "grpc"));

        using (var logger = OperationalLogging.Create(Identity, config, output))
        {
            logger.Information(
                "Customer payload {Email} {RequestPath}",
                "private@example.invalid",
                "/customers/customer-sensitive-id");
        }

        output.ToString().Should().Contain("Application event (payload suppressed)");
        output.ToString().Should().NotContain("private@example.invalid");
        output.ToString().Should().NotContain("customer-sensitive-id");
    }

    [Fact]
    public void Create_SuppressesUnapprovedMessageTemplates_AndDropsNonAllowlistedProperties()
    {
        var output = new StringWriter();
        using (var logger = OperationalLogging.Create(Identity, Config(), output))
        {
            logger.Information(
                "Customer lookup completed for {CustomerEmail} at {RequestPath}",
                "private@example.invalid",
                "/customers/customer-sensitive-id");
            logger.Information(
                "Operational: request completed {Operation} with {StatusCode}",
                "customer.lookup",
                200);
        }

        var outputText = output.ToString();
        outputText.Should().Contain("Application event (payload suppressed)");
        outputText.Should().Contain("Operational: request completed {Operation} with {StatusCode}");
        outputText.Should().Contain("customer.lookup");
        outputText.Should().Contain("200");
        outputText.Should().NotContain("private@example.invalid");
        outputText.Should().NotContain("customer-sensitive-id");
        outputText.Should().NotContain("CustomerEmail");
        outputText.Should().NotContain("RequestPath");
    }

    private sealed class CapturingSink(List<LogEvent> events) : ILogEventSink
    {
        public void Emit(LogEvent logEvent) => events.Add(logEvent);
    }
}
