using System.Text.Json.Nodes;
using NomaOS.Operations;

// API/Program.cs declares a public partial Program in the global namespace so that
// WebApplicationFactory can reach the API's entry point. A type declared directly in an enclosing
// namespace outranks one brought in by a using directive, so the bare name Program binds to the
// API's empty class rather than to the tool's; the tool's entry point is spelled out here.
using OperationsProgram = NomaOS.Operations.Program;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The staging transport. Ported from tests/operations/test_ssm_deploy.py.
///
/// The point of these tests is the trust boundary: every value interpolated into a generated shell
/// script is pattern-checked first, the kit is checksummed before it is unpacked, nothing is sent
/// without --execute, and a green SSM invocation is not by itself a verified release.
/// </summary>
[Collection("Operations")]
public sealed class DeployTests
{
    private const string Checksum = Fixtures.KitSha;

    private const string CommandId = Fixtures.CommandId;

    private static readonly string KitRoot = "/var/lib/onboarding/kit";

    /// <summary>The documented staging invocation shape, as a flag list.</summary>
    private static List<string> Flags(
        string action = "deploy",
        string? region = "eu-west-1",
        string? instanceId = Fixtures.InstanceId,
        string? kitUri = Fixtures.KitUri,
        string? kitSha256 = Checksum,
        string? vhost = "staging.internal",
        string? platform = "linux/amd64",
        string? image = Fixtures.Image,
        string? commit = Fixtures.Commit,
        string? bluePort = "5011",
        string? greenPort = "5012",
        string? edgePort = "18080",
        string? documentName = "AWS-RunShellScript",
        string? timeout = "600",
        string? remoteTimeout = "500",
        string? pollInterval = "0",
        bool execute = false,
        bool printScript = true)
    {
        var tokens = new List<string>();
        void Add(string flag, string? value)
        {
            if (value is not null)
            {
                tokens.Add(flag);
                tokens.Add(value);
            }
        }

        Add("--action", action);
        Add("--region", region);
        Add("--instance-id", instanceId);
        Add("--kit-uri", kitUri);
        Add("--kit-sha256", kitSha256);
        Add("--vhost", vhost);
        Add("--platform", platform);
        Add("--image", image);
        Add("--commit", commit);
        Add("--blue-port", bluePort);
        Add("--green-port", greenPort);
        Add("--edge-port", edgePort);
        Add("--document-name", documentName);
        Add("--timeout", timeout);
        Add("--remote-timeout", remoteTimeout);
        Add("--poll-interval", pollInterval);
        if (execute)
        {
            tokens.Add("--execute");
        }

        if (printScript)
        {
            tokens.Add("--print-script");
        }

        return tokens;
    }

    private static int Ssm(params string[] tokens) => OperationsProgram.Invoke(new[] { "ssm-deploy" }.Concat(tokens).ToArray());

    private static DeployCommands.SsmPlan Plan(params string[] tokens) =>
        DeployCommands.Validate(new Arguments(tokens));

    /// <summary>Stands in for the AWS CLI, dispatching on the --query the polling loop asks for.</summary>
    private sealed class FakeTransport : DeployCommands.ISsmTransport
    {
        private readonly List<string> statuses;
        private readonly string commandId;
        private long now;

        internal FakeTransport(IEnumerable<string> statuses, string stdout = "", string stderr = "",
            long clockStep = 1000, string commandId = CommandId)
        {
            this.statuses = statuses.ToList();
            Stdout = stdout;
            Stderr = stderr;
            ClockStep = clockStep;
            this.commandId = commandId;
        }

        internal string Stdout { get; }

        internal string Stderr { get; }

        internal long ClockStep { get; }

        internal int StatusCalls { get; private set; }

        internal List<int> Sleeps { get; } = [];

        internal List<string> SentScripts { get; } = [];

        public string Send(string script)
        {
            SentScripts.Add(script);
            return commandId;
        }

