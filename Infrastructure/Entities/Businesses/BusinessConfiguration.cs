using Infrastructure.Entities.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Text;

namespace Infrastructure.Entities.Businesses
{
    internal class BusinessConfiguration
    {
    }
  

    public class BusinessLicenseModule
    {
        [Key]

        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        public long BusinessLicenseId { get; set; }
        public BusinessLicense BusinessLicense { get; set; }

        public long SystemModuleId { get; set; }
        public SystemModule SystemModule { get; set; }

        public bool IsEnabled { get; set; } = true;

        public DateTimeOffset EnabledOn { get; set; }
            = DateTimeOffset.UtcNow;
    }
    public class SystemModule
    {
        [Key]

        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }
        public string Name { get; set; }
        public string Code { get; set; }
        public string Description { get; set; }
        public string? Icon { get; set; }
        public string? Route { get; set; }
        public int DisplayOrder { get; set; }
        public bool RequiresSubscription { get; set; }
    }
    public class BusinessLicense
    {
        [Key]

        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        public long BusinessId { get; set; }
        public Business Business { get; set; }

        // Optional reference/license key
        public string LicenseKey { get; set; }

        // Example:
        // Trial
        // Annual
        // Enterprise
        // WhiteLabel
        public string LicenseType { get; set; }

        // Start/end dates
        public DateTimeOffset StartDate { get; set; }
        public DateTimeOffset EndDate { get; set; }

        // Duration snapshot
        public int DurationInMonths { get; set; }

        // License status
        public bool IsActive { get; set; } = true;

        // Grace period support
        public int GracePeriodDays { get; set; } = 0;

        // Audit
        public DateTimeOffset CreatedOn { get; set; } = DateTimeOffset.UtcNow;
        public string CreatedBy { get; set; }

        // Renewal support
        public bool AutoRenew { get; set; } = false;

        // Optional feature control
        public ICollection<BusinessLicenseModule> Modules
        { get; set; }
     = new HashSet<BusinessLicenseModule>();

        // Payment/reference tracking
        public string? PaymentReference { get; set; }

        // Reason for deactivation
        public string? DeactivatedReason { get; set; }
    }

    public class BusinessBillingInvoice
    {
        public long Id { get; set; }

        public long BusinessId { get; set; }

        public decimal Amount { get; set; }

        public string Currency { get; set; }

        public string Status { get; set; }

        public DateTimeOffset DueDate { get; set; }

        public ICollection<BusinessPayment> BusinessPayments { get; set; }
    }

    public class BusinessPayment
    {
        public long Id { get; set; }

        public long BusinessBillingInvoiceId { get; set; }

        public decimal AmountPaid { get; set; }

        public string PaymentReference { get; set; }

        public string PaymentMethod { get; set; }

        public DateTimeOffset PaidOn { get; set; }
    }

}
