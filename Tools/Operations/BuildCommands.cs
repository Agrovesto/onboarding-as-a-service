using System.Globalization;
using System.Text.Json.Nodes;
using System.Xml.Linq;

namespace NomaOS.Operations;

/// <summary>
/// The four build-time gates: build identity, structural syntax, coverage and vulnerable
/// dependencies. Each one is a decision a workflow acts on, so each one reports a single JSON line
/// and an exit status rather than prose.
/// </summary>
internal static class BuildCommands
{
    // ── metadata ─────────────────────────────────────────────────────────────────────────

    private const string LabelPrefix = "org.opencontainers.image.";

    /// <summary>
    /// Names read from the environment, and the GitHub expression each is fed from. The mapping lives
    /// here so the contract is documented in code rather than buried in workflow YAML.
    /// </summary>
    private static readonly (string Name, string Source)[] WorkflowEnvironment =
    {
        ("EVENT_NAME", "${{ github.event_name }}"),
        ("HEAD_SHA", "${{ github.sha }}"),
        ("PR_HEAD_SHA", "${{ github.event.pull_request.head.sha }}"),
        ("PR_NUMBER", "${{ github.event.pull_request.number }}"),
        ("REF_NAME", "${{ github.ref_name }}"),
        ("BASE_REF", "${{ github.base_ref }}"),
        ("HEAD_REF", "${{ github.head_ref }}"),
        ("REPOSITORY", "${{ github.repository }}"),
        ("RUN_ID", "${{ github.run_id }}"),
        ("SERVER_URL", "${{ github.server_url }}"),
        ("VERSION_PREFIX", "literal, default '0.0.0'"),
    };

    private static readonly string[] AcceptedEvents =
    {
        "push", "workflow_dispatch", "workflow_call", "schedule", "merge_group",
    };

    /// <summary>
    /// Derives the identity every later job uses, so the tag, the OCI labels, the manifest and the
    /// deployed digest cannot drift apart. The revision must exist in the checkout, and that fact is
    /// reported so a later job can refuse to publish an image labelled with a commit nobody can find.
    /// </summary>
    public static int Metadata(Arguments arguments)
    {
        arguments.Reject("output-file", "github-output", "print-env-contract", "root");
        if (arguments.Flag("print-env-contract"))
        {
            foreach (var entry in WorkflowEnvironment)
            {
                Console.Out.WriteLine($"{entry.Name}={entry.Source}");
            }

            return ExitCodes.Ok;
        }

        var record = Build(EnvironmentVariables(), DateTime.UtcNow);
        JsonText.WriteFile(arguments.Optional("output-file", "build-metadata.json"), record);

        // Defaults to $GITHUB_OUTPUT; inert when neither is set, which is what makes this runnable
        // on a workstation.
        GitHubOutputs.AppendTo(arguments.Maybe("github-output") ?? GitHubOutputs.OutputPath, OutputLines(record));

        // Console output is a summary only; the artifact is the durable record.
        Report.Line(new JsonObject
        {
            ["event"] = (string)record["event"]!,
            ["commit"] = (string)record["commit"]!,
            ["commit_in_clone"] = (bool)record["commit_in_clone"]!,
            ["branch"] = (string)record["branch"]!,
            ["version"] = (string)record["version"]!,
        });

        if (!(bool)record["commit_in_clone"]!)
        {
            Report.Error("warning: the resolved revision is not present in this checkout");
        }

        return ExitCodes.Ok;
    }

