# Progress details for 02-update-packages

Updated packages to latest minor versions where safe and compatible with net10.0.

Changes made:
- API/API.csproj
  - AWSSDK.Extensions.NETCore.Setup: 4.0.101.2 -> 4.0.101.4
  - AWSSDK.SecretsManager: 4.0.100.12 -> 4.0.100.14
  - Microsoft.AspNetCore.OpenApi: 10.0.11 -> 10.0.12
- Infrastructure/Infrastructure.csproj
  - Microsoft.AspNetCore.Authentication.JwtBearer: 10.0.11 -> 10.0.12
  - Microsoft.AspNetCore.Identity.EntityFrameworkCore: 10.0.11 -> 10.0.12
  - Microsoft.EntityFrameworkCore.SqlServer: 10.0.11 -> 10.0.12
  - Microsoft.EntityFrameworkCore.Tools: 10.0.11 -> 10.0.12
- Test/Test.csproj
  - Microsoft.NET.Test.Sdk: 18.9.0 -> 18.10.1

Verification:
- Ran `dotnet restore` per project during updates — restore succeeded.
- No package conflicts detected.

Recommended next steps:
- Align coverlet.collector versions between test projects (6.0.4 vs 8.0.0)
- Run full solution build and fix any warnings introduced by package updates.
