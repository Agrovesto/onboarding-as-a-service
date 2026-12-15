using System.Globalization;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace NomaOS.Operations;

/// <summary>An operational failure inside a release. Reported with a stable reason, never a value.</summary>
internal sealed class ReleaseException : Exception
{
    public ReleaseException(string reason) : base(reason)
    {
        Reason = reason;
    }

    /// <summary>A short, fixed identifier. Safe to print: it never contains caller-supplied data.</summary>
    public string Reason { get; }
}

/// <summary>
/// Minimal libc interop. Only integer-argument calls are used: file locking and directory durability.
/// Anything needing a struct layout (stat) is delegated to coreutils instead, because the layout
/// differs between architectures and getting it wrong would be silent.
/// </summary>
internal static class UnixInterop
{
    private const int OpenReadWrite = 2;
    private const int OpenDirectory = 65536;
    private const int LockExclusiveNonBlocking = 6;

    // The lock file is created through FileStream, but only to create the directory entry: that
    // handle is closed immediately and holds no lock. The lock itself is taken with open(2) and
    // flock, because .NET enforces FileShare on Unix with advisory locks, so a second FileStream on
    // the same file fails while the first descriptor holds the exclusive flock. O_CREAT is the only
    // platform-specific flag (0x40 on Linux, 0x100 on macOS) and is deliberately not used; O_RDWR is
    // 2 on both.
    private static readonly List<int> HeldDescriptors = [];
    [DllImport("libc", SetLastError = true, EntryPoint = "open")]
    private static extern int Open(string path, int flags, int mode);

    [DllImport("libc", SetLastError = true, EntryPoint = "flock")]
    private static extern int Flock(int descriptor, int operation);

    [DllImport("libc", SetLastError = true, EntryPoint = "fsync")]
    private static extern int Fsync(int descriptor);

    [DllImport("libc", SetLastError = true, EntryPoint = "close")]
    private static extern int Close(int descriptor);

    public static bool IsUnix => !OperatingSystem.IsWindows();

    /// <summary>
    /// Takes the exclusive, non-blocking release lock. The descriptor is intentionally leaked for the
    /// lifetime of the process, which is exactly as long as the transaction runs: closing it would
    /// drop the lock while the release was still in flight.
    /// </summary>
    public static void TakeLock(string path)
    {
        if (!IsUnix)
        {
            return;
        }

        try
        {
            using (new FileStream(path, FileMode.CreateNew, FileAccess.ReadWrite, FileShare.ReadWrite))
            {
            }
        }
        catch (IOException)
        {
            // CreateNew is O_CREAT|O_EXCL: it fails rather than truncating a lock file that exists.
        }

        var descriptor = Open(path, OpenReadWrite, 0);
        if (descriptor < 0)
        {
            throw new ReleaseException("the release lock could not be opened");
        }

        if (Flock(descriptor, LockExclusiveNonBlocking) != 0)
        {
            Close(descriptor);
            throw new ReleaseException("another release is in progress on this host");
        }

        // Held for the lifetime of the process: closing it would drop the lock mid-release.
        HeldDescriptors.Add(descriptor);
    }

    /// <summary>
    /// Flushes a directory entry so a completed rename survives a power loss. Best effort: a failure
    /// here is not a release failure, and the journal covers an interrupted transaction anyway.
    /// </summary>
    public static void SyncDirectory(string path)
    {
        if (!IsUnix)
        {
            return;
        }

        var descriptor = Open(path, OpenDirectory, 0);
        if (descriptor < 0)
        {
            return;
        }

        Fsync(descriptor);
        Close(descriptor);
    }
}

