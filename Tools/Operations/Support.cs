using System.Diagnostics;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace NomaOS.Operations;

/// <summary>Process exit statuses shared by every subcommand.</summary>
internal static class ExitCodes
{
    /// <summary>The work was done and its result verified.</summary>
    public const int Ok = 0;

    /// <summary>The work was attempted and failed.</summary>
    public const int Failed = 1;

    /// <summary>The request was rejected before anything was changed. Nothing ran.</summary>
    public const int Refused = 2;
}

/// <summary>
/// A decision not to act. Always reported as sanitized JSON naming the offending field, never the
/// value: these commands handle Vault addresses, connection strings and ARNs, and a refusal that
/// echoed its input would put one of them in a CI log.
/// </summary>
internal sealed class RefusalException : Exception
{
    public RefusalException(string reason) : base(reason)
    {
    }
}

/// <summary>Console output. One JSON object per line so a caller can parse it without scraping.</summary>
internal static class Report
{
    private static readonly JsonSerializerOptions Compact = new() { WriteIndented = false };
    private static readonly JsonSerializerOptions Pretty = new() { WriteIndented = true };

    public static void Refused(string reason)
    {
        Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["reason"] = reason,
            ["result"] = "refused",
        });
    }

    public static void Line(object value) => Console.WriteLine(JsonSerializer.Serialize(value, Compact));

    public static void Block(object value) => Console.WriteLine(JsonSerializer.Serialize(value, Pretty));

    public static void Error(string message) => Console.Error.WriteLine(message);
}

/// <summary>
/// The accepted shapes of every value that reaches a shell, an AWS API or a file path. Validation
/// happens before interpolation, so a value that passes cannot carry quoting, whitespace or
/// expansion characters into a generated script.
/// </summary>
internal static class Patterns
{
    public static readonly Regex Commit = New("^[0-9a-f]{40}$");
    public static readonly Regex Sha256 = New("^[0-9a-f]{64}$");
    public static readonly Regex DigestReference = New("^[A-Za-z0-9._/-]+@sha256:[0-9a-f]{64}$");

    /// <summary>
    /// The stricter ECR form used when a release is *planned*: lowercase, and a repository path with
    /// a slash. The looser DigestReference above is what the host transaction and the renderer accept,
    /// because a digest that already exists in a registry has already been through that gate.
    /// </summary>
    public static readonly Regex RepositoryDigest =
        New("^[a-z0-9][a-z0-9._/-]*/[a-z0-9._/-]+@sha256:[0-9a-f]{64}$");

    public static readonly Regex Bucket = New("^[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]$");
    public static readonly Regex Region = New("^[a-z0-9-]{1,64}$");
    public static readonly Regex InstanceId = New("^i-[0-9a-f]{8,17}$");
    public static readonly Regex Hostname = New("^[a-z0-9.-]+$");
    public static readonly Regex EnvironmentName = New("^[a-z0-9-]+$");
    public static readonly Regex S3Uri = New("^s3://[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]/[A-Za-z0-9._/-]+$");
    public static readonly Regex SsmDocument = New("^[A-Za-z0-9._-]{1,128}$");
    public static readonly Regex CommandId = New("^[0-9a-f-]{36}$");
    public static readonly Regex Arn = New("^arn:aws[a-zA-Z-]*:[a-z0-9-]+:[a-z0-9-]*:[0-9]{12}:[^\\s]+$");
    public static readonly Regex EcsName = New("^[A-Za-z0-9_-]{1,255}$");
    public static readonly Regex TaskRevision = New("^[A-Za-z0-9_-]{1,255}:[0-9]{1,255}$");
    public static readonly Regex TaskArn =
        New("^arn:aws[a-zA-Z-]*:ecs:[a-z0-9-]+:[0-9]{12}:task-definition/[A-Za-z0-9_-]{1,255}:[0-9]{1,255}$");
    public static readonly Regex Slot = New("^[a-z][a-z0-9-]{0,31}$");
    public static readonly Regex VersionPrefix = New("^[0-9]+(\\.[0-9]+){0,2}$");
    public static readonly Regex TokenAssignment = New("^[A-Z][A-Z0-9_]*$");
    public static readonly Regex HttpsUrl = New("^https://[a-zA-Z0-9._-]+(:[0-9]+)?/");
    public static readonly Regex LoopbackUrl = New("^http://(127\\.0\\.0\\.1|localhost)(:[0-9]+)?/");

    /// <summary>The two architectures a container or host may legitimately be.</summary>
    public static readonly string[] Platforms = { "linux/amd64", "linux/arm64" };

