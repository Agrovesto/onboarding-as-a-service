using Microsoft.AspNetCore.Identity;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using Infrastructure.Entities.Common;

namespace NomaOS.Onboarding.Infrastructure.Entities.Common
{
    public class Role : IdentityRole<Guid>
    {
        public Role()
        {

        }
        public Role(string name, string descriptions, bool isAvailableToBusiness) : base(name)
        {
            Descriptions = descriptions;
            IsAvailableToBusiness = isAvailableToBusiness;
        }
        public string Descriptions { get; set; }
        public bool IsAvailableToBusiness { get; set; }
        //add permission

        /// <summary>   
        /// Navigation property for the users in this role.
        /// </summary>
         public virtual ICollection<UserRoles> UserRoles { get; set; } = new List<UserRoles>();

      public long? BusinessId { get; set; }
        public Business Business { get; set; }
    }

    public class UserRoles : IdentityUserRole<Guid>
    {
        public bool IsDefaultRole { get; set; } = false;

        public User User { get; set; } = null!;
        public Role Role { get; set; } = null!;
    }
}
