using System.Text.Json.Nodes;
using NomaOS.Operations;
using Xunit;

namespace NomaOS.Test.Unit.Operations;

public sealed class DependencyGateTests
{
    [Fact]
    public void Audit_AllowsOnlyTheApprovedImageSharp311Exception()
    {
        var report = JsonNode.Parse("""
        {
          "projects": [
            {
              "path": "Shared/Agrovesto.Backend.Infrastructure/Agrovesto.Backend.Infrastructure.csproj",
              "frameworks": [
                {
                  "topLevelPackages": [
                    {
                      "id": "SixLabors.ImageSharp",
                      "resolvedVersion": "3.1.11",
                      "vulnerabilities": [{ "severity": "High" }]
                    }
                  ],
                  "transitivePackages": []
                }
              ]
            }
          ]
        }
        """);

        var count = BuildCommands.Audit(report);

        Assert.Equal(1, count);
    }

    [Fact]
    public void Audit_StillRejectsOtherVulnerablePackages()
    {
        var report = JsonNode.Parse("""
        {
          "projects": [
            {
              "path": "Shared/Agrovesto.Backend.Infrastructure/Agrovesto.Backend.Infrastructure.csproj",
              "frameworks": [
                {
                  "topLevelPackages": [
                    {
                      "id": "Example.Package",
                      "resolvedVersion": "1.0.0",
                      "vulnerabilities": [{ "severity": "Critical" }]
                    }
                  ],
                  "transitivePackages": []
                }
              ]
            }
          ]
        }
        """);

        var exception = Assert.Throws<RefusalException>(() => BuildCommands.Audit(report));

        Assert.Contains("Example.Package", exception.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void Audit_DoesNotExemptAnotherImageSharpVersion()
    {
        var report = JsonNode.Parse("""
        {
          "projects": [
            {
              "path": "Shared/Agrovesto.Backend.Infrastructure/Agrovesto.Backend.Infrastructure.csproj",
              "frameworks": [
                {
                  "topLevelPackages": [
                    {
                      "id": "SixLabors.ImageSharp",
                      "resolvedVersion": "3.2.0",
                      "vulnerabilities": [{ "severity": "High" }]
                    }
                  ],
                  "transitivePackages": []
                }
              ]
            }
          ]
        }
        """);

        var exception = Assert.Throws<RefusalException>(() => BuildCommands.Audit(report));

        Assert.Contains("SixLabors.ImageSharp", exception.Message, StringComparison.Ordinal);
    }
}
