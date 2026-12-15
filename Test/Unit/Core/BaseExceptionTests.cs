using System.Net;
using NomaOS.Onboarding.Core.Enums;
using NomaOS.Onboarding.Core.Exceptions;

namespace NomaOS.Test.Unit.Core;

public class BaseExceptionTests
{
    [Theory]
    [InlineData(ExceptionType.BAD_REQUEST, HttpStatusCode.BadRequest, "INVALID_INPUT")]
    [InlineData(ExceptionType.ALREADY_EXIST, HttpStatusCode.Conflict, "ALREADY_EXIST")]
    [InlineData(ExceptionType.NO_RECORD_FOUND, HttpStatusCode.NotFound, "NO_RECORD_FOUND")]
    [InlineData(ExceptionType.UNAUTHORIZED, HttpStatusCode.Unauthorized, "UNAUTHORIZED")]
    [InlineData(ExceptionType.OPERATION_FAILED, HttpStatusCode.ExpectationFailed, "FAILED")]
    public void Constructor_MapsExceptionType_ToHttpStatusAndDefaultMessage(
        ExceptionType type,
        HttpStatusCode expectedStatus,
        string expectedMessage)
    {
        var ex = new BaseException(type);

        ex.HttpStatusCode.Should().Be(expectedStatus);
        ex.ExceptionMessage.Should().Be(expectedMessage);
        ex.Message.Should().Be(expectedMessage);
    }

    [Fact]
    public void Constructor_UsesCustomMessage_WhenProvided()
    {
        var ex = new BaseException(ExceptionType.BAD_REQUEST, "Phone is required");

        ex.HttpStatusCode.Should().Be(HttpStatusCode.BadRequest);
        ex.ExceptionMessage.Should().Be("Phone is required");
        ex.Message.Should().Be("Phone is required");
    }
}