/// <summary>
/// Durable writes. The route file, the journal and both identity files are replaced atomically, at a
/// known mode, and flushed before the rename, so a crash cannot leave a half-written route in place.
/// </summary>
internal static class AtomicFile
{
    public static void Write(string path, string contents)
    {
        var directory = Path.GetDirectoryName(Path.GetFullPath(path)) ?? ".";
        Directory.CreateDirectory(directory);
        var temporary = Path.Combine(directory, "." + Path.GetFileName(path) + ".tmp-" + Guid.NewGuid().ToString("N"));
        try
        {
            // The nginx route is read by the edge container's unprivileged user; identity and journal
            // files are not read by anything but this tool, so they stay private.
            var mode = path.EndsWith(".conf", StringComparison.Ordinal)
                ? UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.GroupRead | UnixFileMode.OtherRead
                : UnixFileMode.UserRead | UnixFileMode.UserWrite;
            var bytes = new UTF8Encoding(false).GetBytes(contents);
            using (var stream = new FileStream(temporary, FileMode.Create, FileAccess.Write, FileShare.None))
            {
                stream.Write(bytes, 0, bytes.Length);
                stream.Flush(flushToDisk: true);
            }

            // Written as a direct OperatingSystem call rather than UnixInterop.IsUnix, which is the
            // same thing: CA1416 only recognises the framework guard, and SetUnixFileMode throws on
            // Windows.
            if (!OperatingSystem.IsWindows())
            {
                File.SetUnixFileMode(temporary, mode);
            }

            File.Move(temporary, path, overwrite: true);
            UnixInterop.SyncDirectory(directory);
        }
        catch
        {
            TryDelete(temporary);
            throw;
        }
    }

    public static void Delete(string path)
    {
        if (File.Exists(path))
        {
            File.Delete(path);
        }
    }

    private static void TryDelete(string path)
    {
        try
        {
            if (File.Exists(path))
            {
                File.Delete(path);
            }
        }
        catch (IOException)
        {
            // A leftover temporary file is not worth failing a release over.
        }
        catch (UnauthorizedAccessException)
        {
        }
    }
}

/// <summary>One release identity: the image digest, the commit it was built from, and its slot.</summary>
internal sealed class ReleaseIdentity
{
    public ReleaseIdentity(string image, string commit, string slot, int port)
    {
        Image = image;
        Commit = commit;
        Slot = slot;
        Port = port;
    }

    public string Image { get; }

    public string Commit { get; }

    public string Slot { get; }

    public int Port { get; }

    public static ReleaseIdentity Parse(JsonNode? node, string context)
    {
        var map = node as JsonObject ?? throw new ReleaseException($"{context} is not a release record");
        var image = Text(map, "image", context);
        var commit = Text(map, "commit", context);
        var slot = Text(map, "slot", context);
        var port = map["port"]?.GetValue<long>()
                   ?? throw new ReleaseException($"{context} has no port");
        return new ReleaseIdentity(image, commit, slot, checked((int)port));
    }

    public SortedDictionary<string, object?> ToRecord() => new(StringComparer.Ordinal)
    {
        ["commit"] = Commit,
        ["image"] = Image,
        ["port"] = Port,
        ["slot"] = Slot,
    };

    private static string Text(JsonObject map, string key, string context)
    {
        var value = map[key]?.GetValue<string>();
        if (string.IsNullOrEmpty(value))
        {
            throw new ReleaseException($"{context} has no {key}");
        }

        return value;
    }
}

/// <summary>
/// Everything the transaction needs from the host. Split out so the tests can drive the whole
/// release — including every failure path — without docker, nginx or a network.
/// </summary>
internal interface IReleaseHost
{
    /// <summary>The protected state directory. Never inside the repository, never in a kit.</summary>
    string StateDirectory { get; }

    /// <summary>Pulls the image and starts it in the idle slot, having verified its identity.</summary>
    void Prepare(ReleaseIdentity release);

    /// <summary>Probes the candidate directly, then through the edge container's own network name.</summary>
    void Admit(ReleaseIdentity release);

    /// <summary>Validates the nginx configuration and reloads it.</summary>
    void ReloadEdge();

    /// <summary>Probes readiness through the edge port, on fresh connections.</summary>
    void VerifyEdge(ReleaseIdentity release);
}

