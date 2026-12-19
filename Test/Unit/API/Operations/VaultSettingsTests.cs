using Microsoft.Extensions.Configuration;
using NomaOS.Onboarding.API.Operations;

namespace NomaOS.Test.Unit.API.Operations;

/// <summary>
/// Contract tests for the appsettings-declared Vault KV location.
///
/// Two things these tests deliberately pin down:
///   • a malformed declaration names the offending configuration key and NEVER echoes its value, because
///     the message reaches the fatal startup log;
///   • once a location is declared, the address and AppRole credentials are mandatory in every
///     environment — Development included. That uniform fail-closed behaviour is the point of the change.
/// </summary>
public sealed class VaultSettingsTests
{
    private const string Secret = "SENTINEL_NOT_A_REAL_SECRET_VALUE";
    private const string Address = "https://vault.sentinel.invalid:8200";

    private static IConfiguration Config(params (string Key, string? Value)[] pairs) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value))
            .Build();

    private static IConfiguration Connected(
        string path = "kv/onboarding/staging/appsettings",
        bool development = false) =>
        Config(
            ("Vault:Path", path),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "role-sentinel"),
            ("VAULT_SECRET_ID", Secret));

    // ── Happy path ──────────────────────────────────────────────────────────────────────

    [Fact]
    public void Resolve_SplitsCombinedPathIntoMountAndSecretPath()
    {
        var settings = VaultSettings.Resolve(Connected(), development: false);

        settings.Connect.Should().BeTrue();
        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("onboarding/staging/appsettings");
        settings.Address.Should().Be(Address);
        settings.RoleId.Should().Be("role-sentinel");
        settings.SecretId.Should().Be(Secret);
    }

    [Fact]
    public void Resolve_TrimsSurroundingWhitespace()
    {
        var settings = VaultSettings.Resolve(
            Connected("  kv/onboarding/dev/appsettings  "), development: true);

        settings.Connect.Should().BeTrue();
        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("onboarding/dev/appsettings");
    }

    [Fact]
    public void Resolve_AcceptsMultiSegmentSecretPath()
    {
        var settings = VaultSettings.Resolve(
            Connected("kv/onboarding/production/appsettings"), development: false);

        settings.SecretPath.Should().Be("onboarding/production/appsettings");
    }

    [Fact]
    public void Resolve_DefaultsReloadToOnChangeEverySixtySeconds()
    {
        var settings = VaultSettings.Resolve(Connected(), development: false);

        settings.ReloadOnChange.Should().BeTrue();
        settings.ReloadCheckIntervalSeconds.Should().Be(VaultSettings.DefaultReloadCheckIntervalSeconds);
    }

    [Fact]
    public void Resolve_HonoursExplicitReloadOverrides()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/dev/appsettings"),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"),
            ("Vault:ReloadOnChange", "false"),
            ("Vault:ReloadCheckIntervalSeconds", "30"));

        var settings = VaultSettings.Resolve(config, development: true);

        settings.ReloadOnChange.Should().BeFalse();
        settings.ReloadCheckIntervalSeconds.Should().Be(30);
    }

    // ── Precedence ──────────────────────────────────────────────────────────────────────

    [Fact]
    public void Resolve_CombinedPathWinsOverSplitKeysAndLegacyVariables()
    {
        var config = Config(
            ("Vault:Path", "kv/from/combined/path"),
            ("Vault:Mount", "other"), ("Vault:SecretPath", "other/path"),
            ("VAULT_KV_MOUNT", "legacy"), ("VAULT_SECRET_PATH", "legacy/path"),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var settings = VaultSettings.Resolve(config, development: false);

        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("from/combined/path");
    }

    [Fact]
    public void Resolve_SplitKeysWinOverLegacyVariables()
    {
        var config = Config(
            ("Vault:Mount", "kv"), ("Vault:SecretPath", "onboarding/staging/appsettings"),
            ("VAULT_KV_MOUNT", "legacy"), ("VAULT_SECRET_PATH", "legacy/path"),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var settings = VaultSettings.Resolve(config, development: false);

        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("onboarding/staging/appsettings");
    }

    [Fact]
    public void Resolve_LegacyEnvironmentContractStillWorks()
    {
        var config = Config(
            ("VAULT_KV_MOUNT", "kv"), ("VAULT_SECRET_PATH", "onboarding/production/appsettings"),
            ("VAULT_ADDR", Address),
            ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var settings = VaultSettings.Resolve(config, development: false);

        settings.Connect.Should().BeTrue();
        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("onboarding/production/appsettings");
    }

    [Fact]
    public void Resolve_CredentialsPreferProtectedEnvironmentOverAppsettings()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/dev/appsettings"),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "from-environment"),
            ("Vault:RoleId", "from-appsettings"),
            ("VAULT_SECRET_ID", "secret-from-environment"),
            ("Vault:SecretId", "secret-from-appsettings"));

        var settings = VaultSettings.Resolve(config, development: true);

        settings.RoleId.Should().Be("from-environment");
        settings.SecretId.Should().Be("secret-from-environment");
    }

    [Fact]
    public void Resolve_FallsBackToAppsettingsCredentialsForLocalUserSecrets()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/dev/appsettings"),
            ("Vault:Address", Address),
            ("Vault:RoleId", "local-role"),
            ("Vault:SecretId", "local-secret"));

        var settings = VaultSettings.Resolve(config, development: true);

        settings.Connect.Should().BeTrue();
        settings.RoleId.Should().Be("local-role");
        settings.SecretId.Should().Be("local-secret");
    }


    [Fact]
    public void Resolve_AwsIamAuthenticationDoesNotRequireAppRoleSecretIds()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/prod/appsettings"),
            ("Vault:Address", Address),
            ("VAULT_AUTH_METHOD", "aws"),
            ("VAULT_AWS_ROLE", "onboarding"),
            ("VAULT_AWS_REGION", "eu-west-1"),
            ("VAULT_AWS_IAM_SERVER_ID", "agrovesto-prod-vault"));

        var settings = VaultSettings.Resolve(config, development: false);

        settings.Connect.Should().BeTrue();
        settings.AuthMethod.Should().Be("aws");
        settings.AwsRole.Should().Be("onboarding");
        settings.AwsRegion.Should().Be("eu-west-1");
        settings.AwsIamServerId.Should().Be("agrovesto-prod-vault");
        settings.RoleId.Should().BeNull();
        settings.SecretId.Should().BeNull();
    }

    [Fact]
    public void Resolve_AwsIamRequiresServerId()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/prod/appsettings"),
            ("Vault:Address", Address),
            ("VAULT_AUTH_METHOD", "aws"),
            ("VAULT_AWS_ROLE", "onboarding"),
            ("VAULT_AWS_REGION", "eu-west-1"));

        var action = () => VaultSettings.Resolve(config, development: false);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*VAULT_AWS_IAM_SERVER_ID*");
    }

    // ── Not connected ───────────────────────────────────────────────────────────────────

    [Fact]
    public void Resolve_DevelopmentWithoutAnyPathDoesNotConnect()
    {
        var settings = VaultSettings.Resolve(Config(), development: true);

        settings.Connect.Should().BeFalse();
        settings.Mount.Should().BeNull();
        settings.SecretPath.Should().BeNull();
    }

    [Fact]
    public void Resolve_ExplicitDisableInDevelopmentDoesNotConnect()
    {
        var config = Config(("Vault:Enabled", "false"), ("Vault:Path", "kv/onboarding/dev/appsettings"));

        var settings = VaultSettings.Resolve(config, development: true);

        settings.Connect.Should().BeFalse();
        // The declared location is retained for diagnostics even though it is not used.
        settings.Mount.Should().Be("kv");
        settings.SecretPath.Should().Be("onboarding/dev/appsettings");
    }

    [Fact]
    public void Resolve_BlankPathIsTreatedAsAbsent()
    {
        var settings = VaultSettings.Resolve(Config(("Vault:Path", "   ")), development: true);

        settings.Connect.Should().BeFalse();
        settings.Mount.Should().BeNull();
    }

    // ── Fail closed ─────────────────────────────────────────────────────────────────────

    [Fact]
    public void Resolve_OutsideDevelopmentWithoutPathThrows()
    {
        var action = () => VaultSettings.Resolve(Config(), development: false);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*Vault:Path*")
            .Which.Keys.Should().Contain(VaultSettings.PathKey);
    }

    [Fact]
    public void Resolve_ExplicitDisableOutsideDevelopmentThrows()
    {
        var config = Config(("Vault:Enabled", "false"), ("Vault:Path", "kv/onboarding/staging/appsettings"));

        var action = () => VaultSettings.Resolve(config, development: false);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*Vault:Enabled*cannot be disabled outside Development*");
    }

    [Fact]
    public void Resolve_DeclaredPathWithoutCredentialsThrowsInEveryEnvironment()
    {
        var config = Config(("Vault:Path", "kv/onboarding/dev/appsettings"));

        foreach (var development in new[] { true, false })
        {
            var action = () => VaultSettings.Resolve(config, development);

            action.Should().Throw<OperationalConfigurationException>()
                .WithMessage("*VAULT_ROLE_ID*")
                .WithMessage("*VAULT_SECRET_ID*")
                .WithMessage("*VAULT_ADDR*");
        }
    }

    [Fact]
    public void Resolve_DeclaredPathWithoutAddressThrows()
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/staging/appsettings"),
            ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var action = () => VaultSettings.Resolve(config, development: false);

        action.Should().Throw<OperationalConfigurationException>()
            .Which.Keys.Should().ContainSingle()
            .Which.Should().Contain("VAULT_ADDR");
    }

    [Fact]
    public void Resolve_MountWithoutSecretPathThrows()
    {
        var config = Config(
            ("Vault:Mount", "kv"),
            ("Vault:Address", Address), ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var action = () => VaultSettings.Resolve(config, development: true);

        action.Should().Throw<OperationalConfigurationException>().WithMessage("*Vault:SecretPath*");
    }

    [Fact]
    public void Resolve_SecretPathWithoutMountThrows()
    {
        var config = Config(
            ("Vault:SecretPath", "onboarding/dev/appsettings"),
            ("Vault:Address", Address), ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"));

        var action = () => VaultSettings.Resolve(config, development: true);

        action.Should().Throw<OperationalConfigurationException>().WithMessage("*Vault:Mount*");
    }

    [Theory]
    [InlineData("Vault:ReloadOnChange", "not-a-boolean")]
    [InlineData("Vault:ReloadCheckIntervalSeconds", "not-a-number")]
    [InlineData("Vault:ReloadCheckIntervalSeconds", "0")]
    [InlineData("Vault:ReloadCheckIntervalSeconds", "-5")]
    public void Resolve_InvalidReloadSettingsThrow(string key, string value)
    {
        var config = Config(
            ("Vault:Path", "kv/onboarding/dev/appsettings"),
            ("Vault:Address", Address), ("VAULT_ROLE_ID", "r"), ("VAULT_SECRET_ID", "s"),
            (key, value));

        var action = () => VaultSettings.Resolve(config, development: true);

        action.Should().Throw<OperationalConfigurationException>();
    }

    // ── Malformed combined paths ────────────────────────────────────────────────────────

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("kvonly")]
    [InlineData("/kv/onboarding/dev/appsettings")]
    [InlineData("kv/onboarding/dev/appsettings/")]
    [InlineData("kv//onboarding")]
    [InlineData("kv/./onboarding")]
    [InlineData("kv/../onboarding")]
    [InlineData("kv/onboarding/..")]
    [InlineData("kv/on boarding/appsettings")]
    [InlineData("kv/onboarding\tappsettings")]
    [InlineData(".")]
    [InlineData("..")]
    public void Split_RejectsMalformedCombinedPaths(string combined)
    {
        var action = () => VaultSettings.Split(combined);

        action.Should().Throw<OperationalConfigurationException>()
            .Which.Keys.Should().Equal(VaultSettings.PathKey);
    }

    [Fact]
    public void Split_RejectsMountThatIsNotARealMountName()
    {
        var action = () => VaultSettings.Split("./onboarding/appsettings");

        action.Should().Throw<OperationalConfigurationException>().WithMessage("*KV mount*");
    }

    [Fact]
    public void Split_AcceptsSingleSegmentSecretPath()
    {
        var (mount, secretPath) = VaultSettings.Split("kv/appsettings");

        mount.Should().Be("kv");
        secretPath.Should().Be("appsettings");
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("a/b")]
    [InlineData(".")]
    [InlineData("..")]
    public void ValidateMount_RejectsInvalidMounts(string value)
    {
        var action = () => VaultSettings.ValidateMount(value, VaultSettings.MountKey);

        action.Should().Throw<OperationalConfigurationException>();
    }

    [Fact]
    public void ValidateMount_TrimsAndAcceptsPlainName() =>
        VaultSettings.ValidateMount("  kv  ", VaultSettings.MountKey).Should().Be("kv");

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("/onboarding")]
    [InlineData("onboarding/")]
    [InlineData("onboarding//appsettings")]
    [InlineData("./appsettings")]
    [InlineData("../appsettings")]
    [InlineData("onboarding/./appsettings")]
    public void ValidateSecretPath_RejectsInvalidPaths(string value)
    {
        var action = () => VaultSettings.ValidateSecretPath(value, VaultSettings.SecretPathKey);

        action.Should().Throw<OperationalConfigurationException>();
    }

    [Fact]
    public void ValidateSecretPath_TrimsAndAcceptsNestedPath() =>
        VaultSettings.ValidateSecretPath("  onboarding/staging/appsettings  ", VaultSettings.SecretPathKey)
            .Should().Be("onboarding/staging/appsettings");

    // ── Primitive helpers ───────────────────────────────────────────────────────────────

    [Fact]
    public void FirstValue_ReturnsFirstNonBlankTrimmed()
    {
        VaultSettings.FirstValue(null, "", "   ", "  kept  ", "ignored").Should().Be("kept");
        VaultSettings.FirstValue(null, "  ").Should().BeNull();
        VaultSettings.FirstValue().Should().BeNull();
    }

    [Theory]
    [InlineData(null, true, true)]
    [InlineData("", true, true)]
    [InlineData("true", false, true)]
    [InlineData("FALSE", true, false)]
    public void Flag_ParsesOrFallsBack(string? value, bool fallback, bool expected) =>
        VaultSettings.Flag(value, fallback).Should().Be(expected);

    [Fact]
    public void Flag_RejectsUnparseableValue()
    {
        var action = () => VaultSettings.Flag("maybe", true);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*Vault:ReloadOnChange*true or false*");
    }

    [Theory]
    [InlineData(null, 60, 60)]
    [InlineData("", 60, 60)]
    [InlineData("15", 60, 15)]
    public void Interval_ParsesOrFallsBack(string? value, int fallback, int expected) =>
        VaultSettings.Interval(value, fallback).Should().Be(expected);

    [Fact]
    public void Interval_RejectsNonPositive()
    {
        var action = () => VaultSettings.Interval("0", 60);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*Vault:ReloadCheckIntervalSeconds*positive whole number*");
    }

    [Theory]
    [InlineData(null, false)]
    [InlineData("", false)]
    [InlineData("false", true)]
    [InlineData("FALSE", true)]
    [InlineData("true", false)]
    [InlineData("nonsense", false)]
    public void Disabled_RequiresExplicitFalse(string? value, bool expected) =>
        VaultSettings.Disabled(value).Should().Be(expected);

    [Fact]
    public void MissingConnectionSettings_NamesEveryAbsentSetting()
    {
        VaultSettings.MissingConnectionSettings(null, null, null).Should().HaveCount(3);
        VaultSettings.MissingConnectionSettings(Address, "r", "s").Should().BeEmpty();
        VaultSettings.MissingConnectionSettings(null, "r", "s")
            .Should().ContainSingle()
            .Which.Should().Contain("VAULT_ADDR");
    }

    // ── Secret hygiene ──────────────────────────────────────────────────────────────────

    [Fact]
    public void Failures_NeverEchoConfiguredValues()
    {
        // A declared path with a present-but-invalid reload flag: the message must name keys only.
        var config = Config(
            ("Vault:Path", "kv/onboarding/staging/appsettings"),
            ("Vault:Address", Address),
            ("VAULT_ROLE_ID", "role-sentinel"),
            ("VAULT_SECRET_ID", Secret),
            ("Vault:ReloadOnChange", Secret));

        var action = () => VaultSettings.Resolve(config, development: false);

        var error = action.Should().Throw<OperationalConfigurationException>().Which;
        error.Message.Should().NotContain(Secret);
        error.Message.Should().NotContain(Address);
        error.Message.Should().NotContain("role-sentinel");
    }

    [Fact]
    public void ResolvePath_RejectsMalformedCombinedPathWithoutEchoingIt()
    {
        // Traversal makes the declaration invalid; the failure must name the key, not the value.
        var config = Config(("Vault:Path", $"kv/../{Secret}"));

        var action = () => VaultSettings.ResolvePath(config);

        action.Should().Throw<OperationalConfigurationException>()
            .WithMessage("*Vault:Path*")
            .Which.Message.Should().NotContain(Secret);
    }
}
