namespace NomaOS.Onboarding.API.Operations;

public static class OperationalConfiguration
{
    public static void Validate(IConfiguration config, bool development)
    {
        // Never include values in configuration diagnostics.
        var requiredKeys = new List<string> { "ConnectionStrings:DefaultConnection", "Redis:ConnectionString", "Jwt:Key", "Jwt:Issuer", "Jwt:Audience" };
        if (!development)
            requiredKeys.AddRange(["VAULT_ADDR", "VAULT_ROLE_ID", "VAULT_SECRET_ID", "VAULT_SECRET_PATH", "VAULT_KV_MOUNT"]);
        var missing = requiredKeys.Where(key => string.IsNullOrWhiteSpace(config[key])).ToArray();
        if (missing.Length != 0)
            throw new OperationalConfigurationException(missing);
    }

    public static bool IsProbe(PathString path) =>
        path == "/health" || path == "/health/live" || path == "/health/ready" || path == "/health/status";

    public static bool ExcludeTrace(string? path) => new[] { "/health", "/status", "/hangfire", "/swagger" }
        .Any(prefix => string.Equals(path, prefix, StringComparison.OrdinalIgnoreCase) ||
            (path?.StartsWith(prefix + "/", StringComparison.OrdinalIgnoreCase) ?? false));
}

public sealed class OperationalConfigurationException(string[] keys)
    : InvalidOperationException("Missing required configuration keys: " + string.Join(", ", keys))
{
    public string[] Keys { get; } = keys;
}