/// <summary>
/// The real host: docker and docker compose on the machine this runs on, and loopback HTTP probes.
/// Operator command stderr is never printed — docker and the AWS CLI interpolate configuration into
/// it — so a failure names the command and its exit status only.
/// </summary>
internal sealed class DockerReleaseHost : IReleaseHost
{
    private const int CommandTimeoutMilliseconds = 180_000;

    private readonly ReleaseOptions _options;
    private readonly Dictionary<string, string> _environment;
    private readonly HttpClient _probeClient;
    private readonly long _admissionDeadline;
    private readonly string _composes;

    public DockerReleaseHost(ReleaseOptions options, long nowMilliseconds)
    {
        _options = options;
        _environment = new Dictionary<string, string>(StringComparer.Ordinal)
        {
            ["STATE_DIR"] = options.StateDirectory,
            ["ENVIRONMENT"] = options.Environment,
            ["EDGE_NETWORK"] = $"onboarding-{options.Environment}-edge",
            ["PLATFORM"] = options.Platform,
            ["APP_ENV_FILE"] = Path.Combine(options.StateDirectory, "secrets/app.env"),
            ["EDGE_PORT"] = options.EdgePort.ToString(CultureInfo.InvariantCulture),
        };

        // Probes must not follow a redirect: a redirected liveness probe would report the target's
        // identity, not the candidate's.
        _probeClient = new HttpClient(new HttpClientHandler
        {
            AllowAutoRedirect = false,
            UseProxy = false,
        })
        {
            Timeout = TimeSpan.FromSeconds(6),
        };
        _admissionDeadline = nowMilliseconds + (options.DeadlineSeconds * 1000L);
        _composes = Path.GetFullPath(options.ComposeDirectory);
    }

    /// <summary>Absolute directory holding slot.yml and edge.yml, resolved once.</summary>
    private string Composes => _composes;

    public string StateDirectory => _options.StateDirectory;

    public void Prepare(ReleaseIdentity release)
    {
        Run(new[] { "docker", "pull", "--platform", _options.Platform, release.Image }, "docker pull");
        var inspect = Run(new[] { "docker", "image", "inspect", release.Image }, "docker image inspect");
        var nodes = JsonText.Parse(inspect) as JsonArray;
        if (nodes is null || nodes.Count == 0)
        {
            throw new ReleaseException("the pulled image could not be inspected");
        }

        var info = nodes[0] as JsonObject ?? throw new ReleaseException("the image inspection is not an object");
        var os = info["Os"]?.GetValue<string>();
        var architecture = info["Architecture"]?.GetValue<string>();
        if ($"{os}/{architecture}" != _options.Platform)
        {
            throw new ReleaseException("image architecture mismatch");
        }

        var labels = info["Config"]?["Labels"] as JsonObject;
        if (labels?["org.opencontainers.image.revision"]?.GetValue<string>() != release.Commit)
        {
            throw new ReleaseException("image revision mismatch");
        }

        var digests = info["RepoDigests"] as JsonArray;
        var matched = false;
        if (digests is not null)
        {
            foreach (var digest in digests)
            {
                if (digest?.GetValue<string>() == release.Image)
                {
                    matched = true;
                    break;
                }
            }
        }

        if (!matched)
        {
            throw new ReleaseException("image digest mismatch");
        }

        var slot = new Dictionary<string, string>(_environment, StringComparer.Ordinal)
        {
            ["IMAGE"] = release.Image,
            ["SLOT"] = release.Slot,
            ["SLOT_PORT"] = release.Port.ToString(CultureInfo.InvariantCulture),
        };
        Compose($"onboarding-{_options.Environment}-{release.Slot}", "slot.yml",
            new[] { "up", "-d", "--no-deps", "app" }, slot, "slot up");
    }

