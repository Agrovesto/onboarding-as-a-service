using System.Text;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The operational suite redirects <see cref="Console"/> and, for the transport tests, the process
/// PATH. Both are process-wide, so the whole suite runs serially. That is a deliberate trade: the
/// commands are written to be driven in-process, which is what makes their refusal paths testable at
/// all without spawning a binary that a test run cannot guarantee exists.
/// </summary>
[CollectionDefinition("Operations", DisableParallelization = true)]
public sealed class OperationsCollection : ICollectionFixture<OperationsToolFixture>
{
}

/// <summary>
/// Points the shell scripts at the tool binary this test project was just built against.
///
/// Several tests run the shell entry points in scripts/, and those call scripts/operations.sh, which builds the
/// tool and then runs it. Test.csproj references the tool, so that binary is already beside the test
/// assembly; reusing it keeps a nested `dotnet build` out of every spawned script, which is both
/// slow and a chance for MSBuild to contend with the test host. If the binary is not there, the
/// variables stay unset and operations.sh builds on demand exactly as it does in a workflow.
/// </summary>
public sealed class OperationsToolFixture : IDisposable
{
    private readonly string? _previousSkip;

    private readonly string? _previousOutput;

    public OperationsToolFixture()
    {
        _previousSkip = Environment.GetEnvironmentVariable("OPERATIONS_SKIP_BUILD");
        _previousOutput = Environment.GetEnvironmentVariable("OPERATIONS_OUTPUT");
        var directory = AppContext.BaseDirectory.TrimEnd(System.IO.Path.DirectorySeparatorChar);
        if (File.Exists(System.IO.Path.Combine(directory, "operations.dll")))
        {
            Reused = true;
            Environment.SetEnvironmentVariable("OPERATIONS_SKIP_BUILD", "1");
            Environment.SetEnvironmentVariable("OPERATIONS_OUTPUT", directory);
        }
    }

    /// <summary>True when the prebuilt tool was found, so the scripts did not rebuild it.</summary>
    public bool Reused { get; }

    public void Dispose()
    {
        Environment.SetEnvironmentVariable("OPERATIONS_SKIP_BUILD", _previousSkip);
        Environment.SetEnvironmentVariable("OPERATIONS_OUTPUT", _previousOutput);
    }
}

/// <summary>Locates the repository root and reads files from it.</summary>
public static class Repo
{
    private static readonly Lazy<string> Root = new(FindRoot);

    public static string Path => Root.Value;

    public static string File(string relative) =>
        System.IO.Path.Combine(Root.Value, relative.Replace('/', System.IO.Path.DirectorySeparatorChar));

    public static string Read(string relative) => System.IO.File.ReadAllText(File(relative));

    public static bool Exists(string relative) => System.IO.File.Exists(File(relative));

    public static IEnumerable<string> Files(string relativeDirectory, string pattern) =>
        Directory.Exists(File(relativeDirectory))
            ? Directory.EnumerateFiles(File(relativeDirectory), pattern, SearchOption.TopDirectoryOnly)
            : Enumerable.Empty<string>();

    private static string FindRoot()
    {
        var directory = new DirectoryInfo(AppContext.BaseDirectory);
        while (directory is not null)
        {
            if (System.IO.File.Exists(System.IO.Path.Combine(directory.FullName, "NomaOS.Onboarding.slnx")))
            {
                return directory.FullName;
            }

            directory = directory.Parent;
        }

        throw new InvalidOperationException(
            "the repository root could not be found above " + AppContext.BaseDirectory);
    }
}

/// <summary>Captures stdout and stderr for the duration of a command call.</summary>
public sealed class ConsoleCapture : IDisposable
{
    private readonly TextWriter _originalOut;
    private readonly TextWriter _originalError;
    private readonly StringWriter _out = new();
    private readonly StringWriter _error = new();

    public ConsoleCapture()
    {
        _originalOut = Console.Out;
        _originalError = Console.Error;
        Console.SetOut(_out);
        Console.SetError(_error);
    }

    public string Out => _out.ToString();

    public string Error => _error.ToString();

    /// <summary>Every stdout line, including empty ones. One command prints an empty line on purpose.</summary>
    public string[] RawLines => Out.Replace("\r\n", "\n").TrimEnd('\n').Split('\n');

    /// <summary>Stdout split into non-empty lines, which is how every command reports.</summary>
    public string[] Lines => Out.Replace("\r\n", "\n").Split('\n')
        .Where(line => line.Trim().Length > 0).ToArray();

    /// <summary>The last JSON object on stdout. Several commands legitimately emit more than one.</summary>
    public System.Text.Json.Nodes.JsonObject? LastJson
    {
        get
        {
            System.Text.Json.Nodes.JsonObject? found = null;
            foreach (var line in Lines)
            {
                var trimmed = line.Trim();
                if (trimmed.StartsWith('{') && System.Text.Json.Nodes.JsonNode.Parse(trimmed)
                        is System.Text.Json.Nodes.JsonObject parsed)
                {
                    found = parsed;
                }
            }

            return found;
        }
    }

