using Amazon.Rekognition.Model;
using Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Infrastructure.Entities.Common
{
    public class Business
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long BusinessId { get; set; }
        [Required]
        public string BusinessCode { get; set; }
        [Required]
        public string BusinessCodeSignage { get; set; }
        [Required]
        public string BusinessCodeSignageSalt { get; set; }
        public string UserId { get; set; }
        public string BusinessName { get; set; }
        public string ContactEmail { get; set; }
        public string? SupportEmail { get; set; }
        public string? DisputeEmail { get; set; }
        public string BusinessEmail { get; set; }
        public string PhoneNumber { get; set; }
        public string Address { get; set; }
        public string? State { get; set; }
        public string? Lga { get; set; }
        public string? Ward { get; set; }
        public string? Website { get; set; }
        public string? BVN { get; set; }
        public string? NIN { get; set; }
        public BusinessStatus BusinessStatus { get; set; } = BusinessStatus.Registered;
        public BusinessCategory Category { get; set; }
        //  public string KycCategory { get; set; }
        public string? BusinessLogo { get; set; }
        public string? PropagateUrl { get; set; }
        /*
         This map to business categories in the UI
         */
        public ICollection<BusinessWorker> BusinessWorkers { get; set; }

        public DateTimeOffset CreatedOn { get; set; } = DateTime.Now;
        public ICollection<User> users { get; set; } = new List<User>();
        public bool IsActive { get; set; } = true;
        public bool IsSuspended { get; set; } = false;
        public string? SuspensionReason { get; set; }

        public ICollection<BusinessLicense> Licenses { get; set; }
    = new HashSet<BusinessLicense>();
        public string? ThemeColor { get; set; }
        public string? SecondaryColor { get; set; }
        public string? FaviconUrl { get; set; }
        public string? CustomDomain { get; set; }
        public string? EmailSenderName { get; set; }
    }

}
