<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Program.cs
﻿using Agrovesto.Backend.API.Extensions;
using Agrovesto.Backend.API.HealthChecks;
using Agrovesto.Backend.Core.Interfaces.Services;
using Agrovesto.Backend.Core.Models.Common;
using Agrovesto.Backend.Infrastructure;
using Agrovesto.Backend.Infrastructure.DB;
using Agrovesto.Backend.Infrastructure.Entities.Common;
using Agrovesto.Backend.Infrastructure.ExternalServices;
using Agrovesto.Backend.Infrastructure.ExternalServices.BGService;
using Agrovesto.Backend.Infrastructure.Logic.Repositories.V2;
using Agrovesto.Backend.Infrastructure.Logic.Services;
using Agrovesto.Backend.Infrastructure.Utilities;
using Amazon;
using Amazon.Rekognition;
using Amazon.S3;
using AWS.Logger;
using AWS.Logger.AspNetCore;
using AWS.Logger.SeriLog;
using DocumentFormat.OpenXml.Office2016.Drawing.ChartDrawing;
=======
using Microsoft.AspNetCore.RateLimiting;



using Amazon.Rekognition;
using Amazon.S3;
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Program.cs
using Hangfire;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Program.cs
using Microsoft.Extensions.Diagnostics.HealthChecks;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;
using OfficeOpenXml;
using QuestPDF.Infrastructure;
=======
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi;
using NomaOS.Onboarding.API.Extensions;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure;
using NomaOS.Onboarding.Infrastructure.DB;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using NomaOS.Onboarding.Infrastructure.ExternalServices.BGService;
using NomaOS.Onboarding.Infrastructure.Utilities;
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Program.cs
using Serilog;
using SixLabors.ImageSharp;
using System;
using System.IdentityModel.Tokens.Jwt;
using System.Reflection;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using VaultSharp;
using VaultSharp.Extensions.Configuration;
using VaultSharp.V1.AuthMethods.AppRole;

<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Program.cs

var builder = WebApplication.CreateBuilder(args);


var logConfig = new LoggerConfiguration()
    .MinimumLevel.Information()
    .WriteTo.Console();
var logFilePath = Environment.GetEnvironmentVariable("LOG_FILE_PATH");
if (!string.IsNullOrEmpty(logFilePath))
=======
var originalStdout = Console.Out;
var originalStderr = Console.Error;
// Set as soon as the builder exists, so the catch below knows which environment it is reporting for.
var development = false;
var bootstrapConfig = new ConfigurationBuilder().AddEnvironmentVariables()
    .AddInMemoryCollection(new Dictionary<string, string?> { ["LOG_FILE_PATH"] = null }).Build();
Log.Logger = NomaOS.Onboarding.API.Operations.OperationalLogging.Create(
    NomaOS.Onboarding.API.Operations.BuildIdentity.From(bootstrapConfig, "startup"), bootstrapConfig, originalStdout);
