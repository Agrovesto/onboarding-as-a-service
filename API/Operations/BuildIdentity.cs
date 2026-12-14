using System.Reflection;

namespace NomaOS.Onboarding.API.Operations;

public sealed record BuildIdentity(string Name, string Namespace, string Version, string Commit,
    string Environment, string Instance, string Slot)
{
    public static BuildIdentity From(IConfiguration config, string environment) => new(
        config["OTEL_SERVICE_NAME"] ?? "onboarding-api",
        config["OTEL_SERVICE_NAMESPACE"] ?? "agrovesto.onboarding",
        config["SERVICE_VERSION"] ?? config["OTEL_SERVICE_VERSION"] ??
            typeof(BuildIdentity).Assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion ?? "unknown",
        config["GIT_SHA"] ?? config["COMMIT_SHA"] ?? "unknown",
        config["DEPLOYMENT_ENVIRONMENT"] ?? environment,
        config["OTEL_SERVICE_INSTANCE_ID"] ?? System.Environment.MachineName,
        config["DEPLOYMENT_SLOT"] ?? "standalone");
}
