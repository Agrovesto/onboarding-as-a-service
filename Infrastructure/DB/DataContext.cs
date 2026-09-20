using DocumentFormat.OpenXml.Bibliography;
using DocumentFormat.OpenXml.Wordprocessing;
using Infrastructure.Entities.Businesses;
using Infrastructure.Entities.Common;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Microsoft.Extensions.Configuration;
using NomaOS.Onboarding.Core.Models.Businesses.Input;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection.Emit;
using System.Reflection.Metadata;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Infrastructure.DB
{
    //public class DataContextFactory : IDesignTimeDbContextFactory<DataContext>
    //{
    //    public DataContext CreateDbContext(string[] args)
    //    {
    //        var environment = Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT");

    //        var config = new ConfigurationBuilder()
    //            .SetBasePath(Directory.GetCurrentDirectory())
    //           // .AddJsonFile("appsettings.json", optional: false)
    //            .AddJsonFile($"appsettings.{environment}.json", optional: true)
    //            .AddEnvironmentVariables()
    //            .Build();

    //        var optionsBuilder = new DbContextOptionsBuilder<DataContext>();
    //        optionsBuilder.UseSqlServer(
    //        config.GetConnectionString("DefaultConnection"),
    //        sqlOptions =>
    //        {
    //            sqlOptions.MigrationsAssembly("NomaOS.Onboarding.API");

    //            sqlOptions.UseNetTopologySuite();

    //            sqlOptions.EnableRetryOnFailure(
    //                maxRetryCount: 5,
    //                maxRetryDelay: TimeSpan.FromSeconds(10),
    //                errorNumbersToAdd: null);

    //            sqlOptions.CommandTimeout(300);
    //        });


    //        return new DataContext(optionsBuilder.Options);
    //    }
    //}


    public class FarmConfiguration : IEntityTypeConfiguration<Farm>
    {
        public void Configure(EntityTypeBuilder<Farm> builder)
        {
            builder.HasIndex(f => f.FarmerId)
                .HasDatabaseName("IX_Farms_FarmerId");
        }
    }

    public class FarmerCooperativeConfiguration : IEntityTypeConfiguration<FarmerCooperative>
    {
        public void Configure(EntityTypeBuilder<FarmerCooperative> builder)
        {
            builder.HasIndex(fc => fc.FarmerId)
                .HasDatabaseName("IX_FarmerCooperatives_FarmerId");
        }
    }

    public class MemberShipAgentConfiguration : IEntityTypeConfiguration<MemberShipAgent>
    {
        public void Configure(EntityTypeBuilder<MemberShipAgent> builder)
        {
            builder.HasIndex(ma => ma.AgentId)
                .HasDatabaseName("IX_MemberShipAgents_AgentId");
        }
    }

    public class FarmerAgentConfiguration : IEntityTypeConfiguration<FarmerAgent>
    {
        public void Configure(EntityTypeBuilder<FarmerAgent> builder)
        {
            builder.HasIndex(fa => new { fa.AgentId, fa.FarmerId })
                .HasDatabaseName("IX_FarmerAgents_AgentId_FarmerId");
        }
    }

    public class FarmerConfiguration : IEntityTypeConfiguration<Farmer>
    {
        public void Configure(EntityTypeBuilder<Farmer> builder)
        {
            builder.HasIndex(f => f.OnBoardedOn)
                .HasDatabaseName("IX_Farmers_OnBoardedOn");
        }
    }
    public class CredentialResetAttemptConfiguration : IEntityTypeConfiguration<CredentialResetAttempt>
    {
        public void Configure(EntityTypeBuilder<CredentialResetAttempt> builder)
        {
            builder.ToTable("CredentialResetAttempts");

            builder.HasKey(x => x.Id);

            builder.Property(x => x.UserId)
                .IsRequired()
                .HasMaxLength(450); // match your User.Id column length

            builder.Property(x => x.PurposeKey)
                .IsRequired()
                .HasMaxLength(50);

            builder.Property(x => x.CreatedAt)
                .IsRequired();

            builder.HasOne(x => x.User)
                .WithMany()
                .HasForeignKey(x => x.UserId)
                .OnDelete(DeleteBehavior.Cascade);

            // The rate-limit query filters by UserId + PurposeKey + CreatedAt range —
            // this composite index is what makes that lookup fast as the table grows.
            builder.HasIndex(x => new { x.UserId, x.PurposeKey, x.CreatedAt });
        }
    }
    public class DataContext : IdentityDbContext<
        User, Role, Guid,
        IdentityUserClaim<Guid>, UserRoles, IdentityUserLogin<Guid>,
        IdentityRoleClaim<Guid>, IdentityUserToken<Guid>>
    {
        public DataContext(DbContextOptions<DataContext> options) : base(options)
        {

        }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {

            base.OnModelCreating(modelBuilder);

            modelBuilder.ApplyConfiguration(new FarmConfiguration());
            modelBuilder.ApplyConfiguration(new FarmerCooperativeConfiguration());
            modelBuilder.ApplyConfiguration(new MemberShipAgentConfiguration());
            modelBuilder.ApplyConfiguration(new FarmerAgentConfiguration());
            modelBuilder.ApplyConfiguration(new FarmerConfiguration());
            modelBuilder.ApplyConfiguration(new CredentialResetAttemptConfiguration());


            modelBuilder.Entity<BusinessSMSProvider>()
    .HasIndex(x => new { x.BusinessCode, x.ProviderId })
    .IsUnique();

            modelBuilder.Entity<BusinessSMSProvider>()
                .HasOne(x => x.SMSProvider)
                .WithMany(x => x.BusinessSMSProviders)   // add this ICollection to WalletProvider entity
                .HasForeignKey(x => x.ProviderId)
                .OnDelete(DeleteBehavior.Restrict);          // don't let deleting a provider cascade-wipe tenants

            modelBuilder.Entity<BusinessSMSProviderParameter>()
                .HasOne(x => x.BusinessSMSProvider)
                .WithMany(x => x.Parameters)
                .HasForeignKey(x => x.BusinessSMSProviderId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<UserNotificationPreference>()
                .HasIndex(x => new { x.UserId, x.UserRole })
                .IsUnique();

            modelBuilder.Entity<User>()
            .HasMany(u => u.UserRoles)
            .WithOne(ur => ur.User)
            .HasForeignKey(ur => ur.UserId)
            .IsRequired();

            modelBuilder.Entity<User>()
       .HasIndex(u => u.PhoneNumber)
       .IsUnique()
       .HasFilter("[PhoneNumber] IS NOT NULL");

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique()
                .HasFilter("[Email] IS NOT NULL");

            modelBuilder.Entity<User>()
                .HasIndex(u => u.BVN)
                .IsUnique()
                .HasFilter("[BVN] IS NOT NULL");

            modelBuilder.Entity<User>()
                .HasIndex(u => u.NIN)
                .IsUnique()
                .HasFilter("[NIN] IS NOT NULL");

            modelBuilder.Entity<Role>()
            .HasMany(r => r.UserRoles)
            .WithOne(ur => ur.Role)
            .HasForeignKey(ur => ur.RoleId)
            .IsRequired();

            modelBuilder.Entity<UserRoles>()
         .Property(ur => ur.IsDefaultRole)
         .HasDefaultValue(false);

            modelBuilder.Entity<UserOrganization>()
                .HasKey(uo => new { uo.UserId, uo.OrganizationCode });

            modelBuilder.Entity<FarmerOrganization>()
                .HasIndex(fo => new { fo.FarmerId, fo.OrganizationCode });

            modelBuilder.Entity<FarmerCooperative>()
                .HasIndex(fc => new { fc.FarmerId, fc.CooperativeId });

            modelBuilder.Entity<FarmerAgent>()
                .HasIndex(fa => new { fa.FarmerId, fa.AgentId });



            modelBuilder.Entity<UserOrganization>()
              .HasKey(uo => new
              {
                  uo.UserId,
                  uo.OrganizationCode
              });
            modelBuilder.Entity<UserOrganization>()
                .HasOne(uo => uo.User)
                .WithMany(u => u.UserOrganizations)
                .HasForeignKey(uo => uo.UserId);
            modelBuilder.Entity<OneTimePassword>()
    .HasIndex(x => new { x.UserId, x.Purpose, x.Target });

            modelBuilder.Entity<OneTimePassword>()
                .HasIndex(x => x.ExpiresAt);

            modelBuilder.Entity<OneTimePassword>()
                .HasIndex(x => x.Destination);


            modelBuilder.Entity<Farm>()
                .HasKey(f => f.Id);

            modelBuilder.Entity<Farm>()
                .Property(f => f.FarmPolygon)
                .HasColumnType("geography");


            modelBuilder.Entity<OrganizationAgentRole>()
                .HasOne(o => o.OrganizationRole)
                .WithMany()
                .HasForeignKey(o => o.RoleId)
                .OnDelete(DeleteBehavior.Restrict);



            modelBuilder.Entity<Organization>()
                        .ToTable("Organizations");
        }


        public DbSet<OneTimePassword> OneTimePasswords { get; set; }
        public DbSet<ActivityLog> ActivityLogs { get; set; }
        public DbSet<MemberShipAgent> MemberShipAgents { get; set; }
        public DbSet<UserDevice> UserDevices { get; set; }
        public DbSet<Business> Businesses { get; set; }
        public DbSet<UserOrganization> UserOrganizations { get; set; }
        public DbSet<Organization> Organizations { get; set; }
        public DbSet<BusinessWorker> BusinessWorkers { get; set; }

        public DbSet<PaymentProvider> PaymentProviders { get; set; }
        public DbSet<PaymentProviderParameter> PaymentProviderParameters { get; set; }
        public DbSet<Agent> Agents { get; set; }
        public DbSet<OrganizationRole> OrganizationRoles { get; set; }
        public DbSet<OrganizationAgentRole> OrganizationAgentRoles { get; set; }

        public DbSet<OrganizationAgent> OrganizationAgents { get; set; }
        public DbSet<MemberShip> MemberShips { get; set; }
        public DbSet<MemberShipType> MemberShipTypes { get; set; }
        public DbSet<OrganizationMembership> OrganizationMemberships { get; set; }
        public DbSet<Farmer> Farmers { get; set; }
        public DbSet<FarmerOrganization> FarmerOrganizations { get; set; }
        public DbSet<FarmerCooperative> FarmerCooperatives { get; set; }
        public DbSet<FarmerAgent> FarmerAgents { get; set; }
        public DbSet<FarmPlotDetails> FarmPlotDetails { get; set; }
        public DbSet<FarmFlagAuditTrail> FarmFlagAuditTrail { get; set; }
        public DbSet<FarmerImages> FarmerImages { get; set; }
        public DbSet<FarmActivityType> FarmActivityTypes { get; set; }
        public DbSet<FarmVisitationActivity> FarmVisitationActivities { get; set; }

        public DbSet<Entities.Common.States> States { get; set; }
        public DbSet<LGA> LGAs { get; set; }
        public DbSet<Ward> Wards { get; set; }
        public DbSet<FarmerValueChainItem> FarmerValueChainItems { get; set; }
        public DbSet<NomaOS.Onboarding.Infrastructure.Entities.Common.BulkUploadJob> BulkUploadJobs { get; set; }
        public DbSet<Farm> Farms { get; set; }
        public DbSet<FarmMappingAuditTrail> FarmMappingAuditTrails { get; set; }
        public DbSet<FarmLandDocument> FarmLandDocuments { get; set; }
        public DbSet<FarmAllocation> FarmAllocations { get; set; }
        public DbSet<FarmCoordinate> FarmCoordinates { get; set; }
        public DbSet<KYCDetails> KYCDetails { get; set; }
        public DbSet<Module> Modules { get; set; }
        public DbSet<BusinessLicenseModule> BusinessLicenseModules { get; set; }
        public DbSet<SystemModule> SystemModules { get; set; }
        public DbSet<BusinessLicense> BusinessLicenses { get; set; }
        public DbSet<BusinessBillingInvoice> BusinessBillingInvoices { get; set; }
        public DbSet<BusinessPayment> BusinessPayments { get; set; }
        public DbSet<UserBusiness> UserBusinesses { get; set; }
        public DbSet<MigrationTracker> MigrationTrackers { get; set; }
        public DbSet<OrganizationBusiness> OrganizationBusinesses { get; set; }
             public DbSet<BusinessSMSProvider> BusinessSMSProviders { get; set; }
        public DbSet<BusinessSMSProviderParameter> BusinessSMSProviderParameters { get; set; }
        public DbSet<SMSProviderParameter> SMSProviderParameters { get; set; }
        public DbSet<SMSProvider> SMSProvider { get; set; }
        public DbSet<RevokedToken> RevokedTokens { get; set; }
        public DbSet<CredentialResetAttempt> CredentialResetAttempts { get; set; }
        public DbSet<UserNotificationPreference> UserNotificationPreferences { get; set; }
    }
   
   
}
