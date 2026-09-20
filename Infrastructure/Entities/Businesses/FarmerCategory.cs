using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace Infrastructure.Entities.Businesses
{
    public class FarmerValueChainItem
    {
        public long Id { get; set; }
        public long FarmerId { get; set; }
        public string ValueChainType { get; set; } // Crop, Animal, Aquaculture
        public string ItemName { get; set; }

        public Farmer Farmer { get; set; }
    }  

}
