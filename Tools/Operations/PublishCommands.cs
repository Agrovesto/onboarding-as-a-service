using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace NomaOS.Operations;

/// <summary>
/// The image and task-definition gates: rendering the ECS task, auditing it, proving a built image
/// carries its revision, and writing the manifest of what was actually published.
///
/// Every one of these accepts a captured `docker image inspect` payload instead of running docker, so
/// the logic is testable without a container runtime. The live path and the captured path share one
/// implementation; only the source of the JSON differs.
/// </summary>
internal static class PublishCommands
{
    private const string ImagePlaceholder = "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST";

    /// <summary>Tokens whose value must look like an ARN. Identifiers, not secrets.</summary>
    private static readonly string[] ArnTokens =
    {
        "REPLACE_EXECUTION_ROLE_ARN",
        "REPLACE_TASK_ROLE_ARN",
        "REPLACE_ROLE_ID_SECRET_ARN",
        "REPLACE_SECRET_ID_SECRET_ARN",
        "REPLACE_COLLECTOR_AUTH_SECRET_ARN",
    };

    /// <summary>Injected verbatim rather than through --set, so the digest cannot be typo'd or omitted.</summary>
    private static readonly string[] ReservedTokens = { "REPLACE_ECR_REPOSITORY", "REPLACE_APPROVED_DIGEST" };

    private static readonly System.Text.RegularExpressions.Regex Token =
        new("REPLACE_[A-Z0-9_]+", System.Text.RegularExpressions.RegexOptions.CultureInvariant);

