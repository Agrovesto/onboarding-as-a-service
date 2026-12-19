using Microsoft.Extensions.Configuration;

namespace NomaOS.Onboarding.API.Operations;

/// <summary>
/// Resolved HashiCorp Vault configuration for the KV secret location the application reads its
/// settings from.
///
/// The KV location is declared in <c>appsettings</c> per environment as a single combined value,
/// for example <c>"Vault": { "Path": "kv/onboarding/staging/appsettings" }</c>. The first segment is
/// the KV mount, the remainder is the secret path.
///
/// Resolution precedence, highest first:
/// <list type="number">
///   <item><c>Vault:Path</c> — combined <c>&lt;mount&gt;/&lt;secret-path&gt;</c>. Because this is read from
///     <see cref="IConfiguration"/>, an environment variable <c>Vault__Path</c> naturally overrides the
///     appsettings value through the standard provider order.</item>
///   <item><c>Vault:Mount</c> + <c>Vault:SecretPath</c> — explicit split form.</item>
///   <item><c>VAULT_KV_MOUNT</c> + <c>VAULT_SECRET_PATH</c> — the legacy deployment contract, still honoured
///     so existing host env files and task definitions keep working.</item>
/// </list>
///
/// AppRole credentials are resolved from the protected environment first
/// (<c>VAULT_ROLE_ID</c> / <c>VAULT_SECRET_ID</c>) and are never expected in a checked-in appsettings file.
/// No resolved value is ever written to a log, an exception message or a health response: failures name
/// configuration keys only.
/// </summary>
public sealed record VaultSettings(
    bool Connect,
    string? Address,
    string? RoleId,
    string? SecretId,
    string? Mount,
    string? SecretPath,
    bool ReloadOnChange,
    int ReloadCheckIntervalSeconds,
    string AuthMethod = "approle",
    string? AwsRole = null,
    string? AwsRegion = null,
    string? AwsIamServerId = null)
{
    public const string EnabledKey = "Vault:Enabled";
    public const string PathKey = "Vault:Path";
    public const string MountKey = "Vault:Mount";
    public const string SecretPathKey = "Vault:SecretPath";
    public const string AddressKey = "Vault:Address";
    public const string RoleIdKey = "Vault:RoleId";
    public const string SecretIdKey = "Vault:SecretId";
    public const string ReloadOnChangeKey = "Vault:ReloadOnChange";
    public const string ReloadIntervalKey = "Vault:ReloadCheckIntervalSeconds";

    public const string AddressVariable = "VAULT_ADDR";
    public const string RoleIdVariable = "VAULT_ROLE_ID";
    public const string SecretIdVariable = "VAULT_SECRET_ID";
    public const string LegacyMountVariable = "VAULT_KV_MOUNT";
    public const string LegacySecretPathVariable = "VAULT_SECRET_PATH";

    public const bool DefaultReloadOnChange = true;
    public const int DefaultReloadCheckIntervalSeconds = 60;

    /// <summary>
    /// Reads and validates the Vault contract. Throws <see cref="OperationalConfigurationException"/>
    /// naming the offending keys (never their values) when the declaration is unusable.
    /// </summary>
    /// <param name="configuration">Effective startup configuration, before the Vault provider is added.</param>
    /// <param name="development">
    /// True only for an explicitly selected Development environment. Outside Development Vault is
    /// mandatory: an absent path or an explicit disable is a fail-closed startup error, so there is no
    /// implicit "production without secrets" mode.
    /// </param>
    public static VaultSettings Resolve(IConfiguration configuration, bool development)
    {
        var address = FirstValue(configuration[AddressKey], configuration[AddressVariable]);
        var roleId = FirstValue(configuration[RoleIdVariable], configuration[RoleIdKey]);
        var secretId = FirstValue(configuration[SecretIdVariable], configuration[SecretIdKey]);
        var authMethod = (FirstValue(configuration["VAULT_AUTH_METHOD"], configuration["Vault:AuthMethod"]) ?? "approle").ToLowerInvariant();
        var awsRole = FirstValue(configuration["VAULT_AWS_ROLE"], configuration["Vault:AwsRole"]);
        var awsRegion = FirstValue(configuration["VAULT_AWS_REGION"], configuration["Vault:AwsRegion"], configuration["AWS_REGION"]);
        var awsIamServerId = FirstValue(configuration["VAULT_AWS_IAM_SERVER_ID"], configuration["Vault:AwsIamServerId"]);
        var reloadOnChange = Flag(configuration[ReloadOnChangeKey], DefaultReloadOnChange);
        var reloadInterval = Interval(configuration[ReloadIntervalKey], DefaultReloadCheckIntervalSeconds);

        // An explicit "Vault:Enabled=false" is the only supported way to run without Vault, and only locally.
        // Resolve this before parsing optional path declarations: local tests and disposable runs may carry
        // deployment-shaped Vault settings without having a Vault server or credentials.
        if (Disabled(configuration[EnabledKey]))
        {
            if (!development)
                throw new OperationalConfigurationException(EnabledKey,
                    "Vault cannot be disabled outside Development");
            // The declared location is still parsed and retained: it is not used, but an operator
            // reading a startup log needs to see which KV path the deployment meant to use.
            var (disabledMount, disabledPath) = ResolvePath(configuration);
            return NotConnected(address, roleId, secretId, disabledMount, disabledPath, reloadOnChange, reloadInterval, authMethod, awsRole, awsRegion, awsIamServerId);
        }

        var (mount, secretPath) = ResolvePath(configuration);

        // No declared KV location means Vault is not in use. Outside Development that is fail-closed.
        if (mount is null || secretPath is null)
        {
            if (!development)
                throw new OperationalConfigurationException(PathKey,
                    "a KV location formatted '<mount>/<secret-path>' is required outside Development");
            return NotConnected(address, roleId, secretId, mount, secretPath, reloadOnChange, reloadInterval, authMethod, awsRole, awsRegion, awsIamServerId);
        }

        // A location is declared, so the connection settings are mandatory in every environment.
        if (authMethod is not ("approle" or "aws"))
            throw new OperationalConfigurationException("Vault:AuthMethod", "must be either 'approle' or 'aws'");

        var missing = MissingConnectionSettings(address, roleId, secretId, authMethod, awsRole, awsRegion, awsIamServerId);
        if (missing.Length != 0)
            throw new OperationalConfigurationException(missing);

        return new VaultSettings(true, address, roleId, secretId, mount, secretPath,
            reloadOnChange, reloadInterval, authMethod, awsRole, awsRegion, awsIamServerId);
    }

    private static VaultSettings NotConnected(string? address, string? roleId, string? secretId,
        string? mount, string? secretPath, bool reloadOnChange, int reloadInterval,
        string authMethod, string? awsRole, string? awsRegion, string? awsIamServerId) =>
        new(false, address, roleId, secretId, mount, secretPath, reloadOnChange,
            reloadInterval, authMethod, awsRole, awsRegion, awsIamServerId);

    /// <summary>Names the connection settings that are absent. Values are never included.</summary>
    public static string[] MissingConnectionSettings(
        string? address,
        string? roleId,
        string? secretId,
        string authMethod = "approle",
        string? awsRole = null,
        string? awsRegion = null,
        string? awsIamServerId = null)
    {
        var missing = new List<string>();
        if (address is null) missing.Add($"{AddressKey} or {AddressVariable}");

        if (authMethod.Equals("aws", StringComparison.OrdinalIgnoreCase))
        {
            if (awsRole is null) missing.Add("VAULT_AWS_ROLE or Vault:AwsRole");
            if (awsRegion is null) missing.Add("VAULT_AWS_REGION, AWS_REGION or Vault:AwsRegion");
            if (awsIamServerId is null) missing.Add("VAULT_AWS_IAM_SERVER_ID or Vault:AwsIamServerId");
        }
        else
        {
            if (roleId is null) missing.Add($"{RoleIdVariable} or {RoleIdKey}");
            if (secretId is null) missing.Add($"{SecretIdVariable} or {SecretIdKey}");
        }
        return [.. missing];
    }

    /// <summary>Applies the documented precedence to produce the KV mount and secret path.</summary>
    public static (string? Mount, string? SecretPath) ResolvePath(IConfiguration configuration)
    {
        var combined = FirstValue(configuration[PathKey]);
        if (combined is not null)
            return Split(combined);

        var mount = FirstValue(configuration[MountKey], configuration[LegacyMountVariable]);
        var secretPath = FirstValue(configuration[SecretPathKey], configuration[LegacySecretPathVariable]);
        if (mount is null && secretPath is null) return (null, null);
        if (mount is null)
            throw new OperationalConfigurationException(MountKey,
                "a KV mount is required when a secret path is declared");
        if (secretPath is null)
            throw new OperationalConfigurationException(SecretPathKey,
                "a secret path is required when a KV mount is declared");
        return (ValidateMount(mount, MountKey), ValidateSecretPath(secretPath, SecretPathKey));
    }

    /// <summary>
    /// Splits a combined <c>&lt;mount&gt;/&lt;secret-path&gt;</c> declaration.
    /// <c>"kv/onboarding/staging/appsettings"</c> becomes mount <c>kv</c> and secret path
    /// <c>onboarding/staging/appsettings</c>.
    /// </summary>
    public static (string Mount, string SecretPath) Split(string combined)
    {
        var value = combined.Trim();
        if (value.Length == 0)
            throw new OperationalConfigurationException(PathKey, "must not be empty");
        if (value.IndexOfAny(new[] { ' ', '\t', '\r', '\n' }) >= 0)
            throw new OperationalConfigurationException(PathKey, "must not contain whitespace");
        if (value.StartsWith('/') || value.EndsWith('/'))
            throw new OperationalConfigurationException(PathKey,
                "must be formatted '<mount>/<secret-path>' without a leading or trailing slash");
        var separator = value.IndexOf('/');
        if (separator < 0)
            throw new OperationalConfigurationException(PathKey, "must be formatted '<mount>/<secret-path>'");
        return (ValidateMount(value[..separator], PathKey), ValidateSecretPath(value[(separator + 1)..], PathKey));
    }

    public static string ValidateMount(string value, string key)
    {
        var mount = value.Trim();
        if (mount.Length == 0)
            throw new OperationalConfigurationException(key, "KV mount must not be empty");
        if (mount.Contains('/'))
            throw new OperationalConfigurationException(key, "KV mount must not contain a slash");
        if (mount is "." or "..")
            throw new OperationalConfigurationException(key, "KV mount must be a real mount name");
        return mount;
    }

    public static string ValidateSecretPath(string value, string key)
    {
        var path = value.Trim();
        if (path.Length == 0)
            throw new OperationalConfigurationException(key, "secret path must not be empty");
        if (path.StartsWith('/') || path.EndsWith('/'))
            throw new OperationalConfigurationException(key, "secret path must not start or end with a slash");
        foreach (var segment in path.Split('/'))
        {
            if (segment.Length == 0)
                throw new OperationalConfigurationException(key, "secret path must not contain an empty segment");
            if (segment is "." or "..")
                throw new OperationalConfigurationException(key, "secret path must not traverse directories");
        }
        return path;
    }

    /// <summary>First non-blank candidate, trimmed. Returns null when every candidate is blank.</summary>
    public static string? FirstValue(params string?[] candidates)
    {
        foreach (var candidate in candidates)
            if (!string.IsNullOrWhiteSpace(candidate))
                return candidate.Trim();
        return null;
    }

    public static bool Flag(string? value, bool fallback)
    {
        if (string.IsNullOrWhiteSpace(value)) return fallback;
        if (bool.TryParse(value, out var parsed)) return parsed;
        throw new OperationalConfigurationException(ReloadOnChangeKey, "must be true or false");
    }

    public static int Interval(string? value, int fallback)
    {
        if (string.IsNullOrWhiteSpace(value)) return fallback;
        if (!int.TryParse(value, out var parsed) || parsed < 1)
            throw new OperationalConfigurationException(ReloadIntervalKey,
                "must be a positive whole number of seconds");
        return parsed;
    }

    /// <summary>True only for an explicit <c>false</c>; absent or unparseable is not a disable.</summary>
    public static bool Disabled(string? value) => bool.TryParse(value, out var parsed) && !parsed;
}
