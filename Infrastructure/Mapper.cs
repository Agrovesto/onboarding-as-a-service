using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.Models.Common.WalletServiceRequest;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Entities.Businesses;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Amazon.S3;
using DocumentFormat.OpenXml.Spreadsheet;
using Newtonsoft.Json;
using static Org.BouncyCastle.Math.EC.ECCurve;

using States = NomaOS.Onboarding.Infrastructure.Entities.Common.States;
using Infrastructure.Entities.Common;

namespace NomaOS.Onboarding.Infrastructure
{
    public static class Mapper
    {

        public static OnboardingRequestModel ToEntity(this UserModel model)
        {
            if (model == null) return null;
            return new OnboardingRequestModel
            {
                Id = model.Id,
                PhoneNumber = model.PhoneNumber,
                Email = model.Email,
            };
        }

        public static KYCDetails ToEntity(this NINData model)
        {
            if (model == null) return null;
            return new KYCDetails
            {
                // Id = model.Id,
                Birthcountry = model.birthcountry,
                Surname = model.surname,
                Birthdate = model.birthdate,
                Birthlga = model.birthlga,
                // Birthstate = model.sta,
                Firstname = model.firstname,
                Gender = model.gender,
                //LoggedOn = model.LoggedOn,
                //Maidenname = model.,
                Middlename = model.middlename,
                Number = model.nin,
                Phonenumber = model.telephoneno,
                Photourl = model.photo,
                Residentialaddress = model.residence_address,
                //    UserId = model.UserId,
                //  VerifiedBy = model.VerifiedBy
            };
        }
        public static KYCDetails ToEntity(this BVN_data model)
        {
            if (model == null) return null;
            return new KYCDetails
            {
                // Id = model.Id,

                Surname = model.lastName,
                Birthdate = model.dateOfBirth,
                Birthlga = model.lgaOfOrigin,
                Birthstate = model.stateOfOrigin,

                // Birthstate = model.sta,
                Firstname = model.firstName,
                Gender = model.gender,
                //LoggedOn = model.LoggedOn,
                //Maidenname = model.,
                Middlename = model.middleName,
                Number = model.nin,
                Phonenumber = model.phoneNumber1,

                Residentialaddress = model.residentialAddress,
                //    UserId = model.UserId,
                //  VerifiedBy = model.VerifiedBy
            };
        }

        public static Dictionary<string, decimal> SafeDeserializeContributions(string json)
        {
            if (string.IsNullOrWhiteSpace(json)) return new();

            try
            {
                var temp = JsonConvert.DeserializeObject<Dictionary<string, object>>(json);
                return temp.ToDictionary(
                    kvp => kvp.Key,
                    kvp =>
                    {
                        if (kvp.Value == null) return 0m;
                        if (decimal.TryParse(kvp.Value.ToString().Replace("%", ""), out var val))
                            return val;
                        return 0m;
                    });
            }
            catch
            {
                return new();
            }
        }

        public static StateModel Map(this States entity)
        {

            if (entity == null)
            {
                return null;
            }
            return new StateModel
            {
                // LGAs = entity.LGAs.Select(x => x.Map()).ToList(),
                State = entity.State,
                StateId = entity.StateId,
            };
        }
        public static States Map(this StateModel model)
        {

            if (model == null)
            {
                return null;
            }
            return new States
            {
                LGAs = model.LGAs.Select(x => x.Map()).ToList(),
                State = model.State,

            };
        }


        public static LGAModel Map(this LGA entity)
        {

            if (entity == null)
            {
                return null;
            }
            return new LGAModel
            {
                // Wards = entity.Wards.Select(x => x.Map()).ToList(),
                StatesStateId = entity.StatesStateId,
                LgaId = entity.LgaId,
                Name = entity.Name,
            };
        }
        public static LGA Map(this LGAModel model)
        {

            if (model == null)
            {
                return null;
            }
            return new LGA
            {
                Wards = model.Wards.Select(x => x.Map()).ToList(),
                StatesStateId = model.StatesStateId,
                //  LgaId = entity.LgaId,
                Name = model.Name,
            };
        }

