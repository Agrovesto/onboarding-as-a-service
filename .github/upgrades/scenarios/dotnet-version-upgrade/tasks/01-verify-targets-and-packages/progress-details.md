# Progress details for 01-verify-targets-and-packages

Checked all project files for TargetFramework values and package references.

Findings:
- Projects already targeting net10.0: API/API.csproj, Core/Core.csproj, Infrastructure/Infrastructure.csproj, Test/Test.csproj (those are the ones with net10.0 entries)
- Projects remaining on net8.0: API/NomaOS.Onboarding.API.csproj, Core/NomaOS.Onboarding.Core.csproj, Infrastructure/NomaOS.Onboarding.Infrastructure.csproj, Test/NomaOS.Test.csproj
- No Directory.Build.props or Directory.Packages.props found.
- Noted package versions: Microsoft.Data.SqlClient 5.2.2, AWSSDK.Extensions.NETCore.Setup 4.0.101.2, CsvHelper 33.1.0, AfricasTalking.NET 1.2.4, Microsoft.AspNetCore.Authentication.JwtBearer 10.0.11, coverlet.collector mismatched versions between test projects (8.0.0 vs 6.0.4).

Actions recommended:
- Retarget net8.0 projects to net10.0 by updating their TargetFramework property in each csproj.
- Align coverlet.collector versions in test projects.
- Restore and build after changes to confirm no package compatibility issues.

