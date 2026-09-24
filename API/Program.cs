


using Amazon.Rekognition;
using Amazon.S3;
using AWS.Logger;
using AWS.Logger.SeriLog;
using Hangfire;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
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
using QuestPDF.Infrastructure;
using Serilog;
using Serilog.Formatting.Json;
using System.Security.Claims;
using System.Text;
using VaultSharp.Extensions.Configuration;
using VaultSharp.V1.AuthMethods.AppRole;

var builder = WebApplication.CreateBuilder(args);

// Strip default providers first, then attach JSON console + Serilog.
// ClearProviders MUST run before UseSerilog so Serilog is not removed.
builder.Logging.ClearProviders();
builder.Logging.AddJsonConsole(options =>
{
    options.IncludeScopes = true;
    options.TimestampFormat = "yyyy-MM-ddTHH:mm:ssZ";
});

// Serilog: structured JSON on stdout (containers) + optional file + CloudWatch.
// JsonFormatter → one JSON object per line for Alloy / Fluent Bit / awslogs.
var logConfig = new LoggerConfiguration()
    .MinimumLevel.Information()
    .Enrich.FromLogContext()
    .WriteTo.Console(new JsonFormatter(renderMessage: true));
var logFilePath = Environment.GetEnvironmentVariable("LOG_FILE_PATH");
if (!string.IsNullOrEmpty(logFilePath))
{
    logConfig.WriteTo.File(logFilePath, rollingInterval: RollingInterval.Day);
}
Log.Logger = logConfig
    .WriteTo.AWSSeriLog(new AWSLoggerConfig
    {
        LogGroup = "/nomaos/prod/api",
        Region = "eu-west-1",
    })
    .CreateLogger();

// writeToProviders: true keeps AddJsonConsole / OTel ILogger providers in the pipeline
builder.Host.UseSerilog(writeToProviders: true);

//var vaultUrl = "https://dev-vault.agrovesto.com"; //local

//var roleId = "69d8526c-0bf6-56c8-40cd-8e8b37c213b4"; //local
//var secretId = "444fa57a-84a9-5665-857d-815d8744e1a5"; //local


if (!builder.Environment.IsDevelopment())
{
    var vaultUrl = Environment.GetEnvironmentVariable("VAULT_ADDR");
    var roleId = Environment.GetEnvironmentVariable("VAULT_ROLE_ID");
    var secretId = Environment.GetEnvironmentVariable("VAULT_SECRET_ID");

    if (!string.IsNullOrEmpty(roleId) &&
        !string.IsNullOrEmpty(secretId) &&
        !string.IsNullOrEmpty(vaultUrl))
    {
        ((IConfigurationBuilder)builder.Configuration).AddVaultConfiguration(
            () => new VaultOptions(
                vaultUrl,
                new AppRoleAuthMethodInfo(roleId, secretId),
                reloadOnChange: true,
                reloadCheckIntervalSeconds: 60
            ),
            "nomaos/prod/appsettings",
            "kv"
        );
    }
}
// Load AWS Secrets (if configured) into the application's configuration early so services can consume them during registration
Console.WriteLine($"Loading AWS Secrets... config {builder.Configuration.GetConnectionString("DefaultConnection")}");

builder.Services.AddStackExchangeRedisCache(options =>
{
    options.Configuration = builder.Configuration["Redis:ConnectionString"];
});


builder.Services.AddDbContext<DataContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlOptions =>
        {
            sqlOptions.MigrationsAssembly("NomaOS.Onboarding.API");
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

builder.Services.AddHostedService<FarmerOrganizationSyncService>();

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

    options.KnownNetworks.Clear();
    options.KnownProxies.Clear();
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

if (app.Environment.IsDevelopment() || app.Environment.IsStaging() || app.Environment.IsProduction())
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

// /health/live  → ECS/Docker liveness (no dependencies)
// /health/ready → ALB readiness (SQL + Redis + Vault)
// /health       → legacy summary (live + ready)
// /status       → detailed identity + component report
// /health/status → back-compat alias for container HEALTHCHECK
app.MapNomaOsHealthEndpoints();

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