Console.SetOut(new NomaOS.Onboarding.API.Operations.SuppressedConsoleWriter());
Console.SetError(new NomaOS.Onboarding.API.Operations.SuppressedConsoleWriter());
try
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Program.cs
{
    var builder = WebApplication.CreateBuilder(args);
    development = builder.Environment.IsDevelopment();
    builder.Logging.ClearProviders();

    // Vault. The KV location is declared in appsettings per environment as a single combined value,
    // e.g. "Vault": { "Path": "kv/onboarding/staging/appsetting" } — first segment is the KV mount, the
    // remainder the secret path. AppRole credentials and the address come from the protected environment
    // or Development user-secrets, never from a checked-in appsettings file.
    //
    // Resolution runs before the host is built so a malformed declaration or a missing credential is a
    // fail-closed startup error naming the offending keys (never their values), and so the provider is
    // registered before any setting is read from it. Outside Development a path is mandatory and
    // "Vault:Enabled=false" is rejected: there is no implicit hosted mode that silently runs without
    // secrets. See API/Operations/VaultSettings.cs for precedence and docs/operations.md for the contract.
    var vault = NomaOS.Onboarding.API.Operations.VaultSettings.Resolve(
        builder.Configuration, builder.Environment.IsDevelopment());
    builder.Services.AddSingleton(vault);
    if (vault.Connect)
    {
        ((IConfigurationBuilder)builder.Configuration).AddVaultConfiguration(
            () => new VaultOptions(vault.Address!,
                new AppRoleAuthMethodInfo(vault.RoleId!, vault.SecretId!),
                reloadOnChange: vault.ReloadOnChange, reloadCheckIntervalSeconds: vault.ReloadCheckIntervalSeconds),
            vault.SecretPath!, vault.Mount!);
    }
    NomaOS.Onboarding.API.Operations.OperationalConfiguration.Validate(builder.Configuration);
    var identity = NomaOS.Onboarding.API.Operations.BuildIdentity.From(builder.Configuration, builder.Environment.EnvironmentName);
    builder.Services.AddSingleton(identity);
    Log.CloseAndFlush();
    Log.Logger = NomaOS.Onboarding.API.Operations.OperationalLogging.Create(identity, builder.Configuration, originalStdout);
    builder.Host.UseSerilog();
    builder.Services.Configure<HostOptions>(o => o.ShutdownTimeout = TimeSpan.FromSeconds(45));

    // One DI-owned connection is shared by cache, health and telemetry (no second OTel-only connection).
    builder.Services.AddSingleton<StackExchange.Redis.IConnectionMultiplexer>(_ =>
    {
        var options = StackExchange.Redis.ConfigurationOptions.Parse(builder.Configuration["Redis:ConnectionString"]!);
        options.AbortOnConnectFail = false;
        options.ConnectTimeout = 5000;
        options.AsyncTimeout = 5000;
        options.ConnectRetry = 1;
        return StackExchange.Redis.ConnectionMultiplexer.Connect(options);
    });
    builder.Services.AddStackExchangeRedisCache(_ => { });
    builder.Services.AddOptions<Microsoft.Extensions.Caching.StackExchangeRedis.RedisCacheOptions>()
        .Configure<StackExchange.Redis.IConnectionMultiplexer>((options, mux) =>
            options.ConnectionMultiplexerFactory = () => Task.FromResult(mux));

    builder.Services.AddDbContext<DataContext>(options =>
        options.UseSqlServer(
            builder.Configuration.GetConnectionString("DefaultConnection"),
            sqlOptions =>
            {
                sqlOptions.MigrationsAssembly(typeof(Program).Assembly.GetName().Name);
                sqlOptions.EnableRetryOnFailure(
                    maxRetryCount: 5,
                    maxRetryDelay: TimeSpan.FromSeconds(10),
                    errorNumbersToAdd: null);
                sqlOptions.CommandTimeout(300);
                sqlOptions.UseNetTopologySuite();
            }
        )
    );
    builder.Services.AddHangfire(config =>
        config.UseSqlServerStorage(
            builder.Configuration.GetConnectionString("DefaultConnection"),
            new Hangfire.SqlServer.SqlServerStorageOptions
            {
                // Installation/upgrades are approved out-of-band data operations, never app startup.
                PrepareSchemaIfNecessary = false,
                TryAutoDetectSchemaDependentOptions = false
            }));

    if (builder.Configuration.GetValue("WORKERS_ENABLED", true)) builder.Services.AddHangfireServer();

    builder.Services.Configure<IdentitypassOptions>(
        builder.Configuration.GetSection("IdentityPass"));

    builder.Services.Configure<AesOptions>(
        builder.Configuration.GetSection("AesOptions"));

    builder.Services.AddSingleton<IBackgroundTaskQueue, BackgroundTaskQueue>();

    if (builder.Configuration.GetValue("WORKERS_ENABLED", true)) builder.Services.AddHostedService<FarmerOrganizationSyncService>();

    builder.Services.Configure<ReconciliationEmailSettings>(
        builder.Configuration.GetSection("ReconciliationEmailSettings"));


    builder.Services.AddIdentity<User, Role>(opt =>
    {
        opt.SignIn.RequireConfirmedAccount = true;
        // opt.User.RequireUniqueEmail = true;
        opt.Password.RequireDigit = false;
        opt.Password.RequiredLength = 4;
        opt.Password.RequireNonAlphanumeric = false;
        opt.Password.RequireUppercase = false;
        opt.Password.RequireLowercase = false;
    })
    .AddEntityFrameworkStores<DataContext>()
    .AddDefaultTokenProviders();


    builder.Services.AddAppServices(builder.Configuration);

    builder.Services.AddDefaultAWSOptions(builder.Configuration.GetAWSOptions());
    builder.Services.AddAWSService<IAmazonS3>();
    builder.Services.AddAWSService<IAmazonRekognition>();

    builder.Services.Configure<FormOptions>(options =>
    {
        options.MultipartBodyLengthLimit = 50 * 1024 * 1024; // 50 MB
    });

    builder.Services.AddAuthentication(options =>
    {
        options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters()
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidAudience = builder.Configuration["Jwt:Audience"],
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"])
            ),
            RoleClaimType = "Roles"
        };
        opt.Events = new JwtBearerEvents
        {
            OnTokenValidated = async context =>
            {
                var jti = context.Principal?.FindFirstValue(JwtRegisteredClaimNames.Jti);

                if (string.IsNullOrEmpty(jti))
                {
                    context.Fail("Token missing jti claim.");
                    return;
                }

                //var revocationService = context.HttpContext.RequestServices
                //    .GetRequiredService<IOnboardingRepository>();

                //if (await revocationService.IsRevokedAsync(jti))
                //{
                //    context.Fail("Token has been revoked.");
                //}
            }
        };
    });


    builder.Services.AddRateLimiter(options =>
    {
        options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
        options.AddFixedWindowLimiter("operations", limiter =>
        {
            limiter.PermitLimit = builder.Configuration.GetValue("OPERATIONS_RATE_LIMIT_PER_MINUTE", 60);
            limiter.Window = TimeSpan.FromMinutes(1);
            limiter.QueueLimit = 0;
        });
    });

    builder.Services.AddAuthorization(options => options.AddPolicy("OperationsRead", policy =>
        policy.RequireAuthenticatedUser().RequireClaim("operations", "read")));

    builder.Services.AddControllers().AddJsonOptions(opts =>
    {
        opts.JsonSerializerOptions.Converters.Add(new EmptyStringToNullDateTimeOffsetConverter());
        opts.JsonSerializerOptions.Converters.Add(new EmptyStringToNullStringConverter());

    });

    builder.Services.AddHttpClient();

    // Liveness / Readiness / Status — see Extensions/HealthCheckExtensions.cs
    // Tags: "live" (self only), "ready" (SQL + Redis + Vault), "status" (externals)
    builder.Services.AddNomaOsHealthChecks(builder.Configuration);

    builder.Services.AddEndpointsApiExplorer();
    builder.Services.AddSwaggerGen();
    builder.Services.AddSwaggerGen(option =>
    {
        option.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "NOMAOS Platform API",
            Version = "v1"
        });
        option.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
        {
            In = ParameterLocation.Header,
            Description = "Please enter a valid token",
            Name = "Authorization",
            Type = SecuritySchemeType.Http,
            BearerFormat = "JWT",
            Scheme = "Bearer"
        });

        option.AddSecurityRequirement(document => new OpenApiSecurityRequirement
        {
            [new OpenApiSecuritySchemeReference("Bearer", document)] = []
        });

    });

    builder.Services.Configure<ForwardedHeadersOptions>(options =>
    {
        options.ForwardedHeaders =
            ForwardedHeaders.XForwardedFor |
            ForwardedHeaders.XForwardedProto;

        // Framework loopback defaults retained. Never trust arbitrary forwarded headers.
        foreach (var proxy in (builder.Configuration["TRUSTED_PROXIES"] ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries))
            options.KnownProxies.Add(System.Net.IPAddress.Parse(proxy.Trim()));
        options.ForwardLimit = 1;
    });
    // OpenTelemetry: traces → Tempo, metrics → Prometheus, logs → Loki
    // via Grafana Alloy (OTEL_EXPORTER_OTLP_ENDPOINT). Fully env-driven (OTEL_*).
    // Must stay AFTER ClearProviders (above) so the OTel logging provider is retained.
    // See docs/observability/dotnet-otel.md and API/env.otel.example.
    // Health/status/live/ready paths are excluded from tracing (see OpenTelemetryExtensions).
    builder.AddOpenTelemetryObservability();

    var corsOrigins = builder.Configuration
        .GetValue<string>("CorsOrigins")?
        .Split(",") ?? Array.Empty<string>();

    builder.Services.AddCors(options =>
    {
        options.AddDefaultPolicy(
            builder =>
            {
                builder
                       .WithOrigins(corsOrigins)
                       .AllowAnyMethod()
                       .AllowCredentials()
                       .AllowAnyHeader()
                       .SetIsOriginAllowedToAllowWildcardSubdomains()
                       .Build();
            });
    });


    var app = builder.Build();

    AppSettingsHelper.AppSettingConfigure(app.Services.GetRequiredService<IConfiguration>());
    app.UseForwardedHeaders();

    if (app.Environment.IsDevelopment())
    {
        app.UseSwagger();




        app.UseSwaggerUI(c =>
        {
            c.SwaggerEndpoint("/swagger/v1/swagger.json", "NomaOS ");
            c.DocumentTitle = "NOMAOS Platform API";


        });
    }



    app.UseMiddleware<GlobalExceptionMiddleware>();
    app.UseCors();
    app.UseRouting();
    // One structured JSON event per business request: method, matched route template, status, elapsed.
    // Registered after UseRouting so the endpoint route pattern is known, and it excludes probes plus
    // /status, /hangfire and /swagger so operator and orchestrator traffic cannot flood the event stream.
    // The raw request path is never emitted (see API/Extensions/RequestLoggingExtensions.cs).
    app.UseNomaOsRequestLogging();
    app.UseRateLimiter();

    // /health/live  → ECS/Docker liveness (no dependencies)
    // /health/ready → ALB readiness (SQL + Redis + Vault)
    // /health       → legacy summary (live + ready)
    // /status       → detailed identity + component report
    // /health/status → back-compat alias for container HEALTHCHECK
    app.MapNomaOsHealthEndpoints();

    app.UseWhen(context => !NomaOS.Onboarding.API.Operations.OperationalConfiguration.IsProbe(context.Request.Path),
        branch => branch.UseHttpsRedirection());

    // Enable static files for health dashboard
    // Static operational dashboard and job administration are not public in hosted environments.
    app.Use(async (context, next) =>
    {
        context.Response.Headers["X-Content-Type-Options"] = "nosniff";
        if (!app.Environment.IsDevelopment() && (context.Request.Path == "/health.html" || context.Request.Path.StartsWithSegments("/hangfire")))
        { context.Response.StatusCode = 404; return; }
        await next(context);
    });
    app.UseStaticFiles();
    if (app.Environment.IsDevelopment() && builder.Configuration.GetValue("WORKERS_ENABLED", true)) app.UseHangfireDashboard("/hangfire");
    app.UseAuthentication();
    //app.UseMiddleware<LicenseValidationMiddleware>();// remove before pushing
    //app.UseMiddleware<TenantResolutionMiddleware>();
    app.UseAuthorization();

    app.MapControllers();

    app.Run();
}
// HostAbortedException is not a failure. WebApplicationFactory takes over a minimal host by
// throwing it out of builder.Build(), and swallowing it here would leave the entry point returning
// normally with no host ever handed over — the test then reports "the entry point exited without
// ever building an IHost" instead of running the pipeline. The finally block still runs, so the
// log is flushed and the console is restored on the way out.
catch (Exception ex) when (ex is not Microsoft.Extensions.Hosting.HostAbortedException)
{
    if (ex is NomaOS.Onboarding.API.Operations.OperationalConfigurationException configurationError)
        Log.Fatal("Operational: required configuration missing {ErrorCode}", string.Join(",", configurationError.Keys));
    else
        Log.Fatal("Operational: startup or host failure {ExceptionType}", ex.GetType().FullName);
    Environment.ExitCode = 1;

    // In Development the exception is the artifact worth having: `dotnet run` and the integration
    // test host both need the real failure, and a swallowed one reaches the test host only as "the
    // entry point exited without ever building an IHost", which names nothing. Hosted environments
    // keep the quiet fatal log and a non-zero exit, because their logs are the operator's channel.
    if (development)
    {
        throw;
    }
}
finally { Log.CloseAndFlush(); Console.SetOut(originalStdout); Console.SetError(originalStderr); }

