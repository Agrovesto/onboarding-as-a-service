using NomaOS.Onboarding.Core.Models.Common;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Core.Interfaces.Managers
{
    public interface IIdentityVerificationService
    {
        Task<BVNVerificationResponse<BVN_data, Verification>> VerifyBvn(BVNDataModel model);
        Task<NINDataVerificationResponse<NINData, Verification>> VerifyNIN(NINDataModel model);
    }
}
