using System.Diagnostics;
using System.Diagnostics.Metrics;
using Microsoft.AspNetCore.Builder;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.API.Observability;
using OpenTelemetry.Context.Propagation;
using OpenTelemetry.Metrics;
using OpenTelemetry.Trace;

namespace NomaOS.Test.Unit.API.Observability;

/// <summary>
/// The telemetry wiring is the part of the host that decides what leaves the process, so it is tested
/// against a real builder rather than a mock: the propagator it installs, the trace id format it
/// forces, which endpoints it accepts, and that a span produced through the built provider is
/// redacted on its way out.
/// </summary>
[Collection("Environment")]
public sealed class OpenTelemetryExtensionsTests
{
    private static WebApplicationBuilder Builder(params (string Key, string? Value)[] configuration)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = Environments.Development,
        });
        builder.Configuration.AddInMemoryCollection(configuration.ToDictionary(p => p.Key, p => p.Value));
        return builder;
    }

    private static IConfiguration Config(params (string Key, string? Value)[] pairs) =>
        new ConfigurationBuilder().AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value)).Build();

    [Fact]
    public void DisabledSdk_StillRegistersTheInstrumentationSingletons_AndBuildsNoProvider()
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "true"));
        var builder = Builder();

        builder.AddOpenTelemetryObservability().Should().BeSameAs(builder);

        using var app = builder.Build();
        // The source, the meter and the application metrics stay resolvable: business code records
        // against them whether or not an SDK is listening, so disabling export cannot break a caller.
        app.Services.GetRequiredService<ActivitySource>().Should().BeSameAs(OpenTelemetryExtensions.ActivitySource);
        app.Services.GetRequiredService<Meter>().Should().BeSameAs(OpenTelemetryExtensions.Meter);
        app.Services.GetRequiredService<AppMetrics>().Should().NotBeNull();
        app.Services.GetService<TracerProvider>().Should().BeNull();
        app.Services.GetService<MeterProvider>().Should().BeNull();
    }

    [Fact]
    public void EnabledSdk_ForcesW3CTraceIds_AndBuildsBothProviders()
    {
        using var _ = new EnvironmentOverride(
            ("OTEL_SDK_DISABLED", "false"),
            ("GIT_SHA", "0123456789abcdef0123456789abcdef01234567"),
            ("DEPLOYMENT_ENVIRONMENT", "staging"),
            ("DEPLOYMENT_SLOT", "blue"));
        var builder = Builder();

        builder.AddOpenTelemetryObservability();

        Activity.DefaultIdFormat.Should().Be(ActivityIdFormat.W3C);
        Activity.ForceDefaultIdFormat.Should().BeTrue();

        using var app = builder.Build();
        app.Services.GetRequiredService<TracerProvider>().Should().NotBeNull();
        app.Services.GetRequiredService<MeterProvider>().Should().NotBeNull();
    }

    [Fact]
    public void BuiltProvider_RedactsSensitiveTags_OnASpanItActuallyProduces()
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"));
        var builder = Builder();
        builder.AddOpenTelemetryObservability();
        using var app = builder.Build();
        app.Services.GetRequiredService<TracerProvider>().Should().NotBeNull();

        using var activity = OpenTelemetryExtensions.ActivitySource.StartActivity("partner.call", ActivityKind.Client);
        activity.Should().NotBeNull("the built provider listens to the registered activity source");
        activity!.SetTag("url.full", "https://partner.example/api/v1?token=00000");
        activity.SetTag("http.request.header.authorization", "Bearer 00000");
        activity.SetTag("http.request.method", "POST");
        activity.Stop();

        activity.GetTagItem("url.full").Should().BeNull();
        activity.GetTagItem("http.request.header.authorization").Should().BeNull();
        activity.GetTagItem("http.request.method").Should().Be("POST");
        activity.DisplayName.Should().Be("dependency.request");
    }

    [Fact]
    public void SafeSpanProcessor_RedactsResponseHeadersAndPreservesErrorOnNonClientActivity()
    {
        using var activity = new Activity("internal.operation").Start();
        activity.SetTag("http.response.header.set-cookie", "session=secret");
        activity.SetTag("db.statement", "select * from users");
        activity.SetStatus(ActivityStatusCode.Error, "dependency failed");

        new SafeSpanProcessor().OnEnd(activity);

        activity.GetTagItem("http.response.header.set-cookie").Should().BeNull();
        activity.GetTagItem("db.statement").Should().BeNull();
        activity.DisplayName.Should().Be("internal.operation", "only client spans are renamed");
        activity.Status.Should().Be(ActivityStatusCode.Error);
    }

    [Theory]
    [InlineData("tracecontext,baggage")]
    [InlineData("tracecontext")]
    [InlineData("none")]
    public void SupportedPropagators_AreAccepted(string value)
    {
        // The SDK has to be enabled for this to mean anything: a disabled SDK returns before the
        // propagator is read, and would accept any value at all.
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"), ("OTEL_PROPAGATORS", value));
        var builder = Builder(("OTEL_PROPAGATORS", value));

        var act = () => builder.AddOpenTelemetryObservability();

        act.Should().NotThrow();
        Propagators.DefaultTextMapPropagator.Should().NotBeNull();
    }

    [Fact]
    public void PropagatorsNone_InstallsAnEmptyPropagator_SoNoInboundContextIsTrusted()
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"), ("OTEL_PROPAGATORS", "none"));
        var builder = Builder(("OTEL_PROPAGATORS", "none"));

        builder.AddOpenTelemetryObservability();

        var installed = Propagators.DefaultTextMapPropagator;
        installed.Should().BeOfType<CompositeTextMapPropagator>();
        installed.Fields.Should().BeEmpty();
    }

    [Theory]
    [InlineData("tracecontext")]
    [InlineData("tracecontext,baggage")]
    public void PropagatorsTraceContext_InstallsOnlyTraceContext_EvenWhenBaggageIsNamed(string value)
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"), ("OTEL_PROPAGATORS", value));
        var builder = Builder(("OTEL_PROPAGATORS", value));

        builder.AddOpenTelemetryObservability();

        var installed = Propagators.DefaultTextMapPropagator;
        installed.Should().BeOfType<TraceContextPropagator>();
        installed.Fields.Should().BeEquivalentTo(new[] { "traceparent", "tracestate" });
    }

    [Theory]
    [InlineData("b3")]
    [InlineData("tracecontext,b3")]
    [InlineData("TraceContext")]
    [InlineData("")]
    [InlineData("none,tracecontext")]
    public void UnsupportedPropagators_AreRefusedBeforeAnyProviderIsBuilt(string value)
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"), ("OTEL_PROPAGATORS", value));
        var builder = Builder(("OTEL_PROPAGATORS", value));

        var act = () => builder.AddOpenTelemetryObservability();

        act.Should().Throw<InvalidOperationException>().WithMessage("Unsupported OTEL_PROPAGATORS");
    }

    [Fact]
    public void OtelConfiguration_IsCopiedToTheEnvironment_ButScopedKeysAreNot()
    {
        using var _ = new EnvironmentOverride(
            ("OTEL_SDK_DISABLED", "true"),
            ("OTEL_SERVICE_NAME", null),
            ("OTEL_SCOPED:NESTED", null));
        var builder = Builder(
            ("OTEL_SDK_DISABLED", "true"),
            ("OTEL_SERVICE_NAME", "onboarding-api"),
            ("OTEL_SCOPED:NESTED", "must-not-be-copied"));

        builder.AddOpenTelemetryObservability();

        Environment.GetEnvironmentVariable("OTEL_SERVICE_NAME").Should().Be("onboarding-api");
        // A key with a section separator is configuration shape, not an OTEL_ variable the SDK reads;
        // exporting it would put a nonsense name into the process environment.
        Environment.GetEnvironmentVariable("OTEL_SCOPED:NESTED").Should().BeNull();
    }

    [Fact]
    public void Wiring_AddsOtlpExporters_WhenASignalEndpointIsConfigured()
    {
        using var _ = new EnvironmentOverride(("OTEL_SDK_DISABLED", "false"));
        var builder = Builder(
            ("OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "http://127.0.0.1:4317"),
            ("OTEL_EXPORTER_OTLP_METRICS_ENDPOINT", "http://127.0.0.1:4317"),
            ("OTEL_EXPORTER_OTLP_PROTOCOL", "grpc"),
            ("OTEL_EXPORTER_OTLP_TIMEOUT", "1000"));

        builder.AddOpenTelemetryObservability();

        using var app = builder.Build();
        app.Services.GetRequiredService<TracerProvider>().Should().NotBeNull();
        app.Services.GetRequiredService<MeterProvider>().Should().NotBeNull();
    }

    [Fact]
    public void NoneExporters_AreAccepted_WhenSignalEndpointsAreConfigured()
    {
        using var _ = new EnvironmentOverride(
            ("OTEL_SDK_DISABLED", "false"),
            ("OTEL_TRACES_EXPORTER", "none"),
            ("OTEL_METRICS_EXPORTER", "none"));
        var builder = Builder(
            ("OTEL_TRACES_EXPORTER", "none"),
            ("OTEL_METRICS_EXPORTER", "none"),
            ("OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "http://collector:4317"),
            ("OTEL_EXPORTER_OTLP_METRICS_ENDPOINT", "http://collector:4317"));

        builder.AddOpenTelemetryObservability();

        using var app = builder.Build();
        app.Services.GetRequiredService<TracerProvider>().Should().NotBeNull();
        app.Services.GetRequiredService<MeterProvider>().Should().NotBeNull();
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void HasEndpoint_IsFalse_WhenNothingIsConfigured(string? endpoint)
    {
        var config = Config(("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint));

        OpenTelemetryExtensions.HasEndpoint(config, "TRACES").Should().BeFalse();
    }

    [Theory]
    [InlineData("http://collector:4317")]
    [InlineData("https://collector:4318/v1/traces")]
    public void HasEndpoint_IsTrue_ForAPlainHttpCollector(string endpoint) =>
        OpenTelemetryExtensions.HasEndpoint(Config(("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint)), "TRACES")
            .Should().BeTrue();

    [Theory]
    [InlineData("ftp://collector:4317")]
    [InlineData("collector:4317")]
    [InlineData("/relative/v1/traces")]
    [InlineData("http://readonly@collector:4317")]
    public void HasEndpoint_RefusesAnEndpointThatIsNotPlainHttp(string endpoint)
    {
        var config = Config(("OTEL_EXPORTER_OTLP_ENDPOINT", endpoint));

        var act = () => OpenTelemetryExtensions.HasEndpoint(config, "TRACES");

        // A credential in the endpoint, or a scheme the collector cannot serve, is a configuration
        // mistake worth stopping at startup rather than a silent exporter that never connects.
        act.Should().Throw<InvalidOperationException>().WithMessage("Invalid OTLP endpoint configuration");
    }

    [Fact]
    public void HasEndpoint_PrefersTheSignalEndpoint_OverTheGenericOne()
    {
        var config = Config(
            ("OTEL_EXPORTER_OTLP_TRACES_ENDPOINT", "http://traces:4317"),
            ("OTEL_EXPORTER_OTLP_ENDPOINT", "ftp://not-a-collector"));

        OpenTelemetryExtensions.HasEndpoint(config, "TRACES").Should().BeTrue();

        var act = () => OpenTelemetryExtensions.HasEndpoint(config, "METRICS");
        act.Should().Throw<InvalidOperationException>("metrics has no signal endpoint, so the generic one applies");
    }
}