    private static Regex New(string pattern) => new(pattern, RegexOptions.CultureInvariant);

    /// <summary>True when the value matches; used for a positive check rather than an exception.</summary>
    public static bool Matches(Regex pattern, string? value) =>
        value is not null && pattern.IsMatch(value);

    /// <summary>
    /// A lowercase hexadecimal string of exactly this length. Written out because the error message
    /// has to name the field without naming the value.
    /// </summary>
    public static bool IsLowerHex(string? value, int length) =>
        value is not null
        && value.Length == length
        && value.All(character => (character >= '0' && character <= '9') || (character >= 'a' && character <= 'f'));
}

/// <summary>
/// The `--name value` / `--name=value` / `--flag` command line. Unknown names are rejected: a typo
/// in a deployment argument must fail here rather than be silently ignored.
/// </summary>
internal sealed class Arguments
{
    private readonly Dictionary<string, string> _single = new(StringComparer.Ordinal);
    private readonly Dictionary<string, List<string>> _repeated = new(StringComparer.Ordinal);
    private readonly HashSet<string> _flags = new(StringComparer.Ordinal);
    private readonly List<string> _positional = new();
    private readonly List<string> _unknown = new();

    public Arguments(IEnumerable<string> tokens)
    {
        var pending = new List<string>(tokens);
        for (var index = 0; index < pending.Count; index++)
        {
            var token = pending[index];
            if (!token.StartsWith("--", StringComparison.Ordinal) || token.Length == 2)
            {
                _positional.Add(token);
                continue;
            }

            var body = token.Substring(2);
            string name;
            string? inline = null;
            var equals = body.IndexOf('=');
            if (equals >= 0)
            {
                name = body.Substring(0, equals);
                inline = body.Substring(equals + 1);
            }
            else
            {
                name = body;
            }

            if (inline is not null)
            {
                Record(name, inline);
                continue;
            }

            // A following token is this option's value unless it is itself an option. An option that
            // legitimately takes an empty or dash-leading value must use --name=value.
            if (index + 1 < pending.Count && !pending[index + 1].StartsWith("--", StringComparison.Ordinal))
            {
                Record(name, pending[index + 1]);
                index++;
                continue;
            }

            _flags.Add(name);
        }
    }

    private void Record(string name, string value)
    {
        if (!_repeated.TryGetValue(name, out var existing))
        {
            existing = new List<string>();
            _repeated[name] = existing;
        }

        existing.Add(value);

        // Required/Optional address the last occurrence; Repeated keeps every one, which is what
        // render-task needs for its repeated --set TOKEN=VALUE pairs.
        _single[name] = value;
    }

    public IReadOnlyList<string> Positional => _positional;

    /// <summary>Names supplied that this command never declared. Empty when the caller declared all.</summary>
    public IReadOnlyList<string> Unknown(IEnumerable<string> declared)
    {
        var allowed = new HashSet<string>(declared, StringComparer.Ordinal);
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var name in _single.Keys.Concat(_flags))
        {
            if (!allowed.Contains(name))
            {
                seen.Add(name);
            }
        }

        return seen.OrderBy(name => name, StringComparer.Ordinal).ToList();
    }

    /// <summary>
    /// Refuses names this command never declared. A typo in a flag must fail the step, not be
    /// silently ignored and leave a gate weaker than it looked.
    /// </summary>
    public void Reject(params string[] declared)
    {
        var unexpected = Unknown(declared);
        if (unexpected.Count > 0)
        {
            throw new RefusalException($"unexpected option: --{string.Join(", --", unexpected)}");
        }
    }

    public bool Flag(string name) => _flags.Contains(name);

    public bool Present(string name) => _single.ContainsKey(name) || _flags.Contains(name);

    public string Required(string name)
    {
        if (!_single.TryGetValue(name, out var value) || value.Length == 0)
        {
            throw new RefusalException($"--{name} is required");
        }

        return value;
    }

    public string Optional(string name, string fallback) =>
        _single.TryGetValue(name, out var value) && value.Length > 0 ? value : fallback;

    public string? Maybe(string name) => _single.TryGetValue(name, out var value) ? value : null;

    public int Integer(string name, int fallback)
    {
        var raw = Optional(name, fallback.ToString(System.Globalization.CultureInfo.InvariantCulture));
        if (!int.TryParse(raw, System.Globalization.NumberStyles.Integer,
                System.Globalization.CultureInfo.InvariantCulture, out var parsed))
        {
            throw new RefusalException($"--{name} must be an integer");
        }

        return parsed;
    }

    public IReadOnlyList<string> Repeated(string name) =>
        _repeated.TryGetValue(name, out var values) ? values : Array.Empty<string>();
}

