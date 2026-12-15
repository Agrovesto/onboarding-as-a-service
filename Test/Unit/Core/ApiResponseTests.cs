using Agrovesto.Backend.Core.CoreUtils;
using Agrovesto.Backend.Core.Models.Businesses.Input;
using static Agrovesto.Backend.Core.CoreUtils.Constants;
// PagedResult lives in Core.Models.Businesses.Input

namespace NomaOS.Test.Unit.Core;

public class ApiResponseTests
{
    [Fact]
    public void Success_SetsSucceededTrue_AndSuccessCode()
    {
        var response = ApiResponse<string>.Success("payload", ResponseCodes.Success, "ok", "trace-1");

        response.Succeeded.Should().BeTrue();
        response.Data.Should().Be("payload");
        response.Message.Should().Be("ok");
        response.TraceId.Should().Be("trace-1");
        response.Code.Should().Be(ResponseCodes.Success);
        response.Errors.Should().BeNull();
    }

    [Fact]
    public void Fail_SetsSucceededFalse_AndFailedCode()
    {
        var response = ApiResponse<string>.Fail("boom", ResponseCodes.Failed, "trace-2");

        response.Succeeded.Should().BeFalse();
        response.Message.Should().Be("boom");
        response.TraceId.Should().Be("trace-2");
        response.Code.Should().Be(ResponseCodes.Failed);
        response.Data.Should().BeNull();
    }

    [Fact]
    public void ValidationFail_IncludesFieldErrors()
    {
        var errors = new Dictionary<string, string[]>
        {
            ["Phone"] = ["required", "invalid format"],
        };

        var response = ApiResponse<object>.ValidationFail(
            "validation failed",
            ResponseCodes.FailedValidation,
            errors,
            "trace-3");

        response.Succeeded.Should().BeFalse();
        response.Errors.Should().ContainKey("Phone");
        response.Errors!["Phone"].Should().HaveCount(2);
        response.Code.Should().Be(ResponseCodes.Failed);
    }

    [Fact]
    public void SuccessPaged_PopulatesPagingMetadata()
    {
        var paged = new PagedResult<string>
        {
            Data = new List<string> { "a", "b" },
            Count = 20,
            PageNumber = 2,
            PageSize = 10,
        };

        var response = ApiResponse<object>.SuccessPaged(paged, "page", ResponseCodes.Success, "t");

        response.Succeeded.Should().BeTrue();
        response.Count.Should().Be(20);
        response.PageNumber.Should().Be(2);
        response.PageSize.Should().Be(10);
        response.TotalPages.Should().Be(2); // Count/PageSize => ceil(20/10)
        response.Data.Should().BeEquivalentTo(new List<string> { "a", "b" });
    }
}


