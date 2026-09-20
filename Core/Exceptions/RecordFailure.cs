using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Common.MandEService;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Core.Exceptions
{
    public static class Failure
    {
        public static void RecordFailure(
            BulkFarmerUploadResultDto result, BulkFarmerRowDto row, string reason)
        {
            result.Failed++;
            result.Errors.Add(new FarmerRowErrorDto
            {
                RowIndex = row.RowIndex,
                PhoneNumber = row.PhoneNumber ?? "(missing)",
                Reason = reason,
            });
        }
        
    }
}