        public static WardModel Map(this Ward entity)
        {

            if (entity == null)
            {
                return null;
            }
            return new WardModel
            {
                WardId = entity.WardId,
                Latitude = entity.Latitude,
                LgaId = entity.LgaId,
                Longitude = entity.Longitude,
                Name = entity.Name,
            };
        }
        public static Ward Map(this WardModel model)
        {

            if (model == null)
            {
                return null;
            }
            return new Ward
            {
                //WardId = entity.WardId,
                Latitude = model.Latitude,
                LgaId = model.LgaId,
                Longitude = model.Longitude,
                Name = model.Name,
            };
        }

    #region FarmMgt
        public static FarmPlotDetailsModel Map(this FarmPlotDetails entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new FarmPlotDetailsModel
            {
                FarmState = entity.FarmState,
                FarmerId = entity.FarmerId,
                FarmerName = entity.FarmerName,
                FarmLga = entity.FarmLga,
                FarmLocation = entity.FarmLocation,
                Id = entity.Id,
                Latitude1 = entity.Latitude1,
                Latitude2 = entity.Latitude2,
                Latitude3 = entity.Latitude3,
                Latitude4 = entity.Latitude4,
                Longitude1 = entity.Longitude1,
                Longitude2 = entity.Longitude2,
                Longitude3 = entity.Longitude3,
                Longitude4 = entity.Longitude4,
                AreaInDegress = entity.AreaInDegress,
                AreaInSqMetre = entity.AreaInSqMetre,
                AreaInHectare = entity.AreaInHectare,
                CoordinateTakenBy = entity.CoordinateTakenBy,
                CoordinateTakenByUserId = entity.CoordinateTakenByUserId,
                BelongToBusinessCode = entity.BelongToBusinessCode,
                CreatedOn = entity.CreatedOn,
                FarmWard = entity.FarmWard,
                OrganizationCode = entity.OrganizationCode,

                CoordinateOverlapWithFarmerIds = entity.CoordinateOverlapWithFarmerIds,
                FlaggedReason = entity.FlaggedReason,
                IsFarmFlaggedBySystem = entity.IsFarmFlaggedBySystem,
                UnflagFarm = entity.UnflagFarm,
                UnflaggedOn = entity.UnflaggedOn,
                AuditTrails = entity.AuditTrails.Select(x => x.Map()).ToList(),
                FarmUnflaggedByName = entity.FarmUnflaggedByName,
                FarmUnflaggedByUserId = entity.FarmUnflaggedByUserId,
            };
        }

        public static FarmPlotDetails Map(this FarmPlotDetailsModel model)
        {
            if (model == null)
            {
                return null;
            }
            return new FarmPlotDetails
            {
                FarmState = model.FarmState,
                FarmerId = model.FarmerId,
                FarmerName = model.FarmerName,
                FarmLga = model.FarmLga,
                FarmWard = model.FarmWard,
                FarmLocation = model.FarmLocation,
                Latitude1 = model.Latitude1,
                Latitude2 = model.Latitude2,
                Latitude3 = model.Latitude3,
                Latitude4 = model.Latitude4,
                Longitude1 = model.Longitude1,
                Longitude2 = model.Longitude2,
                Longitude3 = model.Longitude3,
                Longitude4 = model.Longitude4,
                BelongToBusinessCode = model.BelongToBusinessCode,
                AreaInDegress = model.AreaInDegress,
                AreaInSqMetre = model.AreaInSqMetre,
                AreaInHectare = model.AreaInHectare,
                CoordinateTakenBy = model.CoordinateTakenBy,
                CoordinateTakenByUserId = model.CoordinateTakenByUserId,
                CreatedOn = model.CreatedOn,

                OrganizationCode = model.OrganizationCode,

                CoordinateOverlapWithFarmerIds = model.CoordinateOverlapWithFarmerIds,
                FlaggedReason = model.FlaggedReason,
                IsFarmFlaggedBySystem = model.IsFarmFlaggedBySystem,
                UnflagFarm = model.UnflagFarm,
                UnflaggedOn = model.UnflaggedOn,
                AuditTrails = model.AuditTrails.Select(x => x.Map()).ToList(),
                FarmUnflaggedByName = model.FarmUnflaggedByName,
                FarmUnflaggedByUserId = model.FarmUnflaggedByUserId,
            };
        }