    /// <summary>Pure derivation. Everything a test needs to pin down, with no process and no clock.</summary>
    internal static SortedDictionary<string, object?> Build(IDictionary<string, string> environment, DateTime now)
    {
        string Read(string name) => environment.TryGetValue(name, out var value) ? value : string.Empty;

        var eventName = Read("EVENT_NAME");
        var commit = ResolveCommit(eventName, Read("HEAD_SHA"), Read("PR_HEAD_SHA"));
        if (!Patterns.Commit.IsMatch(commit))
        {
            // The value is never echoed, not even a prefix: what arrives here is whatever the
            // environment held, which is not necessarily safe to print into a public log. The
            // length is enough to tell a short variable from a mangled one.
            throw new RefusalException(
                $"the resolved revision is not 40 lowercase hex characters (received {commit.Length})");
        }

        var known = CommitIsInClone(commit);
        var branch = BranchLabel(eventName, Read("REF_NAME"), Read("PR_NUMBER"));
        var repository = Read("REPOSITORY");
        var serverUrl = (Read("SERVER_URL").Length > 0 ? Read("SERVER_URL") : "https://github.com")
            .TrimEnd('/');
        var runId = Read("RUN_ID");
        var prefix = Read("VERSION_PREFIX").Length > 0 ? Read("VERSION_PREFIX") : "0.0.0";
        if (!Patterns.VersionPrefix.IsMatch(prefix))
        {
            throw new RefusalException("VERSION_PREFIX must look like 0.0.0");
        }

        var timestamp = now.ToString("yyyy-MM-ddTHH:mm:ssZ", CultureInfo.InvariantCulture);
        var version = $"{prefix}-{Sanitize(branch)}.{commit.Substring(0, 8)}";
        var runUrl = repository.Length > 0 && runId.Length > 0
            ? $"{serverUrl}/{repository}/actions/runs/{runId}"
            : string.Empty;

        var labels = new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            [LabelPrefix + "title"] = "onboarding-api",
            [LabelPrefix + "revision"] = commit,
            [LabelPrefix + "version"] = version,
            [LabelPrefix + "created"] = timestamp,
            [LabelPrefix + "source"] = repository.Length > 0 ? $"{serverUrl}/{repository}" : serverUrl,
            [LabelPrefix + "revision.verified"] = known ? "true" : "false",
        };
        if (runUrl.Length > 0)
        {
            labels[LabelPrefix + "url"] = runUrl;
        }

