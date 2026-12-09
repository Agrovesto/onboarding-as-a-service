using System.Globalization;
using System.Text;
using System.Text.Json;
using System.Text.Json.Nodes;

namespace NomaOS.Operations;

/// <summary>
/// The deployment-facing commands: the staging release plan, the SSM transport that runs it on an EC2
/// host, the host's initial route, the external verification verdicts, the container smoke assertions
/// and the durable release records.
/// </summary>
internal static class DeployCommands
{
    private static readonly string[] Actions = { "deploy", "rollback", "recover", "status" };

    private const string KitRoot = "/var/lib/onboarding/kit";
    private const int MaximumStdout = 8000;

    // ── plan-release ─────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Validates a requested staging release before anything touches AWS, and emits the values the
    /// later jobs consume.
    ///
    /// The commit emitted here is a lookup key for a pushed revision, not the released identity: the
    /// commit that is actually released is derived from the registry digest in the release job,
    /// because the host transaction asserts the image's revision label equals the commit.
    /// </summary>
    public static int PlanRelease(Arguments arguments)
    {
        arguments.Reject("event", "action", "requested-image", "requested-instance", "instance-id",
            "vhost", "kit-bucket", "platform", "blue-port", "green-port", "edge-port", "head-sha", "root");
        var eventName = arguments.Optional("event", string.Empty);
        var action = arguments.Optional("action", "deploy");
        if (Array.IndexOf(Actions, action) < 0)
        {
            throw new RefusalException("unknown release action");
        }

        var image = arguments.Optional("requested-image", string.Empty).Trim();
        if (image.Length > 0 && !Patterns.RepositoryDigest.IsMatch(image))
        {
            throw new RefusalException("image must be repository@sha256:<64 lowercase hex characters>");
        }

        if (action == "deploy" && eventName == "workflow_dispatch" && image.Length == 0)
        {
            throw new RefusalException("a dispatch deploy needs the image digest published by the dev pipeline");
        }

        var commit = arguments.Maybe("head-sha");
        if (string.IsNullOrEmpty(commit))
        {
            var revision = ProcessRunner.Require("git", new[] { "rev-parse", "HEAD" }, "git rev-parse",
                arguments.Maybe("root"));
            commit = revision.StandardOutput.Trim();
        }

        if (!Patterns.Commit.IsMatch(commit))
        {
            throw new RefusalException("the checked-out revision is not a 40-character commit");
        }

        var requested = arguments.Optional("requested-instance", string.Empty).Trim();
        var configured = arguments.Optional("instance-id", string.Empty).Trim();
        var instance = requested.Length > 0 ? requested : configured;
        Guard.Matching(Patterns.InstanceId, instance, "STAGING_INSTANCE_ID");
        var vhost = Guard.Matching(Patterns.Hostname, arguments.Optional("vhost", string.Empty).Trim(), "STAGING_VHOST");
        var bucket = Guard.Matching(Patterns.Bucket, arguments.Optional("kit-bucket", string.Empty).Trim(),
            "STAGING_KIT_BUCKET");
        var platform = Guard.Platform(arguments.Optional("platform", "linux/amd64").Trim(), "STAGING_PLATFORM");

        var blue = Guard.Port(arguments.Required("blue-port"), "blue");
        var green = Guard.Port(arguments.Required("green-port"), "green");
        var edge = Guard.Port(arguments.Optional("edge-port", "18080"), "edge");
        Guard.Distinct("the blue, green and edge ports", blue, green, edge);

        GitHubOutputs.Write("action", action);
        GitHubOutputs.Write("commit", commit);
        GitHubOutputs.Write("image_input", image);
        GitHubOutputs.Write("platform", platform);
        GitHubOutputs.Write("instance_id", instance);
        GitHubOutputs.Write("vhost", vhost);
        GitHubOutputs.Write("edge_port", edge.ToString(CultureInfo.InvariantCulture));
        GitHubOutputs.Write("kit_bucket", bucket);

        Report.Line(new JsonObject
        {
            ["action"] = action,
            ["commit"] = commit,
            ["instance"] = instance,
            ["platform"] = platform,
            ["image_supplied"] = image.Length > 0,
            ["ports"] = new JsonObject
            {
                ["blue"] = blue,
                ["green"] = green,
                ["edge"] = edge,
            },
        });
        return ExitCodes.Ok;
    }

