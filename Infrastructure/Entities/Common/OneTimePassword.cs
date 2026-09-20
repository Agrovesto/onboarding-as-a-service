using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Text;

namespace Infrastructure.Entities.Common
{
    public class OneTimePassword
    {
        [Key]
        public long Id { get; set; }
        public string UserId { get; set; }
        public User User { get; set; }
        public string CodeHash { get; set; } // NEVER store raw OTP
        public OtpTarget Target { get; set; } // Email | Phone
        public string Destination { get; set; }
        public OtpPurpose Purpose { get; set; }

        public DateTime ExpiresAt { get; set; }
        public DateTime? UsedAt { get; set; }

        public int AttemptCount { get; set; }
        public DateTime CreatedAt { get; set; }

        public bool IsUsed => UsedAt.HasValue;
    }

}
