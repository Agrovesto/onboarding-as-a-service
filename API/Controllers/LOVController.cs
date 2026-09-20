using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Interfaces.Managers;
using NomaOS.Onboarding.Core.Interfaces.Services;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Infrastructure;
using NomaOS.Onboarding.Infrastructure.Entities.Common;
using NomaOS.Onboarding.Infrastructure.ExternalServices;
using NomaOS.Onboarding.Infrastructure.Logic.Managers;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;

namespace NomaOS.Onboarding.API.Controllers
{
    [Route("api/lov")]
    [ApiController]
    public class LOVController : ControllerBase
    {
        private readonly INigeriaStateImporterService _nigeriaStateImporterService;
        private readonly IIdentityVerificationService _verificationManager;
      //  private readonly IWebHostEnvironment _hostingEnvironment;
        private readonly INotificationService _smsService;
        private readonly ISettingsManager _settingsManager;

        public LOVController(
            IIdentityVerificationService verificationManager,
            INigeriaStateImporterService nigeriaStateImporterService,
             INotificationService smsService)
        {
            _nigeriaStateImporterService = nigeriaStateImporterService;
            _smsService = smsService;
            _verificationManager = verificationManager;

        }

        [HttpGet("membership-types")]

        public async Task<IActionResult> GetUsers([FromQuery] BusinessRegistrationArgs args)
        {
            try
            {

                var type = await _settingsManager.GetMembershipTypes(args);
                return Ok(new Response<List<MemberShipTypeModel>>()
                {
                    Code = (type != null) ? Core.CoreUtils.Constants.ResponseCodes.Success : Core.CoreUtils.Constants.ResponseCodes.Failed,


                    Succeeded = true,
                    Message = ResponseMessages.Successful,
                    Data = type
                });
            }
            catch (BaseException ex)
            {
                return StatusCode(400, new Response<string>
                {
                    Message = ex.ExceptionMessage,
                    Succeeded = false,

                });
            }
            catch (Exception ex)
            {
                return StatusCode(400, new Response<string>
                {
                    Message = ex.Message,
                    Succeeded = false,
                });
            }


        }

        [HttpGet("membership-type/{id}")]

        public async Task<IActionResult> GetUsers(long id)
        {
            try
            {

                var type = await _settingsManager.GetMemberShipTypeById(id);
                return Ok(new Response<MemberShipTypeModel>()
                {
                    Code = (type != null) ? Core.CoreUtils.Constants.ResponseCodes.Success : Core.CoreUtils.Constants.ResponseCodes.Failed,


                    Succeeded = true,
                    Message = ResponseMessages.Successful,
                    Data = type
                });
            }
            catch (BaseException ex)
            {
                return StatusCode(400, new Response<string>
                {
                    Message = ex.ExceptionMessage,
                    Succeeded = false,

                });
            }
            catch (Exception ex)
            {
                return StatusCode(400, new Response<string>
                {
                    Message = ex.Message,
                    Succeeded = false,
                });
            }


        }



        [HttpGet("nin/{nin}")]
        [ProducesResponseType(typeof(NINDataVerificationResponse<NINData, Verification>), 200)]
        [ProducesResponseType(typeof(NINDataVerificationResponse<NINData, Verification>), 400)]
        [ProducesResponseType(typeof(NINDataVerificationResponse<NINData, Verification>), 500)]
        public async Task<IActionResult> VerifyNIN(string nin)
        {
            if (!ModelState.IsValid)
            {
                var message = string.Join(" | ", ModelState.Values
                    .SelectMany(v => v.Errors)
                    .Select(e => e.ErrorMessage));

                return BadRequest(new Response<NINData>()
                {
                    Succeeded = false,
                    Message = message
                });
            }
            var sendRequest = await _verificationManager.VerifyNIN(new NINDataModel
            {
                number= nin,
            });
            return Ok(new Response<NINData>()
            {
                Code = sendRequest.response_code,
                Data = sendRequest.nin_data,
                Succeeded = sendRequest.status,
               // Message = sendRequest.verification,
                Message = sendRequest.detail
            });
        }


        [AllowAnonymous]
        [HttpGet("states")]
        [ProducesResponseType(200)]
        [ProducesResponseType(400)]
        [ProducesResponseType(422)]
        [ProducesResponseType(500)]
        public async Task<IActionResult> States()
        {
            try { 
            var request = await _nigeriaStateImporterService.GetStatesAsync();
            return Ok(new Response<List<StateModel>>()
            {
                Code = request == null ? ResponseCodes.NotSuccessful : ResponseCodes.Success,
                Succeeded = true,
                Message =  "Success",
                Data = request
            });
        }
            catch (BaseException ex)
            {
                return StatusCode(400, new Response<string>
                {
            Message = ex.ExceptionMessage,
                    Succeeded = false,

                });
            }
            catch (Exception ex)
            {
                return StatusCode(400, new Response<string>
                {
        Message = ex.Message,
                    Succeeded = false,
                });
            }
        }
        [AllowAnonymous]
        [HttpGet("lga/{stateId}")]
        [ProducesResponseType(200)]
        [ProducesResponseType(400)]
        [ProducesResponseType(422)]
        [ProducesResponseType(500)]
        public async Task<IActionResult> Cities(long stateId)
        {

            var request = await _nigeriaStateImporterService.GetLgasByState(stateId);

            return Ok(new Response<List<LGAModel>>()
            {
                Code = request == null ? ResponseCodes.NotSuccessful : ResponseCodes.Success,
                Succeeded = request != null,
                Message = request == null ? "Failed" : "Success",
                Data = request.Count > 0 ? request : null
            });
        }


        [AllowAnonymous]
        [HttpGet("wards/{lgaId}")]
        [ProducesResponseType(200)]
        [ProducesResponseType(400)]
        [ProducesResponseType(422)]
        [ProducesResponseType(500)]
        public async Task<IActionResult> Wards(long lgaId)
        {

            var request = await _nigeriaStateImporterService.GetWardsByLga(lgaId);

            return Ok(new Response<List<WardModel>>()
            {
                Code = request == null ? ResponseCodes.NotSuccessful : ResponseCodes.Success,
                Succeeded = request != null,
                Message = request == null ? "Failed" : "Success",
                Data = request.Count > 0 ? request : null
            });
        }


        [AllowAnonymous]
        [HttpPost("send-sms")]
        [ProducesResponseType(200)]
        [ProducesResponseType(400)]
        [ProducesResponseType(422)]
        [ProducesResponseType(500)]
        public async Task<IActionResult> SendSMS([FromQuery]string businessCode)
        {
            var messageBody = $"A new business  has been added to your merchant list for Farmer Management Platform." +
                        $"You can always reach out to the business using  ";


            var sms2 = await _smsService.HandleTermiiSMS(new TermiiSmsRequest
            {
                to = $"2349061562512",
                sms = messageBody
            }, businessCode);
        
            return Ok(new Response<(TermiiResponse response, bool status)>()
            {
                Code = ResponseCodes.Success,
                Succeeded = true,
                Message = "success",
                Data =sms2
            });
        }

    }
}