        public static FarmFlagAuditTrailModel Map(this FarmFlagAuditTrail entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new FarmFlagAuditTrailModel
            {
                Action = entity.Action,
                FarmPlotDetailsId = entity.FarmPlotDetailsId,
                PerformedByName = entity.PerformedByName,
                PerformedByUserId = entity.PerformedByUserId,
                PerformedOn = entity.PerformedOn,
                Remarks = entity.Remarks,
                Id = entity.Id,
            };
        }

        public static FarmFlagAuditTrail Map(this FarmFlagAuditTrailModel model)
        {
            if (model == null)
            {
                return null;
            }
            return new FarmFlagAuditTrail
            {
                FarmPlotDetailsId = model.FarmPlotDetailsId,
                Action = model.Action,
                PerformedByName = model.PerformedByName,
                PerformedByUserId = model.PerformedByUserId,
                PerformedOn = model.PerformedOn,
                Remarks = model.Remarks,
            };
        }






        public static FarmActivityTypeModel Map(this FarmActivityType entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new FarmActivityTypeModel
            {
                Description = entity.Description,
                Id = entity.Id,
                Name = entity.Name,
                BelongToBusinessCode = entity.BelongToBusinessCode,

                OrganizationCode = entity.OrganizationCode
            };
        }

        public static FarmActivityType Map(this FarmActivityTypeModel model)
        {
            if (model == null)
            {
                return null;
            }
            return new FarmActivityType
            {
                Description = model.Description,
                Name = model.Name,

                OrganizationCode = model.OrganizationCode,
                BelongToBusinessCode = model.BelongToBusinessCode,
            };
        }

        public static FarmVisitationActivityModel Map(this FarmVisitationActivity entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new FarmVisitationActivityModel
            {
                FarmActivityId = entity.FarmActivityId,
                CreatedBy = entity.CreatedBy,
                CreatedOn = entity.CreatedOn,
                Description
                = entity.Description,
                FarmerName = entity.FarmerName,
                FarmerUserId = entity.FarmerUserId,
                Id = entity.Id,
                OfficerInChargeId = entity.OfficerInChargeId,
                Recommendation = entity.Recommendation,
                CooperativeId = entity.CooperativeId,
                BelongToBusinessCode = entity.BelongToBusinessCode,
                OfficerName = entity.OfficerName,
                FarmerLabourCost = entity.FarmerLabourCost,
                InputCost = entity.InputCost,
                FarmerTransportCost = entity.FarmerTransportCost,
                OtherCost = entity.OtherCost,
                TotalCost = entity.TotalCost,
                InputQuantity = entity.InputQuantity,
                InputType = entity.InputType,
                SupportingImageUrl = entity.SupportingImageUrl,
                OrganizationCode = entity.OrganizationCode
            };
        }

