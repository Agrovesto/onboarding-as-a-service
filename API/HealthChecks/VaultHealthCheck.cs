using System.Diagnostics;
using Microsoft.Extensions.Diagnostics.HealthChecks;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Readiness check for HashiCorp Vault (optional dependency).
///
/// Behaviour:
///   • Dev / missing VAULT_ADDR → Healthy with note (Vault not required locally)
///   • Non-dev with VAULT_ADDR set → GET {VAULT_ADDR}/v1/sys/health
/// </summary>
public sealed class VaultHealthCheck : IHealthCheck
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<VaultHealthCheck> _logger;

    public VaultHealthCheck(
        IHttpClientFactory httpClientFactory,
        IHostEnvironment environment,
        ILogger<VaultHealthCheck> logger)
    {
        _httpClientFactory = httpClientFactory;
        _environment = environment;
        _logger = logger;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        var vaultAddr = Environment.GetEnvironmentVariable("VAULT_ADDR");
        if (string.IsNullOrWhiteSpace(vaultAddr))
        {
            // In Development Vault is optional; elsewhere missing config is degraded.
            if (_environment.IsDevelopment())
            {
                return HealthCheckResult.Healthy(
                    "Vault not configured (development)",
                    data: new Dictionary<string, object> { ["configured"] = false, ["required"] = false });
            }

            return HealthCheckResult.Unhealthy(
                "VAULT_ADDR is not set",
                data: new Dictionary<string, object> { ["configured"] = false, ["required"] = true });
        }

        var sw = Stopwatch.StartNew();
        try
        {
            var client = _httpClientFactory.CreateClient(nameof(VaultHealthCheck));
            client.Timeout = TimeSpan.FromSeconds(3);

            // Vault sys/health returns 200 (active), 429 (unsealed standby), 472/473 sealed/DR…
            // Any of those prove the process is reachable; sealed is degraded not dead.
            using var response = await client.GetAsync(
                $"{vaultAddr.TrimEnd('/')}/v1/sys/health?standbyok=true&perfstandbyok=true",
                cancellationToken);
            sw.Stop();

            var code = (int)response.StatusCode;
            var data = new Dictionary<string, object>
            {
                ["configured"] = true,
                ["vault_addr"] = vaultAddr,
                ["http_status"] = code,
                ["duration_ms"] = sw.Elapsed.TotalMilliseconds,
            };

            return code switch
            {
                200 or 429 or 473 => HealthCheckResult.Healthy($"Vault reachable (HTTP {code})", data),
                472 => HealthCheckResult.Unhealthy($"Vault sealed/DR secondary (HTTP {code})", data: data),
                501 or 503 => HealthCheckResult.Unhealthy($"Vault not initialized/unavailable (HTTP {code})", data: data),
                _ => HealthCheckResult.Unhealthy($"Vault unexpected status HTTP {code}", data: data),
            };
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested) { throw; }
        catch (Exception ex)
        {
            sw.Stop();
            _logger.LogWarning("Operational: Vault probe failed {ExceptionType}", ex.GetType().Name);
            return HealthCheckResult.Unhealthy(
                "Vault is unreachable",
                exception: ex,
                data: new Dictionary<string, object>
                {
                    ["configured"] = true,
                    ["vault_addr"] = vaultAddr,
                    ["duration_ms"] = sw.Elapsed.TotalMilliseconds,
                });
        }
    }
}
