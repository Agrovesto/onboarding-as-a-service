using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using NomaOS.Onboarding.API.Controllers;

namespace NomaOS.Test.Unit.API.Controllers;

public class DebugControllerTests
{
    private static DebugController CreateController(ClaimsPrincipal user)
    {
        var controller = new DebugController
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext { User = user },
            },
        };
        return controller;
    }

    [Fact]
    public void GetClaims_ReturnsOk_WithAuthenticationAndRoleFlags()
    {
        var identity = new ClaimsIdentity(
            new[]
            {
                new Claim(ClaimTypes.Name, "agent@agrovesto.com"),
                new Claim(ClaimTypes.Role, "Agent"),
                new Claim("tenant", "org-1"),
            },
            authenticationType: "TestAuth");
        var user = new ClaimsPrincipal(identity);

        var result = CreateController(user).GetClaims();

        var ok = result.Should().BeOfType<OkObjectResult>().Subject;
        ok.Value.Should().NotBeNull();

        // Anonymous projection — inspect via JSON round-trip for stability
        var json = System.Text.Json.JsonSerializer.Serialize(ok.Value);
        using var doc = System.Text.Json.JsonDocument.Parse(json);
        doc.RootElement.GetProperty("IsAuthenticated").GetBoolean().Should().BeTrue();
        doc.RootElement.GetProperty("IsAgent").GetBoolean().Should().BeTrue();
        doc.RootElement.GetProperty("IsOrganization").GetBoolean().Should().BeFalse();
        doc.RootElement.GetProperty("Name").GetString().Should().Be("agent@agrovesto.com");
        doc.RootElement.GetProperty("Claims").GetArrayLength().Should().BeGreaterThanOrEqualTo(2);
    }

    [Fact]
    public void GetClaims_ReturnsUnauthenticated_WhenNoIdentity()
    {
        var user = new ClaimsPrincipal(new ClaimsIdentity()); // not authenticated

        var result = CreateController(user).GetClaims();
        var ok = result.Should().BeOfType<OkObjectResult>().Subject;
        var json = System.Text.Json.JsonSerializer.Serialize(ok.Value);
        using var doc = System.Text.Json.JsonDocument.Parse(json);

        doc.RootElement.GetProperty("IsAuthenticated").GetBoolean().Should().BeFalse();
        doc.RootElement.GetProperty("IsAgent").GetBoolean().Should().BeFalse();
    }
}
