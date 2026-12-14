# Onboarding test suite

The test project targets the repository's .NET SDK from \`global.json\` and is included in
\`NomaOS.Onboarding.slnx\`. Tests use xUnit, FluentAssertions and Moq. The conventions follow the
focused fixtures used in the sibling \`input-as-a-service\` project, while keeping the onboarding
application's own operational and coverage contracts.

## Run the tests

Run the suite without the CI coverage wrapper:

\`\`\`bash
dotnet test Test/NomaOS.Test.csproj --configuration Release
\`\`\`

Run the same two-phase test and coverage gate used by CI:

\`\`\`bash
bash Test/run-tests-with-coverage.sh
\`\`\`

The CI runner writes TRX results and coverage reports under \`Test/TestResults/\`. The test project
keeps its existing **95% line and branch coverage threshold** for the explicitly scoped operational
API classes. Do not lower or remove that gate to make a test run pass; update the relevant tests or
coverage scope deliberately when production code changes.

Run one fixture while iterating:

\`\`\`bash
dotnet test Test/NomaOS.Test.csproj --configuration Release \\
  --filter "FullyQualifiedName~VaultSettingsTests"
\`\`\`

## Test organisation and conventions

- \`Unit/API\`: API health checks, Vault configuration, observability and startup contracts.
- \`Unit/Core\` and \`Unit/Infrastructure\`: isolated domain and infrastructure behaviour.
- \`Unit/Operations\`: deployment-tool behaviour and repository/workflow contracts.
- \`Integration\`: lightweight ASP.NET Core TestServer tests of the mapped HTTP endpoints.

Keep tests focused on one behaviour. Prefer xUnit \`[Fact]\` for a single case and \`[Theory]\` with
\`[InlineData]\` for input matrices. Use in-memory configuration for configuration resolution,
fixed timestamps or injected \`TimeProvider\` values for time-dependent behaviour, and mocks or
deterministic fake implementations for external dependencies.

Integration tests should exercise the production endpoint mapping with TestServer, but must not
require live SQL Server, Redis, Vault, AWS credentials, or outbound network access. Tests that
inspect checked-in deployment files or workflows belong in \`Unit/Operations\`; keep those source
contracts separate from tests that execute application behaviour.

The sibling input-financing service targets .NET 8 and has a smaller test project. Its package
versions and domain-specific tests are not copied here: this repository targets .NET 10 and keeps
its own API, operational-tool and deployment contracts.
