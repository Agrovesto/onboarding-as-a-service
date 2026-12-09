using System.Diagnostics;
using NomaOS.Onboarding.API.Extensions;

namespace NomaOS.Test.Unit.API.Observability;

/// <summary>
/// The span processor is the last thing between a span and the exporter, so its redaction list is a
/// security control rather than a formatting preference: one missed tag name and a query string,
/// an authorization header or a SQL statement leaves the process. Each name on the list is therefore
/// asserted on its own, and so is each name that must survive.
/// </summary>
[Collection("Environment")]
public sealed class SafeSpanProcessorTests
{
    private static readonly SafeSpanProcessor Processor = new();
    private static readonly ActivitySource Source = new("NomaOS.Test.SafeSpanProcessor");

    static SafeSpanProcessorTests() => StartListening();

    /// <summary>
    /// <see cref="Activity.Kind"/> has no setter: the kind is fixed when the span is created, so a
    /// client span can only come from a source that something listens to and samples. The listener is
    /// scoped to this source, which keeps it away from the application's own telemetry under test.
    /// </summary>
    /// <remarks>ActivitySource holds the listener for the life of the process, which is what a static
    /// test fixture wants: nothing here needs to unregister it again.</remarks>
    private static void StartListening()
    {
        ActivitySource.AddActivityListener(new ActivityListener
        {
            ShouldListenTo = source => ReferenceEquals(source, Source),
            Sample = (ref ActivityCreationOptions<ActivityContext> _) => ActivitySamplingResult.AllData,
            SampleUsingParentId = (ref ActivityCreationOptions<string> _) => ActivitySamplingResult.AllData,
        });
    }

    private static Activity Span(ActivityKind kind, Action<Activity>? configure = null)
    {
        var activity = Source.StartActivity("test.span", kind);
        activity.Should().NotBeNull("the listener above samples every span this source offers");
        configure?.Invoke(activity!);
        return activity!;
    }

    private static Activity SpanWith(string tag, object? value, ActivityKind kind = ActivityKind.Server) =>
        Span(kind, activity => activity.SetTag(tag, value));

    [Theory]
    [InlineData("url.full")]
    [InlineData("url.query")]
    [InlineData("url.path")]
    [InlineData("http.url")]
    [InlineData("http.target")]
    [InlineData("db.statement")]
    [InlineData("db.query.text")]
    [InlineData("db.redis.flags")]
    public void OnEnd_RedactsEveryNameOnTheSensitiveList(string tag)
    {
        using var activity = SpanWith(tag, "value-that-must-not-be-exported");

        Processor.OnEnd(activity);

        activity.GetTagItem(tag).Should().BeNull();
    }

    [Theory]
    [InlineData("http.request.header.authorization")]
    [InlineData("http.request.header.cookie")]
    [InlineData("http.request.header.x_api_key")]
    [InlineData("http.response.header.set_cookie")]
    public void OnEnd_RedactsBothHeaderPrefixes_WhateverTheHeaderIsCalled(string tag)
    {
        using var activity = SpanWith(tag, "Bearer 00000");

        Processor.OnEnd(activity);

        activity.GetTagItem(tag).Should().BeNull();
    }

    [Theory]
    [InlineData("http.request.method")]
    [InlineData("http.response.status_code")]
    [InlineData("http.route")]
    [InlineData("url.scheme")]
    [InlineData("server.address")]
    [InlineData("db.system")]
    [InlineData("db.operation")]
    [InlineData("http.request.header")]
    public void OnEnd_KeepsTagsThatAreNotOnTheList(string tag)
    {
        using var activity = SpanWith(tag, "kept");

        Processor.OnEnd(activity);

        activity.GetTagItem(tag).Should().Be("kept");
    }

    [Fact]
    public void OnEnd_RedactsOnlyTheSensitiveTags_OfAMixedSpan()
    {
        using var activity = Span(ActivityKind.Client, span =>
        {
            span.SetTag("url.full", "https://partner.example/api/v1?token=00000");
            span.SetTag("db.statement", "SELECT * FROM farmers WHERE phone = '0803'");
            span.SetTag("http.request.header.authorization", "Bearer 00000");
            span.SetTag("http.request.method", "POST");
            span.SetTag("http.response.status_code", 200);
            span.SetTag("server.address", "partner.example");
        });

        Processor.OnEnd(activity);

        activity.GetTagItem("url.full").Should().BeNull();
        activity.GetTagItem("db.statement").Should().BeNull();
        activity.GetTagItem("http.request.header.authorization").Should().BeNull();
        activity.GetTagItem("http.request.method").Should().Be("POST");
        activity.GetTagItem("http.response.status_code").Should().Be(200);
        activity.GetTagItem("server.address").Should().Be("partner.example");
    }

    [Fact]
    public void OnEnd_LeavesASpanWithoutTagsAlone()
    {
        using var activity = Span(ActivityKind.Internal);

        Processor.OnEnd(activity);

        activity.TagObjects.Should().BeEmpty();
        activity.DisplayName.Should().Be("test.span");
    }

    [Theory]
    [InlineData(ActivityKind.Client, "dependency.request")]
    [InlineData(ActivityKind.Server, "test.span")]
    [InlineData(ActivityKind.Internal, "test.span")]
    [InlineData(ActivityKind.Producer, "test.span")]
    [InlineData(ActivityKind.Consumer, "test.span")]
    public void OnEnd_RenamesOutboundCalls_AndLeavesEverythingElseRecognisable(ActivityKind kind, string expected)
    {
        using var activity = SpanWith("http.request.method", "GET", kind);

        Processor.OnEnd(activity);

        // A client span names the dependency call rather than the URL it was about to carry, so the
        // trace still groups outbound work after the URL has been removed.
        activity.DisplayName.Should().Be(expected);
    }

    [Fact]
    public void OnEnd_KeepsAnErrorStatus()
    {
        using var activity = SpanWith("http.request.method", "GET");
        activity.SetStatus(ActivityStatusCode.Error, "dependency failed");

        Processor.OnEnd(activity);

        activity.Status.Should().Be(ActivityStatusCode.Error);
    }

    [Theory]
    [InlineData(ActivityStatusCode.Unset)]
    [InlineData(ActivityStatusCode.Ok)]
    public void OnEnd_DoesNotInventAStatusForASpanThatHasNone(ActivityStatusCode status)
    {
        using var activity = SpanWith("http.request.method", "GET");
        activity.SetStatus(status);

        Processor.OnEnd(activity);

        activity.Status.Should().Be(status);
    }
}