        public static FarmVisitationActivity Map(this FarmVisitationActivityModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new FarmVisitationActivity
            {
                FarmActivityId = model.FarmActivityId,
                CreatedBy = model.CreatedBy,
                CreatedOn = model.CreatedOn,
                Description
                = model.Description,
                FarmerName = model.FarmerName,
                FarmerUserId = model.FarmerUserId,
                CooperativeId = model.CooperativeId,
                BelongToBusinessCode = model.BelongToBusinessCode,
                OfficerInChargeId = model.OfficerInChargeId,
                Recommendation = model.Recommendation,
                OfficerName = model.OfficerName,
                FarmerLabourCost = model.FarmerLabourCost,
                InputCost = model.InputCost,
                FarmerTransportCost = model.FarmerTransportCost,
                OtherCost = model.OtherCost,
                TotalCost = model.TotalCost,
                InputQuantity = model.InputQuantity,
                InputType = model.InputType,
                SupportingImageUrl = model.SupportingImageUrl,
                OrganizationCode = model.OrganizationCode
            };
        }
        #endregion FarmMgt

      
        #region userMgt
        public static FarmerImagesModel Map(this FarmerImages entities)
        {
            if (entities == null) { return null; }
            return new FarmerImagesModel
            {
                BelongToBusinessCode = entities.BelongToBusinessCode,
                FarmerUserId = entities.FarmerUserId,
                Id = entities.Id,
                ImageName = entities.ImageName,
                ImageKey = entities.IMageKey,

                OrganizationCode = entities.OrganizationCode
            };
        }
        public static FarmerImages Map(this FarmerImagesModel model)
        {
            if (model == null) { return null; }
            return new FarmerImages
            {
                BelongToBusinessCode = model.BelongToBusinessCode,
                FarmerUserId = model.FarmerUserId,
                ImageName = model.ImageName,
                IMageKey = model.ImageKey,

                OrganizationCode = model.OrganizationCode
            };
        }
        public static FarmerModel Map(this Farmer entities)
        {
            if (entities == null) { return null; }
            return new FarmerModel
            {
                Id = entities.Id,
                Location = entities.Location,
                Name = entities.Name,
                Email = entities.Email,
                PhoneNumber = entities.PhoneNumber,
                UserId = entities.UserId,
                OnBoardedOn = entities.OnBoardedOn,

                DateOfBirth = entities.DateOfBirth,
                Gender = entities.Gender,
                BelongToBusinessCode = entities.BelongToBusinessCode,
                State = entities.State,
                Lga = entities.Lga,
                OnboardedByUserId = entities.OnboardedByUserId,
                // BelongToCooperativeId = entities.BelongToCooperativeId,
                Ward = entities.Ward,
                //   OrganizationCode = entities.OrganizationCode,
                FarmerCategory = entities.FarmerCategory,
                HighestLevelOfEducation = entities.HighestLevelOfEducation,
                YearsInAgric = entities.YearsInAgric,
                Level = EnumExtensions.GetDisplayName(entities.Level)
            };
        }

        public static Farmer Map(this FarmerModel model)
        {
            if (model == null) return null;

            return new Farmer
            {
                // Id = model.Id,
                Location = model.Location,
                Name = model.Name,
                Email = model.Email,
                UserId = model.UserId,
                OnBoardedOn = model.OnBoardedOn,
                BelongToBusinessCode = model.BelongToBusinessCode,
                State = model.State,
                Lga = model.Lga,
                OnboardedByUserId = model.OnboardedByUserId,
                PhoneNumber = model.PhoneNumber,
                DateOfBirth = model.DateOfBirth,
                Gender = model.Gender,
                // BelongToCooperativeId = model.BelongToCooperativeId, // remove this
                Ward = model.Ward,
                // OrganizationCode = model.OrganizationCode,
                FarmerCategory = model.FarmerCategory,
                HighestLevelOfEducation = model.HighestLevelOfEducation,
                YearsInAgric = model.YearsInAgric
            };
        }

        public static FarmerMembershipModel ViewMap(this MemberShip entities)
        {
            if (entities == null) { return null; }
            return new FarmerMembershipModel
            {
                Id = entities.Id,
                Location = entities.Location,
                Name = entities.Name,
                Email = entities.Email,
                PhoneNumber = entities.ContactPerson,
                UserId = entities.UserId,

                State = entities.State,
                Lga = entities.Lga,
                ContactPerson = entities.ContactPerson,
                Ward = entities.Ward,
                IsLeaderAFarmer = entities.IsLeaderAFarmer,
                MemberShipTypeId = entities.MemberShipTypeId,
                Tier = EnumExtensions.GetDisplayName(entities.TierLevel)
            };
        }
        public static MemberShipModel Map(this MemberShip entities)
        {
            if (entities == null) { return null; }
            return new MemberShipModel
            {
                Id = entities.Id,
                Location = entities.Location,
                Name = entities.Name,
                Email = entities.Email,
                PhoneNumber = entities.ContactPerson,
                UserId = entities.UserId,
                OnBoardedOn = entities.OnBoardedOn,
                State = entities.State,
                Lga = entities.Lga,
                BelongToBusinessCode = entities.BelongToBusinessCode,
                ContactPerson = entities.ContactPerson,
                //  IsAssignedToAgentId = entities.IsAssignedToAgentId,
                HasbeenAssignedAgent = entities.HasbeenAssignedAgent,
                Ward = entities.Ward,
                // OrganizationCode = entities.OrganizationCode,
                MembershipLeaderMiddleName = entities.MembershipLeaderMiddleName,
                MembershipLeaderFirstName = entities.MembershipLeaderFirstName,
                MembershipLeaderLastName = entities.MembershipLeaderLastName,
                MembershipLeaderGender = entities.MembershipLeaderGender,
                OnboardedById = entities.OnboardedById,
                IsLeaderAFarmer = entities.IsLeaderAFarmer,
                MemberShipTypeId = entities.MemberShipTypeId,
                Tier = EnumExtensions.GetDisplayName(entities.TierLevel)
            };
        }

