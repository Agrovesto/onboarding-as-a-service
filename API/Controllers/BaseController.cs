using NomaOS.Onboarding.Core.CoreUtils;
using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Exceptions;
using NomaOS.Onboarding.Core.Models.Businesses;
using NomaOS.Onboarding.Core.Models.Businesses.Input;
using NomaOS.Onboarding.Core.Models.Common;
using NomaOS.Onboarding.Core.V2.Onboarding;
using NomaOS.Onboarding.Infrastructure.Logic.Services;
using NomaOS.Onboarding.Infrastructure.Utilities;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Net.Http.Headers;
using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Text.Json;
using static NomaOS.Onboarding.Core.CoreUtils.Constants;

namespace NomaOS.Onboarding.API.Controllers
{
    //[ApiController]
    //[Authorize]
    // [ValidateModelFilter]
    public class BaseController : ControllerBase
    {
        private readonly IHttpContextAccessor _httpContextAccessor;
        protected const long MaxFileSizeBytes = 10 * 1024 * 1024; // 10 MB

        protected static readonly IReadOnlySet<string> AllowedExtensions =
     new HashSet<string>(StringComparer.OrdinalIgnoreCase) { ".xlsx", ".xls", ".csv" };
        public BaseController(IHttpContextAccessor httpContextAccessor)
        {
            _httpContextAccessor = httpContextAccessor;
        }
        protected static readonly string[] RolePriority = { "Agent", "MemberShip" };

        protected IActionResult? DetermineRoleViewAccess(SubscriptionQueryFilter filter)
        {
            // Organization is never itself a selectable "view" role 
            // only count the other roles as candidates.
            var eligibleRoles = new List<string>();

            if (CurrentUserRoles.Contains("Agent", StringComparer.OrdinalIgnoreCase))
                eligibleRoles.Add(UserType.Agent.ToString());

            
            if (CurrentUserRoles.Contains("MemberShip", StringComparer.OrdinalIgnoreCase))
                eligibleRoles.Add(UserType.MemberShip.ToString());

            if (CurrentUserRoles.Contains("Farmer", StringComparer.OrdinalIgnoreCase))
                eligibleRoles.Add(UserType.Farmer.ToString());

            var suppliedRole = filter.CurrentLoggedInUserRole;
            if(suppliedRole == "Organization")
                eligibleRoles.Add(UserType.Organization.ToString());

            // No eligible roles at all (e.g. pure Organization user, or no roles)
            if (eligibleRoles.Count == 0)
                return null; 

           
            if (eligibleRoles.Count == 1 && string.IsNullOrWhiteSpace(suppliedRole))
            {
                filter.CurrentLoggedInUserRole = eligibleRoles[0];
                return null;
            }

            if (eligibleRoles.Count > 1 && string.IsNullOrWhiteSpace(suppliedRole))
            {
                var response = ApiResponse<List<string>>.Fail(
                    "You belong to multiple roles. Please specify a role to continue.",
                    ResponseCodes.RoleSelectionRequired
                );
                response.Data = eligibleRoles;
                return Unauthorized(response);
            }

            var match = eligibleRoles.FirstOrDefault(r =>
                r.Equals(suppliedRole, StringComparison.OrdinalIgnoreCase));

            if (match == null)
            {
                return Unauthorized(ApiResponse<object>.Fail(
                    ResponseMessages.AccessDenied,
                    ResponseCodes.AccessDenied
                ));
            }

            filter.CurrentLoggedInUserRole = match;
            return null;
        }

        protected string RequireOrganizationCode(string? provided)
        {
            if (!string.IsNullOrEmpty(provided))
                return provided;

            var userOrgs = CurrentUserOrganizations;

            if (userOrgs.Count == 1)
                return userOrgs[0].OrganizationCode;

            if (userOrgs.Count == 0)
                throw new BaseException(ExceptionType.UNAUTHORIZED, ResponseMessages.AccessDenied);

            throw new BaseException(ExceptionType.UNAUTHORIZED,
                "You belong to multiple organizations. Please specify an organizationCode.");
        }

        protected IActionResult? RequireField(string value, string fieldName)
        {
            if (!string.IsNullOrEmpty(value)) return null;
            return BadRequest(new Response<Dictionary<string, string>>
            {
                Message = "Validation failed.",
                Succeeded = false,
                Data = new Dictionary<string, string> { { fieldName, $"{fieldName} is required" } }
            });
        }

        // For endpoints that always report Succeeded = true and derive Code from data presence
        protected Response<T> Wrap<T>(T data, string? successMessage = null, string? notFoundMessage = null)
        {
            bool hasValue = !EqualityComparer<T>.Default.Equals(data, default);

            return new Response<T>
            {
                Code = hasValue ? ResponseCodes.Success : ResponseCodes.Failed,
                Succeeded = true,
                Message = hasValue ? (successMessage ?? ResponseMessages.Successful) : (notFoundMessage ?? "No record found"),
                Data = data
            };
        }