<<<<<<< HEAD:Shared/Agrovesto.Backend.API/Program.cs
builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = builder.Configuration["Redis:ConnectionString"];
});


builder.Services.AddDbContext<DataContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlOptions =>
        {
            sqlOptions.MigrationsAssembly("Agrovesto.Backend.API");
            sqlOptions.EnableRetryOnFailure(
                maxRetryCount: 5,
                maxRetryDelay: TimeSpan.FromSeconds(10),
                errorNumbersToAdd: null);
            sqlOptions.CommandTimeout(300);
            sqlOptions.UseNetTopologySuite(); 
        }
    )
);
builder.Services.AddHangfire(config =>
    config.UseSqlServerStorage(
        builder.Configuration.GetConnectionString("DefaultConnection")));

builder.Services.AddHangfireServer();

builder.Services.Configure<IdentitypassOptions>(
    builder.Configuration.GetSection("IdentityPass"));

builder.Services.Configure<AesOptions>(
    builder.Configuration.GetSection("AesOptions"));

builder.Services.AddSingleton<IBackgroundTaskQueue, BackgroundTaskQueue>();
builder.Services.AddHostedService<BulkUploadBgService>();
builder.Services.AddHostedService<FarmerOrganizationSyncService>();
builder.Services.AddScoped<BulkOnboardingProcessor>();
builder.Services.Configure<ReconciliationEmailSettings>(
    builder.Configuration.GetSection("ReconciliationEmailSettings"));