        public static MemberShip Map(this MemberShipModel model)
        {
            if (model == null) { return null; }
            return new MemberShip
            {
                // Id = model.Id,
                Location = model.Location,
                Name = model.Name,
                Email = model.Email,
                ContactPerson = model.PhoneNumber,
                UserId = model.UserId,
                State = model.State,
                Lga = model.Lga,
                BelongToBusinessCode = model.BelongToBusinessCode,
                IsLeaderAFarmer = model.IsLeaderAFarmer,
                MembershipLeaderMiddleName = model.MembershipLeaderMiddleName,
                MembershipLeaderFirstName = model.MembershipLeaderFirstName,
                MembershipLeaderLastName = model.MembershipLeaderLastName,
                MembershipLeaderGender = model.MembershipLeaderGender,
                // IsAssignedToAgentId = model.IsAssignedToAgentId,
                PhoneNumber = model.PhoneNumber,
                OnBoardedOn = model.OnBoardedOn,
                HasbeenAssignedAgent = model.HasbeenAssignedAgent,
                Ward = model.Ward,
                //OrganizationCode = model.OrganizationCode,
                OnboardedById = model.OnboardedById,
                MemberShipTypeId = model.MemberShipTypeId,
                TierLevel = model.Tier.ToEnum<Tier>(),

            };
        }

        public static MemberShipTypeModel Map(this MemberShipType entities)
        {
            if (entities == null) { return null; }
            return new MemberShipTypeModel
            {
                Id = entities.Id,
                Name = entities.Name,
                Description = entities.Description,
                CreatedBy = entities.CreatedBy
            };
        }

        public static MemberShipType Map(this MemberShipTypeModel model)
        {
            if (model == null) { return null; }
            return new MemberShipType
            {
                // Id = model.Id,
                Name = model.Name,
                Description = model.Description,
                CreatedBy = model.CreatedBy

            };
        }

        public static AgentModel Map(this Agent entities)
        {
            if (entities == null) { return null; }
            return new AgentModel
            {
                Id = entities.Id,
                Location = entities.Location,
                Name = entities.Name,
                Email = entities.Email,
                PhoneNumber = entities.PhoneNumber,
                UserId = entities.UserId,
                OnBoardedOn = entities.OnBoardedOn,
                State = entities.State,
                Lga = entities.Lga,
                BelongToBusinessCode = entities.BelongToBusinessCode,
                SupervisorUserId = entities.SupervisorUserId,
                Ward = entities.Ward,
                //  OrganizationCode = entities.OrganizationCode
            };
        }

        public static Agent Map(this AgentModel model)
        {
            if (model == null) { return null; }
            return new Agent
            {
                // Id = model.Id,
                Location = model.Location,
                Name = model.Name,
                Email = model.Email,
                UserId = model.UserId,
                State = model.State,
                Lga = model.Lga,
                BelongToBusinessCode = model.BelongToBusinessCode
                ,
                PhoneNumber = model.PhoneNumber,
                OnBoardedOn = model.OnBoardedOn,
                SupervisorUserId = model.SupervisorUserId,
                Ward = model.Ward,
                //  OrganizationCode = model.OrganizationCode
            };
        }