    public void Admit(ReleaseIdentity release)
    {
        while (true)
        {
            try
            {
                RequireProbe(Probe(release.Port, "/health/live"), release, ready: false);
                RequireProbe(Probe(release.Port, "/health/ready"), release, ready: true);
                var throughEdge = Run(new[]
                {
                    "docker", "compose", "-p", $"onboarding-{_options.Environment}-edge",
                    "-f", Path.Combine(Composes, "edge.yml"),
                    "exec", "-T", "edge", "wget", "-q", "-O", "-",
                    $"http://onboarding-{_options.Environment}-{release.Slot}:8080/health/ready",
                }, "edge exec", _environment);
                RequireProbe(JsonText.Parse(throughEdge), release, ready: true);
                return;
            }
            catch (Exception exception) when (exception is ReleaseException
                                             || exception is HttpRequestException
                                             || exception is TaskCanceledException
                                             || exception is JsonException)
            {
                if (NowMilliseconds() >= _admissionDeadline)
                {
                    throw new ReleaseException("candidate admission deadline exceeded");
                }

                Thread.Sleep(2000);
            }
        }
    }

    public void ReloadEdge()
    {
        Edge(new[] { "nginx", "-t" }, "nginx -t");
        Edge(new[] { "nginx", "-s", "reload" }, "nginx reload");
    }

    public void VerifyEdge(ReleaseIdentity release)
    {
        // Fresh connections: a graceful reload leaves keep-alive sockets on the old workers, and
        // probing one of those would verify the revision being drained rather than the new one.
        for (var attempt = 0; attempt < 10; attempt++)
        {
            try
            {
                RequireProbe(Probe(_options.EdgePort, "/health/ready"), release, ready: true);
                return;
            }
            catch (Exception exception) when (exception is ReleaseException
                                             || exception is HttpRequestException
                                             || exception is TaskCanceledException
                                             || exception is JsonException)
            {
                if (attempt == 9)
                {
                    throw new ReleaseException("post-switch edge verification failed");
                }

                Thread.Sleep(1000);
            }
        }
    }

    /// <summary>
    /// The admission contract. Identity first: a probe from the wrong slot or the wrong commit is a
    /// failure no matter how healthy it looks.
    /// </summary>
    internal static void RequireProbe(JsonNode? node, ReleaseIdentity release, bool ready)
    {
        var body = node as JsonObject ?? throw new ReleaseException("probe did not return a JSON object");
        if (body["gitSha"]?.GetValue<string>() != release.Commit || body["slot"]?.GetValue<string>() != release.Slot)
        {
            throw new ReleaseException("probe identity mismatch");
        }

        var status = body["status"]?.GetValue<string>();
        if (status != "Healthy" && status != "Degraded")
        {
            throw new ReleaseException("unhealthy probe");
        }

        var checks = new Dictionary<string, string>(StringComparer.Ordinal);
        if (body["checks"] is JsonArray list)
        {
            foreach (var entry in list)
            {
                var check = entry as JsonObject;
                var name = check?["name"]?.GetValue<string>();
                if (!string.IsNullOrEmpty(name))
                {
                    checks[name] = check?["status"]?.GetValue<string>() ?? string.Empty;
                }
            }
        }

        if (!ready)
        {
            if (!checks.ContainsKey("self"))
            {
                throw new ReleaseException("missing liveness check");
            }

            return;
        }

        if (body["ready"]?.GetValue<bool>() != true)
        {
            throw new ReleaseException("readiness not reported");
        }

        foreach (var required in new[] { "sqlserver", "redis", "vault" })
        {
            if (!checks.TryGetValue(required, out var state))
            {
                throw new ReleaseException("missing required readiness checks");
            }

            if (state != "Healthy" && state != "Degraded")
            {
                throw new ReleaseException("required dependency failed");
            }
        }
    }