    public void Dispose()
    {
        Console.SetOut(_originalOut);
        Console.SetError(_originalError);
        _out.Dispose();
        _error.Dispose();
    }
}

/// <summary>A disposable working directory, so no test writes into the checkout.</summary>
public sealed class TemporaryDirectory : IDisposable
{
    public TemporaryDirectory()
    {
        Path = System.IO.Path.Combine(System.IO.Path.GetTempPath(),
            "onboarding-ops-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(Path);
    }

    public string Path { get; }

    public string File(string relative) => System.IO.Path.Combine(Path, relative);

    public string Write(string relative, string contents)
    {
        var path = File(relative);
        Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path)!);
        System.IO.File.WriteAllText(path, contents);
        return path;
    }

    public void Dispose()
    {
        try
        {
            if (Directory.Exists(Path))
            {
                Directory.Delete(Path, recursive: true);
            }
        }
        catch (IOException)
        {
            // A leaked temporary directory is not worth failing a test over.
        }
        catch (UnauthorizedAccessException)
        {
        }
    }
}

/// <summary>Builders for the fixtures the release and transport tests need.</summary>
public static class Fixtures
{
    public const string Commit = "0123456789abcdef0123456789abcdef01234567";
    public const string OtherCommit = "fedcba9876543210fedcba9876543210fedcba98";
    public const string Digest = "sha256:" + "a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90";
    public const string Image = "123456789012.dkr.ecr.eu-west-1.amazonaws.com/onboarding-api@" + Digest;
    public const string InstanceId = "i-0123456789abcdef0";
    public const string KitUri = "s3://onboarding-kits/staging/kit.tar.gz";
    public const string KitSha = "0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f0f";
    public const string CommandId = "01234567-89ab-cdef-0123-456789abcdef";

    /// <summary>A readiness body that satisfies the release admission contract.</summary>
    public static string ReadyBody(string commit = Commit, string slot = "blue", bool ready = true) =>
        "{\"status\":\"Healthy\",\"ready\":" + (ready ? "true" : "false")
        + ",\"gitSha\":\"" + commit + "\",\"slot\":\"" + slot + "\",\"checks\":["
        + "{\"name\":\"self\",\"status\":\"Healthy\"},"
        + "{\"name\":\"sqlserver\",\"status\":\"Healthy\"},"
        + "{\"name\":\"redis\",\"status\":\"Healthy\"},"
        + "{\"name\":\"vault\",\"status\":\"Degraded\"}]}";

    /// <summary>A liveness body: exactly the process's own check.</summary>
    public static string LiveBody(string commit = Commit, string slot = "blue") =>
        "{\"status\":\"Healthy\",\"gitSha\":\"" + commit + "\",\"slot\":\"" + slot
        + "\",\"checks\":[{\"name\":\"self\",\"status\":\"Healthy\"}]}";

    /// <summary>A minimal cobertura report carrying every class the gate requires.</summary>
    public static string Cobertura(int linesValid, int linesCovered, int branchesValid, int branchesCovered,
        IEnumerable<string>? classes = null)
    {
        var names = classes ?? new[]
        {
            "NomaOS.Onboarding.API.HealthChecks.HealthCheckJsonResponseWriter",
            "NomaOS.Onboarding.API.HealthChecks.SelfLivenessHealthCheck",
            "NomaOS.Onboarding.API.HealthChecks.VaultHealthCheck",
            "NomaOS.Onboarding.API.HealthChecks.UptimeHealthCheck",
            "NomaOS.Onboarding.API.Operations.AppMetrics",
            "NomaOS.Onboarding.API.Operations.OperationalConfiguration",
            "NomaOS.Onboarding.API.Operations.VaultSettings",
            "NomaOS.Onboarding.API.Observability.SafeJsonFormatter",
            "NomaOS.Onboarding.API.Extensions.OpenTelemetryExtensions",
            "NomaOS.Onboarding.API.Extensions.HealthCheckExtensions",
            "NomaOS.Onboarding.API.Extensions.RequestLoggingExtensions",
        };
        var text = new StringBuilder();
        text.Append("<coverage line-rate=\"0\" branch-rate=\"0\" lines-valid=\"")
            .Append(linesValid).Append("\" lines-covered=\"").Append(linesCovered)
            .Append("\" branches-valid=\"").Append(branchesValid)
            .Append("\" branches-covered=\"").Append(branchesCovered).Append("\"><packages><package>")
            .Append("<classes>");
        foreach (var name in names)
        {
            text.Append("<class name=\"").Append(name).Append("\" />");
        }

        text.Append("</classes></package></packages></coverage>");
        return text.ToString();
    }
}