        #endregion userMgt

        #region Business

        public static OrganizationRoleModel ViewMap(this OrganizationRole entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new OrganizationRoleModel
            {
                Id = entity.Id,
                Description = entity.Description,
                OrganizationId = entity.OrganizationId,
                BusinessCode = entity.BusinessCode,
                RoleName=entity.RoleName
            };
        }

        public static OrganizationRole Map(this OrganizationRoleModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new OrganizationRole
            {
                Description = model.Description,
                OrganizationId = model.OrganizationId,
                BusinessCode = model.BusinessCode,
                RoleName = model.RoleName
            };
        }


           public static Organization Map(this OrganizationModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new Organization
            {
                BusinessCode = model.BusinessCode,
                FullName = model.ContacPerson,
                ContactEmail = model.ContactEmail,
                OrganizationCode = model.OrganizationCode,
                CompanyAddress = model.Location,
                OrganizationEmail = model.OrganizationEmail,
                CompanyName = model.OrganizationName,
                PhoneNumber = model.Contact
            };
        }
        public static OrganizationModel Map(this Organization entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new OrganizationModel
            {
                BusinessCode = entity.BusinessCode,
                ContacPerson = entity.FullName,
                ContactEmail = entity.ContactEmail,
                OrganizationCode = entity.OrganizationCode,
                Location = entity.CompanyAddress,
                OrganizationEmail = entity.OrganizationEmail,
                OrganizationName = entity.CompanyName,
                OrganizaionId = entity.OrganizationId,
                Contact = entity.PhoneNumber
            };
        }
        public static Business Map(this BusinessModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new Business
            {

                Address = model.Address,

                BusinessCode = model.BusinessCode,
                BusinessEmail = model.BusinessEmail,
                BusinessName = model.BusinessName,
                BusinessStatus = model.BusinessStatus,
                ContactEmail = model.ContactEmail,
                DisputeEmail = model.DisputeEmail,
                PhoneNumber = model.PhoneNumber,
                SupportEmail = model.SupportEmail,
                BusinessId = model.BusinessId,
                Category = model.Category,
                Website = model.Website,
                BVN = model.BVN,
                NIN = model.NIN,
                BusinessLogo = model.BusinessLogo,
                BusinessCodeSignage = model.BusinessCodeSignage,
                BusinessCodeSignageSalt = model.BusinessCodeSignageSalt,
                PropagateUrl = model.PropagateUrl
            };
        }

        public static BusinessLoadModel ViewMap(this BusinessModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new BusinessLoadModel
            {

                Address = model.Address,

                BusinessCode = model.BusinessCode,
                BusinessEmail = model.BusinessEmail,
                BusinessName = model.BusinessName,

                PhoneNumber = model.PhoneNumber,
                Website = model.Website,

                BusinessLogo = model.BusinessLogo,
                PropagateUrl = model.PropagateUrl
            };
        }



        public static BusinessModel Map(this Business entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new BusinessModel
            {
                BusinessId = entity.BusinessId,
                Address = entity.Address,
                BusinessCode = entity.BusinessCode,
                BusinessEmail = entity.BusinessEmail,
                BusinessName = entity.BusinessName,
                BusinessStatus = entity.BusinessStatus,
                ContactEmail = entity.ContactEmail,
                DisputeEmail = entity.DisputeEmail,
                PhoneNumber = entity.PhoneNumber,
                Category = entity.Category,
                SupportEmail = entity.SupportEmail,
                Website = entity.Website,
                BVN = entity.BVN,
                BusinessLogo = entity.BusinessLogo,
                NIN = entity.NIN,
                UserId = entity.UserId,
                BusinessCodeSignage = entity.BusinessCodeSignage,
                BusinessCodeSignageSalt = entity.BusinessCodeSignageSalt,
                PropagateUrl = entity.PropagateUrl
            };
        }
        public static BusinessWorker Map(this BusinessWorkerModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new BusinessWorker
            {
                BusinessId = model.BusinessId,
                UserId = model.UserId,
                BusinessWorkerId = model.BusinessWorkerId,

                OrganizationCode = model.OrganizationCode
            };
        }