/// <summary>
/// GitHub Actions output files. Both writers are inert when the variable is unset, which is what
/// makes every command here runnable on a workstation.
/// </summary>
internal static class GitHubOutputs
{
    public static string? OutputPath => Environment.GetEnvironmentVariable("GITHUB_OUTPUT");

    public static string? SummaryPath => Environment.GetEnvironmentVariable("GITHUB_STEP_SUMMARY");

    public static void Write(string name, string value)
    {
        if (value.IndexOf('\n') >= 0)
        {
            throw new RefusalException($"output {name} must be a single line");
        }

        Append(OutputPath, name + "=" + value + "\n");
    }

    /// <summary>A multi-line output, using a delimiter that cannot occur in the value.</summary>
    public static void WriteBlock(string name, string delimiter, IEnumerable<string> lines)
    {
        var body = new List<string>();
        foreach (var line in lines)
        {
            if (line == delimiter)
            {
                throw new RefusalException($"output {name} contains its own heredoc delimiter");
            }

            body.Add(line);
        }

        var builder = new StringBuilder();
        builder.Append(name).Append("<<").Append(delimiter).Append('\n');
        foreach (var line in body)
        {
            builder.Append(line).Append('\n');
        }

        builder.Append(delimiter).Append('\n');
        Append(OutputPath, builder.ToString());
    }

    public static void Summary(string text) => Append(SummaryPath, text);

    /// <summary>Appends to an explicit path, so a caller can override $GITHUB_OUTPUT.</summary>
    public static void AppendTo(string? path, string text) => Append(path, text);

    private static void Append(string? path, string text)
    {
        if (string.IsNullOrEmpty(path))
        {
            return;
        }

        File.AppendAllText(path, text, new UTF8Encoding(false));
    }
}

/// <summary>The result of an external command. Standard error is handled as text, never rethrown.</summary>
internal sealed class CommandResult
{
    public CommandResult(int exitCode, string standardOutput, string standardError)
    {
        ExitCode = exitCode;
        StandardOutput = standardOutput;
        StandardError = standardError;
    }

    public int ExitCode { get; }

    public string StandardOutput { get; }

    public string StandardError { get; }

    public bool Succeeded => ExitCode == 0;

    /// <summary>
    /// A diagnostic that never carries the command's standard error, which for AWS and docker can
    /// contain a connection string or a token. Length only.
    /// </summary>
    public string SanitizedFailure(string command) =>
        $"{command} failed with exit {ExitCode} (stderr {StandardError.Length} bytes)";
}

/// <summary>
/// External commands. Arguments go through ArgumentList, so nothing is ever passed to a shell and no
/// value needs escaping.
/// </summary>
internal static class ProcessRunner
{
    /// <summary>
    /// Runs a command to completion. <paramref name="timeoutSeconds"/> bounds the wait: an external
    /// tool that hangs must not outlive the deadline of the job that called it.
    /// </summary>
    public static CommandResult Run(string file, IEnumerable<string> arguments,
        string? workingDirectory = null, string? standardInput = null, int? timeoutSeconds = null)
    {
        var info = new ProcessStartInfo
        {
            FileName = file,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            RedirectStandardInput = standardInput is not null,
            WorkingDirectory = workingDirectory ?? Directory.GetCurrentDirectory(),
        };
        foreach (var argument in arguments)
        {
            info.ArgumentList.Add(argument);
        }

        using var process = new Process { StartInfo = info };
        var stdout = new StringBuilder();
        var stderr = new StringBuilder();
        process.OutputDataReceived += (_, eventArguments) =>
        {
            if (eventArguments.Data is not null)
            {
                stdout.AppendLine(eventArguments.Data);
            }
        };
        process.ErrorDataReceived += (_, eventArguments) =>
        {
            if (eventArguments.Data is not null)
            {
                stderr.AppendLine(eventArguments.Data);
            }
        };

        if (!process.Start())
        {
            throw new RefusalException($"could not start {file}");
        }

        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        if (standardInput is not null)
        {
            process.StandardInput.Write(standardInput);
            process.StandardInput.Close();
        }

        if (timeoutSeconds is int seconds && !process.WaitForExit(seconds * 1000))
        {
            // Kill the whole tree: a shell that spawned children would otherwise leave them behind.
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch (Exception exception) when (exception is InvalidOperationException
                                             || exception is System.ComponentModel.Win32Exception)
            {
                // Already gone.
            }

            process.WaitForExit();
            throw new RefusalException($"{file} did not finish within {seconds} seconds");
        }

        process.WaitForExit();
        return new CommandResult(process.ExitCode, stdout.ToString(), stderr.ToString());
    }

