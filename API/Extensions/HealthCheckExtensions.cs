using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.Infrastructure.DB;

namespace NomaOS.Onboarding.API.Extensions;

/// <summary>
/// Registers production health checks and maps:
///   GET /health/live   — liveness  (ECS / Docker; no dependencies)
///   GET /health/ready  — readiness (ALB; SQL + Redis + Vault)
///   GET /health/uptime — process uptime + build identity (no dependencies)
///   GET /health        — legacy summary
///   GET /status        — detailed identity + component report
/// </summary>
public static class HealthCheckExtensions
{
    public static class Tags
    {
        /// <summary>Process-only checks safe for liveness probes.</summary>
        public const string Live = "live";

        /// <summary>Critical dependencies that must pass before receiving traffic.</summary>
        public const string Ready = "ready";

        /// <summary>Process uptime only. Never a dependency check.</summary>
        public const string Uptime = "uptime";

        /// <summary>Informational / external dependency checks (shown on /status only).</summary>
        public const string Status = "status";

        // Back-compat tags used by older checks
        public const string Critical = "critical";
        public const string Database = "database";
        public const string External = "external";
    }

    public static IServiceCollection AddNomaOsHealthChecks(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var sqlConnection = configuration.GetConnectionString("DefaultConnection");

        services.AddSingleton<SelfLivenessHealthCheck>();
        services.AddSingleton<UptimeHealthCheck>();
        services.AddSingleton<RedisHealthCheck>();
        services.AddSingleton<VaultHealthCheck>();

        // Named HttpClient for Vault probe (short timeout, no cookies)
        services.AddHttpClient(nameof(VaultHealthCheck))
            .ConfigureHttpClient(c => c.Timeout = TimeSpan.FromSeconds(3));

        var builder = services.AddHealthChecks()
            // ── Liveness (tag: live) — NEVER add dependency checks here ─────
            .AddCheck<SelfLivenessHealthCheck>(
                name: "self",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Live })

            // ── Uptime (tag: uptime) — process lifetime, no dependencies ──────
            // Not tagged "live": liveness already reports uptime as top-level fields, and keeping
            // this out of the live tag means the /health/live "checks" map stays a single entry.
            .AddCheck<UptimeHealthCheck>(
                name: "uptime",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Uptime });

        // ── Readiness (tag: ready) — critical dependencies only ─────────
        if (!string.IsNullOrWhiteSpace(sqlConnection))
        {
            builder.AddSqlServer(
                connectionString: sqlConnection,
                name: "sqlserver",
                healthQuery: "SELECT 1",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready, Tags.Critical, Tags.Database },
                timeout: TimeSpan.FromSeconds(3));

        }
        else
        {
            builder.AddCheck(
                "sqlserver",
                () => HealthCheckResult.Unhealthy("ConnectionStrings:DefaultConnection is not configured"),
                tags: new[] { Tags.Ready, Tags.Critical, Tags.Database });
        }

        builder.AddCheck<RedisHealthCheck>("redis", failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready, Tags.Critical }, timeout: TimeSpan.FromSeconds(5))
            .AddCheck<VaultHealthCheck>("vault", failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready }, timeout: TimeSpan.FromSeconds(5));
        // No guessed vendor endpoints, expensive business queries or recursive self-probes.
        // Optional vendor health is measured from real request failures, not active probes.

        return services;
    }

    public static WebApplication MapNomaOsHealthEndpoints(this WebApplication app)
    {
        // Liveness — ECS / Docker. Fast. No dependencies.
        app.MapHealthChecks("/health/live", new HealthCheckOptions
        {
            Predicate = r => r.Tags.Contains(Tags.Live),
            ResponseWriter = HealthCheckJsonResponseWriter.WriteCompactAsync,
            ResultStatusCodes =
            {
                [HealthStatus.Healthy] = StatusCodes.Status200OK,
                [HealthStatus.Degraded] = StatusCodes.Status200OK,
                [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable,
            },
            AllowCachingResponses = false,
        }).AllowAnonymous();

        // Readiness — ALB target-group health. SQL + Redis + Vault.
        app.MapHealthChecks("/health/ready", new HealthCheckOptions
        {
            Predicate = r => r.Tags.Contains(Tags.Ready),
            ResponseWriter = HealthCheckJsonResponseWriter.WriteReadinessAsync,
            // Degraded still 200 so ALB keeps traffic; Unhealthy → 503
            ResultStatusCodes =
            {
                [HealthStatus.Healthy] = StatusCodes.Status200OK,
                [HealthStatus.Degraded] = StatusCodes.Status200OK,
                [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable,
            },
            AllowCachingResponses = false,
        }).AllowAnonymous();

        // Uptime — anonymous, dependency-free. Safe to poll from dashboards and incident tooling.
        app.MapHealthChecks("/health/uptime", new HealthCheckOptions
        {
            Predicate = r => r.Tags.Contains(Tags.Uptime),
            ResponseWriter = HealthCheckJsonResponseWriter.WriteUptimeAsync,
            ResultStatusCodes =
            {
                [HealthStatus.Healthy] = StatusCodes.Status200OK,
                [HealthStatus.Degraded] = StatusCodes.Status200OK,
                [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable,
            },
            AllowCachingResponses = false,
        }).AllowAnonymous();

        // Legacy / general health — summary of live + ready checks (no slow externals)
        app.MapHealthChecks("/health", new HealthCheckOptions
        {
            Predicate = r => r.Tags.Contains(Tags.Live) || r.Tags.Contains(Tags.Ready),
            ResponseWriter = HealthCheckJsonResponseWriter.WriteCompactAsync,
            ResultStatusCodes =
            {
                [HealthStatus.Healthy] = StatusCodes.Status200OK,
                [HealthStatus.Degraded] = StatusCodes.Status200OK,
                [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable,
            },
            AllowCachingResponses = false,
        }).AllowAnonymous();

        // Detailed status — full report for operators / dashboards
        var status = app.MapHealthChecks("/status", new HealthCheckOptions
        {
            Predicate = _ => true, // all registered checks
            ResponseWriter = HealthCheckJsonResponseWriter.WriteStatusAsync,
            // Always 200 — consumers key off the JSON "status" field
            ResultStatusCodes =
            {
                [HealthStatus.Healthy] = StatusCodes.Status200OK,
                [HealthStatus.Degraded] = StatusCodes.Status200OK,
                [HealthStatus.Unhealthy] = StatusCodes.Status200OK,
            },
            AllowCachingResponses = false,
        });
        if (app.Environment.IsDevelopment()) status.AllowAnonymous();
        else status.RequireAuthorization("OperationsRead").RequireRateLimiting("operations");

        // Back-compat alias used by older HEALTHCHECK / docs (liveness-equivalent)
        app.MapHealthChecks("/health/status", new HealthCheckOptions
        {
            Predicate = r => r.Tags.Contains(Tags.Live),
            ResponseWriter = HealthCheckJsonResponseWriter.WriteCompactAsync,
            AllowCachingResponses = false,
        }).AllowAnonymous();

        return app;
    }
}