builder.Services.AddIdentity<User, Role>(opt =>
{
    opt.SignIn.RequireConfirmedAccount = true;
    // opt.User.RequireUniqueEmail = true;
    opt.Password.RequireDigit = false;
    opt.Password.RequiredLength = 4;
    opt.Password.RequireNonAlphanumeric = false;
    opt.Password.RequireUppercase = false;
    opt.Password.RequireLowercase = false;
})

// .AddRoles<Role>()
// .AddRoleManager<RoleManager<Role>>()
//.AddSignInManager<SignInManager<User>>()
//.AddUserManager<UserManager<User>>()
.AddEntityFrameworkStores<DataContext>()
.AddDefaultTokenProviders();
builder.Services.AddAppServices(builder.Configuration);

builder.Services.AddDefaultAWSOptions(builder.Configuration.GetAWSOptions());
builder.Services.AddAWSService<IAmazonS3>();
builder.Services.AddAWSService<IAmazonRekognition>();

builder.Services.Configure<FormOptions>(options =>
{
    options.MultipartBodyLengthLimit = 50 * 1024 * 1024; // 50 MB
});

builder.Services.AddAuthentication(options =>
{
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
.AddJwtBearer(opt =>
{
    opt.TokenValidationParameters = new TokenValidationParameters()
    {
        ValidateIssuer = true,
        ValidateAudience = true,
        ValidateLifetime = true,
        ValidateIssuerSigningKey = true,
        ValidAudience = builder.Configuration["Jwt:Audience"],
        ValidIssuer = builder.Configuration["Jwt:Issuer"],
        IssuerSigningKey = new SymmetricSecurityKey(
            Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"])
        ),
        RoleClaimType = "Roles"
    }; 
    opt.Events = new JwtBearerEvents
    {
        OnTokenValidated = async context =>
        {
            var jti = context.Principal?.FindFirstValue(JwtRegisteredClaimNames.Jti);

            if (string.IsNullOrEmpty(jti))
            {
                context.Fail("Token missing jti claim.");
                return;
            }

            var revocationService = context.HttpContext.RequestServices
                .GetRequiredService<IOnboardingRepository>();

            if (await revocationService.IsRevokedAsync(jti))
            {
                context.Fail("Token has been revoked.");
            }
        }
    };
});

builder.Services.Configure<DataProtectionTokenProviderOptions>(o =>
{
    o.TokenLifespan = TimeSpan.FromMinutes(30); // pick what you want; the default is 24h
});


builder.Services.Configure<FormOptions>(o =>
{
    o.ValueLengthLimit = int.MaxValue;
    o.MultipartBodyLengthLimit = int.MaxValue;
    o.MemoryBufferThreshold = int.MaxValue;
});
QuestPDF.Settings.License = LicenseType.Community;


builder.Services.AddControllers().AddJsonOptions(opts =>
{
    opts.JsonSerializerOptions.Converters.Add(new EmptyStringToNullDateTimeOffsetConverter());
    opts.JsonSerializerOptions.Converters.Add(new EmptyStringToNullStringConverter());

});

// Dedicated HttpClient for external health checks with a sensible timeout so a slow upstream
// can never stall the /health endpoint. The default HttpClient timeout is 100s, which is
// way too long for a health probe.
builder.Services.AddHttpClient("health", c =>
{
    c.Timeout = TimeSpan.FromSeconds(5);
    c.DefaultRequestHeaders.Add("User-Agent", "Agrovesto-HealthCheck/1.0");
});

// External health checks use failureStatus: Degraded so a single flaky third-party service
// cannot take down the whole /health endpoint (matches the documented "graceful degradation"
// design in HealthCheck-README.md). All non-DB checks are also bounded by a 5s per-check
// timeout so a hung probe cannot stall the health response. Database and application
// component checks remain strict (Unhealthy on failure) because they are tagged
// "critical" and the load balancer should pull the instance out of rotation if
// those are down.
builder.Services.AddHealthChecks()
    .AddDbContextCheck<DataContext>(
        "Database",
        failureStatus: HealthStatus.Unhealthy,
        tags: new[] { "database", "critical" })
    .AddSqlServer(
        connectionString: builder.Configuration.GetConnectionString("DefaultConnection"),
        name: "SQL Server Database",
        healthQuery: "SELECT 1",
        timeout: TimeSpan.FromSeconds(5),
        tags: new[] { "database", "critical" })
    .AddCheck<IdentityPassHealthCheck>(
        "IdentityPass API",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "external" },
        timeout: TimeSpan.FromSeconds(5))
    .AddCheck<TermiiSmsHealthCheck>(
        "Termii SMS API",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "external" },
        timeout: TimeSpan.FromSeconds(5))
    .AddCheck<CountryStateCityApiHealthCheck>(
        "Country State City API",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "external" },
        timeout: TimeSpan.FromSeconds(5))
    .AddCheck<SendGridHealthCheck>(
        "SendGrid API",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "external" },
        timeout: TimeSpan.FromSeconds(5))
    .AddS3(
        options =>
        {
            options.BucketName = builder.Configuration["AWS:BucketName"];
            options.AccessKey = builder.Configuration["AWS:AccessKey"];
            options.SecretKey = builder.Configuration["AWS:SecretKey"];
        },
        name: "AWS S3",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "external", "storage" },
        timeout: TimeSpan.FromSeconds(5))
    .AddCheck<ApiEndpointHealthCheck>(
        "API Endpoints",
        failureStatus: HealthStatus.Degraded,
        tags: new[] { "api", "endpoints" },
        timeout: TimeSpan.FromSeconds(10))
    .AddCheck<ApplicationComponentHealthCheck>(
        "Application Components",
        failureStatus: HealthStatus.Unhealthy,
        tags: new[] { "components", "critical" });

