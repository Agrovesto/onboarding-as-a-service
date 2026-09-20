using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Businesses.Agrovesto.Application.DTOs.Farms;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;

namespace NomaOS.Onboarding.API.Controllers.V2.Internal
{
    [Route("api/v2/profile")]
    [ApiController]
    [Authorize]
    public class ProfileController : BaseController
    {
        public ProfileController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}