    /// <summary>Runs a command and refuses if it is missing or fails.</summary>
    public static CommandResult Require(string file, IEnumerable<string> arguments, string command,
        string? workingDirectory = null, string? standardInput = null, int? timeoutSeconds = null)
    {
        CommandResult result;
        try
        {
            result = Run(file, arguments, workingDirectory, standardInput, timeoutSeconds);
        }
        catch (Exception exception) when (exception is System.ComponentModel.Win32Exception
                                         || exception is InvalidOperationException)
        {
            throw new RefusalException($"{command} is not available: {exception.GetType().Name}");
        }

        if (!result.Succeeded)
        {
            throw new RefusalException(result.SanitizedFailure(command));
        }

        return result;
    }
}

/// <summary>JSON reading and writing, with the ordering the Python originals produced.</summary>
internal static class JsonText
{
    /// <summary>
    /// Parses a document. Comments are skipped because two appsettings files in this repository are
    /// JSONC and must stay readable by tooling.
    /// </summary>
    public static JsonNode? Parse(string text) => JsonNode.Parse(text, documentOptions: new JsonDocumentOptions
    {
        CommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = false,
    });

    public static JsonNode? ParseFile(string path) => Parse(File.ReadAllText(path));

    /// <summary>A stable, key-sorted, indented document. Sorted so two runs cannot differ by chance.</summary>
    public static string WriteSorted(IDictionary<string, object?> values)
    {
        var sorted = new SortedDictionary<string, object?>(values, StringComparer.Ordinal);
        return JsonSerializer.Serialize(sorted, new JsonSerializerOptions { WriteIndented = true }) + "\n";
    }

    public static void WriteFile(string path, IDictionary<string, object?> values)
    {
        var directory = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        File.WriteAllText(path, WriteSorted(values), new UTF8Encoding(false));
    }

    public static string? Text(JsonNode? node) => node is null ? null : node.GetValue<string>();

    public static bool? Boolean(JsonNode? node)
    {
        if (node is null)
        {
            return null;
        }

        return node.GetValueKind() switch
        {
            JsonValueKind.True => true,
            JsonValueKind.False => false,
            _ => null,
        };
    }
}

/// <summary>Small shared guards.</summary>
internal static class Guard
{
    public static string Matching(Regex pattern, string? value, string field)
    {
        if (value is null || value.Length == 0)
        {
            throw new RefusalException($"{field} is required");
        }

        if (!pattern.IsMatch(value))
        {
            throw new RefusalException($"{field} is not in the accepted form");
        }

        return value;
    }

    public static int Port(string? value, string field)
    {
        if (value is null || !int.TryParse(value, System.Globalization.NumberStyles.Integer,
                System.Globalization.CultureInfo.InvariantCulture, out var port))
        {
            throw new RefusalException($"{field} must be a port number");
        }

        if (port < 1024 || port > 65535)
        {
            throw new RefusalException($"{field} must be an unprivileged port");
        }

        return port;
    }

    public static string Platform(string? value, string field)
    {
        if (value is null || Array.IndexOf(Patterns.Platforms, value) < 0)
        {
            throw new RefusalException($"{field} must be linux/amd64 or linux/arm64");
        }

        return value;
    }

    public static string FileExists(string? path, string field)
    {
        if (string.IsNullOrEmpty(path))
        {
            throw new RefusalException($"{field} is required");
        }

        if (!File.Exists(path))
        {
            throw new RefusalException($"{field} does not exist: {path}");
        }

        return path;
    }

    /// <summary>
    /// A path that may be executed. Reported by name only, because the message can reach a CI log.
    /// </summary>
    public static string ExecutableFile(string? path, string field)
    {
        FileExists(path, field);
        if (!IsExecutable(path!))
        {
            throw new RefusalException($"{field} must be an executable approved file");
        }

        return path!;
    }

    private static bool IsExecutable(string path)
    {
        if (OperatingSystem.IsWindows())
        {
            return true;
        }

        // Mode bits are read through Mono.Unix-free interop: File.GetUnixFileMode exists in .NET 7+.
        try
        {
            var mode = File.GetUnixFileMode(path);
            return (mode & UnixFileMode.UserExecute) != 0;
        }
        catch (Exception exception) when (exception is PlatformNotSupportedException
                                         || exception is IOException)
        {
            return false;
        }
    }

    public static void Distinct(string field, params int[] values)
    {
        if (values.Distinct().Count() != values.Length)
        {
            throw new RefusalException($"{field} must be distinct");
        }
    }
}
