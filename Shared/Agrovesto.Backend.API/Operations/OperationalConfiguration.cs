namespace NomaOS.Onboarding.API.Operations;

public static class OperationalConfiguration
{
    /// <summary>
    /// Validates the application settings the host cannot start without. Vault resolution and its own
    /// required settings are handled by <see cref="VaultSettings.Resolve"/>, which runs first.
    /// Never includes values in configuration diagnostics; key names only.
    /// </summary>
    public static void Validate(IConfiguration config)
    {
        var requiredKeys = new List<string>
        {
            "ConnectionStrings:DefaultConnection", "Redis:ConnectionString",
            "Jwt:Key", "Jwt:Issuer", "Jwt:Audience",
        };
        var missing = requiredKeys.Where(key => string.IsNullOrWhiteSpace(config[key])).ToArray();
        if (missing.Length != 0)
            throw new OperationalConfigurationException(missing);
    }

    /// <summary>
    /// Probe paths are excluded from HTTPS redirection so orchestrator health checks never receive a
    /// 301/307, and from request logging so they do not flood the event stream.
    /// </summary>
    public static bool IsProbe(PathString path) =>
        path == "/health" || path == "/health/live" || path == "/health/ready" ||
        path == "/health/status" || path == "/health/uptime";

    public static bool ExcludeTrace(string? path) => new[] { "/health", "/status", "/hangfire", "/swagger" }
        .Any(prefix => string.Equals(path, prefix, StringComparison.OrdinalIgnoreCase) ||
            (path?.StartsWith(prefix + "/", StringComparison.OrdinalIgnoreCase) ?? false));
}

/// <summary>
/// Startup configuration failure. Carries configuration key names only: values, credentials and secret
/// paths are never part of the message, because this text reaches the fatal log line.
/// </summary>
public sealed class OperationalConfigurationException : InvalidOperationException
{
    public OperationalConfigurationException(string[] keys)
        : base("Missing required configuration keys: " + string.Join(", ", keys)) => Keys = keys;

    public OperationalConfigurationException(string key, string problem)
        : base($"Invalid configuration for {key}: {problem}") => Keys = [key];

    public string[] Keys { get; }
}
