using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations.Schema;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using Infrastructure.Entities.Common;

namespace NomaOS.Onboarding.Infrastructure.Entities.Businesses
{
     public class Organization
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long OrganizationId { get; set; }

        public string? UserId { get; set; }

        public string? OrganizationCode { get; set; }

        public string? CompanyName { get; set; }

        public string? FullName { get; set; }

        public string? FirstName { get; set; }

        public string? LastName { get; set; }

        public string? PhoneNumber { get; set; }

        public string? ContactEmail { get; set; }

        public string? OrganizationEmail { get; set; }

        public string? OrganizationPhone { get; set; }

        public long? StateId { get; set; }

        public States? State { get; set; }

        public long? LgaId { get; set; }

        public LGA? LGA { get; set; }

        public string? CompanyAddress { get; set; }

        public string? CompanyType { get; set; }

        public string? CACNumber { get; set; }

        public string? RoleInOrganization { get; set; }

        public DateTimeOffset OnboardedOn { get; set; }

        public bool IsActive { get; set; } = true;

        public ICollection<OrganizationBusiness> OrganizationBusinesses { get; set; }
            = new List<OrganizationBusiness>();

        public string BusinessCode { get; set; }
    }
    public class OrganizationBusiness
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        public long OrganizationId { get; set; }
        public Organization Organization { get; set; }

        public long BusinessId { get; set; }
        public Business Business { get; set; }

        public bool IsActive { get; set; } = true;

        public DateTimeOffset CreatedOn { get; set; } = DateTimeOffset.UtcNow;
    }
}
