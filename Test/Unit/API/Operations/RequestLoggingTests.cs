using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;
using Microsoft.AspNetCore.Routing.Patterns;
using Microsoft.Extensions.Configuration;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.Operations;
using Serilog;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// Request-logging contract. The important invariant is privacy: the raw request path never reaches the
/// event stream, only the matched route template does. Serilog's middleware captures the raw path as
/// <c>RequestPath</c>, which is deliberately absent from the formatter allowlist.
/// </summary>
public sealed class RequestLoggingTests
{
    private sealed class RecordingDiagnosticContext : IDiagnosticContext
    {
        public Dictionary<string, object?> Properties { get; } = new();

        public Exception? Exception { get; private set; }

        // IDiagnosticContext declares Set and SetException; there is no SetProperty. The exception is
        // recorded apart from Properties so the property-count assertions stay about properties.
        public void Set(string propertyName, object value, bool destructureObjects = false) =>
            Properties[propertyName] = value;

        public void SetException(Exception exception) => Exception = exception;
    }

    private static HttpContext ContextWithEndpoint(string? rawPattern)
    {
        var context = new DefaultHttpContext();
        if (rawPattern is not null)
        {
            context.SetEndpoint(new RouteEndpoint(
                _ => Task.CompletedTask,
                RoutePatternFactory.Parse(rawPattern),
                order: 0,
                new EndpointMetadataCollection(),
                displayName: "test-endpoint"));
        }
        return context;
    }

    private static HttpContext ContextFor(string path)
    {
        var context = new DefaultHttpContext();
        context.Request.Path = path;
        return context;
    }

    // ── Template contract ───────────────────────────────────────────────────────────────

    [Fact]
    public void MessageTemplate_IsOperationalSoTheFormatterRetainsIt() =>
        RequestLoggingExtensions.MessageTemplate.Should().StartWith("Operational:");

    [Fact]
    public void MessageTemplate_NeverReferencesTheRawRequestPath()
    {
        RequestLoggingExtensions.MessageTemplate.Should().NotContain("{RequestPath}");
        RequestLoggingExtensions.MessageTemplate.Should().Contain("{RequestRoute}");
        RequestLoggingExtensions.MessageTemplate.Should().Contain("{RequestMethod}");
        RequestLoggingExtensions.MessageTemplate.Should().Contain("{StatusCode}");
        RequestLoggingExtensions.MessageTemplate.Should().Contain("{Elapsed");
    }

    // ── Route template resolution ───────────────────────────────────────────────────────

    [Theory]
    [InlineData("api/user/{id}", "/api/user/{id}")]
    [InlineData("/api/user/{id}", "/api/user/{id}")]
    [InlineData("api/farmer", "/api/farmer")]
    public void RouteTemplateOf_NormalisesToSingleLeadingSlash(string raw, string expected) =>
        RequestLoggingExtensions.RouteTemplateOf(ContextWithEndpoint(raw)).Should().Be(expected);

    [Fact]
    public void RouteTemplateOf_ReportsUnroutedWhenNoEndpointMatched() =>
        RequestLoggingExtensions.RouteTemplateOf(ContextWithEndpoint(null))
            .Should().Be(RequestLoggingExtensions.Unrouted);

    [Fact]
    public void RouteTemplateOf_ReportsUnroutedForNonRouteEndpoint()
    {
        var context = new DefaultHttpContext();
        context.SetEndpoint(new Endpoint(_ => Task.CompletedTask, new EndpointMetadataCollection(), "plain"));

        RequestLoggingExtensions.RouteTemplateOf(context)
            .Should().Be(RequestLoggingExtensions.Unrouted);
    }

    [Fact]
    public void Enrich_SetsRouteAndOperationOnly()
    {
        var diagnostic = new RecordingDiagnosticContext();

        RequestLoggingExtensions.Enrich(diagnostic, ContextWithEndpoint("api/user/{id}"));

        diagnostic.Properties.Should().HaveCount(2);
        diagnostic.Properties["RequestRoute"].Should().Be("/api/user/{id}");
        diagnostic.Properties["Operation"].Should().Be(RequestLoggingExtensions.OperationName);
        diagnostic.Properties.Should().NotContainKey("RequestPath");
    }

    // ── Which requests are logged ───────────────────────────────────────────────────────

    [Theory]
    [InlineData("/api/user/123", true)]
    [InlineData("/api/farmer/bulk-upload", true)]
    [InlineData("/health", false)]
    [InlineData("/health/live", false)]
    [InlineData("/health/ready", false)]
    [InlineData("/health/uptime", false)]
    [InlineData("/health/status", false)]
    [InlineData("/status", false)]
    [InlineData("/swagger/v1/swagger.json", false)]
    [InlineData("/hangfire", false)]
    public void ShouldLog_ExcludesProbesAndOperatorSurfaces(string path, bool expected) =>
        RequestLoggingExtensions.ShouldLog(ContextFor(path)).Should().Be(expected);

    // ── Formatter allowlist ─────────────────────────────────────────────────────────────

    private static async Task<JsonDocument> LogRequestEventAsync(
        Action<ILogger> emit, string? rawRequestPath = null)
    {
        var config = new ConfigurationBuilder().Build();
        var identity = BuildIdentity.From(config, "test");
        using var text = new StringWriter();
        using (var logger = OperationalLogging.Create(identity, config, text))
        {
            var scoped = rawRequestPath is null
                ? logger
                : logger.ForContext("RequestPath", rawRequestPath);
            emit(scoped);
        }

        var line = text.ToString();
        line.Should().NotBeNullOrWhiteSpace();
        return JsonDocument.Parse(line);
    }

    [Fact]
    public async Task Formatter_RetainsRequestTemplateAndAllowlistedProperties()
    {
        using var document = await LogRequestEventAsync(logger => logger.Information(
            RequestLoggingExtensions.MessageTemplate, "GET", "/api/user/{id}", 200, 12.3456));

        var root = document.RootElement;
        root.GetProperty("message").GetString().Should().StartWith("Operational: http request");

        var properties = root.GetProperty("properties");
        properties.GetProperty("RequestMethod").GetString().Should().Be("GET");
        properties.GetProperty("RequestRoute").GetString().Should().Be("/api/user/{id}");
        properties.GetProperty("StatusCode").GetInt32().Should().Be(200);
        properties.GetProperty("Elapsed").GetDouble().Should().BeApproximately(12.3456, 0.0001);
    }

    [Fact]
    public async Task Formatter_SuppressesRawRequestPathAndAnyIdentifierItCarries()
    {
        using var document = await LogRequestEventAsync(
            logger => logger.Information(
                RequestLoggingExtensions.MessageTemplate, "GET", "/api/user/{id}", 200, 1.0),
            rawRequestPath: "/api/user/SENTINEL-IDENTIFIER-98765");

        var root = document.RootElement;
        root.GetProperty("properties").TryGetProperty("RequestPath", out _).Should().BeFalse();
        root.GetRawText().Should().NotContain("SENTINEL-IDENTIFIER-98765");
    }

    [Fact]
    public async Task Formatter_StillSuppressesNonOperationalTemplates()
    {
        using var document = await LogRequestEventAsync(logger =>
            logger.Information("HTTP {RequestMethod} {RequestPath} responded {StatusCode}",
                "GET", "/api/user/SENTINEL-IDENTIFIER-98765", 200));

        var root = document.RootElement;
        root.GetProperty("message").GetString().Should().Be("Application event (payload suppressed)");
        root.GetRawText().Should().NotContain("SENTINEL-IDENTIFIER-98765");
    }
}