        public string Query(string queryCommandId, string query)
        {
            queryCommandId.Should().Be(CommandId, "the polling loop must ask about the command it sent");
            return query switch
            {
                "status" => statuses[Math.Min(StatusCalls++, statuses.Count - 1)],
                "standardOutputContent" => Stdout,
                "standardErrorContent" => Stderr,
                _ => throw new InvalidOperationException($"unexpected query {query}"),
            };
        }

        public long Now()
        {
            // Every read advances, so a deadline test cannot spin: the loop always runs out of time.
            now += ClockStep;
            return now;
        }

        public void Sleep(int seconds) => Sleeps.Add(seconds);
    }

    // ── validation ───────────────────────────────────────────────────────────────────────

    [Fact]
    public void Validation_accepts_the_documented_staging_shape()
    {
        var plan = Plan(Flags().ToArray());
        plan.BluePort.Should().Be(5011);
        plan.GreenPort.Should().Be(5012);
        plan.EdgePort.Should().Be(18080);
        plan.Image.Should().Be(Fixtures.Image);
        plan.Commit.Should().Be(Fixtures.Commit);
        plan.Action.Should().Be("deploy");
        plan.AwsTimeout.Should().Be(120, "the per-call CLI bound has a documented default");
    }

    public static TheoryData<string, string> HostileValues()
    {
        var cases = new (string Field, string[] Values)[]
        {
            ("--vhost", ["x'; rm -rf /; '", "two words", "a`id`.internal", "$(id)", "A.UPPER", "a|b"]),
            ("--image", ["repo:latest", "repo", "r$HOME@sha256:" + new string('c', 64),
                "r@sha256:" + new string('c', 63), "r@sha256:" + new string('z', 64)]),
            ("--commit", ["abc123", new string('D', 40), Fixtures.Commit + "0"]),
            ("--kit-uri", ["https://evil.example/kit.tar.gz", "s3://bucket/kit.tar.gz; rm -rf /",
                "s3://ab/kit.tar.gz", "file:///etc/passwd"]),
            ("--kit-sha256", [new string('E', 64), new string('e', 63), Checksum + ";id"]),
            ("--instance-id", ["not-an-instance", "i-XYZ", "*"]),
            ("--document-name", ["AWS-RunShellScript;id", new string('a', 129)]),
        };
        var data = new TheoryData<string, string>();
        foreach (var (field, values) in cases)
        {
            foreach (var value in values)
            {
                data.Add(field, value);
            }
        }

        return data;
    }

    [Theory]
    [MemberData(nameof(HostileValues))]
    public void Validation_refuses_shell_metacharacters_in_every_interpolated_value(string flag, string value)
    {
        // Each of these is embedded in a generated remote script, so none may carry quoting,
        // whitespace, expansion or command-substitution characters.
        var tokens = Flags();
        var index = tokens.IndexOf(flag);
        index.Should().BeGreaterThan(-1, $"{flag} must be part of the documented shape");
        tokens[index + 1] = value;
        Assert.ThrowsAny<RefusalException>(() => Plan(tokens.ToArray()));
    }

    [Theory]
    [InlineData("windows/amd64")]
    [InlineData("linux/386")]
    [InlineData("LINUX/AMD64")]
    public void Validation_refuses_a_platform_the_host_does_not_run(string platform) =>
        Assert.ThrowsAny<RefusalException>(() => Plan(Flags(platform: platform).ToArray()));

    [Theory]
    [InlineData("5011", "5011", "18080")]
    [InlineData("5011", "5012", "80")]
    [InlineData("70000", "5012", "18080")]
    [InlineData("5011", "5012", "5012")]
    public void Validation_requires_distinct_unprivileged_ports(string blue, string green, string edge) =>
        Assert.ThrowsAny<RefusalException>(() =>
            Plan(Flags(bluePort: blue, greenPort: green, edgePort: edge).ToArray()));

