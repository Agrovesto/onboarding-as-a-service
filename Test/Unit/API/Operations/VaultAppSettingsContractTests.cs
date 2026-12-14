using System.Text.Json.Nodes;
using NomaOS.Test.Unit.Operations;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// Focused source-contract tests for the per-environment Vault declarations.
/// Runtime resolution and validation live in <see cref="VaultSettingsTests"/>; this fixture verifies
/// that the checked-in environment files point to the intended KV path and contain no credentials.
/// </summary>
public sealed class VaultAppSettingsContractTests
{
    [Theory]
    [InlineData("Production", "kv/onboarding/prod/appsetting", "prod")]
    [InlineData("Staging", "kv/onboarding/staging/appsetting", "staging")]
    public void Hosted_environment_declares_the_expected_vault_contract_without_credentials(
        string environment,
        string expectedPath,
        string expectedVaultEnvironment)
    {
        var file = $"API/appsettings.{environment}.json";
        var vault = JsonNode.Parse(Repo.Read(file))!["Vault"]!.AsObject();

        vault["Enabled"]!.GetValue<bool>().Should().BeTrue(file);
        vault["ServiceName"]!.GetValue<string>().Should().Be("onboarding", file);
        vault["Path"]!.GetValue<string>().Should().Be(expectedPath, file);
        vault["Environment"]!.GetValue<string>().Should().Be(expectedVaultEnvironment, file);

        foreach (var credential in new[]
                 {
                     "RoleId", "SecretId", "RoleID", "SecretID", "Token", "Address",
                 })
        {
            vault.ContainsKey(credential)
                .Should()
                .BeFalse($"{file} must not commit {credential}");
        }
    }

    [Fact]
    public void Development_uses_the_nonproduction_vault_path_without_committing_credentials()
    {
        const string file = "API/appsettings.Development.json";
        var vault = JsonNode.Parse(Repo.Read(file))!["Vault"]!.AsObject();

        vault["Path"]!.GetValue<string>().Should().Be("kv/onboarding/staging/appsetting");
        vault["ServiceName"]!.GetValue<string>().Should().Be("onboarding");

        foreach (var credential in new[] { "RoleId", "SecretId", "RoleID", "SecretID", "Token", "Address" })
        {
            vault.ContainsKey(credential)
                .Should()
                .BeFalse($"{file} must not commit {credential}");
        }
    }
}