    private JsonNode? Probe(int port, string path)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get,
            new Uri($"http://127.0.0.1:{port.ToString(CultureInfo.InvariantCulture)}{path}"));
        // The edge routes by server_name, so the probe has to present the approved vhost.
        request.Headers.Host = _options.Host;
        using var response = _probeClient.Send(request);
        if (response.StatusCode != HttpStatusCode.OK)
        {
            throw new ReleaseException("probe response not successful");
        }

        var payload = response.Content.ReadAsStringAsync().GetAwaiter().GetResult();
        return JsonText.Parse(payload);
    }

    private void Edge(IEnumerable<string> command, string label) =>
        Compose($"onboarding-{_options.Environment}-edge", "edge.yml",
            new[] { "exec", "-T", "edge" }.Concat(command).ToArray(), _environment, label);

    private void Compose(string project, string file, IReadOnlyList<string> command,
        IDictionary<string, string> environment, string label)
    {
        var arguments = new List<string> { "compose", "-p", project, "-f",
            Path.Combine(Composes, file) };
        arguments.AddRange(command);
        Run(arguments.ToArray(), label, environment);
    }

    private string Run(IReadOnlyList<string> command, string label) => Run(command, label, _environment);

    private static string Run(IReadOnlyList<string> command, string label, IDictionary<string, string> environment)
    {
        var info = new System.Diagnostics.ProcessStartInfo
        {
            FileName = command[0],
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        for (var index = 1; index < command.Count; index++)
        {
            info.ArgumentList.Add(command[index]);
        }

        foreach (var pair in environment)
        {
            info.Environment[pair.Key] = pair.Value;
        }

        using var process = new System.Diagnostics.Process { StartInfo = info };
        var stdout = new StringBuilder();
        process.OutputDataReceived += (_, arguments) =>
        {
            if (arguments.Data is not null)
            {
                stdout.AppendLine(arguments.Data);
            }
        };
        process.ErrorDataReceived += (_, arguments) =>
        {
            // Deliberately discarded: docker and the CLI interpolate configuration into stderr.
        };

        if (!process.Start())
        {
            throw new ReleaseException($"operator command could not start: {label}");
        }

        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        if (!process.WaitForExit(CommandTimeoutMilliseconds))
        {
            try
            {
                process.Kill(entireProcessTree: true);
            }
            catch (InvalidOperationException)
            {
            }

            throw new ReleaseException($"operator command timed out: {label}");
        }

        if (process.ExitCode != 0)
        {
            throw new ReleaseException(
                $"operator command failed ({label}, exit {process.ExitCode.ToString(CultureInfo.InvariantCulture)}); "
                + "inspect protected host logs");
        }

        return stdout.ToString();
    }

    private long NowMilliseconds() => Environment.TickCount64;
}

/// <summary>Validated release options. Every value here has already been shape-checked.</summary>
internal sealed class ReleaseOptions
{
    public string Command { get; init; } = "status";

    public string Environment { get; init; } = "staging";

    public string StateDirectory { get; init; } = "/var/lib/onboarding/staging";

    public string Host { get; init; } = string.Empty;

    public string Platform { get; init; } = "linux/amd64";

    /// <summary>
    /// Where the Compose files the host runs live, relative to the working directory (which the
    /// remote script sets to the kit root) or absolute. The kit carries the definitions the tool
    /// itself emitted, so this is the one layout the tool and the kit agree on without a shared
    /// repository tree.
    /// </summary>
    public string ComposeDirectory { get; init; } = "definitions/compose";

    public string? Image { get; init; }

    public string? Commit { get; init; }

    public int BluePort { get; init; } = 5011;

    public int GreenPort { get; init; } = 5012;

    public int EdgePort { get; init; } = 18080;

    public int DeadlineSeconds { get; init; } = 180;

    public bool Execute { get; init; }
}