    [Fact]
    public void A_deploy_requires_an_image_and_a_commit()
    {
        Assert.ThrowsAny<RefusalException>(() => Plan(Flags(image: null).ToArray()))
            .Message.Should().Contain("--image");
        Assert.ThrowsAny<RefusalException>(() => Plan(Flags(commit: null).ToArray()))
            .Message.Should().Contain("--commit");
    }

    [Theory]
    [InlineData("rollback")]
    [InlineData("recover")]
    [InlineData("status")]
    public void The_other_actions_need_no_image(string action)
    {
        var plan = Plan(Flags(action: action, image: null, commit: null).ToArray());
        plan.Image.Should().BeNull();
        plan.Commit.Should().BeNull();
    }

    [Fact]
    public void An_unknown_action_is_refused() =>
        Assert.ThrowsAny<RefusalException>(() => Plan(Flags(action: "canary").ToArray()))
            .Message.Should().Contain("unknown action");

    [Fact]
    public void An_unknown_flag_is_refused_rather_than_ignored() =>
        Assert.ThrowsAny<RefusalException>(() => Plan(Flags().Append("--force").ToArray()))
            .Message.Should().Contain("--force");

    [Fact]
    public void The_remote_timeout_must_be_shorter_than_the_polling_deadline()
    {
        // Checked before validation, so it is refused even when nothing would be sent.
        using var console = new ConsoleCapture();
        Ssm(Flags(timeout: "100", remoteTimeout: "100").ToArray()).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("shorter than");
    }

    // ── the generated remote script ──────────────────────────────────────────────────────

    private static string Script(params string[] tokens) => DeployCommands.RemoteScript(Plan(tokens));

    [Fact]
    public void The_script_verifies_the_checksum_before_extracting()
    {
        var script = Script(Flags().ToArray());
        script.IndexOf("sha256sum -c", StringComparison.Ordinal)
            .Should().BeLessThan(script.IndexOf("tar -xzf", StringComparison.Ordinal),
                "the kit must be checksummed before it is unpacked");
        script.IndexOf("aws s3 cp", StringComparison.Ordinal)
            .Should().BeLessThan(script.IndexOf("sha256sum -c", StringComparison.Ordinal));
    }

    [Fact]
    public void The_kit_lands_outside_the_protected_state_directory()
    {
        var script = Script(Flags().ToArray());
        script.Should().Contain(KitRoot);
        // /var/lib/onboarding/staging holds the 0600 env file, the route, the journal and identities.
        script.Should().NotContain("/var/lib/onboarding/staging");
    }

    [Fact]
    public void The_script_refuses_a_kit_that_is_missing_either_half_of_its_layout()
    {
        var script = Script(Flags().ToArray());
        script.Should().Contain("""[ -d "$work/definitions" ]""");
        script.Should().Contain("""[ -f "$work/host/operations" ]""");
    }

    [Fact]
    public void The_swap_keeps_the_previous_kit_beside_the_live_one()
    {
        // A release that goes wrong has to be recoverable from the host alone, so the outgoing
        // definitions and binary are moved aside rather than deleted, and the incoming pair is
        // staged under .incoming names first: a failure part-way through cannot leave the kit root
        // holding half of one kit and half of another.
        var script = Script(Flags().ToArray());
        script.Should().Contain("mv \"$work/definitions\" \"$kit_root/definitions.incoming\"");
        script.Should().Contain("mv \"$kit_root/definitions\" \"$kit_root/definitions.previous\"");
        var promote = "mv \"$kit_root/definitions.incoming\" \"$kit_root/definitions\"";
        script.Should().Contain(promote);
        script.IndexOf("definitions.incoming", StringComparison.Ordinal)
            .Should().BeLessThan(script.IndexOf(promote, StringComparison.Ordinal),
                "the incoming tree must be staged before it is made live");
        script.Should().NotContain("$work/deploy", "the kit no longer carries a deploy/ tree");
    }

