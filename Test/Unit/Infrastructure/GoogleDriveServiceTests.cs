using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Moq;
using Agrovesto.Backend.Infrastructure.ExternalServices;

namespace NomaOS.Test.Unit.Infrastructure;

/// <summary>
/// The Google service-account key is not in this repository, so it arrives either inline from Vault
/// or an environment variable, or as a mounted file. These tests cover that contract without ever
/// materialising a key: no fixture may contain a private key, because the secret gate would
/// legitimately refuse it. What must be proven is that a missing credential refuses loudly and
/// names both alternatives instead of falling back to a checked-in path.
/// </summary>
public class GoogleDriveServiceTests
{
    private const string SharedDriveId = "GoogleDrive:SharedDriveId";

    private static IHostEnvironment Env(string contentRoot)
    {
        var env = new Mock<IHostEnvironment>();
        env.SetupGet(e => e.ContentRootPath).Returns(contentRoot);
        return env.Object;
    }

    private static IConfiguration Config(params (string Key, string? Value)[] pairs) =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(pairs.ToDictionary(p => p.Key, p => p.Value))
            .Build();

    [Fact]
    public void Construction_refuses_when_neither_credential_form_is_configured()
    {
        var config = Config((SharedDriveId, "shared-drive"));

        var refusal = Assert.Throws<InvalidOperationException>(
            () => new GoogleDriveService(config, Env(Path.GetTempPath())));

        // Both alternatives are named so an operator can act without reading the source.
        refusal.Message.Should().Contain("GoogleDrive:CredentialsJson");
        refusal.Message.Should().Contain("GoogleDrive:CredentialsPath");
        refusal.Message.Should().Contain(
            "must not be committed", "the refusal has to say why a key file is not enough");
    }

    [Fact]
    public void Construction_refuses_when_the_inline_credential_is_only_whitespace()
    {
        // A blank Vault value is a provisioning mistake, not an absent credential, and must not be
        // handed to the Google client library to fail on.
        var config = Config((SharedDriveId, "shared-drive"), ("GoogleDrive:CredentialsJson", "   "));

        var act = () => new GoogleDriveService(config, Env(Path.GetTempPath()));

        act.Should().Throw<InvalidOperationException>();
    }

    [Fact]
    public void Construction_resolves_a_relative_credentials_path_against_the_content_root()
    {
        var contentRoot = Path.Combine(
            Path.GetTempPath(), $"nomaos-google-{Guid.NewGuid():N}");
        // The mount directory has to exist and only the key file be absent: with the directory
        // missing too, .NET reports DirectoryNotFoundException instead, and this test is about
        // which path was joined, not about which ENOENT the runtime reports.
        Directory.CreateDirectory(Path.Combine(contentRoot, "mounted"));
        try
        {
            var config = Config(
                (SharedDriveId, "shared-drive"),
                ("GoogleDrive:CredentialsPath", "mounted/googledrive.json"));

            var refusal = Assert.Throws<FileNotFoundException>(
                () => new GoogleDriveService(config, Env(contentRoot)));

            // The missing mount has to be reported with the directory that was searched, otherwise
            // the operator cannot tell which volume failed to appear.
            refusal.Message.Should().Contain(contentRoot);
            refusal.Message.Should().Contain(Path.Combine("mounted", "googledrive.json"));
        }
        finally
        {
            Directory.Delete(contentRoot, recursive: true);
        }
    }

    [Fact]
    public void Construction_accepts_an_absolute_credentials_path_without_joining_it()
    {
        // The appsettings files point at /var/secrets/onboarding/googledrive.json. Path.Combine
        // leaves a rooted path untouched, so the mount is used exactly as configured rather than
        // being re-rooted under the content root where it could never exist.
        var mount = Path.Combine(Path.GetTempPath(), $"nomaos-absent-{Guid.NewGuid():N}");
        var mounted = Path.Combine(mount, "googledrive.json");
        Directory.CreateDirectory(mount);
        try
        {
            var config = Config(
                (SharedDriveId, "shared-drive"),
                ("GoogleDrive:CredentialsPath", mounted));

            var refusal = Assert.Throws<FileNotFoundException>(
                () => new GoogleDriveService(config, Env(Path.Combine(Path.GetTempPath(), "elsewhere"))));

            refusal.Message.Should().Contain(mounted);
            refusal.Message.Should().NotContain(Path.Combine("elsewhere", "googledrive.json"));
        }
        finally
        {
            Directory.Delete(mount, recursive: true);
        }
    }
}
