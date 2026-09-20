using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Repositories;
using NomaOS.Onboarding.Core.Interfaces.Services;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Businesses.Wallets.FCMBModels;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Infrastructure.Logic.Repositories;
using Microsoft.Extensions.Logging;
using Newtonsoft.Json;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;

namespace NomaOS.Onboarding.Infrastructure.Logic.Managers
{
    public interface ISettingsManager
    {
        Task<OrganizationConfigurationModel> GetByCodeAsync(BusinessRegistrationArgs args);
        //Task<IEnumerable<OrganizationConfigurationModel>> GetAllAsync();
        Task CreateOrUpdateOrgConfig(OrganizationConfigurationModel config, BusinessRegistrationArgs args);
        Task<MemberShipTypeModel?> GetMemberShipTypeById(long id);
        Task<List<MemberShipTypeModel>> GetMembershipTypes(BusinessRegistrationArgs args);
        Task<(bool status, MemberShipTypeModel data)> CreateUpdateMemberShipType(MemberShipTypeModel data, BusinessRegistrationArgs args);
        //Task UpdateAsync(OrganizationConfigurationModel config);
        //Task DeleteAsync(string orgId);
    }

    public class SettingsManager :ISettingsManager
    {
        private readonly ILogger<SettingsManager> _log;
        public SettingsManager(
            ILogger<SettingsManager> log)
        {
            _log = log;
        }

        public Task CreateOrUpdateOrgConfig(OrganizationConfigurationModel config, BusinessRegistrationArgs args)
        {
            throw new NotImplementedException();
        }

        public Task<(bool status, MemberShipTypeModel data)> CreateUpdateMemberShipType(MemberShipTypeModel data, BusinessRegistrationArgs args)
        {
            throw new NotImplementedException();
        }

        public Task<OrganizationConfigurationModel> GetByCodeAsync(BusinessRegistrationArgs args)
        {
            throw new NotImplementedException();
        }

        public Task<MemberShipTypeModel?> GetMemberShipTypeById(long id)
        {
            throw new NotImplementedException();
        }

        public Task<List<MemberShipTypeModel>> GetMembershipTypes(BusinessRegistrationArgs args)
        {
            throw new NotImplementedException();
        }
    }

}