    [Fact]
    public void The_script_invokes_the_host_binary_with_every_release_argument_quoted()
    {
        var last = Script(Flags().ToArray()).Trim().Split('\n').Last();
        last.Should().StartWith("./host/operations release deploy --execute");
        last.Should().Contain("--host 'staging.internal'");
        last.Should().Contain("--platform 'linux/amd64'");
        last.Should().Contain("--blue-port 5011");
        last.Should().Contain("--green-port 5012");
        last.Should().Contain("--edge-port 18080");
        last.Should().Contain($"--image '{Fixtures.Image}'");
        last.Should().Contain($"--commit '{Fixtures.Commit}'");
    }

    [Fact]
    public void A_rollback_script_omits_the_image_and_commit()
    {
        var last = Script(Flags(action: "rollback", image: null, commit: null).ToArray())
            .Trim().Split('\n').Last();
        last.Should().Contain("release rollback --execute");
        last.Should().NotContain("--image");
        last.Should().NotContain("--commit");
    }

    [Fact]
    public void The_script_fails_closed_under_set_e()
    {
        var script = Script(Flags().ToArray());
        script.Should().StartWith("set -euo pipefail");
        script.Should().Contain("""trap 'rm -rf "$work"' EXIT""");
    }

    [Fact]
    public void No_validated_value_is_interpolated_outside_single_quotes()
    {
        var script = Script(Flags().ToArray());
        foreach (var value in new[] { Fixtures.Image, Fixtures.Commit, Checksum, "staging.internal", Fixtures.KitUri })
        {
            var start = script.IndexOf(value, StringComparison.Ordinal);
            while (start >= 0)
            {
                script[start - 1].Should().Be('\'', $"{value} must only appear single-quoted");
                start = script.IndexOf(value, start + value.Length, StringComparison.Ordinal);
            }
        }
    }

    // ── the dispatch decision ────────────────────────────────────────────────────────────

    [Fact]
    public void Printing_the_script_sends_nothing()
    {
        using var console = new ConsoleCapture();
        Ssm(Flags(printScript: true).ToArray()).Should().Be(ExitCodes.Ok);
        console.Out.Should().Contain("release deploy");
    }

    [Fact]
    public void Without_execute_nothing_is_sent()
    {
        using var console = new ConsoleCapture();
        Ssm(Flags(printScript: false, execute: false).ToArray()).Should().Be(ExitCodes.Refused);
        console.LastJson!["result"]!.GetValue<string>().Should().Be("refused");
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("--execute");
    }

    [Fact]
    public void A_validation_refusal_exits_two_with_a_reason_only()
    {
        using var console = new ConsoleCapture();
        Ssm(Flags(printScript: false, vhost: "x'; rm -rf /; '").ToArray()).Should().Be(ExitCodes.Refused);
        var report = console.LastJson!;
        report["result"]!.GetValue<string>().Should().Be("refused");
        report["reason"]!.GetValue<string>().Should().NotContain("rm -rf");
    }

    // ── the polling contract ─────────────────────────────────────────────────────────────

    private static (int Code, JsonObject Report, FakeTransport Transport) Send(
        IEnumerable<string> statuses, string stdout = "", string stderr = "", long clockStep = 1000,
        string action = "deploy", string? image = Fixtures.Image, string? commit = Fixtures.Commit,
        string commandId = CommandId)
    {
        var transport = new FakeTransport(statuses, stdout, stderr, clockStep, commandId);
        using var console = new ConsoleCapture();
        var code = DeployCommands.SsmDeploy(
            new Arguments(Flags(action: action, image: image, commit: commit, printScript: false,
                execute: true, timeout: "600", remoteTimeout: "500", pollInterval: "0").ToArray()),
            transport);
        return (code, console.LastJson!, transport);
    }

    [Fact]
    public void Success_requires_the_host_to_have_reported_a_verified_release()
    {
        var (code, report, _) = Send(["Success"],
            stdout: $$"""{"result":"verified","slot":"green","commit":"{{Fixtures.Commit}}"}""");
        code.Should().Be(ExitCodes.Ok);
        report["result"]!.GetValue<string>().Should().Be("verified");
        report["release"]!["slot"]!.GetValue<string>().Should().Be("green");
    }

