using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Infrastructure.Entities.Common
{
    
    public class Module
    {
        public long Id { get; set; }
        public string Name { get; set; } // Sales, Trading, Inventory
        public string Code { get; set; } // SALES, TRD, INV
        public DateTimeOffset CreatedOn { get; set; } = DateTimeOffset.Now;
        public string? CreatedByUserId { get; set; }
        public string? BusinessCode { get; set; }
     
    }
   
}
