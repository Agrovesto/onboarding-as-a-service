using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.Extensions;

namespace NomaOS.Test.Integration;

/// <summary>
/// Who may read <c>/status</c> depends on the environment, and the probes must stay anonymous in all
/// of them or ECS restarts the container and the load balancer drains a healthy target. Both are
/// asserted from the mapped endpoint metadata, which is what the middleware acts on: the detailed
/// report carries connection strings, slot and build identity, so an environment check that quietly
/// stopped applying would expose it to whoever can reach the port.
/// </summary>
public sealed class HealthEndpointAccessIntegrationTests
{
    private static readonly string[] Probes =
    {
        "/health/live", "/health/ready", "/health/uptime", "/health", "/health/status",
    };

    // Microsoft.Extensions.Hosting.Environments.Development and its siblings are static readonly,
    // not const, so they cannot be an attribute argument. These carry the same values and can be
    // named in a theory.
    private const string Development = "Development";
    private const string Staging = "Staging";
    private const string Production = "Production";

    /// <summary>Maps the production endpoints into a host for one environment, without starting it.</summary>
    private static WebApplication Map(string environment)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions
        {
            EnvironmentName = environment,
        });
        builder.Services.AddHealthChecks()
            .AddCheck("self", () => HealthCheckResult.Healthy("ok"),
                tags: new[] { HealthCheckExtensions.Tags.Live });

        var app = builder.Build();
        app.MapNomaOsHealthEndpoints();
        return app;
    }

    // WebApplication keeps DataSources internal and exposes it only through IEndpointRouteBuilder,
    // so the cast is how a test reads back what it just mapped.
    private static RouteEndpoint Endpoint(WebApplication app, string pattern) =>
        ((IEndpointRouteBuilder)app).DataSources.SelectMany(source => source.Endpoints).OfType<RouteEndpoint>()
            .Single(endpoint => endpoint.RoutePattern.RawText == pattern);

    [Theory]
    [InlineData(Production)]
    [InlineData(Staging)]
    public void Status_IsPolicyProtectedAndRateLimited_OutsideDevelopment(string environment)
    {
        using var app = Map(environment);

        var status = Endpoint(app, "/status");
        status.Metadata.GetMetadata<IAuthorizeData>()?.Policy.Should().Be("OperationsRead");
        status.Metadata.GetMetadata<EnableRateLimitingAttribute>()?.PolicyName.Should().Be("operations");
        status.Metadata.GetMetadata<IAllowAnonymous>().Should()
            .BeNull("the detailed report is not an anonymous endpoint outside development");
    }

    [Fact]
    public void Status_IsAnonymous_InDevelopment()
    {
        using var app = Map(Development);

        var status = Endpoint(app, "/status");
        status.Metadata.GetMetadata<IAllowAnonymous>().Should().NotBeNull();
        status.Metadata.GetMetadata<IAuthorizeData>().Should().BeNull();
    }

    [Theory]
    [InlineData(Development)]
    [InlineData(Staging)]
    [InlineData(Production)]
    public void Probes_StayAnonymous_InEveryEnvironment(string environment)
    {
        using var app = Map(environment);

        foreach (var pattern in Probes)
        {
            Endpoint(app, pattern).Metadata.GetMetadata<IAllowAnonymous>()
                .Should().NotBeNull($"{pattern} is polled by ECS and the load balancer, which send no token");
        }
    }

    [Fact]
    public void EveryDocumentedEndpoint_IsMapped()
    {
        using var app = Map(Production);

        var mapped = ((IEndpointRouteBuilder)app).DataSources.SelectMany(source => source.Endpoints)
            .OfType<RouteEndpoint>()
            .Select(endpoint => endpoint.RoutePattern.RawText)
            .Where(pattern => pattern is not null)
            .ToList();

        mapped.Should().BeEquivalentTo(Probes.Concat(new[] { "/status" }));
    }
}
