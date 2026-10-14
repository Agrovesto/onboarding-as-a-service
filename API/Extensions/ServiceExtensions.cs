using NomaOS.Onboarding.Core;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Interfaces.Repositories;
using NomaOS.Onboarding.Core.Interfaces.Services;
using NomaOS.Onboarding.Core.Models.Businesses.Wallets.FCMBModels;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure.ExternalServices;
using NomaOS.Onboarding.Infrastructure.ExternalServices.BGService;
using NomaOS.Onboarding.Infrastructure.ExternalServices.ImageRecognition;
using NomaOS.Onboarding.Infrastructure.ExternalServices.LoggingService;
using NomaOS.Onboarding.Infrastructure.ExternalServices.NotificationService;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using NomaOS.Onboarding.Infrastructure.Logic.Repositories;
using NomaOS.Onboarding.Infrastructure.Logic.Services;
using NomaOS.Onboarding.Infrastructure.Utilities;

namespace NomaOS.Onboarding.API.Extensions
{
    public static class ServicesExtensions
    {
        public static void AddAppServices(this IServiceCollection services,
            IConfiguration configuration)
        {
            services.AddSingleton<TimeProvider>(TimeProvider.System);
            services.AddDataProtection();


            // Logging is owned by the startup Serilog pipeline.

            services.AddHttpContextAccessor();

            services.AddScoped<IHttpService, HttpService>();
            services.Configure<SerilogServiceOptions>(
    configuration.GetSection("AppLogs"));
            //services.AddSingleton(configuration.GetSection("AppLogs").Get<SerilogServiceOptions>());

            services.AddSingleton<ILogService, SerilogService>();
           

               services.AddScoped<IBulkMembershipExcelParser, BulkMembershipExcelParser>();
              services.AddScoped<IRoleRepository, RoleRepository>();
            
            services.AddScoped<IRoleManager, RoleManager>();
           services.AddScoped<IAWSRekognitionManager, AWSRekgnitionManager>();
            services.AddScoped<ISettingsManager, SettingsManager>();
                   services.AddScoped<INotificationService, NotificationService>();
            services.AddScoped<IIdentityVerificationService, IdentityVerificationService>();
            services.AddScoped<IEncryptionService, EncryptionService>();
            services.AddScoped<IExcelConverterService, ExcelConverterService>();
            services.AddScoped<IGoogleDriveService, GoogleDriveService>();
            services.AddScoped<INigeriaStateImporterService, NigeriaStateImporterService>();         
            services.AddScoped<IOtpService, OtpService>();
            services.AddScoped<IFarmerQueryService, FarmerQueryService>();
            services.AddScoped<IAWSService, AWSService>();

            services.AddScoped<ITenantContextAccessor, TenantContextAccessor>();
            services.AddScoped<ILicenseService, LicenseService>();
            services.AddScoped<IModuleAccessService, SystemModuleAccessService>();
            services.AddScoped<IMigrationService, MigrationService>();



            services.Configure<RateLimitSettingsUtil>(configuration.GetSection("RateLimiting"));
            services.AddSingleton<IRateLimitService, RateLimitServiceUtil>();
            services.AddScoped<ISMSProviderRepository, SMSProviderRepository>();

            services.AddScoped<CredentialChangeService>();

        }
    }
}