    [Fact]
    public void A_green_invocation_without_a_verified_release_still_fails()
    {
        var (code, report, _) = Send(["Success"], stdout: "something unparseable");
        // A successful invocation is not by itself a verified release: the host must have said so.
        code.Should().Be(ExitCodes.Failed);
        report["result"]!.GetValue<string>().Should().Be("verified");
        report.ContainsKey("release").Should().BeFalse();
    }

    [Fact]
    public void A_failed_invocation_fails_and_carries_the_host_fault()
    {
        var (code, report, _) = Send(["Failed"],
            stdout: """{"result":"failed","errorType":"RuntimeError"}""");
        code.Should().Be(ExitCodes.Failed);
        report["result"]!.GetValue<string>().Should().Be("failed");
        report["ssmStatus"]!.GetValue<string>().Should().Be("Failed");
        report["release"]!["errorType"]!.GetValue<string>().Should().Be("RuntimeError");
    }

    [Fact]
    public void It_polls_until_a_terminal_state()
    {
        var (code, _, transport) = Send(["Pending", "InProgress", "InProgress", "Success"],
            stdout: """{"result":"verified"}""");
        code.Should().Be(ExitCodes.Ok);
        transport.StatusCalls.Should().Be(4);
        transport.SentScripts.Should().ContainSingle();
    }

    [Fact]
    public void The_deadline_is_bounded_when_the_command_never_reaches_a_terminal_state()
    {
        // Each clock read advances far past the deadline, so the loop cannot spin forever.
        var (code, report, _) = Send(Enumerable.Repeat("InProgress", 100), clockStep: 10_000);
        code.Should().Be(ExitCodes.Failed);
        report["errorType"]!.GetValue<string>().Should().Be("DeploymentFault");
        report["reason"]!.GetValue<string>().Should().Contain("terminal state");
        report["action"]!.GetValue<string>().Should().Be("deploy", "a workflow must know which action failed");
    }

    [Fact]
    public void Stderr_is_measured_but_never_echoed()
    {
        const string sentinel = "Data Source=example-server;Password=EXAMPLE-SENTINEL";
        var (_, report, _) = Send(["Success"], stdout: """{"result":"verified"}""", stderr: sentinel);
        report["stderrBytes"]!.GetValue<int>().Should().Be(sentinel.Length);
        report.ToJsonString().Should().NotContain("EXAMPLE-SENTINEL");
    }

    [Fact]
    public void Stdout_is_bounded()
    {
        var (_, report, _) = Send(["Success"],
            stdout: new string('x', 8000 * 3) + "\n{\"result\":\"verified\"}");
        report["stdout"]!.GetValue<string>().Length.Should().BeLessThanOrEqualTo(8000);
    }

    [Fact]
    public void The_status_action_does_not_require_a_verified_result() =>
        Send(["Success"], stdout: $$"""{"slot":"blue","commit":"{{Fixtures.Commit}}"}""",
            action: "status", image: null, commit: null).Code.Should().Be(ExitCodes.Ok);

    [Fact]
    public void A_transport_fault_is_reported_without_the_cli_stderr()
    {
        // The CLI fails, which the transport turns into a refusal; ssm-deploy reports it as a fault.
        var (code, report, _) = Send(["Success"], stdout: """{"result":"verified"}""",
            commandId: "not-a-uuid");
        code.Should().Be(ExitCodes.Failed);
        report["reason"]!.GetValue<string>().Should().Contain("command id");
        report["result"]!.GetValue<string>().Should().Be("failed");
    }

    // ── plan-release ─────────────────────────────────────────────────────────────────────