    // ── render-task ──────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Renders the embedded ECS task template into a registerable task definition.
    ///
    /// <c>--template</c> still overrides it from a file, for reproducing a historical revision or
    /// trialling a change, but the default is compiled in so a release cannot pick up an unreviewed
    /// edit to a tree file.
    ///
    /// Every REPLACE_* token must be supplied explicitly and no unknown token may be supplied: the
    /// output is registered with ECS verbatim, so a silently unresolved placeholder or an ignored
    /// typo would both ship broken configuration. The image arrives separately as an immutable digest
    /// reference, because a rollback has to reproduce the exact artifact that was approved.
    /// Values are never echoed — on failure only token names are printed.
    /// </summary>
    public static int RenderTask(Arguments arguments)
    {
        arguments.Reject("template", "image", "set", "output", "print-tokens");
        var overrideTemplate = arguments.Maybe("template");
        var text = overrideTemplate is null
            ? DeployDefinitions.TaskTemplate
            : File.ReadAllText(Guard.FileExists(overrideTemplate, "the task template"));

        if (arguments.Flag("print-tokens"))
        {
            // Discovery mode: stdout stays a clean token list a caller can iterate. The image
            // placeholder is reserved and settable only through --image, so it is reported separately.
            foreach (var token in FindTokens(text).Except(ReservedTokens).OrderBy(t => t, StringComparer.Ordinal))
            {
                Console.Out.WriteLine(token);
            }

            Report.Error($"reserved (set with --image): {ImagePlaceholder}");
            return ExitCodes.Ok;
        }

        var output = arguments.Maybe("output");
        if (output is null || output.Length == 0)
        {
            throw new RefusalException("--output is required to render a task definition");
        }

        var image = arguments.Maybe("image");
        if (image is null || image.Length == 0)
        {
            throw new RefusalException("--image is required to render a task definition");
        }

        var rendered = Render(text, ParseSets(arguments.Repeated("set")), image);
        var directory = Path.GetDirectoryName(Path.GetFullPath(output));
        if (!string.IsNullOrEmpty(directory))
        {
            Directory.CreateDirectory(directory);
        }

        File.WriteAllText(output, rendered, new UTF8Encoding(false));
        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["image"] = image,
            ["output"] = output,
            ["result"] = "rendered",
            ["tokens"] = FindTokens(text).Except(ReservedTokens).Count(),
        });
        return ExitCodes.Ok;
    }

    /// <summary>
    /// Validates <c>--set TOKEN=VALUE</c> pairs before anything is substituted. Returns the pairs
    /// rather than a joined string so a caller cannot re-split a value that contains an equals sign.
    /// </summary>
    internal static IReadOnlyList<KeyValuePair<string, string>> ParseSets(IEnumerable<string> pairs)
    {
        var values = new List<KeyValuePair<string, string>>();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var pair in pairs)
        {
            var equals = pair.IndexOf('=');
            if (equals < 0)
            {
                throw new RefusalException("--set requires TOKEN=VALUE");
            }

            var name = pair.Substring(0, equals);
            var value = pair.Substring(equals + 1);
            if (!seen.Add(name))
            {
                throw new RefusalException($"duplicate --set for {name}");
            }

            if (value.Trim().Length == 0)
            {
                throw new RefusalException($"{name} must not be empty");
            }

            values.Add(new KeyValuePair<string, string>(name, value));
        }

        return values;
    }

    internal static HashSet<string> FindTokens(string text) =>
        Token.Matches(text).Select(match => match.Value).ToHashSet(StringComparer.Ordinal);

    /// <summary>The render itself, callable from tests without touching the file system.</summary>
    internal static string Render(string templateText, IReadOnlyList<KeyValuePair<string, string>> pairs, string image)
    {
        if (!Patterns.DigestReference.IsMatch(image))
        {
            throw new RefusalException("image must be an immutable digest reference repository@sha256:<64 hex>");
        }

        var values = new Dictionary<string, string>(StringComparer.Ordinal);
        foreach (var pair in pairs)
        {
            values[pair.Key] = pair.Value;
        }

        var tokens = FindTokens(templateText);
        if (!templateText.Contains(ImagePlaceholder, StringComparison.Ordinal))
        {
            throw new RefusalException("template does not contain the expected image placeholder");
        }

        var reservedSupplied = values.Keys.Intersect(ReservedTokens, StringComparer.Ordinal)
            .OrderBy(name => name, StringComparer.Ordinal).ToList();
        if (reservedSupplied.Count > 0)
        {
            throw new RefusalException("the image placeholder is set with --image, not --set: "
                                       + string.Join(", ", reservedSupplied));
        }

        var required = tokens.Except(ReservedTokens, StringComparer.Ordinal).ToHashSet(StringComparer.Ordinal);
        var missing = required.Except(values.Keys, StringComparer.Ordinal)
            .OrderBy(name => name, StringComparer.Ordinal).ToList();
        if (missing.Count > 0)
        {
            throw new RefusalException("unresolved template tokens: " + string.Join(", ", missing));
        }

        var unknown = values.Keys.Except(required, StringComparer.Ordinal)
            .OrderBy(name => name, StringComparer.Ordinal).ToList();
        if (unknown.Count > 0)
        {
            throw new RefusalException("tokens not present in the template: " + string.Join(", ", unknown));
        }

        foreach (var token in values.Keys.Intersect(ArnTokens, StringComparer.Ordinal)
                     .OrderBy(name => name, StringComparer.Ordinal))
        {
            if (!Patterns.Arn.IsMatch(values[token]))
            {
                throw new RefusalException($"{token} must be a well-formed ARN");
            }
        }

        var rendered = templateText.Replace(ImagePlaceholder, image, StringComparison.Ordinal);
        foreach (var token in required.OrderBy(name => name, StringComparer.Ordinal))
        {
            rendered = rendered.Replace(token, values[token], StringComparison.Ordinal);
        }

        var leftover = FindTokens(rendered).OrderBy(name => name, StringComparer.Ordinal).ToList();
        if (leftover.Count > 0)
        {
            throw new RefusalException("tokens survived substitution: " + string.Join(", ", leftover));
        }

        JsonNode? document;
        try
        {
            document = JsonText.Parse(rendered);
        }
        catch (JsonException)
        {
            throw new RefusalException("rendered output is not valid JSON");
        }

        var containers = (document as JsonObject)?["containerDefinitions"] as JsonArray;
        if (containers is null || containers.Count == 0)
        {
            throw new RefusalException("rendered task has no containerDefinitions");
        }

        foreach (var entry in containers)
        {
            var container = entry as JsonObject;
            var containerImage = container?["image"]?.GetValue<string>() ?? string.Empty;
            if (!Patterns.DigestReference.IsMatch(containerImage))
            {
                throw new RefusalException("a container image is not a digest reference");
            }
        }

        return JsonSerializer.Serialize(document, new JsonSerializerOptions { WriteIndented = true }) + "\n";
    }

    // ── task-audit ───────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Proves a rendered task definition is complete and digest-pinned before it is registered.
    /// Replaces the inline audit that used to sit in scripts/ecs-release.sh.
    /// </summary>
    public static int TaskAudit(Arguments arguments)
    {
        arguments.Reject("image");
        if (arguments.Positional.Count != 1)
        {
            throw new RefusalException("exactly one rendered task file is required");
        }

        var path = Guard.FileExists(arguments.Positional[0], "the rendered task file");
        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["containers"] = AuditTask(File.ReadAllText(path), arguments.Maybe("image")),
            ["result"] = "verified",
        });
        return ExitCodes.Ok;
    }

    /// <summary>
    /// The audit rules, callable from tests with a captured document. Returns the container names it
    /// accepted, so the caller can report them without anything being held between calls.
    /// </summary>
    internal static IReadOnlyList<string> AuditTask(string raw, string? expectedImage = null)
    {
        if (raw.Contains("REPLACE_", StringComparison.Ordinal))
        {
            throw new RefusalException("Task still contains unresolved configuration");
        }

        var task = JsonText.Parse(raw) as JsonObject
                   ?? throw new RefusalException("the rendered task is not a JSON object");
        var containers = task["containerDefinitions"] as JsonArray;
        if (containers is null || containers.Count == 0)
        {
            throw new RefusalException("the rendered task has no containerDefinitions");
        }

        var names = new List<string>();
        foreach (var entry in containers)
        {
            var container = entry as JsonObject
                            ?? throw new RefusalException("a container definition is not a JSON object");
            var name = container["name"]?.GetValue<string>() ?? string.Empty;
            names.Add(name);
            var image = container["image"]?.GetValue<string>() ?? string.Empty;
            if (!image.Contains("@sha256:", StringComparison.Ordinal)
                || !Patterns.Sha256.IsMatch(image.Substring(image.IndexOf("@sha256:", StringComparison.Ordinal) + 8)))
            {
                throw new RefusalException("Digest required");
            }

            if (expectedImage is not null && image != expectedImage)
            {
                throw new RefusalException("a container is not pinned to the digest");
            }
        }

        return names;
    }

    /// <summary>
    /// The sanitized confirmation prod.yml keeps instead of the rendered task: the rendered file holds
    /// infrastructure identifiers and secret ARNs and is never uploaded as an artifact.
    /// </summary>
    public static int TaskSummary(Arguments arguments)
    {
        arguments.Reject("task", "image", "commit");
        var path = Guard.FileExists(arguments.Required("task"), "the rendered task file");
        var image = Guard.Matching(Patterns.DigestReference, arguments.Required("image"), "the image");
        var commit = Guard.Matching(Patterns.Commit, arguments.Required("commit"), "the commit");
        var task = JsonText.ParseFile(path) as JsonObject
                   ?? throw new RefusalException("the rendered task is not a JSON object");
        AuditTask(File.ReadAllText(path), image);

        var containers = (task["containerDefinitions"] as JsonArray)!;
        var secrets = new SortedSet<string>(StringComparer.Ordinal);
        var names = new List<string>();
        foreach (var entry in containers)
        {
            var container = entry as JsonObject;
            names.Add(container?["name"]?.GetValue<string>() ?? string.Empty);
            if (container?["secrets"] is JsonArray list)
            {
                foreach (var secret in list)
                {
                    var name = (secret as JsonObject)?["name"]?.GetValue<string>();
                    if (!string.IsNullOrEmpty(name))
                    {
                        secrets.Add(name);
                    }
                }
            }
        }

        Report.Block(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["commit"] = commit,
            ["containers"] = names,
            ["cpu"] = Text(task, "cpu"),
            ["family"] = Text(task, "family"),
            ["image"] = image,
            ["memory"] = Text(task, "memory"),
            ["runtimePlatform"] = task["runtimePlatform"] is JsonObject platform
                ? new SortedDictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["cpuArchitecture"] = Text(platform, "cpuArchitecture"),
                    ["operatingSystemFamily"] = Text(platform, "operatingSystemFamily"),
                }
                : null,
            ["secretNames"] = secrets.ToList(),
        });
        return ExitCodes.Ok;
    }

    private static string? Text(JsonObject node, string key) => node[key]?.GetValue<string>();

    // ── verify-image ─────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Proves a built image carries the revision it was built from, before it is pushed. The host
    /// release refuses an image whose revision label does not match the commit being released, so a
    /// mismatch must fail here rather than at deploy time.
    /// </summary>
    public static int VerifyImage(Arguments arguments)
    {
        arguments.Reject("image", "commit", "architecture", "inspect-json");
        var image = arguments.Required("image");
        var commit = Guard.Matching(Patterns.Commit, arguments.Required("commit"), "the commit");
        var architecture = arguments.Required("architecture");
        var problems = Inspect(image, arguments.Maybe("inspect-json"), out var info);

        var labels = info?["Config"]?["Labels"] as JsonObject ?? new JsonObject();
        if (Label(labels, "org.opencontainers.image.revision") != commit)
        {
            problems.Add("org.opencontainers.image.revision does not match the built commit");
        }

        if (Label(labels, "org.opencontainers.image.revision.verified") != "true")
        {
            problems.Add("the revision was not present in the checkout");
        }

        if (info?["Architecture"]?.GetValue<string>() != architecture)
        {
            problems.Add("the image architecture does not match the requested platform");
        }

        if (problems.Count > 0)
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["problems"] = problems,
                ["result"] = "failed",
            });
            return ExitCodes.Failed;
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["architecture"] = architecture,
            ["result"] = "passed",
            ["revision"] = commit,
        });
        return ExitCodes.Ok;
    }

    private static string? Label(JsonObject labels, string key) => labels[key]?.GetValue<string>();

    /// <summary>
    /// Reads a `docker image inspect` payload: from a captured file when given one, otherwise by
    /// running docker. Returns the first entry, or null plus a problem when it cannot be read.
    /// </summary>
    private static List<string> Inspect(string image, string? captured, out JsonObject? info)
    {
        info = null;
        var problems = new List<string>();
        string raw;
        if (captured is not null)
        {
            raw = File.ReadAllText(Guard.FileExists(captured, "the captured inspection"));
        }
        else
        {
            var result = ProcessRunner.Run("docker", new[] { "image", "inspect", image });
            if (!result.Succeeded)
            {
                problems.Add(result.SanitizedFailure("docker image inspect"));
                return problems;
            }

            raw = result.StandardOutput;
        }

        try
        {
            if (JsonText.Parse(raw) is JsonArray entries && entries.Count > 0)
            {
                info = entries[0] as JsonObject;
            }
        }
        catch (JsonException)
        {
            problems.Add("the image inspection is not valid JSON");
            return problems;
        }

        if (info is null)
        {
            problems.Add("the image inspection returned no entry");
        }

        return problems;
    }

    // ── publish-manifest ─────────────────────────────────────────────────────────────────

    /// <summary>
    /// Asserts the identity of an image that was just pushed, and writes the durable record of what
    /// was published. Exactly one digest for this repository is accepted: a build that produced a
    /// manifest list, or an attestation alongside the image, would leave the released digest
    /// ambiguous, and the staging and production pipelines both pin one digest.
    /// </summary>
    public static int PublishManifest(Arguments arguments)
    {
        arguments.Reject("repository", "commit", "platform", "version", "build-timestamp", "run-url",
            "environment", "output", "inspect-json", "write-outputs", "summary", "record-key");
        var repository = arguments.Required("repository");
        var commit = Guard.Matching(Patterns.Commit, arguments.Required("commit"), "the commit");
        var environment = arguments.Required("environment");
        var output = arguments.Optional("output", "release.json");

        var problems = Inspect($"{repository}:{commit}", arguments.Maybe("inspect-json"), out var info);
        if (problems.Count > 0)
        {
            throw new RefusalException(problems[0]);
        }

        var published = new List<string>();
        if (info?["RepoDigests"] is JsonArray digests)
        {
            foreach (var entry in digests)
            {
                var digest = entry?.GetValue<string>() ?? string.Empty;
                if (digest.StartsWith(repository + "@", StringComparison.Ordinal))
                {
                    published.Add(digest.Substring(repository.Length + 1));
                }
            }
        }

        if (published.Count != 1)
        {
            throw new RefusalException($"expected exactly one published digest, found {published.Count}");
        }

        var labels = info?["Config"]?["Labels"] as JsonObject ?? new JsonObject();
        if (Label(labels, "org.opencontainers.image.revision") != commit)
        {
            throw new RefusalException("the pushed image does not carry the revision it was built from");
        }

        var digestReference = published[0];
        var image = $"{repository}@{digestReference}";
        var record = new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["build_timestamp"] = arguments.Optional("build-timestamp", string.Empty),
            ["commit"] = commit,
            ["digest"] = digestReference,
            ["environment"] = environment,
            ["image"] = image,
            ["platform"] = arguments.Optional("platform", string.Empty),
            ["tag"] = $"{repository}:{commit}",
            ["validation_run"] = arguments.Optional("run-url", string.Empty),
            ["version"] = arguments.Optional("version", string.Empty),
        };

        // Publishing a candidate is not acceptance. staging.yml deploys it and records acceptance
        // there, after the host release has been externally verified.
        var key = arguments.Optional("record-key", environment == "dev" ? "staging_accepted" : "deployed");
        record[key] = false;
        JsonText.WriteFile(output, record);

        if (arguments.Flag("write-outputs"))
        {
            GitHubOutputs.Write("image", image);
            GitHubOutputs.Write("digest", digestReference);
            GitHubOutputs.Write("commit", commit);
        }

        if (arguments.Flag("summary"))
        {
            GitHubOutputs.Summary($"## Published to ECR\n\n"
                                  + $"- image: `{image}`\n"
                                  + $"- commit: `{commit}`\n"
                                  + $"- platform: `{record["platform"]}`\n\n"
                                  + "Deploy it with the **Staging release** workflow (EC2 blue/green).\n");
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["commit"] = commit,
            ["published"] = image,
        });
        return ExitCodes.Ok;
    }

    // ── coverage-summary ─────────────────────────────────────────────────────────────────

    /// <summary>
    /// Markdown rows for the coverage table in the step summary. Rates are read from the same report
    /// the gate enforces, so the summary cannot disagree with the gate.
    /// </summary>
    public static int CoverageSummary(Arguments arguments)
    {
        arguments.Reject("threshold");
        if (arguments.Positional.Count != 1)
        {
            throw new RefusalException("exactly one cobertura report path is required");
        }

        var path = Guard.FileExists(arguments.Positional[0], "the coverage report");
        var threshold = arguments.Optional("threshold", "95");
        var root = System.Xml.Linq.XDocument.Load(path).Root
                   ?? throw new RefusalException("the coverage report has no root element");
        foreach (var entry in new[] { ("line", "line-rate"), ("branch", "branch-rate") })
        {
            var raw = root.Attribute(entry.Item2)?.Value ?? "0";
            if (!double.TryParse(raw, System.Globalization.NumberStyles.Float,
                    System.Globalization.CultureInfo.InvariantCulture, out var rate))
            {
                rate = 0;
            }

            Console.Out.WriteLine(string.Create(System.Globalization.CultureInfo.InvariantCulture,
                $"| {entry.Item1} | {rate * 100:F2}% | {threshold}% |"));
        }

        return ExitCodes.Ok;
    }
}