        protected PagedListResponse<List<T>> WrapPaged<T>(PagedListResponse<List<T>> result, int pageNumber, int pageSize, string? message = null)
        {
            return new PagedListResponse<List<T>>
            {
                Code = ResponseCodes.Success,
                Succeeded = true,
                Message = message ?? (result.Count > 0 ? "Record Retrieved" : "No Records Found"),
                Data = result.Data,
                Count = result.Count,
                PageSize = pageSize,
                PageNumber = pageNumber
            };
        }   protected IActionResult? ValidateUploadFile(IFormFile file)
        {
            if (file is null || file.Length == 0)
                return Error("FILE_MISSING", "Please choose a file to upload before submitting.");

            if (file.Length > MaxFileSizeBytes)
                return Error("FILE_TOO_LARGE",
                    $"That file is too large. Please upload a file smaller than {MaxFileSizeBytes / (1024 * 1024)} MB.");

            var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
            if (!AllowedExtensions.Contains(extension))
                return Error("FILE_TYPE_INVALID",
                    "We couldn't read that file. Please upload a CSV or Excel file (.csv, .xlsx, .xls).");

            return null;
        }
        protected async Task<IActionResult> ExecuteAsync<T>(
            Func<Task<T>> action,
            Func<T, IActionResult> onSuccess)
        {
            try
            {
                var result = await action();
                return onSuccess(result);
            }
            catch (BaseException ex)
            {
                return StatusCode(400, new Response<string> { Message = ex.ExceptionMessage, Succeeded = false });
            }
            catch (Exception ex)
            {
                return StatusCode(400, new Response<string> { Message = ex.Message, Succeeded = false });
            }
        }

        protected Response<T> Success<T>(T data, string message = null, string code = ResponseCodes.Success)
        {
            return new Response<T>
            {
                Code = code,
                Succeeded = true,
                Message = message,
                Data = data
            };
        }

        protected PagedListResponse<List<T>> BuildPagedResponse<T>(
            PagedListResponse<List<T>> result, int pageNumber, int pageSize = 10)
        {
            return new PagedListResponse<List<T>>
            {
                Data = result.Data,
                Message = result.Message,
                Succeeded = result.Succeeded,
                Count = result.Count,
                PageNumber = pageNumber,
                PageSize = pageSize,
                Code = (result.Succeeded && result.Data != null)
                    ? Core.CoreUtils.Constants.ResponseCodes.Success
                    : Core.CoreUtils.Constants.ResponseCodes.Failed
            };
        }
        protected IActionResult ValidationProblemResponse()
        {
            return BadRequest(new Response<Dictionary<string, string>>()
            {
                Message = "Validation failed.",
                Succeeded = false,
                Data = ModelState
                    .Where(ms => ms.Value?.Errors.Any() == true)
                    .ToDictionary(
                        ms => ms.Key,
                        ms => string.Join("; ", ms.Value!.Errors.Select(e => e.ErrorMessage))
                    )
            });
        }

        protected ObjectResult Error(string code, string message, int statusCode = StatusCodes.Status400BadRequest)
        {
            return StatusCode(statusCode, new ApiErrorResponse
            {
                Code = code,
                Message = message
            });
        }
        public string? DomainHeader
        {
            get
            {
                var headers = _httpContextAccessor.HttpContext?.Request.Headers;
                var header = _httpContextAccessor.HttpContext?.Request.Headers["Domain"];
                if (string.IsNullOrEmpty(header)) return string.Empty;
                return header;
            }
        }

        protected JsonWebToken? TryReadJwt()
        {
            var token = Token;

            if (string.IsNullOrWhiteSpace(token))
                return null;

            var handler = new JsonWebTokenHandler();

            if (!handler.CanReadToken(token))
                return null;

            try
            {
                return handler.ReadJsonWebToken(token);
            }
            catch
            {
                return null;
            }
        }
        public string? CurrentUserId =>
    TryReadJwt()?
        .Claims.FirstOrDefault(x => x.Type.Equals("sub", StringComparison.OrdinalIgnoreCase))
        ?.Value;
        public string? CurrentUserEmail =>
            TryReadJwt()?
                .Claims.FirstOrDefault(x => x.Type.Equals("email", StringComparison.OrdinalIgnoreCase))
                ?.Value;
        public string? CurrentPhoneNumber =>
            TryReadJwt()?
                .Claims.FirstOrDefault(x => x.Type.Equals("PhoneNumber", StringComparison.OrdinalIgnoreCase))
                ?.Value;
     
        
        
