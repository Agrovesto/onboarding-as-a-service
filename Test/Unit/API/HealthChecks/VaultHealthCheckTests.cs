using System.Net;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Moq.Protected;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Test.Unit.API.HealthChecks;

/// <summary>
/// The check is driven by the <see cref="VaultSettings"/> resolved at startup, so it cannot disagree with
/// the configuration provider about which Vault is in use. Credentials are never attached to the result.
/// </summary>
public class VaultHealthCheckTests
{
    private const string Address = "http://vault.test:8200";
    private const string RoleId = "SENTINEL_ROLE_ID";
    private const string SecretId = "SENTINEL_SECRET_ID";

    private static VaultSettings Connected(string address = Address) =>
        new(true, address, RoleId, SecretId, "kv", "onboarding/staging/appsetting", true, 60);

    private static VaultSettings NotConnected() =>
        new(false, null, null, null, null, null, true, 60);

    private static IHostEnvironment Env(string name)
    {
        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.EnvironmentName).Returns(name);
        return env.Object;
    }

    private static VaultHealthCheck Sut(
        VaultSettings vault,
        string environmentName,
        HttpMessageHandler? handler = null)
    {
        var factory = new Mock<IHttpClientFactory>();
        if (handler is not null)
            factory.Setup(f => f.CreateClient(nameof(VaultHealthCheck))).Returns(new HttpClient(handler));
        return new VaultHealthCheck(factory.Object, vault, Env(environmentName), NullLogger<VaultHealthCheck>.Instance);
    }

    private static HttpMessageHandler HandlerReturning(HttpStatusCode status)
    {
        var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage(status) { Content = new StringContent("{}") });
        return handler.Object;
    }

    private static HttpMessageHandler HandlerThrowing()
    {
        var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(new HttpRequestException("connection refused"));
        return handler.Object;
    }

    private static HttpMessageHandler HandlerThrowing(Exception exception)
    {
        var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ThrowsAsync(exception);
        return handler.Object;
    }

    private static HealthCheckContext Ctx(IHealthCheck check) => new()
    {
        Registration = new HealthCheckRegistration("vault", check, HealthStatus.Unhealthy, new[] { "ready" }),
    };

    // ── Vault not in use ────────────────────────────────────────────────────────────────

    [Fact]
    public async Task ReturnsHealthy_InDevelopment_WhenVaultIsNotConnected()
    {
        var sut = Sut(NotConnected(), Environments.Development);

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Healthy);
        result.Description.Should().Contain("development");
        result.Data["configured"].Should().Be(false);
        result.Data["required"].Should().Be(false);
    }

    [Fact]
    public async Task ReturnsUnhealthy_InProduction_WhenVaultIsNotConnected()
    {
        var sut = Sut(NotConnected(), Environments.Production);

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Description.Should().Contain("not configured");
        result.Data["configured"].Should().Be(false);
        result.Data["required"].Should().Be(true);
    }

    [Fact]
    public async Task ReturnsUnhealthy_InStaging_WhenVaultIsNotConnected()
    {
        var sut = Sut(NotConnected(), "Staging");

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Unhealthy);
    }

    [Fact]
    public async Task TreatsConnectedWithoutAddress_AsNotConfigured()
    {
        // Defensive: Resolve never produces this, but a blank address must not become a probe of "".
        var sut = Sut(Connected("   "), Environments.Production);

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Data["configured"].Should().Be(false);
    }

    // ── Reachability mapping ────────────────────────────────────────────────────────────

    [Theory]
    [InlineData(HttpStatusCode.OK, HealthStatus.Healthy)]                    // 200 active
    [InlineData((HttpStatusCode)429, HealthStatus.Healthy)]                  // unsealed standby
    [InlineData((HttpStatusCode)473, HealthStatus.Healthy)]                  // performance standby
    [InlineData((HttpStatusCode)472, HealthStatus.Unhealthy)]                // sealed / DR secondary
    [InlineData(HttpStatusCode.NotImplemented, HealthStatus.Unhealthy)]      // 501 not initialised
    [InlineData(HttpStatusCode.ServiceUnavailable, HealthStatus.Unhealthy)]  // 503 unavailable
    [InlineData(HttpStatusCode.InternalServerError, HealthStatus.Unhealthy)] // 500 unexpected
    public async Task MapsVaultHttpStatusToHealth(HttpStatusCode vaultCode, HealthStatus expected)
    {
        var sut = Sut(Connected(), Environments.Production, HandlerReturning(vaultCode));

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(expected);
        result.Data["http_status"].Should().Be((int)vaultCode);
        result.Data["configured"].Should().Be(true);
        result.Data.Should().ContainKey("duration_ms");
    }

    [Fact]
    public async Task ReturnsUnhealthy_WhenTheProbeThrows()
    {
        var sut = Sut(Connected(), Environments.Production, HandlerThrowing());

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Description.Should().Be("Vault is unreachable");
        result.Exception.Should().BeOfType<HttpRequestException>();
        result.Data.Should().ContainKey("duration_ms");
    }

    [Fact]
    public async Task Rethrows_WhenTheCallerCancels()
    {
        var sut = Sut(Connected(), Environments.Production, HandlerThrowing());
        using var cts = new CancellationTokenSource();
        await cts.CancelAsync();

        var act = async () => await sut.CheckHealthAsync(Ctx(sut), cts.Token);

        await act.Should().ThrowAsync<OperationCanceledException>();
    }

    [Fact]
    public async Task ProbesTheSysHealthEndpointOfTheResolvedAddress()
    {
        Uri? requested = null;
        var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
        handler.Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .Callback<HttpRequestMessage, CancellationToken>((message, _) => requested = message.RequestUri)
            .ReturnsAsync(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent("{}") });

        var sut = Sut(Connected("http://vault.test:8200/"), Environments.Production, handler.Object);
        await sut.CheckHealthAsync(Ctx(sut));

        requested.Should().NotBeNull();
        requested!.AbsolutePath.Should().Be("/v1/sys/health");
        requested.Query.Should().Contain("standbyok=true").And.Contain("perfstandbyok=true");
    }

    [Fact]
    public async Task ReportsUnhealthy_WhenTheProbeTimesOutWithoutTheCallerCancelling()
    {
        // The client's own timeout also surfaces as OperationCanceledException. Only a cancellation
        // the caller asked for may propagate: a probe that timed out is a result, not a shutdown.
        var sut = Sut(Connected(), Environments.Production,
            HandlerThrowing(new OperationCanceledException("probe timed out")));

        var result = await sut.CheckHealthAsync(Ctx(sut), CancellationToken.None);

        result.Status.Should().Be(HealthStatus.Unhealthy);
        result.Description.Should().Be("Vault is unreachable");
        result.Exception.Should().BeOfType<OperationCanceledException>();
        result.Data["configured"].Should().Be(true);
        result.Data.Should().ContainKey("duration_ms");
    }

    [Fact]
    public async Task ReportsAnEmptyMountAndPath_WhenNeitherIsConfigured()
    {
        var vault = new VaultSettings(true, Address, RoleId, SecretId, null, null, true, 60);
        var sut = Sut(vault, Environments.Production, HandlerReturning(HttpStatusCode.OK));

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Status.Should().Be(HealthStatus.Healthy);
        result.Data["mount"].Should().Be(string.Empty);
        result.Data["path"].Should().Be(string.Empty);
        result.Data.Values.Select(v => v?.ToString()).Should().NotContain(RoleId);
    }

    // ── Credential hygiene ──────────────────────────────────────────────────────────────

    [Fact]
    public async Task Result_ExposesLocationButNeverCredentials()
    {
        var sut = Sut(Connected(), Environments.Production, HandlerReturning(HttpStatusCode.OK));

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Data["mount"].Should().Be("kv");
        result.Data["path"].Should().Be("onboarding/staging/appsetting");
        result.Data.Should().NotContainKey("vault_addr");
        result.Data.Values.Select(v => v?.ToString()).Should().NotContain(RoleId);
        result.Data.Values.Select(v => v?.ToString()).Should().NotContain(SecretId);
    }

    [Fact]
    public async Task FailureResult_ExposesLocationButNeverCredentials()
    {
        var sut = Sut(Connected(), Environments.Production, HandlerThrowing());

        var result = await sut.CheckHealthAsync(Ctx(sut));

        result.Data["mount"].Should().Be("kv");
        result.Data.Values.Select(v => v?.ToString()).Should().NotContain(SecretId);
    }
}