        public static BusinessWorkerModel Map(this BusinessWorker entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new BusinessWorkerModel
            {

                BusinessWorkerId = entity.BusinessWorkerId,
                BusinessId = entity.BusinessId,
                UserId = entity.UserId,

                OrganizationCode = entity.OrganizationCode
            };
        }



        #endregion Business
         #region RoleMgt
        public static Role Map(this RoleModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new Role
            {
                Descriptions = model.RoleDescription,
                Name = model.RoleName,
                IsAvailableToBusiness = model.IsAvailableToBusiness
            };
        }

        public static RoleModel Map(this Role entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new RoleModel
            {
                RoleId = entity.Id.ToString(),
                RoleDescription = entity.Descriptions,
                RoleName = entity.Name,
                IsAvailableToBusiness = entity.IsAvailableToBusiness
            };
        }
        #endregion RoleMgt

        #region Admin Mgt
        public static UserViewModel ViewMap(this UserModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new UserViewModel
            {


                CreatedBy = model.CreatedBy,
                CreatedOn = model.CreatedOn,
                Email = model.Email,
                LastLoginDate = model.LastLoginDate,
                PhoneNumber = model.PhoneNumber,
                Name = model.FirstName,
                UserType = model.UserType,
                BusinessCode = model.BusinessCode,
                //Gender=model.Gender,
                //DateOfBirth=model.DateOfBirth,
                Id = model.Id,
                IsActive = model.IsActive,

                OrganizationCode = model.OrganizationCode
                //Lga=model.Lga,
                //Location=model.Location,
                //State=model.State
            };
        }
        public static User Map(this UserModel model)
        {
            if (model == null)
            {
                return null;
            }

            return new User
            {
                OTP = model.OTP,
                Salt = model.Salt,
                CreatedBy = model.CreatedBy,
                CreatedOn = model.CreatedOn,
                ModifiedOn = model.DateModified,
                Email = model.Email,
                LastLoginDate = model.LastLoginDate,
                ModifiedBy = model.ModifiedBy,
                SecurityNote = model.Password,
                PhoneNumber = model.PhoneNumber,
                Pin = model.Pin,
                UserName = model.Email,
                FullName = model.Name,
            };
        }

        public static UserModel Map(this User entity)
        {
            if (entity == null)
            {
                return null;
            }

            return new UserModel
            {
                OTP = entity.OTP,
                Salt = entity.Salt,
                CreatedBy = entity.CreatedBy,
                CreatedOn = entity.CreatedOn,
                DateModified = entity.ModifiedOn,
                Email = entity.Email,
                LastLoginDate = entity.LastLoginDate,
                ModifiedBy = entity.ModifiedBy,
                Password = entity.SecurityNote,
                PhoneNumber = entity.PhoneNumber,
                Pin = entity.Pin,
                  IsActive = entity.IsActive,
                Id = entity.Id.ToString(),
                FirstName = entity.FullName,
            };
        }
        #endregion Mgt


      
        #region farmercategory


        #endregion farmercategory

        #region SMS
        public static SMSProvider Map(this SMSProviderModel model)
        {
            if (model == null)
            {
                return null;
            }
            return new SMSProvider()
            {
                Code = model.Code,
                Name = model.Name,
                ProviderId = model.ProviderId,
                SMSProviderParameters = model.SMSProviderParameters.Select(x => x.Map()).ToList(),
                Status = model.Status.ToString()
            };
        }

