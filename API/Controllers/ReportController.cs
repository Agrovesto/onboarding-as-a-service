using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.Models.Common.Dashboard;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using System.ComponentModel.DataAnnotations;
using Constants = NomaOS.Onboarding.Core.Models.Common.Constants;

namespace NomaOS.Onboarding.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class ReportController : BaseController
    {
        public ReportController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}
