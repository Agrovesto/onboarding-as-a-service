using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace NomaOS.Onboarding.API.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class SettingsController : BaseController
    {
        public SettingsController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}
