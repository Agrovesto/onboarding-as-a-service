using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.Extensions.Diagnostics.HealthChecks;
using NomaOS.Onboarding.API.HealthChecks;
using NomaOS.Onboarding.Infrastructure.DB;

namespace NomaOS.Onboarding.API.Extensions;

/// <summary>
/// Registers production health checks and maps:
///   GET /health/live   — liveness  (ECS / Docker; no dependencies)
///   GET /health/ready  — readiness (ALB; SQL + Redis + Vault)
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
                tags: new[] { Tags.Live });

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

            builder.AddDbContextCheck<DataContext>(
                name: "efcore",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready, Tags.Critical, Tags.Database });
        }
        else
        {
            builder.AddCheck(
                "sqlserver",
                () => HealthCheckResult.Unhealthy("ConnectionStrings:DefaultConnection is not configured"),
                tags: new[] { Tags.Ready, Tags.Critical, Tags.Database });
        }

        builder
            .AddCheck<RedisHealthCheck>(
                name: "redis",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready, Tags.Critical })
            .AddCheck<VaultHealthCheck>(
                name: "vault",
                failureStatus: HealthStatus.Unhealthy,
                tags: new[] { Tags.Ready })

            // ── Status-only (tag: status) — external / non-gating ───────────
            .AddCheck<IdentityPassHealthCheck>(
                "identitypass", tags: new[] { Tags.Status, Tags.External })
            .AddCheck<TermiiSmsHealthCheck>(
                "termii", tags: new[] { Tags.Status, Tags.External })
            .AddCheck<CountryStateCityApiHealthCheck>(
                "countrystatecity", tags: new[] { Tags.Status, Tags.External })
            .AddCheck<SendGridHealthCheck>(
                "sendgrid", tags: new[] { Tags.Status, Tags.External })
            .AddCheck<ApplicationComponentHealthCheck>(
                "components", tags: new[] { Tags.Status });

        // S3 is optional — only register when bucket config is present
        var s3Bucket = configuration["AWS:BucketName"];
        if (!string.IsNullOrWhiteSpace(s3Bucket))
        {
            builder.AddS3(options =>
            {
                options.BucketName = s3Bucket;
                options.AccessKey = configuration["AWS:AccessKey"];
                options.SecretKey = configuration["AWS:SecretKey"];
            }, name: "s3", tags: new[] { Tags.Status, Tags.External, "storage" });
        }

        // Keep existing typed checks resolvable (some are registered as scoped historically)
        services.AddScoped<IdentityPassHealthCheck>();
        services.AddScoped<TermiiSmsHealthCheck>();
        services.AddScoped<CountryStateCityApiHealthCheck>();
        services.AddScoped<SendGridHealthCheck>();
        services.AddScoped<ApplicationComponentHealthCheck>();
        // ApiEndpointHealthCheck self-calls the app — dangerous on readiness; status-only if needed
        services.AddScoped<ApiEndpointHealthCheck>();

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
        app.MapHealthChecks("/status", new HealthCheckOptions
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
        }).AllowAnonymous();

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
