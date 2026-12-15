using System.Diagnostics;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Onboarding.API.HealthChecks;

/// <summary>
/// Readiness check for HashiCorp Vault, driven by the <see cref="VaultSettings"/> resolved at startup
/// from <c>appsettings</c> plus the protected environment — never by reading environment variables here,
/// so the check and the configuration provider cannot disagree about what Vault is in use.
///
/// Behaviour:
/// <list type="bullet">
///   <item>Vault not in use + Development → Healthy with a note (optional locally).</item>
///   <item>Vault not in use + hosted → Unhealthy. Startup already refuses this combination; the check
///     restates it so a misconfigured process cannot report itself ready.</item>
///   <item>Vault in use → GET {Address}/v1/sys/health. 200 active, 429 unsealed standby and 473 perf
///     standby all prove reachability; 472 sealed/DR-secondary and 501/503 uninitialised are Unhealthy.</item>
/// </list>
///
/// Scope limit: <c>sys/health</c> proves the server is reachable and unsealed. It does NOT prove this
/// AppRole is authorised to read the configured KV location. That is a separate integration check, and a
/// passing result here must not be read as evidence of KV authorization.
///
/// Diagnostic data carries configuration key locations only (mount and secret path are declared in
/// appsettings and are not credentials); no address, role id or secret id value is attached, and the
/// response writers never serialise <c>Data</c> in any case.
/// </summary>
public sealed class VaultHealthCheck : IHealthCheck
{
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly VaultSettings _vault;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<VaultHealthCheck> _logger;

    public VaultHealthCheck(
        IHttpClientFactory httpClientFactory,
        VaultSettings vault,
        IHostEnvironment environment,
        ILogger<VaultHealthCheck> logger)
    {
        _httpClientFactory = httpClientFactory;
        _vault = vault;
        _environment = environment;
        _logger = logger;
    }

    public async Task<HealthCheckResult> CheckHealthAsync(
        HealthCheckContext context,
        CancellationToken cancellationToken = default)
    {
        if (!_vault.Connect || string.IsNullOrWhiteSpace(_vault.Address))
        {
            // In Development Vault is optional; elsewhere an unconfigured Vault is never ready.
            if (_environment.IsDevelopment())
            {
                return HealthCheckResult.Healthy(
                    "Vault not configured (development)",
                    data: new Dictionary<string, object> { ["configured"] = false, ["required"] = false });
            }

            return HealthCheckResult.Unhealthy(
                "Vault is not configured",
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
                $"{_vault.Address.TrimEnd('/')}/v1/sys/health?standbyok=true&perfstandbyok=true",
                cancellationToken);
            sw.Stop();

            var code = (int)response.StatusCode;
            var data = Location();
            data["http_status"] = code;
            data["duration_ms"] = sw.Elapsed.TotalMilliseconds;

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
            var data = Location();
            data["duration_ms"] = sw.Elapsed.TotalMilliseconds;
            return HealthCheckResult.Unhealthy("Vault is unreachable", exception: ex, data: data);
        }
    }

    private Dictionary<string, object> Location() => new()
    {
        ["configured"] = true,
        ["mount"] = _vault.Mount ?? string.Empty,
        ["path"] = _vault.SecretPath ?? string.Empty,
    };
}
