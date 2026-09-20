
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Infrastructure.Entities.Common;

namespace NomaOS.Onboarding.Infrastructure.Entities.Common
{
    public class User :  IdentityUser<Guid>
    {
        public string? FullName { get; set; }
        public string? FirstName { get; set; }
        public string? MiddleName { get; set; }
        public string? LastName { get; set; }
        public string? DateOfBirth { get; set; }
        public string? Gender { get; set; }
        public string? Address { get; set; }
        public string? State { get; set; }
        public string? Lga { get; set; }
        public string? Ward { get; set; }
        public string? NIN { get; set; }
        public string? BVN { get; set; }
        public bool IsPhoneVerified { get; set; } = false;
        public bool IsEmailVerified { get; set; } = false;
        public bool IsPinEnabled { get; set; } = false;
        public bool HasDefaultPassword { get; set; } = false;
        public bool HasDefaultPin { get; set; } = false;
        public bool IsNinVerified { get; set; } = false;
        public bool IsBvnVerified { get; set; } = false;
        public bool IsActive { get; set; } = true;
        public SignupMethod SignupMethod { get; set; } = SignupMethod.PhoneNumber; // enum: Email = 1, Phone = 2
        public string? OnboardingError { get; set; }
        public string? Salt { get; set; }       
        public string? Pin { get; set; }
        public string? PinEncrypt { get; set; }
        public string? SecurityNote { get; set; } //pwd
        public string? OTP { get; set; }
        public string? CreatedBy { get; set; }
        public DateTimeOffset CreatedOn { get; set; } = DateTimeOffset.Now;
        public bool IsModified { get; set; } = false;        
        public DateTimeOffset? ModifiedOn { get; set; }
        public string? ModifiedBy { get; set; }
        public bool IsDeleted { get; set; } = false;
        public DateTimeOffset? DeletedOn { get; set; }
        public string? DeletedBy { get; set; }
        public DateTimeOffset? LastLoginDate { get; set; } = DateTimeOffset.Now;        
        public ICollection<UserBusiness> UserBusinesses { get; set; } = new HashSet<UserBusiness>();       
        public ICollection<UserOrganization> UserOrganizations { get; set; }
        public ICollection<UserRoles> UserRoles { get; set; } = new List<UserRoles>();
   
    }

    public class UserLookupResult
    {
        public User User { get; set; } = null!;
        public bool MatchedById { get; set; }
        public bool MatchedByPhone { get; set; }
        public bool MatchedByEmail { get; set; }
    }
    public class UserBusiness
    {
        [Key]
        public long Id { get; set; }
        public string UserId { get; set; }
        public User User { get; set; }
        public long BusinessId { get; set; }
        public Business Business { get; set; }
        // Role within that tenant
        public string? Role { get; set; }  //admin, user, etc.

        // Is this the currently selected/default tenant?
        public bool IsDefault { get; set; }

        // Membership status
        public bool IsActive { get; set; } = true;

        // Invitation/audit
        public DateTimeOffset JoinedOn { get; set; }= DateTimeOffset.UtcNow;
        public string? InvitedBy { get; set; }
    }
    
    public class UserOrganization
    {
        [Key]
        public long Id { get; set; }
        public string UserId { get; set; }
        public User User { get; set; }
        public bool IsActive { get; set; } = true;
        public Organization Organization { get; set; }
        public long OrganizationId { get; set; }
        public string OrganizationCode { get; set; }
    }
   
    
    
}
