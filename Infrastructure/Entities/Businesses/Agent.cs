using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Infrastructure.Entities.Businesses
{


   public class Agent
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }
        public string UserId { get; set; }
        public string? Name { get; set; }
        public string? Email { get; set; }
        public string? PhoneNumber { get; set; }
        public string? Location { get; set; }
        public string? State { get; set; }
        public string? Lga { get; set; }
        public string? Ward { get; set; }
       
        public string? BelongToBusinessCode { get; set; }  //which business
        public DateTimeOffset OnBoardedOn { get; set; } = DateTimeOffset.Now;
        public string? SupervisorUserId { get; set; }
        public string? OnboardedById { get; set; }
        public bool IsActive { get; set; } = true;
        public Tier TierLevel { get; set; }

    }

    public class OrganizationAgent //Agents that belong to organization
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]

        public long Id { get; set; }

        public long OrganizationId { get; set; }
        public Organization Organization { get; set; }
        public long AgentId { get; set; }
        public Agent Agent { get; set; }
        public ICollection<OrganizationAgentRole> Roles { get; set; }

        public DateTimeOffset AssignedOn { get; set; } = DateTimeOffset.Now;
        public string? AssignedByUserId { get; set; }
        public long? LocationId { get; set; } //warehouse/aggregration centre, distribution centre etc
        public bool IsActive { get; set; } = true;
        public bool IsPrimary { get; set; }
        public string? DeactivationReason { get; set; }
        public string? DeactivatedByUserId { get; set; }
        public DateTimeOffset? DeactivatedOn { get; set; }
    }
    public class OrganizationAgentRole
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]
        public long Id { get; set; }

        public long OrganizationAgentId { get; set; }
        public OrganizationAgent OrganizationAgent { get; set; }

        public long RoleId { get; set; }
        public OrganizationRole OrganizationRole { get; set; }

        public DateTimeOffset AssignedOn { get; set; } = DateTimeOffset.Now;
    }
    public class OrganizationRole
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]

        public long Id { get; set; }

        public long OrganizationId { get; set; }
        public Organization Organization { get; set; }

        public DateTimeOffset CreatedOn { get; set; } = DateTimeOffset.Now;
        public string RoleName { get; set; }
        public string Description { get; set; }

        public string BusinessCode { get; set; }
    }
 

    public class AgentActivity
    {
        [Key]
        [DatabaseGenerated(DatabaseGeneratedOption.Identity)]

        public long Id { get; set; }

        public long AgentId { get; set; }

        public string OrganizationCode { get; set; }

        public long? LocationId { get; set; }

        public string ActivityType { get; set; }

        public string? Description { get; set; }

        public DateTimeOffset CreatedOn { get; set; }
    }

   }