    [Fact]
    public void Planning_writes_the_outputs_the_next_job_consumes()
    {
        using var directory = new TemporaryDirectory();
        var outputs = directory.File("outputs.txt");
        Environment.SetEnvironmentVariable("GITHUB_OUTPUT", outputs);
        try
        {
            using var console = new ConsoleCapture();
            OperationsProgram.Invoke(new[]
            {
                "plan-release", "--event", "workflow_dispatch", "--action", "deploy",
                "--requested-image", Fixtures.Image, "--instance-id", Fixtures.InstanceId,
                "--vhost", "staging.internal", "--kit-bucket", "staging-kit-bucket",
                "--platform", "linux/amd64", "--blue-port", "5011", "--green-port", "5012",
                "--edge-port", "18080", "--head-sha", Fixtures.Commit,
            }).Should().Be(ExitCodes.Ok);
            var written = File.ReadAllText(outputs);
            written.Should().Contain($"commit={Fixtures.Commit}");
            written.Should().Contain("action=deploy");
            written.Should().Contain($"instance_id={Fixtures.InstanceId}");
            written.Should().Contain("platform=linux/amd64");
            console.LastJson!["ports"]!["edge"]!.GetValue<int>().Should().Be(18080);
            console.LastJson!["image_supplied"]!.GetValue<bool>().Should().BeTrue();
        }
        finally
        {
            Environment.SetEnvironmentVariable("GITHUB_OUTPUT", null);
        }
    }

    [Fact]
    public void Planning_refuses_a_dispatch_deploy_without_a_digest()
    {
        // A tag would rebuild whatever the tag points at; the digest published by dev is the contract.
        using var console = new ConsoleCapture();
        OperationsProgram.Invoke(new[]
        {
            "plan-release", "--event", "workflow_dispatch", "--action", "deploy",
            "--instance-id", Fixtures.InstanceId, "--vhost", "staging.internal",
            "--kit-bucket", "staging-kit-bucket", "--blue-port", "5011", "--green-port", "5012",
            "--head-sha", Fixtures.Commit,
        }).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("image digest published by the dev pipeline");
    }

    [Fact]
    public void Planning_refuses_a_requested_image_that_is_not_a_digest()
    {
        using var console = new ConsoleCapture();
        OperationsProgram.Invoke(new[]
        {
            "plan-release", "--action", "deploy", "--requested-image", "repo/onboarding:latest",
            "--instance-id", Fixtures.InstanceId, "--vhost", "staging.internal",
            "--kit-bucket", "staging-kit-bucket", "--blue-port", "5011", "--green-port", "5012",
            "--head-sha", Fixtures.Commit,
        }).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("repository@sha256");
    }

    [Fact]
    public void Planning_prefers_a_requested_instance_over_the_configured_one()
    {
        using var console = new ConsoleCapture();
        OperationsProgram.Invoke(new[]
        {
            "plan-release", "--action", "status", "--requested-instance", "i-0aaa1111222233334",
            "--instance-id", Fixtures.InstanceId, "--vhost", "staging.internal",
            "--kit-bucket", "staging-kit-bucket", "--blue-port", "5011", "--green-port", "5012",
            "--head-sha", Fixtures.Commit,
        }).Should().Be(ExitCodes.Ok);
        console.LastJson!["instance"]!.GetValue<string>().Should().Be("i-0aaa1111222233334");
    }

    [Fact]
    public void Planning_refuses_a_revision_that_is_not_a_commit()
    {
        using var console = new ConsoleCapture();
        OperationsProgram.Invoke(new[]
        {
            "plan-release", "--action", "status", "--instance-id", Fixtures.InstanceId,
            "--vhost", "staging.internal", "--kit-bucket", "staging-kit-bucket",
            "--blue-port", "5011", "--green-port", "5012", "--head-sha", "nope",
        }).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().NotContain("nope");
    }

    [Fact]
    public void Planning_needs_the_ports_and_refuses_a_collision()
    {
        using var console = new ConsoleCapture();
        OperationsProgram.Invoke(new[]
        {
            "plan-release", "--action", "status", "--instance-id", Fixtures.InstanceId,
            "--vhost", "staging.internal", "--kit-bucket", "staging-kit-bucket",
            "--blue-port", "5011", "--green-port", "5011", "--head-sha", Fixtures.Commit,
        }).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("distinct");
    }
}
