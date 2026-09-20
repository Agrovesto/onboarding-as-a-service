
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Logic.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace NomaOS.Onboarding.API.Controllers.V2.Internal
{
    [Route("api/[controller]")]
    [ApiController]
    [Authorize]
    public class BulkUploadController : BaseController
    {
        public BulkUploadController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}
