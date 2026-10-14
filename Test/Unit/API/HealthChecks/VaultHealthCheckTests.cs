using System.Net;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
using Moq.Protected;
using NomaOS.Onboarding.API.HealthChecks;

namespace NomaOS.Test.Unit.API.HealthChecks;

public class VaultHealthCheckTests
{
    private static VaultHealthCheck CreateSut(
        HttpStatusCode vaultStatus,
        bool isDevelopment,
        out Mock<HttpMessageHandler> handlerMock)
    {
        handlerMock = new Mock<HttpMessageHandler>(MockBehavior.Strict);
        handlerMock
            .Protected()
            .Setup<Task<HttpResponseMessage>>(
                "SendAsync",
                ItExpr.IsAny<HttpRequestMessage>(),
                ItExpr.IsAny<CancellationToken>())
            .ReturnsAsync(new HttpResponseMessage(vaultStatus)
            {
                Content = new StringContent("{}"),
            });

        var httpClient = new HttpClient(handlerMock.Object);
        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(f => f.CreateClient(nameof(VaultHealthCheck))).Returns(httpClient);

        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.EnvironmentName)
            .Returns(isDevelopment ? Environments.Development : Environments.Production);

        return new VaultHealthCheck(factory.Object, env.Object, NullLogger<VaultHealthCheck>.Instance);
    }

    private static HealthCheckContext Ctx(IHealthCheck c) => new()
    {
        Registration = new HealthCheckRegistration("vault", c, HealthStatus.Unhealthy, new[] { "ready" }),
    };

    [Fact]
    public async Task CheckHealthAsync_ReturnsHealthy_InDevelopment_WhenVaultNotConfigured()
    {
        var previous = Environment.GetEnvironmentVariable("VAULT_ADDR");
        try
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", null);

            var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
            var factory = new Mock<IHttpClientFactory>();
            var env = new Mock<IHostEnvironment>();
            env.SetupGet(e => e.EnvironmentName).Returns(Environments.Development);

            var sut = new VaultHealthCheck(factory.Object, env.Object, NullLogger<VaultHealthCheck>.Instance);
            var result = await sut.CheckHealthAsync(Ctx(sut));

            result.Status.Should().Be(HealthStatus.Healthy);
            result.Description.Should().Contain("development");
        }
        finally
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", previous);
        }
    }

    [Fact]
    public async Task CheckHealthAsync_ReturnsUnhealthy_InProduction_WhenVaultNotConfigured()
    {
        var previous = Environment.GetEnvironmentVariable("VAULT_ADDR");
        try
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", null);

            var factory = new Mock<IHttpClientFactory>();
            var env = new Mock<IHostEnvironment>();
            env.SetupGet(e => e.EnvironmentName).Returns(Environments.Production);

            var sut = new VaultHealthCheck(factory.Object, env.Object, NullLogger<VaultHealthCheck>.Instance);
            var result = await sut.CheckHealthAsync(Ctx(sut));

            result.Status.Should().Be(HealthStatus.Unhealthy);
            result.Description.Should().Contain("VAULT_ADDR");
        }
        finally
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", previous);
        }
    }

    [Theory]
    [InlineData(HttpStatusCode.OK, HealthStatus.Healthy)]                 // 200 active
    [InlineData((HttpStatusCode)429, HealthStatus.Healthy)]               // standby
    [InlineData((HttpStatusCode)472, HealthStatus.Unhealthy)]              // sealed
    [InlineData(HttpStatusCode.ServiceUnavailable, HealthStatus.Unhealthy)] // 503
    public async Task CheckHealthAsync_MapsVaultHttpStatus(HttpStatusCode vaultCode, HealthStatus expected)
    {
        var previous = Environment.GetEnvironmentVariable("VAULT_ADDR");
        try
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", "http://vault.test:8200");
            var sut = CreateSut(vaultCode, isDevelopment: false, out _);

            var result = await sut.CheckHealthAsync(Ctx(sut));

            result.Status.Should().Be(expected);
            result.Data.Should().ContainKey("http_status");
        }
        finally
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", previous);
        }
    }

    [Fact]
    public async Task CheckHealthAsync_ReturnsUnhealthy_WhenHttpClientThrows()
    {
        var previous = Environment.GetEnvironmentVariable("VAULT_ADDR");
        try
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", "http://vault.test:8200");

            var handler = new Mock<HttpMessageHandler>(MockBehavior.Strict);
            handler.Protected()
                .Setup<Task<HttpResponseMessage>>(
                    "SendAsync",
                    ItExpr.IsAny<HttpRequestMessage>(),
                    ItExpr.IsAny<CancellationToken>())
                .ThrowsAsync(new HttpRequestException("connection refused"));

            var factory = new Mock<IHttpClientFactory>();
            factory.Setup(f => f.CreateClient(nameof(VaultHealthCheck)))
                .Returns(new HttpClient(handler.Object));

            var env = new Mock<IHostEnvironment>();
            env.SetupGet(e => e.EnvironmentName).Returns(Environments.Production);

            var sut = new VaultHealthCheck(factory.Object, env.Object, NullLogger<VaultHealthCheck>.Instance);
            var result = await sut.CheckHealthAsync(Ctx(sut));

            result.Status.Should().Be(HealthStatus.Unhealthy);
            result.Exception.Should().NotBeNull();
        }
        finally
        {
            Environment.SetEnvironmentVariable("VAULT_ADDR", previous);
        }
    }
}
