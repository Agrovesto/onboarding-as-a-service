using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Models.Common;
using Google;
using Microsoft.AspNetCore.Hosting;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace NomaOS.Onboarding.Infrastructure.Logic.Services
{
    public class CredentialChangeService
    {
        private readonly IConfiguration _configuration;
        public CredentialChangeService(
            IConfiguration configuration)
        {

            _configuration = configuration;
        }

           }

}