        public static SMSProviderModel Map(this SMSProvider entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new SMSProviderModel()
            {
                Code = entity.Code,
                Name = entity.Name,
                ProviderId = entity.ProviderId,
                SMSProviderParameters = entity.SMSProviderParameters.Select(x => x.Map()).ToList(),
                Status = entity.Status
            };
        }
        public static SMSProviderParameter Map(this SMSProviderParameterModel model)
        {
            return new SMSProviderParameter()
            {
                Description = model.Description,
                Key = model.Key,
                ParameterId = model.ParameterId,
                SMSProviderProviderId = model.ProviderId,
                Value = model.Value,
                Env = Enum.GetName(typeof(Env), model.Env)//model.Env.ToString()
            };
        }
        public static SMSProviderParameterModel Map(this SMSProviderParameter model)
        {
            return new SMSProviderParameterModel()
            {
                Description = model.Description,
                Key = model.Key,
                ParameterId = model.ParameterId,
                ProviderId = model.SMSProviderProviderId,
                Value = model.Value,
                Env = model.Env.ToEnum<Env>()
            };
        }
        public static BusinessSMSProviderModel Map(this BusinessSMSProvider entity)
        {
            if (entity == null) return null;

            return new BusinessSMSProviderModel
            {
                BusinessSMSProviderId = entity.BusinessSMSProviderId,
                BusinessCode = entity.BusinessCode,
                ProviderId = entity.ProviderId,
                Status = entity.Status,
                IsDefault = entity.IsDefault,
                SMSProvider = entity.SMSProvider?.Map(),
                Parameters = entity.Parameters?.Select(p => p.Map()).ToList() ?? new()
            };
        }

        public static BusinessSMSProvider Map(this BusinessSMSProviderModel model)
        {
            if (model == null) return null;

            return new BusinessSMSProvider
            {
                BusinessSMSProviderId = model.BusinessSMSProviderId,
                BusinessCode = model.BusinessCode,
                ProviderId = model.ProviderId,
                Status = model.Status.ToString(),
                IsDefault = model.IsDefault
            };
        }

        public static BusinessSMSProviderParameterModel Map(this BusinessSMSProviderParameter entity)
        {
            if (entity == null) return null;

            return new BusinessSMSProviderParameterModel
            {
                ParameterId = entity.ParameterId,
                Key = entity.Key,
                Value = entity.Value,
                Description = entity.Description,
                BusinessSMSProviderId = entity.BusinessSMSProviderId,
                Env = Enum.Parse<Env>(entity.Env)
            };
        }

        public static BusinessSMSProviderParameter Map(this BusinessSMSProviderParameterModel model)
        {
            if (model == null) return null;

            return new BusinessSMSProviderParameter
            {
                ParameterId = model.ParameterId,
                Key = model.Key,
                Value = model.Value,
                Description = model.Description,
                BusinessSMSProviderId = model.BusinessSMSProviderId,
                Env = model.Env.ToString()
            };
        }

        #endregion SMS

        #region IdentityPass
        public static IdentityVerificationProvider Map(this IdentityVerificationProviderModel model)
        {
            if (model == null)
            {
                return null;
            }
            return new IdentityVerificationProvider()
            {
                Code = model.Code,
                Name = model.Name,
                ProviderId = model.ProviderId,
                Parameters = model.Parameters.Select(x => x.Map()).ToList(),
                Status = model.Status
            };
        }

        public static IdentityVerificationProviderModel Map(this IdentityVerificationProvider entity)
        {
            if (entity == null)
            {
                return null;
            }
            return new IdentityVerificationProviderModel()
            {
                Code = entity.Code,
                Name = entity.Name,
                ProviderId = entity.ProviderId,
                Parameters = entity.Parameters.Select(x => x.Map()).ToList(),
                Status = entity.Status
            };
        }
        public static IdentityVerificationProviderParameter Map(this IdentityVerificationProviderParameterModel model)
        {
            return new IdentityVerificationProviderParameter()
            {
                Description = model.Description,
                Key = model.Key,
                ParameterId = model.ParameterId,
                ProviderId = model.ProviderId,
                Value = model.Value,
                Env = Enum.GetName(typeof(Env), model.Env)//model.Env.ToString()
            };
        }
        public static IdentityVerificationProviderParameterModel Map(this IdentityVerificationProviderParameter model)
        {
            return new IdentityVerificationProviderParameterModel()
            {
                Description = model.Description,
                Key = model.Key,
                ParameterId = model.ParameterId,
                ProviderId = model.ProviderId,
                Value = model.Value,
                Env = model.Env.ToEnum<Env>()
            };
        }
        #endregion
    }
}