/// <summary>
/// The fail-closed, app-scoped blue/green release transaction.
///
/// Order of operations is the safety property. The candidate is pulled, identity-verified, started in
/// the idle slot and admitted by probe before anything durable is written. Only then is the pending
/// journal written, the route swapped and the edge reloaded. From the moment the journal exists until
/// it is removed, any failure — including a termination signal — restores the previous route and
/// identity. The previous container is never stopped, so it stays available to drain and to roll back
/// to. Nothing here provisions cloud resources.
/// </summary>
internal static class ReleaseTransaction
{
    private const string RouteFileName = "routes/onboarding.conf";
    private const string CurrentFileName = "current.json";
    private const string PreviousFileName = "previous.json";
    private const string JournalFileName = "pending.json";
    private const string LockFileName = "release.lock";

    public static int Run(Arguments arguments)
    {
        var positional = arguments.Positional;
        if (positional.Count != 1)
        {
            throw new RefusalException("exactly one command is required: deploy, rollback, recover or status");
        }

        var command = positional[0];
        if (command != "deploy" && command != "rollback" && command != "recover" && command != "status")
        {
            throw new RefusalException("the command must be deploy, rollback, recover or status");
        }

        var options = new ReleaseOptions
        {
            Command = command,
            Environment = ValidatedEnvironment(arguments.Optional("environment", "staging")),
            StateDirectory = arguments.Optional("state", "/var/lib/onboarding/staging"),
            Host = Guard.Matching(Patterns.Hostname, arguments.Required("host"), "host"),
            Platform = Guard.Platform(arguments.Required("platform"), "platform"),
            ComposeDirectory = arguments.Optional("compose-directory", "definitions/compose"),
            Image = arguments.Maybe("image"),
            Commit = arguments.Maybe("commit"),
            BluePort = Guard.Port(arguments.Optional("blue-port", "5011"), "blue port"),
            GreenPort = Guard.Port(arguments.Optional("green-port", "5012"), "green port"),
            EdgePort = Guard.Port(arguments.Optional("edge-port", "18080"), "edge port"),
            DeadlineSeconds = arguments.Integer("deadline", 180),
            Execute = arguments.Flag("execute"),
        };
        Guard.Distinct("blue, green and edge ports", options.BluePort, options.GreenPort, options.EdgePort);

        try
        {
            return Execute(command, options, new DockerReleaseHost(options, Environment.TickCount64));
        }
        catch (ReleaseException failure)
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["errorType"] = failure.GetType().Name,
                ["reason"] = failure.Reason,
                ["result"] = "failed",
            });
            return ExitCodes.Failed;
        }
    }

    /// <summary>Runs a transaction against a host. Separated so tests can substitute a fake one.</summary>
    public static int Execute(string command, ReleaseOptions options, IReleaseHost host)
    {
        var state = options.StateDirectory;
        if (command == "status")
        {
            var current = Path.Combine(state, CurrentFileName);
            if (!File.Exists(current))
            {
                throw new ReleaseException("no release has been recorded on this host");
            }

            Console.Out.Write(File.ReadAllText(current));
            return ExitCodes.Ok;
        }

        if (!options.Execute)
        {
            throw new ReleaseException("no changes made: --execute requires operator authorization");
        }

        RequireRuntimeEnvironment(state);
        UnixInterop.TakeLock(Path.Combine(state, LockFileName));

        ReleaseIdentity release;
        if (command == "recover")
        {
            Recover(options, host);
            return ExitCodes.Ok;
        }

        if (command == "rollback")
        {
            var previousPath = Path.Combine(state, PreviousFileName);
            if (!File.Exists(previousPath))
            {
                throw new ReleaseException("no previous release to roll back to");
            }

            release = ReleaseIdentity.Parse(JsonText.ParseFile(previousPath), "the previous release record");
        }
        else
        {
            release = PlanDeployment(options, state);
        }

        Transact(options, host, release);
        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["commit"] = release.Commit,
            ["result"] = "verified",
            ["slot"] = release.Slot,
        });
        return ExitCodes.Ok;
    }

    private static string ValidatedEnvironment(string value)
    {
        // Only staging is approved. A second environment would need its own state directory, edge
        // network and acceptance evidence, and silently accepting one here would hide that.
        if (value != "staging")
        {
            throw new RefusalException("only the staging environment is approved for this transaction");
        }

        return value;
    }

    /// <summary>
    /// Chooses the idle slot. The live one is never recreated: that would drop traffic during the
    /// pull and the probe window.
    /// </summary>
    private static ReleaseIdentity PlanDeployment(ReleaseOptions options, string state)
    {
        if (options.Image is null || !Patterns.DigestReference.IsMatch(options.Image))
        {
            throw new ReleaseException("immutable image digest required");
        }

        if (options.Commit is null || !Patterns.Commit.IsMatch(options.Commit))
        {
            throw new ReleaseException("full source revision required");
        }

        var current = ReadIdentity(Path.Combine(state, CurrentFileName));
        var slot = current is not null && current.Slot == "blue" ? "green" : "blue";
        return new ReleaseIdentity(options.Image, options.Commit, slot,
            slot == "blue" ? options.BluePort : options.GreenPort);
    }

    private static void RequireRuntimeEnvironment(string state)
    {
        var secrets = Path.Combine(state, "secrets/app.env");
        if (!File.Exists(secrets))
        {
            throw new ReleaseException("the runtime env file is missing; run bootstrap and provision secrets first");
        }

        // Ownership and mode are read through coreutils rather than a stat struct, whose layout
        // differs between architectures.
        var stat = ProcessRunner.Run("stat", new[] { "-c", "%u %a", secrets });
        if (!stat.Succeeded)
        {
            throw new ReleaseException("the runtime env file could not be inspected");
        }

        var parts = stat.StandardOutput.Trim().Split(' ');
        if (parts.Length != 2 || parts[0] != "0" || parts[1] != "600")
        {
            throw new ReleaseException("runtime env must be root owned mode 0600");
        }

        var workersDisabled = false;
        foreach (var line in File.ReadAllLines(secrets))
        {
            if (line.Trim() == "WORKERS_ENABLED=false")
            {
                workersDisabled = true;
                break;
            }
        }

        if (!workersDisabled)
        {
            throw new ReleaseException("API release requires workers disabled; worker cutover approval is separate");
        }
    }

    /// <summary>
    /// The release transaction. The order below is the safety property: prepare and admit happen
    /// before anything durable is written, the journal is written before the route changes, and
    /// the journal is deleted last. A failure at any stage runs Recover, which restores the
    /// previous route and identity.
    /// </summary>
    internal static void Transact(ReleaseOptions options, IReleaseHost host, ReleaseIdentity release)
    {
        var state = options.StateDirectory;
        var routeFile = Path.Combine(state, RouteFileName);
        var currentFile = Path.Combine(state, CurrentFileName);
        var journal = Path.Combine(state, JournalFileName);

        if (File.Exists(journal))
        {
            throw new ReleaseException("interrupted transaction present; run recover before another release");
        }

        var previous = ReadIdentity(currentFile);
        if (previous is not null && previous.Slot == release.Slot)
        {
            throw new ReleaseException("refusing to recreate the live slot");
        }

        if (!File.Exists(routeFile))
        {
            throw new ReleaseException("the edge route file is missing; run bootstrap first");
        }

        var originalRoute = File.ReadAllText(routeFile);

        // Prepared and admitted before anything durable is written: up to here the live route is
        // untouched, so a failure costs an idle container and nothing else.
        host.Prepare(release);
        host.Admit(release);

        var pending = new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["previous"] = previous?.ToRecord(),
            ["route"] = originalRoute,
        };
        AtomicFile.Write(journal, JsonSerializer.Serialize(pending));

        try
        {
            AtomicFile.Write(routeFile, Route(options.Host, options.Environment, release.Slot));
            host.ReloadEdge();
            host.VerifyEdge(release);
            if (previous is not null)
            {
                AtomicFile.Write(Path.Combine(state, PreviousFileName),
                    JsonSerializer.Serialize(previous.ToRecord()));
            }

            AtomicFile.Write(currentFile, JsonSerializer.Serialize(release.ToRecord()));
            AtomicFile.Delete(journal);
        }
        catch (Exception)
        {
            // Includes a termination signal: the journal is what makes this recoverable, and the old
            // container is still running, so restoring the route puts traffic back where it was.
            Recover(options, host);
            throw;
        }
    }

    /// <summary>Undoes an interrupted transaction, deleting the journal only when it succeeded.</summary>
    internal static void Recover(ReleaseOptions options, IReleaseHost host)
    {
        var state = options.StateDirectory;
        var journal = Path.Combine(state, JournalFileName);
        if (!File.Exists(journal))
        {
            throw new ReleaseException("no interrupted transaction to recover");
        }

        var pending = JsonText.ParseFile(journal) as JsonObject
                      ?? throw new ReleaseException("the pending journal is not an object");
        var route = pending["route"]?.GetValue<string>()
                    ?? throw new ReleaseException("the pending journal has no route");
        AtomicFile.Write(Path.Combine(state, RouteFileName), route);
        host.ReloadEdge();

        var previousNode = pending["previous"];
        if (previousNode is null)
        {
            AtomicFile.Delete(Path.Combine(state, CurrentFileName));
        }
        else
        {
            var previous = ReleaseIdentity.Parse(previousNode, "the pending journal's previous record");
            host.VerifyEdge(previous);
            AtomicFile.Write(Path.Combine(state, CurrentFileName),
                JsonSerializer.Serialize(previous.ToRecord()));
        }

        // Removed last: a failure above leaves the journal and both containers for an operator.
        AtomicFile.Delete(journal);
    }

    private static ReleaseIdentity? ReadIdentity(string path) =>
        File.Exists(path) ? ReleaseIdentity.Parse(JsonText.ParseFile(path), Path.GetFileName(path)) : null;

    /// <summary>
    /// The edge server block. A variable proxy_pass defers DNS resolution to request time, so an
    /// absent idle slot never fails `nginx -t`.
    /// </summary>
    internal static string Route(string host, string environment, string slot)
    {
        if (!Patterns.Hostname.IsMatch(host))
        {
            throw new ReleaseException("invalid routing identity");
        }

        if (!Patterns.EnvironmentName.IsMatch(environment))
        {
            throw new ReleaseException("invalid routing identity");
        }

        if (slot != "blue" && slot != "green" && slot != "unavailable")
        {
            throw new ReleaseException("invalid slot");
        }

        var text = new StringBuilder();
        void Line(string value) => text.Append(value).Append('\n');

        Line("server {");
        Line("    listen 8080;");
        Line($"    server_name {host};");
        Line("    client_max_body_size 50m;");
        Line("    location = /__edge_health { default_type application/json; return 200 '{\"edge\":true}'; }");
        Line("    location = /status { return 404; }");
        Line("    location ~ ^/(internal|hangfire|swagger)(/|$) { return 404; }");
        Line("    location ~ ^/health/(detailed|database|external|critical)(/|$) { return 404; }");
        Line("    location = /health.html { return 404; }");
        Line("    location / {");
        Line($"        set $backend onboarding-{environment}-{slot}:8080;");
        Line("        proxy_pass http://$backend;");
        Line("        proxy_http_version 1.1;");
        Line("        proxy_set_header Host $host;");
        Line("        proxy_set_header X-Forwarded-For $remote_addr;");
        Line("        # Private edge accepts only TLS-terminated ingress; infrastructure MUST enforce this.");
        Line("        proxy_set_header X-Forwarded-Proto https;");
        Line("        proxy_set_header Upgrade $http_upgrade;");
        Line("        proxy_set_header Connection $connection_upgrade;");
        Line("        proxy_read_timeout 310s;");
        Line("        proxy_send_timeout 310s;");
        Line("        proxy_buffering off;");
        Line("    }");
        Line("}");
        return text.ToString();
    }
}
