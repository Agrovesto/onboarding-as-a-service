using System.Diagnostics;
using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.API.Operations;
using Serilog;

namespace NomaOS.Test.Unit.API.Operations;

public sealed class OperationalSafetyTests
{
    [Theory]
    [InlineData("/health", true)]
    [InlineData("/health/live", true)]
    [InlineData("/healthcare", false)]
    [InlineData("/status", true)]
    [InlineData("/status-report", false)]
    [InlineData("/hangfire/jobs", true)]
    [InlineData("/hangfirewall", false)]
    [InlineData(null, false)]
    public void TraceFilter_MatchesPathBoundaries(string? path, bool excluded) =>
        OperationalConfiguration.ExcludeTrace(path).Should().Be(excluded);

    [Fact]
    public async Task EmptyReadinessFails_AndHealthDataIsRedacted()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();
        await HealthCheckJsonResponseWriter.WriteReadinessAsync(context, new HealthReport(new Dictionary<string, HealthReportEntry>(), TimeSpan.Zero));
        context.Response.StatusCode.Should().Be(503);
        context.Response.Headers.CacheControl.ToString().Should().Contain("no-store");
        context.Response.Body = new MemoryStream();
        var secret = "FAKE_SENTINEL_SECRET_ABC123";
        var report = new HealthReport(new Dictionary<string, HealthReportEntry> {
            ["sqlserver"] = new(HealthStatus.Unhealthy, secret, TimeSpan.Zero, new Exception(secret), new Dictionary<string, object>{{"token", secret}})
        }, TimeSpan.Zero);
        await HealthCheckJsonResponseWriter.WriteReadinessAsync(context, report);
        context.Response.Body.Position = 0;
        (await new StreamReader(context.Response.Body).ReadToEndAsync()).Should().NotContain(secret);
    }

    [Fact]
    public void Logger_EmitsOneJsonEvent_WithTraceContext_AndNoSecretPayload()
    {
        var config = new ConfigurationBuilder().Build();
        var identity = BuildIdentity.From(config, "test");
        using var text = new StringWriter();
        using var logger = OperationalLogging.Create(identity, config, text);
        using var span = new Activity("test").SetIdFormat(ActivityIdFormat.W3C).Start();
        logger.Information(new Exception("FAKE_SENTINEL_SECRET_ABC123"), "provider response {Token}", "FAKE_SENTINEL_SECRET_ABC123");
        var line = text.ToString();
        line.Should().NotContain("FAKE_SENTINEL");
        using var doc = JsonDocument.Parse(line);
        doc.RootElement.GetProperty("trace_id").GetString().Should().Be(span.TraceId.ToHexString());
        doc.RootElement.GetProperty("span_id").GetString().Should().HaveLength(16);
    }

    [Theory]
    [InlineData(null, false)]
    [InlineData("http://collector:4317", true)]
    [InlineData("https://collector:4318/v1/traces", true)]
    public void Exporter_RequiresExplicitEndpoint(string? endpoint, bool enabled)
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string,string?> { ["OTEL_EXPORTER_OTLP_ENDPOINT"] = endpoint }).Build();
        OpenTelemetryExtensions.HasEndpoint(config, "TRACES").Should().Be(enabled);
    }

    [Fact]
    public void MissingApplicationSettings_FailWithoutEchoingValues()
    {
        var config = new ConfigurationBuilder().Build();

        var action = () => OperationalConfiguration.Validate(config);

        action.Should().Throw<InvalidOperationException>()
            .WithMessage("*ConnectionStrings:DefaultConnection*")
            .WithMessage("*Redis:ConnectionString*")
            .WithMessage("*Jwt:Key*");
    }

    [Fact]
    public void PresentApplicationSettings_PassValidation()
    {
        var config = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:DefaultConnection"] = "sentinel",
            ["Redis:ConnectionString"] = "sentinel",
            ["Jwt:Key"] = "sentinel", ["Jwt:Issuer"] = "sentinel", ["Jwt:Audience"] = "sentinel",
        }).Build();

        var action = () => OperationalConfiguration.Validate(config);

        action.Should().NotThrow();
    }

    [Theory]
    [InlineData("/health/uptime", true)]
    [InlineData("/health/live", true)]
    [InlineData("/health/uptime-extended", false)]
    [InlineData("/api/farmer", false)]
    public void IsProbe_RecognisesTheUptimeEndpoint(string path, bool expected) =>
        OperationalConfiguration.IsProbe(path).Should().Be(expected);

    [Fact]
    public void ExcludeTrace_CoversTheUptimeEndpoint() =>
        OperationalConfiguration.ExcludeTrace("/health/uptime").Should().BeTrue();

    [Fact]
    public void ConfigurationException_NamesKeysOnly_ForBothFailureShapes()
    {
        new OperationalConfigurationException(["Redis:ConnectionString", "Jwt:Key"])
            .Keys.Should().Equal("Redis:ConnectionString", "Jwt:Key");

        var malformed = new OperationalConfigurationException("Vault:Path", "must not be empty");
        malformed.Keys.Should().Equal("Vault:Path");
        malformed.Message.Should().Contain("Vault:Path").And.Contain("must not be empty");
    }
}