builder.Services.AddScoped<IdentityPassHealthCheck>();
builder.Services.AddScoped<TermiiSmsHealthCheck>();
builder.Services.AddScoped<CountryStateCityApiHealthCheck>();
builder.Services.AddScoped<SendGridHealthCheck>();
builder.Services.AddScoped<ApiEndpointHealthCheck>();
builder.Services.AddScoped<ApplicationComponentHealthCheck>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
builder.Services.AddSwaggerGen(option =>
{
    option.SwaggerDoc("v1", new OpenApiInfo
    { 
        Title = "NOMAOS Platform API",
        Version = "v1" 
    });
    option.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        In = ParameterLocation.Header,
        Description = "Please enter a valid token",
        Name = "Authorization",
        Type = SecuritySchemeType.Http,
        BearerFormat = "JWT",
        Scheme = "Bearer"
    });
  
    option.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference
                {
                    Type=ReferenceType.SecurityScheme,
                    Id="Bearer"
                }
            },
            new string[]{}
        }
      
    });

});

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders =
        ForwardedHeaders.XForwardedFor |
        ForwardedHeaders.XForwardedProto;

    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
});
builder.Logging.ClearProviders();
builder.Logging.AddConsole();

var corsOrigins = builder.Configuration
    .GetValue<string>("CorsOrigins")?
    .Split(",") ?? Array.Empty<string>();

builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(
        builder =>
        {
            builder
                   .WithOrigins(corsOrigins)
                   .AllowAnyMethod()
                   .AllowCredentials()
                   .AllowAnyHeader()
                   .SetIsOriginAllowedToAllowWildcardSubdomains()
                   .Build();
        });
});


var app = builder.Build();

AppSettingsHelper.AppSettingConfigure(app.Services.GetRequiredService<IConfiguration>());
app.UseForwardedHeaders();

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();

  
   
    
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "NomaOS ");
        c.DocumentTitle = "NOMAOS Platform API";
    

    });
}



app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseCors();
app.UseRouting();

var customHealthResponseWriter = async (HttpContext context, HealthReport report) =>
{
    context.Response.ContentType = "application/json";
    var result = new
    {
        status = report.Status.ToString(),
        checks = report.Entries.Select(e => new
        {
            name = e.Key,
            status = e.Value.Status.ToString(),
            description = e.Value.Description,
            duration = e.Value.Duration.TotalMilliseconds,
            data = e.Value.Data
        })
    };

    await context.Response.WriteAsJsonAsync(result);
};

app.MapHealthChecks("/health", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    // Match the documented "graceful degradation" design: a single degraded external
    // dependency must not flip the whole endpoint to 503. Only critical system
    // failures (e.g. Application Components) return Unhealthy -> 503.
    ResultStatusCodes =
    {
        [HealthStatus.Healthy] = StatusCodes.Status200OK,
        [HealthStatus.Degraded] = StatusCodes.Status200OK,
        [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable
    },
    ResponseWriter = async (ctx, report) => await customHealthResponseWriter(ctx, report)
});

app.MapHealthChecks("/health/ready", new Microsoft.AspNetCore.Diagnostics.HealthChecks.HealthCheckOptions
{
    Predicate = registration => registration.Tags.Contains("critical"),
    ResultStatusCodes =
    {
        [HealthStatus.Healthy] = StatusCodes.Status200OK,
        [HealthStatus.Degraded] = StatusCodes.Status200OK,
        [HealthStatus.Unhealthy] = StatusCodes.Status503ServiceUnavailable
    },
    ResponseWriter = async (ctx, report) => await customHealthResponseWriter(ctx, report)
});
app.UseHttpsRedirection();

// Enable static files for health dashboard
app.UseStaticFiles();
app.UseHangfireDashboard("/hangfire");
app.UseAuthentication();
//app.UseMiddleware<LicenseValidationMiddleware>();// remove before pushing
//app.UseMiddleware<TenantResolutionMiddleware>();
app.UseAuthorization();

app.MapControllers();

app.Run();
=======
public partial class Program { }
>>>>>>> b7e867a35105a08bd5fae78f06d1075dbcab4c81:API/Program.cs
