using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Interfaces.Repositories;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Businesses.Input;
using NomaOS.Onboarding.Core.Models.Common;

using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using NomaOS.Onboarding.Infrastructure.ExternalServices.NotificationService;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using NomaOS.Onboarding.Infrastructure.Logic.Repositories;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Http.HttpResults;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;
using static NomaOS.Onboarding.Core.Models.Common.Constants;

namespace NomaOS.Onboarding.API.Controllers
{
    [Route("api/admin")]
    //[ApiController]
    [ApiExplorerSettings(IgnoreApi = true)]
    public class AdminController : BaseController
    {
        public AdminController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}