        return new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["event"] = eventName,
            ["commit"] = commit,
            ["commit_short"] = commit.Substring(0, 8),
            ["commit_in_clone"] = known,
            ["branch"] = branch,
            ["branch_sanitized"] = Sanitize(branch),
            ["pull_request"] = NullIfEmpty(Read("PR_NUMBER")),
            ["base_ref"] = NullIfEmpty(Read("BASE_REF")),
            ["head_ref"] = NullIfEmpty(Read("HEAD_REF")),
            ["version"] = version,
            ["build_timestamp"] = timestamp,
            ["run_url"] = runUrl,
            ["is_pull_request"] = eventName == "pull_request",
            ["is_push"] = eventName == "push",
            ["labels"] = labels,
        };
    }

    /// <summary>The revision under review, not the synthetic merge commit GitHub checks out for a PR.</summary>
    internal static string ResolveCommit(string eventName, string headSha, string prHeadSha)
    {
        if (eventName == "pull_request")
        {
            if (prHeadSha.Length == 0)
            {
                throw new RefusalException("a pull_request run needs the PR head SHA from the event payload");
            }

            return prHeadSha;
        }

        if (Array.IndexOf(AcceptedEvents, eventName) < 0)
        {
            throw new RefusalException($"unhandled triggering event: {eventName}");
        }

        if (headSha.Length == 0)
        {
            throw new RefusalException($"a {eventName} run needs a head SHA");
        }

        return headSha;
    }

    /// <summary>Confirms the revision exists in this checkout before anything is labelled with it.</summary>
    internal static bool CommitIsInClone(string commit, string? root = null)
    {
        var probe = ProcessRunner.Run("git",
            new[] { "cat-file", "-e", commit + "^{commit}" },
            string.IsNullOrEmpty(root) ? null : root);
        return probe.Succeeded;
    }

    internal static string BranchLabel(string eventName, string refName, string prNumber) =>
        eventName == "pull_request" && prNumber.Length > 0
            ? $"pr-{prNumber}"
            : refName.Length > 0 ? refName : "unknown";

    /// <summary>A form safe to embed in a tag or label: lowercase alphanumerics, dash and underscore.</summary>
    internal static string Sanitize(string value)
    {
        var builder = new System.Text.StringBuilder(value.Length);
        foreach (var character in value)
        {
            builder.Append(char.IsLetterOrDigit(character) || character == '-' || character == '_'
                ? character
                : '-');
        }

        var cleaned = builder.ToString().Trim('-').ToLowerInvariant();
        return cleaned.Length > 0 ? cleaned : "unknown";
    }

    private static string? NullIfEmpty(string value) => value.Length > 0 ? value : null;

    /// <summary>
    /// The job outputs, in the fixed order the workflows read them. Multi-line values use a unique
    /// heredoc delimiter so a label value can never terminate its own block.
    /// </summary>
    internal static string OutputLines(SortedDictionary<string, object?> record)
    {
        var labels = (SortedDictionary<string, object?>)record["labels"]!;
        var scalars = new (string Name, string Value)[]
        {
            ("sha_full", (string)record["commit"]!),
            ("sha_short", (string)record["commit_short"]!),
            ("commit_verified", (bool)record["commit_in_clone"]! ? "true" : "false"),
            ("branch", (string)record["branch"]!),
            ("branch_sanitized", (string)record["branch_sanitized"]!),
            ("pr_number", record["pull_request"] as string ?? string.Empty),
            ("base_ref", record["base_ref"] as string ?? string.Empty),
            ("head_ref", record["head_ref"] as string ?? string.Empty),
            ("is_pr", (bool)record["is_pull_request"]! ? "true" : "false"),
            ("is_push", (bool)record["is_push"]! ? "true" : "false"),
            ("version_label", (string)record["version"]!),
            ("build_timestamp", (string)record["build_timestamp"]!),
            ("run_url", (string)record["run_url"]!),
        };

        var lines = new List<string>();
        foreach (var scalar in scalars)
        {
            if (scalar.Value.IndexOf('\n') >= 0)
            {
                throw new RefusalException($"output {scalar.Name} must be a single line");
            }

            lines.Add($"{scalar.Name}={scalar.Value}");
        }

        lines.Add("oci_labels<<BUILD_METADATA_EOF");
        foreach (var label in labels)
        {
            lines.Add($"{label.Key}={label.Value}");
        }

        lines.Add("BUILD_METADATA_EOF");
        return string.Join("\n", lines) + "\n";
    }

    // ── validate-syntax ──────────────────────────────────────────────────────────────────

    /// <summary>
    /// Structural validation of every YAML and JSON document the deployment depends on.
    ///
    /// The Python original also ran a tree-sitter parse over a scoped list of C# files. That half is
    /// gone on purpose: this command now runs inside a .NET build, and `dotnet build` is a strictly
    /// stronger check than a grammar parse, over the whole tree rather than a hand-maintained subset.
    ///
    /// YAML is read by <see cref="YamlReader"/>, which refuses constructs it does not implement
    /// rather than approximating them — a syntax gate that silently reinterprets a manifest is worse
    /// than no gate at all.
    ///
    /// The deployment definitions are compiled into the tool, so they are validated from
    /// <see cref="DeployDefinitions"/> directly instead of being globbed off disk. A directory glob
    /// guarded by an existence check reports success over zero files once that directory is absent,
    /// which is how a syntax gate goes quiet without anyone editing it.
    /// </summary>
    public static int ValidateSyntax(Arguments arguments)
    {
        arguments.Reject("root");
        var root = Path.GetFullPath(arguments.Optional("root", "."));
        if (!Directory.Exists(root))
        {
            throw new RefusalException($"the repository root does not exist: {root}");
        }

        var yaml = new List<string>();
        yaml.AddRange(Directory.Exists(Path.Combine(root, ".github/workflows"))
            ? Directory.EnumerateFiles(Path.Combine(root, ".github/workflows"), "*.yml", SearchOption.TopDirectoryOnly)
            : Array.Empty<string>());
        yaml.AddRange(Directory.Exists(Path.Combine(root, "scripts"))
            ? Directory.EnumerateFiles(Path.Combine(root, "scripts"), "*.yml", SearchOption.TopDirectoryOnly)
            : Array.Empty<string>());

        foreach (var path in yaml.Distinct().OrderBy(p => p, StringComparer.Ordinal))
        {
            YamlReader.ParseFile(path);
        }

        // The Compose files ship inside this assembly and are written to a kit verbatim, so a syntax
        // error in one would only surface on the host, mid-release. Catch it here instead.
        var embeddedYaml = 0;
        foreach (var (_, relative, contents) in DeployDefinitions.All)
        {
            if (!relative.EndsWith(".yml", StringComparison.Ordinal))
            {
                continue;
            }

            try
            {
                _ = YamlReader.Parse(contents);
            }
            catch (YamlException failure)
            {
                throw new RefusalException($"invalid YAML in the embedded {relative}: {failure.Message}");
            }

            embeddedYaml++;
        }

        var json = new List<string>();
        var sdk = Path.Combine(root, "global.json");
        if (File.Exists(sdk))
        {
            json.Add(sdk);
        }

        foreach (var path in json.OrderBy(p => p, StringComparer.Ordinal))
        {
            try
            {
                _ = JsonText.ParseFile(path);
            }
            catch (System.Text.Json.JsonException)
            {
                throw new RefusalException($"invalid JSON: {Relative(root, path)}");
            }
        }

        // The ECS task template is registered with ECS verbatim, so it is parsed here rather than
        // first discovered by render-task during a production release.
        try
        {
            _ = JsonText.Parse(DeployDefinitions.TaskTemplate);
        }
        catch (System.Text.Json.JsonException failure)
        {
            throw new RefusalException($"invalid JSON in the embedded task template: {failure.Message}");
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["csharp"] = "compiled by dotnet build",
            ["embeddedDefinitions"] = DeployDefinitions.All.Length,
            ["jsonFiles"] = json.Count + 1,
            ["result"] = "verified",
            ["yamlFiles"] = yaml.Distinct().Count() + embeddedYaml,
        });
        return ExitCodes.Ok;
    }

    private static string Relative(string root, string path) =>
        Path.GetRelativePath(root, path).Replace('\\', '/');

    // ── coverage-gate ────────────────────────────────────────────────────────────────────

    /// <summary>
    /// The operational modules that must appear in a coverage report. Their presence is what makes
    /// the 95% rate meaningful: an empty or mis-scoped report can otherwise pass a threshold.
    /// </summary>
    /// <remarks>
    /// Every name here has to be one a cobertura report can contain. Test.csproj excludes
    /// CompilerGeneratedAttribute, so the body of an async method is attributed to its generated state
    /// machine and dropped, and a class whose only member is async and whose constructor is a primary
    /// one contributes no sequence points at all: coverlet then emits no class element for it.
    /// RedisHealthCheck is exactly that shape, and requiring it made the gate refuse every report that
    /// could ever be produced. SelfLivenessHealthCheck stands in for it: same Include entry, same
    /// assembly, and its CheckHealthAsync returns Task.FromResult, so its body is measurable. The
    /// cache probe is still tested, in Test/Unit/API/HealthChecks/RedisHealthCheckTests.cs; it is only
    /// unmeasurable under this project's own exclusion policy.
    /// </remarks>
    internal static readonly string[] RequiredCoverageClasses =
    {
        "HealthCheckJsonResponseWriter",
        "SelfLivenessHealthCheck",
        "VaultHealthCheck",
        "UptimeHealthCheck",
        "AppMetrics",
        "OperationalConfiguration",
        "VaultSettings",
        "SafeJsonFormatter",
        "OpenTelemetryExtensions",
        "HealthCheckExtensions",
        "RequestLoggingExtensions",
    };

    internal const double CoverageThreshold = 0.95;

    /// <summary>Rejects a missing, empty or wrongly scoped report as well as rates under 95%.</summary>
    public static int CoverageGate(Arguments arguments)
    {
        if (arguments.Positional.Count != 1)
        {
            throw new RefusalException("exactly one cobertura report path is required");
        }

        var path = Guard.FileExists(arguments.Positional[0], "the coverage report");
        var rates = Verify(path);
        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["branchCoverage"] = rates.Branch,
            ["lineCoverage"] = rates.Line,
            ["result"] = "verified",
        });
        Console.Out.WriteLine("Operational line and branch coverage >=95%; nonempty scope verified");
        return ExitCodes.Ok;
    }

    /// <summary>The process environment as an ordinal-keyed map. Missing names read as empty.</summary>
    private static Dictionary<string, string> EnvironmentVariables()
    {
        var values = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (System.Collections.DictionaryEntry entry in Environment.GetEnvironmentVariables())
        {
            if (entry.Key is string key && entry.Value is string value)
            {
                values[key] = value;
            }
        }

        return values;
    }

    /// <summary>
    /// The gate itself, callable from tests without touching the console. Returns the two rates so
    /// the caller can report them; nothing is held between calls.
    /// </summary>
    internal static (double Line, double Branch) Verify(string path)
    {
        XDocument document;
        try
        {
            document = XDocument.Load(path);
        }
        catch (System.Xml.XmlException)
        {
            throw new RefusalException("the coverage report is not valid XML");
        }

        var root = document.Root ?? throw new RefusalException("the coverage report has no root element");
        var names = root.Descendants("class")
            .Select(element => element.Attribute("name")?.Value ?? string.Empty)
            .ToHashSet(StringComparer.Ordinal);
        if (names.Count == 0)
        {
            throw new RefusalException(
                "Coverage omits an operational module: the report names no classes at all; " +
                "check active assembly/filter names");
        }

        // Saying which modules are absent is the whole value of this check. Eleven are required, so a
        // bare refusal sends the reader off to compare the filter against the assembly by hand, and in
        // a pipeline the only thing anyone sees is this message.
        var missing = RequiredCoverageClasses
            .Where(suffix => !names.Any(name => name.EndsWith(suffix, StringComparison.Ordinal)))
            .ToArray();
        if (missing.Length > 0)
        {
            throw new RefusalException(
                $"Coverage omits an operational module: {string.Join(", ", missing)}; " +
                $"the report names {names.Count} class(es); check active assembly/filter names");
        }

        return (Rate(root, "lines", "line"), Rate(root, "branches", "branch"));
    }

    private static double Rate(XElement root, string plural, string label)
    {
        var total = Attribute(root, plural + "-valid");
        var covered = Attribute(root, plural + "-covered");
        if (total <= 0 || covered / total < CoverageThreshold)
        {
            throw new RefusalException($"{label} coverage below 95% or empty");
        }

        return Math.Round(covered / total, 6);
    }

    private static double Attribute(XElement root, string name)
    {
        var raw = root.Attribute(name)?.Value;
        if (raw is null || !double.TryParse(raw, NumberStyles.Float, CultureInfo.InvariantCulture, out var value))
        {
            throw new RefusalException($"the coverage report has no {name} attribute");
        }

        return value;
    }

    // ── dependency-gate ──────────────────────────────────────────────────────────────────

    /// <summary>
    /// Fails on any vulnerable NuGet package, transitive included. The audit itself is `dotnet list
    /// package`, so this command adds only the refusal rules: an empty project list is a failure, not
    /// a pass, because a silently mis-scoped audit would otherwise look clean.
    /// </summary>
    public static int DependencyGate(Arguments arguments)
    {
        arguments.Reject("root", "report");
        var root = arguments.Optional("root", ".");
        var report = arguments.Maybe("report");

        JsonNode? parsed;
        if (report is not null)
        {
            parsed = JsonText.ParseFile(Guard.FileExists(report, "the audit report"));
        }
        else
        {
            var audit = ProcessRunner.Require("dotnet",
                new[] { "list", "NomaOS.Onboarding.slnx", "package", "--vulnerable", "--include-transitive", "--format", "json" },
                "dotnet list package", root);
            try
            {
                parsed = JsonText.Parse(audit.StandardOutput);
            }
            catch (System.Text.Json.JsonException)
            {
                throw new RefusalException("the dependency audit did not return JSON");
            }
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["projects"] = Audit(parsed),
            ["result"] = "verified",
        });
        Console.Out.WriteLine("Dependency vulnerability gate passed");
        return ExitCodes.Ok;
    }

    /// <summary>
    /// The audit rules, callable from tests with a captured report. Returns the number of projects
    /// examined, which is what makes an empty audit distinguishable from a clean one.
    /// </summary>
    internal static int Audit(JsonNode? node)
    {
        var report = node as JsonObject ?? throw new RefusalException("Dependency audit reported problems");
        if (report["problems"] is JsonArray problems && problems.Count > 0)
        {
            throw new RefusalException("Dependency audit reported problems");
        }

        if (report["problems"] is JsonValue)
        {
            throw new RefusalException("Dependency audit reported problems");
        }

        var projects = report["projects"] as JsonArray ?? new JsonArray();
        if (projects.Count == 0)
        {
            throw new RefusalException("Missing dependency audit results");
        }

        var vulnerable = new List<string>();

        foreach (var entry in projects)
        {
            if (entry?["frameworks"] is not JsonArray frameworks)
            {
                continue;
            }

            // A pin in one project does not reach another project's own dependency graph, so the
            // refusal has to say which graph it is talking about or the fix lands in the wrong file.
            var path = (entry as JsonObject)?["path"]?.GetValue<string>() ?? "unknown project";

            foreach (var framework in frameworks)
            {
                foreach (var key in new[] { "topLevelPackages", "transitivePackages" })
                {
                    if (framework?[key] is not JsonArray packages)
                    {
                        continue;
                    }

                    foreach (var package in packages)
                    {
                        if (package?["vulnerabilities"] is JsonArray vulnerabilities && vulnerabilities.Count > 0)
                        {
                            var packageId = package?["id"]?.GetValue<string>();
                            var resolvedVersion = package?["resolvedVersion"]?.GetValue<string>();

                            // Existing narrow exception: ImageSharp 3.1.11 is retained because the
                            // patched 3.2+ line has a commercial licensing requirement. This does
                            // not exempt another package or another ImageSharp version.
                            if (string.Equals(packageId, "SixLabors.ImageSharp", StringComparison.OrdinalIgnoreCase)
                                && string.Equals(resolvedVersion, "3.1.11", StringComparison.Ordinal))
                            {
                                continue;
                            }

                            vulnerable.Add(path + ": " + DescribeVulnerability(package, vulnerabilities));
                        }
                    }
                }
            }
        }

        if (vulnerable.Count > 0)
        {
            // Every flagged package is named, not just the first: a refusal that does not say what it
            // found cannot be acted on, and an operator should not have to run the audit again to see
            // the second problem. Package identities, resolved versions, severities and the project
            // that resolved them are all public NuGet and advisory data. What stays unreported is the
            // rest of the audit, which lists the whole resolved inventory.
            throw new RefusalException("Vulnerable dependency detected: " + string.Join(", ",
                vulnerable.Distinct().OrderBy(name => name, StringComparer.Ordinal)));
        }

        return projects.Count;
    }

    /// <summary>
    /// One flagged package as <c>id version (severity)</c>. Every field falls back to a placeholder
    /// instead of throwing, because the point of the message is to name what the audit found even
    /// when the report omits a detail.
    /// </summary>
    private static string DescribeVulnerability(JsonNode? package, JsonArray vulnerabilities)
    {
        var id = package?["id"]?.GetValue<string>() ?? "unknown";
        var version = package?["resolvedVersion"]?.GetValue<string>()
            ?? package?["requestedVersion"]?.GetValue<string>()
            ?? "unknown";

        var severities = new List<string>();
        foreach (var vulnerability in vulnerabilities)
        {
            if ((vulnerability as JsonObject)?["severity"]?.GetValue<string>() is string severity)
            {
                severities.Add(severity);
            }
        }

        return severities.Count == 0
            ? id + " " + version
            : id + " " + version + " (" + string.Join("/", severities.Distinct().OrderBy(s => s, StringComparer.Ordinal)) + ")";
    }
}