        public string? CurrentUserRole
        {
            get
            {
                var jwt = TryReadJwt();
                if (jwt == null) return null;

                var roleClaim = jwt.Claims.FirstOrDefault(c =>
                    c.Type.Equals("http://schemas.microsoft.com/ws/2008/06/identity/claims/role",
                                  StringComparison.OrdinalIgnoreCase));

                if (roleClaim != null) return roleClaim.Value;

                roleClaim = jwt.Claims.FirstOrDefault(c => c.Type.Equals("Roles", StringComparison.OrdinalIgnoreCase));
                return roleClaim?.Value;
            }
        }
        public IEnumerable<string> CurrentUserRoles
        {
            get
            {
                var jwt = TryReadJwt();
                if (jwt == null) return Enumerable.Empty<string>();

                var roles = jwt.Claims
                    .Where(c =>
                        c.Type.Equals("http://schemas.microsoft.com/ws/2008/06/identity/claims/role",
                                      StringComparison.OrdinalIgnoreCase) ||
                        c.Type.Equals("Roles", StringComparison.OrdinalIgnoreCase))
                    .Select(c => c.Value)
                    .Distinct()
                    .ToList();

                return roles;
            }
        }
        public List<string> OrganizationCode
        {
            get
            {
                var jwt = TryReadJwt();
                if (jwt == null) return new List<string>();

                var claimValue = jwt.Claims
                    .FirstOrDefault(x => x.Type.Equals("Organizations", StringComparison.OrdinalIgnoreCase))
                    ?.Value;

                if (string.IsNullOrWhiteSpace(claimValue)) return new List<string>();

                try
                {
                    var organizations = JsonSerializer.Deserialize<List<OrganizationClaim>>(claimValue);
                    return organizations?.Select(o => o.OrganizationCode).ToList() ?? new List<string>();
                }
                catch
                {
                    return new List<string>();
                }
            }
        }
        public string Token
        {
            get
            {
                if (_httpContextAccessor.HttpContext?.Request.Headers.TryGetValue(HeaderNames.Authorization, out var tokenValues) == true)
                {
                    var token = tokenValues.ToString().Trim(); 

                    if (token.StartsWith("Bearer ", StringComparison.OrdinalIgnoreCase))
                    {
                        return token.Substring("Bearer ".Length).Trim(); 
                    }
                }
                return string.Empty;
            }
        }
        protected List<OrganizationClaim> CurrentUserOrganizations
        {
            get
            {
                var jwt = TryReadJwt();
                if (jwt == null)
                    return new List<OrganizationClaim>();

                var raw = jwt.Claims
                    .FirstOrDefault(x => x.Type.Equals("Organizations", StringComparison.OrdinalIgnoreCase))
                    ?.Value;

                if (string.IsNullOrWhiteSpace(raw))
                    return new List<OrganizationClaim>();

                try
                {
                    return JsonSerializer.Deserialize<List<OrganizationClaim>>(raw)
                           ?? new List<OrganizationClaim>();
                }
                catch (JsonException)
                {
                    return new List<OrganizationClaim>();
                }
            }
        }

        protected IActionResult? TryResolveOrganizationCode(string? suppliedCode, out string? resolvedCode)
        {
            var userOrgs = CurrentUserOrganizations;
            resolvedCode = null;

            // No organizations at all
            if (userOrgs.Count == 0)
                return null; // let caller decide — maybe this endpoint doesn't require an org

            // Single organization — auto-resolve, no need to ask
            if (userOrgs.Count == 1 && string.IsNullOrWhiteSpace(suppliedCode))
            {
                resolvedCode = userOrgs[0].OrganizationCode;
                return null;
            }

            // Multiple organizations, none supplied — force explicit selection
            if (userOrgs.Count > 1 && string.IsNullOrWhiteSpace(suppliedCode))
            {
                var response = ApiResponse<List<OrganizationClaim>>.Fail(
                    "You belong to multiple organizations. Please select one to continue.",
                    ResponseCodes.OrganizationSelectionRequired
                );
                response.Data = userOrgs; // set it directly if ApiResponse has a settable Data property
                return Unauthorized(response);
            }

            // Supplied code must match one of the user's organizations
            var match = userOrgs.FirstOrDefault(o =>
                o.OrganizationCode.Equals(suppliedCode, StringComparison.OrdinalIgnoreCase));

            if (match == null)
            {
                return Unauthorized(ApiResponse<object>.Fail(
                    ResponseMessages.AccessDenied,
                    ResponseCodes.AccessDenied
                ));
            }

            resolvedCode = match.OrganizationCode;
            return null;
        }
    
        public class OrganizationClaim
        {
            public string? OrganizationCode { get; set; }
            public string? OrganizationName { get; set; }
        }

    }

}
