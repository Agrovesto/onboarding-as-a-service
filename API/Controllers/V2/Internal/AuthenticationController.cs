using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Logic.Services;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity.Data;
using Microsoft.AspNetCore.Mvc;
using System;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;

namespace NomaOS.Onboarding.API.Controllers.V2.Internal
{
    [Route("api/v2/account")]
    [ApiController]
    public class AuthenticationController : BaseController
    {
        public AuthenticationController(IHttpContextAccessor httpContextAccessor) : base(httpContextAccessor)
        {
        }
    }
}

