using Microsoft.Extensions.Configuration;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// The build identity is what every log line, span and health payload carries, and it is resolved
/// once at startup from configuration with a fallback per field. A wrong precedence does not fail
/// anything loudly: it quietly labels production telemetry with a developer's hostname or "unknown",
/// which is why each field is asserted both configured and defaulted.
/// </summary>
public sealed class BuildIdentityTests
{
    private static IConfiguration Config(params (string Key, string? Value)[] pairs) =>
        new ConfigurationBuilder().AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value)).Build();

    [Fact]
    public void From_UsesEveryConfiguredValue_AndIgnoresTheHostEnvironmentName()
    {
        var identity = BuildIdentity.From(Config(
            ("OTEL_SERVICE_NAME", "onboarding-api"),
            ("OTEL_SERVICE_NAMESPACE", "agrovesto.onboarding"),
            ("SERVICE_VERSION", "2.3.4"),
            ("GIT_SHA", "abc123def456"),
            ("DEPLOYMENT_ENVIRONMENT", "staging"),
            ("OTEL_SERVICE_INSTANCE_ID", "task-1"),
            ("DEPLOYMENT_SLOT", "blue")), "production");

        identity.Name.Should().Be("onboarding-api");
        identity.Namespace.Should().Be("agrovesto.onboarding");
        identity.Version.Should().Be("2.3.4");
        identity.Commit.Should().Be("abc123def456");
        // A declared deployment environment outranks the host's own name: a slot promoted by the
        // pipeline is labelled by where it runs, not by what ASP.NET thinks the host is.
        identity.Environment.Should().Be("staging");
        identity.Instance.Should().Be("task-1");
        identity.Slot.Should().Be("blue");
    }

    [Fact]
    public void From_FallsBackToDefaults_WhenNothingIsConfigured()
    {
        var identity = BuildIdentity.From(Config(), "staging");

        identity.Name.Should().Be("onboarding-api");
        identity.Namespace.Should().Be("agrovesto.onboarding");
        identity.Commit.Should().Be("unknown");
        identity.Environment.Should().Be("staging");
        identity.Instance.Should().Be(Environment.MachineName);
        identity.Slot.Should().Be("standalone");
        identity.Version.Should().NotBeNullOrWhiteSpace("the assembly carries an informational version");
    }

    [Theory]
    [InlineData("2.3.4", "9.9.9", "2.3.4")]
    [InlineData(null, "9.9.9", "9.9.9")]
    public void From_PrefersServiceVersion_ThenTheOtelAlias(
        string? serviceVersion, string? otelVersion, string expected) =>
        BuildIdentity.From(
                Config(("SERVICE_VERSION", serviceVersion), ("OTEL_SERVICE_VERSION", otelVersion)), "staging")
            .Version.Should().Be(expected);

    [Theory]
    [InlineData("aaaa1111", "bbbb2222", "aaaa1111")]
    [InlineData(null, "bbbb2222", "bbbb2222")]
    [InlineData(null, null, "unknown")]
    public void From_PrefersGitSha_ThenCommitSha_ThenUnknown(
        string? gitSha, string? commitSha, string expected) =>
        BuildIdentity.From(Config(("GIT_SHA", gitSha), ("COMMIT_SHA", commitSha)), "staging")
            .Commit.Should().Be(expected);

    [Theory]
    [InlineData("OTEL_SERVICE_NAME", "custom-name")]
    [InlineData("OTEL_SERVICE_NAMESPACE", "custom.namespace")]
    [InlineData("DEPLOYMENT_SLOT", "green")]
    [InlineData("OTEL_SERVICE_INSTANCE_ID", "task-9")]
    [InlineData("DEPLOYMENT_ENVIRONMENT", "production")]
    public void From_ReadsEachKeyOnItsOwn(string key, string value)
    {
        var identity = BuildIdentity.From(Config((key, value)), "staging");

        var resolved = key switch
        {
            "OTEL_SERVICE_NAME" => identity.Name,
            "OTEL_SERVICE_NAMESPACE" => identity.Namespace,
            "DEPLOYMENT_SLOT" => identity.Slot,
            "OTEL_SERVICE_INSTANCE_ID" => identity.Instance,
            _ => identity.Environment,
        };
        resolved.Should().Be(value, $"{key} is the only key set, so it alone decides that field");
    }

    [Fact]
    public void From_LeavesTheOtherFieldsAtTheirDefaults_WhenOneKeyIsSet()
    {
        var identity = BuildIdentity.From(Config(("DEPLOYMENT_SLOT", "green")), "staging");

        identity.Slot.Should().Be("green");
        identity.Name.Should().Be("onboarding-api");
        identity.Namespace.Should().Be("agrovesto.onboarding");
        identity.Commit.Should().Be("unknown");
        identity.Environment.Should().Be("staging");
    }
}