    // ── ssm-deploy ───────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Runs the staging release transaction on an EC2 host through AWS SSM Run Command.
    ///
    /// The host-side transaction is a local tool: it shells out to docker compose, probes 127.0.0.1
    /// and keeps its journal in /var/lib/onboarding/staging, so it cannot be driven from a CI runner
    /// directly. This is the runner-side half. It ships a checksummed release kit, invokes the host
    /// binary under SSM, polls to a bounded deadline, propagates the exit status and prints a
    /// sanitized summary.
    ///
    /// Trust model: the kit is uploaded to S3 by the calling workflow and its SHA-256 is verified on
    /// the host before extraction, so the code performing the deployment is the code that was
    /// reviewed. The kit lands in /var/lib/onboarding/kit, deliberately separate from the protected
    /// state directory. Exactly one instance id is accepted — an inventory of one is the approved
    /// target count, and a wildcard or a list is refused rather than fanned out. No SSH key, no
    /// inbound port and no long-lived AWS credential are involved.
    ///
    /// Output discipline: the host sanitizes its own stdout, so stdout is echoed (bounded). stderr is
    /// NOT echoed — docker and the AWS CLI interpolate configuration into it — only its length is
    /// reported. Full stderr stays in SSM and CloudWatch, which are already access-controlled.
    ///
    /// <paramref name="transport"/> exists so the polling and deadline contract can be exercised
    /// without AWS; a workflow always leaves it null and gets the CLI transport.
    /// </summary>
    public static int SsmDeploy(Arguments arguments, ISsmTransport? transport = null)
    {
        var plan = Validate(arguments);
        var script = RemoteScript(plan);
        if (arguments.Flag("print-script"))
        {
            Console.Out.Write(script);
            return ExitCodes.Ok;
        }

        if (!plan.Execute)
        {
            Report.Refused("no changes made: --execute requires operator authorization");
            return ExitCodes.Refused;
        }

        transport ??= new AwsSsmTransport(plan);
        string status;
        SortedDictionary<string, object?> report;
        JsonObject? release = null;
        try
        {
            var commandId = transport.Send(script);
            if (!Patterns.CommandId.IsMatch(commandId))
            {
                throw new RefusalException("SSM did not return a command id");
            }

            status = AwaitCompletion(plan, commandId, transport);
            report = Summarize(plan, commandId, status, transport, out release);
        }
        catch (RefusalException fault)
        {
            // A fault on the way to the host is not a refusal. The operator asked for something
            // valid and the deployment did not complete, so this is exit 1 with the action named,
            // which is how a workflow tells "bad input" apart from "the release failed".
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["action"] = plan.Action,
                ["errorType"] = "DeploymentFault",
                ["reason"] = fault.Message,
                ["result"] = "failed",
            });
            return ExitCodes.Failed;
        }

        Report.Line(report);
        if (status != "Success")
        {
            return ExitCodes.Failed;
        }

        // A green SSM invocation is not by itself a verified release: the host must have reported one.
        if (plan.Action != "status" && (release is null || Text(release, "result") != "verified"))
        {
            return ExitCodes.Failed;
        }

        return ExitCodes.Ok;
    }

    /// <summary>Reads and validates every SSM flag. Throws before anything is sent.</summary>
    internal static SsmPlan Validate(Arguments arguments)
    {
        arguments.Reject("action", "region", "instance-id", "kit-uri", "kit-sha256", "vhost", "platform",
            "image", "commit", "blue-port", "green-port", "edge-port", "document-name", "timeout",
            "remote-timeout", "poll-interval", "aws-timeout", "execute", "print-script");

        var remoteTimeout = arguments.Integer("remote-timeout", 1500);
        var timeout = arguments.Integer("timeout", 1800);
        if (remoteTimeout >= timeout)
        {
            throw new RefusalException("remote timeout must be shorter than the runner-side polling deadline");
        }

        var action = arguments.Required("action");

        // Every member of the plan is init-only, so the whole thing is validated into locals and
        // built once at the end. The sequence below is the sequence the object initializer used to
        // evaluate in, which is also the order a caller meets these refusals; keeping it identical
        // matters because the guards are what turn an unvalidated flag into a refusal.
        var region = Guard.Matching(Patterns.Region, arguments.Required("region"), "the region");
        var instanceId = Guard.Matching(Patterns.InstanceId, arguments.Required("instance-id"), "instance id");
        var kitUri = Guard.Matching(Patterns.S3Uri, arguments.Required("kit-uri"), "kit URI");
        var kitSha256 = Guard.Matching(Patterns.Sha256, arguments.Required("kit-sha256"), "kit checksum");
        var vhost = Guard.Matching(Patterns.Hostname, arguments.Required("vhost"), "vhost");
        var platform = Guard.Platform(arguments.Required("platform"), "platform");
        var documentName = Guard.Matching(Patterns.SsmDocument,
            arguments.Optional("document-name", "AWS-RunShellScript"), "SSM document name");
        var bluePort = Guard.Port(arguments.Optional("blue-port", "5011"), "blue port");
        var greenPort = Guard.Port(arguments.Optional("green-port", "5012"), "green port");
        var edgePort = Guard.Port(arguments.Optional("edge-port", "18080"), "edge port");
        var pollInterval = arguments.Integer("poll-interval", 5);
        var awsTimeout = arguments.Integer("aws-timeout", 120);
        var execute = arguments.Flag("execute");

        if (Array.IndexOf(Actions, action) < 0)
        {
            throw new RefusalException("unknown action");
        }

        Guard.Distinct("blue, green and edge ports", bluePort, greenPort, edgePort);

        // A deploy must name the exact artifact and the revision it was built from. Nothing else may:
        // a rollback target is derived from the registry digest, never supplied by the caller.
        string? image = null;
        string? commit = null;
        if (action == "deploy")
        {
            image = Guard.Matching(Patterns.DigestReference, arguments.Required("image"), "image");
            commit = Guard.Matching(Patterns.Commit, arguments.Required("commit"), "commit");
        }

        return new SsmPlan
        {
            Action = action,
            Region = region,
            InstanceId = instanceId,
            KitUri = kitUri,
            KitSha256 = kitSha256,
            Vhost = vhost,
            Platform = platform,
            DocumentName = documentName,
            Image = image,
            Commit = commit,
            BluePort = bluePort,
            GreenPort = greenPort,
            EdgePort = edgePort,
            Timeout = timeout,
            RemoteTimeout = remoteTimeout,
            PollInterval = pollInterval,
            AwsTimeout = awsTimeout,
            Execute = execute,
        };
    }

    /// <summary>Everything the SSM transport needs, already validated.</summary>
    internal sealed class SsmPlan
    {
        public string Action { get; init; } = "deploy";

        public string Region { get; init; } = string.Empty;

        public string InstanceId { get; init; } = string.Empty;

        public string KitUri { get; init; } = string.Empty;

        public string KitSha256 { get; init; } = string.Empty;

        public string Vhost { get; init; } = string.Empty;

        public string Platform { get; init; } = string.Empty;

        public string DocumentName { get; init; } = "AWS-RunShellScript";

        public string? Image { get; init; }

        public string? Commit { get; init; }

        public int BluePort { get; init; } = 5011;

        public int GreenPort { get; init; } = 5012;

        public int EdgePort { get; init; } = 18080;

        public int Timeout { get; init; } = 1800;

        public int RemoteTimeout { get; init; } = 1500;

        public int PollInterval { get; init; } = 5;

        public int AwsTimeout { get; init; } = 120;

        public bool Execute { get; init; }
    }

    /// <summary>
    /// A fixed, reviewed script. Every interpolated value was validated by a pattern or a port range,
    /// and each is embedded as a shell single-quoted word. None of the accepted character classes
    /// contain a single quote, so no escaping path exists.
    /// </summary>
    internal static string RemoteScript(SsmPlan plan)
    {
        var release = new List<string>
        {
            plan.Action, "--execute",
            "--host", Quote(plan.Vhost),
            "--platform", Quote(plan.Platform),
            "--blue-port", plan.BluePort.ToString(CultureInfo.InvariantCulture),
            "--green-port", plan.GreenPort.ToString(CultureInfo.InvariantCulture),
            "--edge-port", plan.EdgePort.ToString(CultureInfo.InvariantCulture),
        };
        if (plan.Action == "deploy")
        {
            release.Add("--image");
            release.Add(Quote(plan.Image!));
            release.Add("--commit");
            release.Add(Quote(plan.Commit!));
        }

        var lines = new List<string>
        {
            "set -euo pipefail",
            $"kit_root='{KitRoot}'",
            "work=$(mktemp -d)",
            "trap 'rm -rf \"$work\"' EXIT",
            // The instance profile needs s3:GetObject on the kit prefix only.
            $"aws s3 cp '{plan.KitUri}' \"$work/kit.tar.gz\" >/dev/null",
            $"printf '%s  %s\\n' '{plan.KitSha256}' \"$work/kit.tar.gz\" | sha256sum -c - >/dev/null",
            "tar -xzf \"$work/kit.tar.gz\" -C \"$work\"",
            "[ -d \"$work/definitions\" ] || { echo '{\"result\":\"failed\",\"errorType\":\"KitLayout\"}'; exit 1; }",
            // The host binary is self-contained, so the host needs no .NET runtime of its own.
            "[ -f \"$work/host/operations\" ] || { echo '{\"result\":\"failed\",\"errorType\":\"KitLayout\"}'; exit 1; }",
            "install -d -m 0755 \"$kit_root\"",
            // Atomic-ish swap that always leaves a usable tree beside the protected state directory.
            "rm -rf \"$kit_root/definitions.incoming\" \"$kit_root/host.incoming\"",
            "mv \"$work/definitions\" \"$kit_root/definitions.incoming\"",
            "mv \"$work/host\" \"$kit_root/host.incoming\"",
            "rm -rf \"$kit_root/definitions.previous\" \"$kit_root/host.previous\"",
            "if [ -d \"$kit_root/definitions\" ]; then mv \"$kit_root/definitions\" \"$kit_root/definitions.previous\"; fi",
            "if [ -d \"$kit_root/host\" ]; then mv \"$kit_root/host\" \"$kit_root/host.previous\"; fi",
            "mv \"$kit_root/definitions.incoming\" \"$kit_root/definitions\"",
            "mv \"$kit_root/host.incoming\" \"$kit_root/host\"",
            "chmod 0755 \"$kit_root/host/operations\"",
            "cd \"$kit_root\"",
            "./host/operations release " + string.Join(' ', release),
        };
        return string.Join("\n", lines) + "\n";
    }

    private static string Quote(string value) => $"'{value}'";

    /// <summary>
    /// The SSM conversation a deployment needs. Split out because the polling and deadline behaviour
    /// is a contract worth testing, and the only way to test it is to stand in for AWS.
    /// </summary>
    internal interface ISsmTransport
    {
        /// <summary>Sends the script and returns the command id.</summary>
        string Send(string script);

        /// <summary>Reads one field of the invocation record.</summary>
        string Query(string commandId, string query);

        /// <summary>Milliseconds since an arbitrary fixed point; only differences are meaningful.</summary>
        long Now();

        /// <summary>Waits between polls.</summary>
        void Sleep(int seconds);
    }

    /// <summary>The real transport: the AWS CLI, one bounded call per request.</summary>
    internal sealed class AwsSsmTransport(SsmPlan plan) : ISsmTransport
    {
        public string Send(string script)
        {
            var targets = new JsonArray
            {
                new JsonObject
                {
                    ["Key"] = "InstanceIds",
                    ["Values"] = new JsonArray { JsonValue.Create(plan.InstanceId) },
                },
            };
            var parameters = new JsonObject
            {
                ["commands"] = new JsonArray { JsonValue.Create(script) },
                ["executionTimeout"] = new JsonArray
                {
                    JsonValue.Create(plan.RemoteTimeout.ToString(CultureInfo.InvariantCulture)),
                },
            };

            return Aws(new[]
            {
                "ssm", "send-command",
                "--document-name", plan.DocumentName,
                "--targets", targets.ToJsonString(),
                "--parameters", parameters.ToJsonString(),
                "--comment", $"onboarding staging {plan.Action}",
                "--query", "Command.CommandId", "--output", "text",
            }).Trim();
        }

        public string Query(string commandId, string query) => Aws(new[]
        {
            "ssm", "get-command-invocation",
            "--command-id", commandId, "--instance-id", plan.InstanceId,
            "--query", query, "--output", "text",
        }).Trim();

        public long Now() => Environment.TickCount64;

        public void Sleep(int seconds) => Thread.Sleep(seconds * 1000);

        private string Aws(IEnumerable<string> command)
        {
            var arguments = new List<string>(command) { "--region", plan.Region };
            var result = ProcessRunner.Run("aws", arguments, timeoutSeconds: plan.AwsTimeout);
            if (!result.Succeeded)
            {
                // CLI stderr can carry account and resource detail: report the call, not the text.
                throw new RefusalException($"aws {command.First()} failed with exit "
                                           + result.ExitCode.ToString(CultureInfo.InvariantCulture));
            }

            return result.StandardOutput;
        }
    }

    private static readonly string[] TerminalStatuses =
    {
        "Success", "Failed", "Cancelled", "TimedOut", "AccessDenied",
    };

    internal static string AwaitCompletion(SsmPlan plan, string commandId, ISsmTransport transport)
    {
        var deadline = transport.Now() + (plan.Timeout * 1000L);
        while (true)
        {
            var status = transport.Query(commandId, "status");
            if (Array.IndexOf(TerminalStatuses, status) >= 0)
            {
                return status;
            }

            if (transport.Now() >= deadline)
            {
                throw new RefusalException("SSM command did not reach a terminal state within the deadline");
            }

            transport.Sleep(plan.PollInterval);
        }
    }

    internal static SortedDictionary<string, object?> Summarize(SsmPlan plan, string commandId, string status,
        ISsmTransport transport, out JsonObject? release)
    {
        var stdout = transport.Query(commandId, "standardOutputContent");
        // Only the length is reported: stderr carries whatever the host printed, including paths.
        var stderrLength = transport.Query(commandId, "standardErrorContent").Length;
        var report = new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["action"] = plan.Action,
            ["commandId"] = commandId,
            ["instance"] = plan.InstanceId,
            ["result"] = status == "Success" ? "verified" : "failed",
            ["ssmStatus"] = status,
            ["stderrBytes"] = stderrLength,
        };

        release = null;
        var lines = stdout.Replace("\r\n", "\n").Split('\n');
        for (var index = lines.Length - 1; index >= 0 && release is null; index--)
        {
            var line = lines[index].Trim();
            if (!line.StartsWith('{') || !line.EndsWith('}'))
            {
                continue;
            }

            try
            {
                if (JsonText.Parse(line) is JsonObject parsed && parsed.ContainsKey("result"))
                {
                    release = parsed;
                }
            }
            catch (JsonException)
            {
                // A host line that is not JSON is not the release report; keep looking.
            }
        }

        if (release is not null)
        {
            report["release"] = release;
        }

        if (stdout.Length > 0)
        {
            report["stdout"] = stdout.Length > MaximumStdout ? stdout.Substring(stdout.Length - MaximumStdout) : stdout;
        }

        return report;
    }

    private static string? Text(JsonObject node, string key) => node[key]?.GetValue<string>();

    // ── seed-route ───────────────────────────────────────────────────────────────────────

    /// <summary>
    /// Writes the initial edge route, pointing at no slot, so `nginx -t` passes before the first
    /// release. Idempotent: bootstrap only calls it when the route file is absent.
    /// </summary>
    public static int SeedRoute(Arguments arguments)
    {
        arguments.Reject("vhost", "state", "environment", "force");
        var vhost = Guard.Matching(Patterns.Hostname, arguments.Required("vhost"), "vhost");
        var state = arguments.Optional("state", "/var/lib/onboarding/staging");
        var environment = arguments.Optional("environment", "staging");
        var path = Path.Combine(state, "routes/onboarding.conf");
        if (File.Exists(path) && !arguments.Flag("force"))
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["result"] = "present",
                ["route"] = path,
            });
            return ExitCodes.Ok;
        }

        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        File.WriteAllText(path, ReleaseTransaction.Route(vhost, environment, "unavailable"),
            new UTF8Encoding(false));
        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["result"] = "seeded",
            ["route"] = path,
            ["slot"] = "unavailable",
        });
        return ExitCodes.Ok;
    }

    // ── probe-summary / verify-verdict ───────────────────────────────────────────────────

    /// <summary>
    /// Reduces a raw health response to the fields the release contract cares about, so nothing else
    /// from the body — which can contain dependency detail — reaches a CI log.
    /// </summary>
    public static int ProbeSummary(Arguments arguments)
    {
        arguments.Reject("label", "body");
        var label = arguments.Required("label");
        var summary = SummarizeProbe(label, arguments.Required("body"));
        if (summary is null)
        {
            return ExitCodes.Failed;
        }

        Report.Line(summary);
        return ExitCodes.Ok;
    }

    internal static SortedDictionary<string, object?>? SummarizeProbe(string label, string raw)
    {
        JsonObject? body;
        try
        {
            body = JsonText.Parse(raw) as JsonObject;
        }
        catch (JsonException)
        {
            body = null;
        }

        if (body is null)
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["reason"] = $"{label} did not return a JSON object",
                ["result"] = "failed",
            });
            return null;
        }

        var service = body["service"] as JsonObject;
        return new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["gitSha"] = First(service, body, "gitSha"),
            ["probe"] = label,
            ["ready"] = JsonText.Boolean(body["ready"]),
            ["slot"] = First(service, body, "slot"),
            ["status"] = body["status"]?.GetValue<string>(),
        };
    }

    private static string? First(JsonObject? service, JsonObject body, string key)
    {
        var fromService = service?[key]?.GetValue<string>();
        if (!string.IsNullOrEmpty(fromService))
        {
            return fromService;
        }

        return body[key]?.GetValue<string>();
    }

    /// <summary>
    /// Judges a summarized probe against the identity being released. Service stability is not proof
    /// of a correct release: a stable service running the wrong commit is a failure, and this is the
    /// check that catches a task definition pointing at a stale digest.
    /// </summary>
    public static int VerifyVerdict(Arguments arguments)
    {
        arguments.Reject("probe", "summary", "expected-commit", "expected-slot");
        var probe = arguments.Required("probe");
        var expectedCommit = Guard.Matching(Patterns.Commit, arguments.Required("expected-commit"),
            "expected commit");
        var expectedSlot = Guard.Matching(Patterns.Slot, arguments.Required("expected-slot"), "expected slot");
        var summary = JsonText.Parse(arguments.Required("summary")) as JsonObject
                      ?? throw new RefusalException("the probe summary is not a JSON object");

        var problems = new List<string>();
        var gitSha = summary["gitSha"]?.GetValue<string>();
        var slot = summary["slot"]?.GetValue<string>();
        if (probe == "readiness")
        {
            if (JsonText.Boolean(summary["ready"]) != true)
            {
                problems.Add("readiness did not report ready");
            }

            if (gitSha != expectedCommit)
            {
                problems.Add("readiness commit does not match the released revision");
            }

            if (slot != expectedSlot)
            {
                problems.Add("readiness slot does not match the released slot");
            }
        }
        else if (probe == "status")
        {
            if (gitSha != expectedCommit)
            {
                problems.Add("/status commit does not match the released revision");
            }

            if (slot != expectedSlot)
            {
                problems.Add("/status slot does not match the released slot");
            }
        }
        else
        {
            throw new RefusalException("the probe must be readiness or status");
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["problems"] = problems,
            ["probe"] = probe,
            ["result"] = problems.Count > 0 ? "failed" : "passed",
        });
        return problems.Count > 0 ? ExitCodes.Failed : ExitCodes.Ok;
    }

    // ── smoke-assert / logs-assert ───────────────────────────────────────────────────────

    /// <summary>
    /// The container smoke contract: liveness answers with the process's own check, readiness is
    /// refused while the dependencies are unreachable, and readiness names every dependency it is
    /// supposed to be checking.
    /// </summary>
    public static int SmokeAssert(Arguments arguments)
    {
        arguments.Reject("live", "ready");
        var live = JsonText.ParseFile(Guard.FileExists(arguments.Required("live"), "the liveness response"))
                   as JsonObject ?? throw new RefusalException("the liveness response is not a JSON object");
        var ready = JsonText.ParseFile(Guard.FileExists(arguments.Required("ready"), "the readiness response"))
                    as JsonObject ?? throw new RefusalException("the readiness response is not a JSON object");

        var problems = new List<string>();
        if (!CheckNames(live).Contains("self"))
        {
            problems.Add("liveness did not report the process's own check");
        }

        if (JsonText.Boolean(ready["ready"]) != false)
        {
            problems.Add("readiness must be refused while the dependencies are unreachable");
        }

        var names = CheckNames(ready);
        foreach (var required in new[] { "sqlserver", "redis", "vault" })
        {
            if (!names.Contains(required))
            {
                problems.Add($"readiness does not check {required}");
            }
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
            ["checks"] = names.OrderBy(name => name, StringComparer.Ordinal).ToList(),
            ["result"] = "passed",
        });
        return ExitCodes.Ok;
    }

    private static HashSet<string> CheckNames(JsonObject body)
    {
        var names = new HashSet<string>(StringComparer.Ordinal);
        if (body["checks"] is JsonArray checks)
        {
            foreach (var entry in checks)
            {
                var name = (entry as JsonObject)?["name"]?.GetValue<string>();
                if (!string.IsNullOrEmpty(name))
                {
                    names.Add(name);
                }
            }
        }
        else if (body["checks"] is JsonObject map)
        {
            foreach (var key in map)
            {
                names.Add(key.Key);
            }
        }

        return names;
    }

    /// <summary>
    /// Asserts that every line on stdin is one JSON object — including the startup lines, which is
    /// what proves the structured logger is configured before the first request. No content is
    /// echoed, only counts.
    /// </summary>
    public static int LogsAssert(Arguments arguments)
    {
        arguments.Reject("minimum");
        var minimum = arguments.Integer("minimum", 1);
        var total = 0;
        foreach (var line in Console.In.ReadToEnd().Replace("\r\n", "\n").Split('\n'))
        {
            if (line.Trim().Length == 0)
            {
                continue;
            }

            total++;
            try
            {
                if (JsonText.Parse(line) is not JsonObject)
                {
                    Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
                    {
                        ["lineNumber"] = total,
                        ["reason"] = "a log line is not a JSON object",
                        ["result"] = "failed",
                    });
                    return ExitCodes.Failed;
                }
            }
            catch (JsonException)
            {
                Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
                {
                    ["lineNumber"] = total,
                    ["reason"] = "a log line is not valid JSON",
                    ["result"] = "failed",
                });
                return ExitCodes.Failed;
            }
        }

        if (total < minimum)
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["minimum"] = minimum,
                ["reason"] = "the container produced no structured log lines",
                ["result"] = "failed",
                ["total"] = total,
            });
            return ExitCodes.Failed;
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["lines"] = total,
            ["result"] = "passed",
        });
        return ExitCodes.Ok;
    }

    /// <summary>
    /// Prints one line per element of a JSON array, as plain text. Used by scripts/
    /// ecs-rollback.sh to split a `describe-task-definition --query` projection without depending on
    /// jq being installed.
    /// </summary>
    public static int JsonArray(Arguments arguments)
    {
        arguments.Reject("json", "file");
        var raw = arguments.Maybe("json");
        if (string.IsNullOrEmpty(raw))
        {
            var file = arguments.Maybe("file");
            raw = file is null ? Console.In.ReadToEnd() : File.ReadAllText(Guard.FileExists(file, "the JSON file"));
        }

        if (JsonText.Parse(raw) is not System.Text.Json.Nodes.JsonArray entries)
        {
            throw new RefusalException("the input is not a JSON array");
        }

        foreach (var entry in entries)
        {
            Console.Out.WriteLine(entry switch
            {
                null => string.Empty,
                JsonValue value => value.TryGetValue<string>(out var text)
                    ? text
                    : value.ToJsonString(),
                _ => entry.ToJsonString(),
            });
        }

        return ExitCodes.Ok;
    }

    // ── release-record ───────────────────────────────────────────────────────────────────

    /// <summary>
    /// Writes the durable, sanitized record of a release attempt. Every field is supplied explicitly
    /// so the record can be reproduced from a command line, and only identifiers are written: never a
    /// token, a secret ARN's value or a rendered task definition.
    /// </summary>
    public static int ReleaseRecord(Arguments arguments)
    {
        var kind = arguments.Required("kind");
        var record = kind switch
        {
            "staging" => StagingRecord(arguments),
            "production" => ProductionRecord(arguments),
            "rollback" => RollbackRecord(arguments),
            _ => throw new RefusalException("the record kind must be staging, production or rollback"),
        };

        var output = arguments.Required("output");
        JsonText.WriteFile(output, record);
        if (arguments.Flag("summary"))
        {
            GitHubOutputs.Summary(Summary(kind, record));
        }

        Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["kind"] = kind,
            ["output"] = output,
            ["result"] = "recorded",
        });
        return ExitCodes.Ok;
    }

    private static SortedDictionary<string, object?> StagingRecord(Arguments arguments)
    {
        arguments.Reject("kind", "output", "summary", "action", "commit", "lookup-commit", "image",
            "digest-source", "kit-sha256", "instance-id", "run-url", "invocation-result", "result-file");
        var host = ReadResult(arguments, "ssm-result.json");
        var record = new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["environment"] = "staging",
            ["action"] = arguments.Optional("action", string.Empty),
            ["instance_id"] = arguments.Optional("instance-id", string.Empty),
            ["commit"] = EmptyToNull(arguments.Maybe("commit")),
            ["lookup_commit"] = arguments.Optional("lookup-commit", string.Empty),
            ["image"] = EmptyToNull(arguments.Maybe("image")),
            ["digest_source"] = EmptyToNull(arguments.Maybe("digest-source")),
            ["kit_sha256"] = arguments.Optional("kit-sha256", string.Empty),
            ["run"] = arguments.Optional("run-url", string.Empty),
            ["invocation_result"] = arguments.Optional("invocation-result", string.Empty),
            ["host_report"] = null,
        };

        if (host is not null)
        {
            record["host_report"] = host["release"]?.DeepClone();
            record["verified"] = Text(host, "result") == "verified";
            record["ssm_status"] = Text(host, "ssmStatus");
        }
        else
        {
            record["verified"] = false;
        }

        // A release is accepted only when the host itself reported it verified. A green invocation
        // with no host report proves the command ran, not that a slot was released and probed, so
        // the report's presence is part of the condition rather than a detail of the record.
        record["staging_accepted"] = record["verified"] is true && record["host_report"] is not null;
        return record;
    }

    private static SortedDictionary<string, object?> ProductionRecord(Arguments arguments)
    {
        arguments.Reject("kind", "output", "summary", "image", "commit", "previous-arn", "outcome", "run-url");
        var deployed = arguments.Optional("outcome", string.Empty) == "success";
        return new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["environment"] = "production",
            ["target"] = "ecs",
            ["image"] = EmptyToNull(arguments.Maybe("image")),
            ["commit"] = EmptyToNull(arguments.Maybe("commit")),
            ["previous_task_definition"] = EmptyToNull(arguments.Maybe("previous-arn")),
            ["run"] = arguments.Optional("run-url", string.Empty),
            // True only when the service stabilized AND the external verifier confirmed the released
            // commit is answering readiness in public.
            ["deployed"] = deployed,
            ["externally_verified"] = deployed,
        };
    }

    private static SortedDictionary<string, object?> RollbackRecord(Arguments arguments)
    {
        arguments.Reject("kind", "output", "summary", "target", "outcome", "run-url", "result-file");
        var detail = LastJsonObject(ReadRaw(arguments, "rollback-result.json"));
        return new SortedDictionary<string, object?>(StringComparer.Ordinal)
        {
            ["environment"] = "production",
            ["action"] = "rollback",
            ["requested_target"] = arguments.Optional("target", "previous revision"),
            ["rolled_back"] = arguments.Optional("outcome", string.Empty) == "success",
            ["revision"] = Value(detail, "revision"),
            ["commit"] = Value(detail, "commit"),
            ["digest"] = Value(detail, "digest"),
            ["run"] = arguments.Optional("run-url", string.Empty),
        };
    }

    private static object? Value(JsonObject? node, string key) => node?[key]?.DeepClone();

    private static JsonObject? ReadResult(Arguments arguments, string fallback) =>
        LastJsonObject(ReadRaw(arguments, fallback));

    private static string? ReadRaw(Arguments arguments, string fallback)
    {
        var path = arguments.Optional("result-file", fallback);
        return File.Exists(path) ? File.ReadAllText(path) : null;
    }

    /// <summary>
    /// The last JSON object in a file. The rollback script emits two lines on success, and only the
    /// second is the report.
    /// </summary>
    internal static JsonObject? LastJsonObject(string? raw)
    {
        if (raw is null)
        {
            return null;
        }

        var text = raw.Replace("\r\n", "\n");

        // As one document first. `aws --output json` pretty-prints a single object across many
        // lines and no individual line of it parses, so a line scan reads that file as no result at
        // all — and a release record then reports an unverified host it was actually handed.
        if (text.TrimStart().StartsWith("{", StringComparison.Ordinal))
        {
            try
            {
                if (JsonText.Parse(text) is JsonObject whole)
                {
                    return whole;
                }
            }
            catch (JsonException)
            {
                // Not one document. Fall through to the stream scan below.
            }
        }

        JsonObject? found = null;
        foreach (var line in text.Split('\n'))
        {
            var trimmed = line.Trim();
            if (!trimmed.StartsWith('{'))
            {
                continue;
            }

            try
            {
                if (JsonText.Parse(trimmed) is JsonObject parsed)
                {
                    found = parsed;
                }
            }
            catch (JsonException)
            {
                found = new JsonObject { ["unparseable"] = true };
            }
        }

        return found;
    }

    private static string? EmptyToNull(string? value) =>
        string.IsNullOrEmpty(value) ? null : value;

    private static string Summary(string kind, SortedDictionary<string, object?> record)
    {
        var text = new StringBuilder();
        switch (kind)
        {
            case "staging":
                text.Append("## Staging release\n\n");
                text.Append($"- action: `{record["action"]}`\n");
                text.Append($"- instance: `{record["instance_id"]}`\n");
                if (record["image"] is string image)
                {
                    text.Append($"- image: `{image}`\n");
                }

                text.Append($"- verified: `{record["verified"]}`\n\n");
                text.Append(record["staging_accepted"] is true
                    ? "The host reported this release verified.\n"
                    : "Not accepted: the host did not report a verified release.\n");
                break;
            case "production":
                text.Append("## Production ECS release\n\n");
                text.Append($"- image: `{record["image"]}`\n");
                text.Append($"- commit: `{record["commit"]}`\n");
                text.Append($"- deployed: `{record["deployed"]}`\n");
                break;
            default:
                text.Append("## Production rollback\n\n");
                text.Append($"- requested: `{record["requested_target"]}`\n");
                text.Append($"- rolled back: `{record["rolled_back"]}`\n");
                text.Append($"- revision: `{record["revision"]}`\n");
                break;
        }

        return text.ToString();
    }
}
