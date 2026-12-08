using System.Diagnostics;
using System.Net;
using System.Text;
using System.Text.Json.Nodes;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The operator-facing shell scripts, ported from tests/operations/test_ecs_rollback.py,
/// test_ecs_verify.py and test_make_kit.py.
///
/// These are integration tests on purpose. Each script is run by bash exactly as an operator or a
/// workflow runs it, with the cloud CLIs replaced by stubs that record every call, and with
/// OPERATIONS_COMMAND left at its default so the real compiled tool makes the verdicts. What is
/// being pinned is the sequencing and the gates: nothing touches AWS before authorization, identity
/// is derived rather than assumed, and a failed rollback re-points the service at where it was.
/// </summary>
[Collection("Operations")]
public sealed class ShellScriptTests
{
    private const string Current = "arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:7";

    private const string Target = "arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:6";

    private static readonly string FullDigest = "sha256:" + new string('c', 64);

    private static readonly string Commit = new('d', 40);

    private static readonly string OtherCommit = new('b', 40);

    private static string Script(string relative) => Repo.File(relative);

    /// <summary>
    /// The PATH this process was given. The scripts under test call scripts/operations.sh, which runs
    /// `dotnet`; on a runner the SDK reaches PATH through GITHUB_PATH and is not in /usr/bin, so a
    /// test must prepend its stubs to the inherited PATH rather than replace it. Replacing it would
    /// pass locally and fail only in CI.
    /// </summary>
    private static string InheritedPath =>
        Environment.GetEnvironmentVariable("PATH") ?? "/usr/bin:/bin";

    /// <summary>An absolute interpreter, so a test that narrows PATH can still start one.</summary>
    private static string Interpreter => File.Exists("/bin/bash") ? "/bin/bash" : "bash";

    private sealed record BashResult(int ExitCode, string Stdout, string Stderr)
    {
        internal string[] JsonLines => Stdout.Split('\n')
            .Where(line => line.StartsWith('{')).Select(line => line.Trim()).ToArray();

        /// <summary>The verdict. Several scripts print progress JSON before the final report.</summary>
        internal JsonObject LastJson => JsonNode.Parse(JsonLines.Last())!.AsObject();
    }

    private static BashResult Bash(string script, IReadOnlyList<string> arguments,
        IReadOnlyDictionary<string, string?> environment)
    {
        var info = new ProcessStartInfo
        {
            FileName = Interpreter,
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        info.ArgumentList.Add(script);
        foreach (var argument in arguments)
        {
            info.ArgumentList.Add(argument);
        }

        foreach (var (name, value) in environment)
        {
            if (value is null)
            {
                info.Environment.Remove(name);
            }
            else
            {
                info.Environment[name] = value;
            }
        }

        using var process = Process.Start(info) ?? throw new InvalidOperationException("bash did not start");
        var stdout = process.StandardOutput.ReadToEnd();
        var stderr = process.StandardError.ReadToEnd();
        process.WaitForExit(120_000).Should().BeTrue("the script must finish");
        return new BashResult(process.ExitCode, stdout, stderr);
    }

    // ── ecs-rollback.sh ──────────────────────────────────────────────────────────────────

    /// <summary>
    /// The aws CLI stub. Scenario comes from the environment rather than a JSON file: the stub is
    /// bash now, and reading a JSON state file in bash would need a JSON parser the host does not
    /// guarantee. Every invocation is appended to AWS_STUB_CALLS.
    /// </summary>
    private const string AwsStub = """
        #!/usr/bin/env bash
        set -uo pipefail
        printf '%s\n' "$*" >> "$AWS_STUB_CALLS"

        query() { local i; for ((i=1; i<=$#; i++)); do [[ ${!i} == --query ]] && { local j=$((i+1)); printf '%s' "${!j}"; return; }; done; }
        fail() { echo "$1" >&2; exit "${AWS_STUB_EXIT_CODE:-1}"; }

        service=$1; action=$2
        case "$service $action" in
          "ecs describe-services")
            [[ -n ${AWS_STUB_DESCRIBE_SERVICES_FAILS:-} ]] && fail 'An error occurred (ServiceNotFoundException)'
            printf '%s\n' "${AWS_STUB_CURRENT}" ;;
          "ecs describe-task-definition")
            requested=""
            for ((i=1; i<=$#; i++)); do [[ ${!i} == --task-definition ]] && { j=$((i+1)); requested="${!j}"; }; done
            [[ $requested == arn:* ]] || requested="arn:aws:ecs:eu-west-1:123456789012:task-definition/$requested"
            q=$(query "$@")
            if [[ $q == taskDefinition.* ]]; then
              printf '["%s","%s","FARGATE"]\n' "${AWS_STUB_TARGET_ARN:-$requested}" "${AWS_STUB_TARGET_STATUS:-ACTIVE}"
            else
              printf '%s\n' "${AWS_STUB_IMAGE}"
            fi ;;
          "ecs update-service")
            [[ -n ${AWS_STUB_UPDATE_SERVICE_FAILS:-} ]] && fail 'An error occurred (InvalidParameterException)'
            echo ;;
          "ecs wait")
            [[ -n ${AWS_STUB_WAIT_FAILS:-} ]] && fail 'Waiter ServicesStable failed'
            echo ;;
          "ecr describe-images")
            [[ -n ${AWS_STUB_ECR_FAILS:-} ]] && fail 'An error occurred (ImageNotFoundException)'
            printf '%s\n' "${AWS_STUB_IMAGE_TAG}" ;;
          *) fail "unexpected aws invocation: $*" ;;
        esac
        """;

    /// <summary>A verifier that records the identity it was asked to assert and can be told to fail.</summary>
    private const string VerifierStub = """
        #!/usr/bin/env bash
        set -euo pipefail
        echo "EXPECTED_COMMIT=$EXPECTED_COMMIT EXPECTED_SLOT=$EXPECTED_SLOT" >> "$VERIFY_LOG"
        [[ -f "$VERIFIER_FAILS_FLAG" ]] && exit 1
        echo '{"result":"verified"}'
        """;

    private sealed class Rollback : IDisposable
    {
        private readonly TemporaryDirectory _work = new();

        internal Rollback()
        {
            _work.Write("aws", AwsStub);
            MakeExecutable(_work.File("aws"));
            _work.Write("verify.sh", VerifierStub);
            MakeExecutable(_work.File("verify.sh"));
            _work.Write("calls.log", string.Empty);
        }

        internal string Root => _work.Path;

        internal Dictionary<string, string?> Environment { get; } = new(StringComparer.Ordinal)
        {
            ["AWS_STUB_CURRENT"] = Current,
            ["AWS_STUB_IMAGE"] = "repo.example.invalid/onboarding-api@" + FullDigest,
            ["AWS_STUB_IMAGE_TAG"] = Commit,
            ["AWS_STUB_CALLS"] = null,
            ["AWS_STUB_EXIT_CODE"] = "1",
            ["ECS_CLUSTER"] = "agrovesto-prod",
            ["ECS_SERVICE"] = "onboarding-api",
            ["EDGE_VERIFY_COMMAND"] = null,
            ["PUBLIC_READY_URL"] = "https://api.example.invalid/health/ready",
            ["VERIFY_LOG"] = null,
            ["VERIFIER_FAILS_FLAG"] = null,
        };

        internal BashResult Run(params string[] arguments)
        {
            Environment["AWS_STUB_CALLS"] = _work.File("calls.log");
            Environment["EDGE_VERIFY_COMMAND"] = _work.File("verify.sh");
            Environment["VERIFY_LOG"] = _work.File("verify.log");
            Environment["VERIFIER_FAILS_FLAG"] = _work.File("verifier-fails");
            Environment["PATH"] = _work.Path + Path.PathSeparator + InheritedPath;
            return Bash(Script("deploy/scripts/ecs-rollback.sh"), arguments, Environment);
        }

        internal string[] Calls => File.ReadAllLines(_work.File("calls.log"))
            .Where(line => line.Length > 0).ToArray();

        internal string VerifyLog => File.Exists(_work.File("verify.log"))
            ? File.ReadAllText(_work.File("verify.log"))
            : string.Empty;

        internal void VerifierFails() => _work.Write("verifier-fails", string.Empty);

        public void Dispose() => _work.Dispose();
    }

    private static readonly UnixFileMode Executable =
        UnixFileMode.UserRead | UnixFileMode.UserWrite | UnixFileMode.UserExecute
        | UnixFileMode.GroupRead | UnixFileMode.GroupExecute
        | UnixFileMode.OtherRead | UnixFileMode.OtherExecute;

    private static void MakeExecutable(string path)
    {
        if (!OperatingSystem.IsWindows())
        {
            File.SetUnixFileMode(path, Executable);
        }
    }

    [Fact]
    public void A_rollback_is_refused_without_authorization_and_touches_nothing()
    {
        using var rollback = new Rollback();
        var result = rollback.Run();
        result.ExitCode.Should().Be(2);
        result.Stderr.Should().Contain("--execute");
        rollback.Calls.Should().BeEmpty("nothing may touch AWS before authorization");
    }

    [Fact]
    public void A_rollback_needs_a_cluster_and_a_service()
    {
        using var rollback = new Rollback();
        rollback.Environment["ECS_CLUSTER"] = string.Empty;
        var result = rollback.Run("--execute");
        result.ExitCode.Should().NotBe(0);
        result.Stderr.Should().Contain("ECS_CLUSTER");
    }

    [Fact]
    public void A_cluster_name_carrying_shell_metacharacters_is_refused_before_any_call()
    {
        using var rollback = new Rollback();
        rollback.Environment["ECS_CLUSTER"] = "prod; rm -rf /";
        rollback.Run("--execute").ExitCode.Should().Be(2);
        rollback.Calls.Should().BeEmpty();
    }

    [Fact]
    public void The_verifier_must_be_an_executable_approved_file()
    {
        using var rollback = new Rollback();
        rollback.Environment["EDGE_VERIFY_COMMAND"] = rollback.Root + "/absent.sh";
        // Set after the helper assigns it, so run it directly.
        var result = Bash(Script("deploy/scripts/ecs-rollback.sh"), ["--execute"],
            Prepared(rollback, environment => environment["EDGE_VERIFY_COMMAND"] = rollback.Root + "/absent.sh"));
        result.ExitCode.Should().Be(2);
        result.Stderr.Should().Contain("approved file");
    }

    [Fact]
    public void A_verifier_supplied_as_a_shell_string_is_refused()
    {
        using var rollback = new Rollback();
        var result = Bash(Script("deploy/scripts/ecs-rollback.sh"), ["--execute"],
            Prepared(rollback, environment => environment["EDGE_VERIFY_COMMAND"] = "curl https://x/health/ready"));
        result.ExitCode.Should().Be(2);
    }

    /// <summary>Fills in the paths only the harness knows, then applies a scenario override.</summary>
    private static Dictionary<string, string?> Prepared(Rollback rollback,
        Action<Dictionary<string, string?>> configure)
    {
        var environment = new Dictionary<string, string?>(rollback.Environment, StringComparer.Ordinal)
        {
            ["AWS_STUB_CALLS"] = rollback.Root + "/calls.log",
            ["EDGE_VERIFY_COMMAND"] = rollback.Root + "/verify.sh",
            ["VERIFY_LOG"] = rollback.Root + "/verify.log",
            ["VERIFIER_FAILS_FLAG"] = rollback.Root + "/verifier-fails",
            ["PATH"] = rollback.Root + Path.PathSeparator + InheritedPath,
        };
        configure(environment);
        return environment;
    }

    [Fact]
    public void A_rollback_targets_the_previous_revision_of_the_deployed_family()
    {
        using var rollback = new Rollback();
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(0, result.Stdout + result.Stderr);
        var verdict = result.LastJson;
        verdict["result"]!.GetValue<string>().Should().Be("rolled_back");
        verdict["service"]!.GetValue<string>().Should().Be("onboarding-api");
        verdict["revision"]!.GetValue<string>().Should().Be(Target);
        verdict["commit"]!.GetValue<string>().Should().Be(Commit);
        verdict["digest"]!.GetValue<string>().Should().Be(FullDigest);
        string.Join(" ", rollback.Calls).Should().Contain(
            $"update-service --cluster agrovesto-prod --service onboarding-api --task-definition {Target}");
    }

    [Fact]
    public void The_verifier_receives_the_derived_commit_not_the_requested_one()
    {
        using var rollback = new Rollback();
        rollback.Run("--execute");
        rollback.VerifyLog.Should().Contain($"EXPECTED_COMMIT={Commit} EXPECTED_SLOT=ecs");
    }

    [Fact]
    public void The_first_revision_of_a_family_has_nothing_to_roll_back_to()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_CURRENT"] = Current.Replace(":7", ":1");
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("no previous revision");
        rollback.Calls.Should().NotContain(line => line.Contains("update-service"));
    }

    [Fact]
    public void An_explicit_family_and_revision_target_is_accepted()
    {
        using var rollback = new Rollback();
        rollback.Environment["TARGET_TASK_DEFINITION"] = "onboarding-api:3";
        rollback.Run("--execute").ExitCode.Should().Be(0);
        string.Join(" ", rollback.Calls).Should().Contain("--task-definition " + Target.Replace(":6", ":3"));
    }

    [Theory]
    [InlineData("onboarding-api")]
    [InlineData("onboarding-api:")]
    [InlineData("onboarding-api:latest")]
    [InlineData("arn:aws:ecs:eu-west-1:123456789012:task-definition/x")]
    [InlineData("a;b")]
    public void A_malformed_explicit_target_is_refused(string target)
    {
        using var rollback = new Rollback();
        var result = Bash(Script("deploy/scripts/ecs-rollback.sh"), ["--execute"],
            Prepared(rollback, environment => environment["TARGET_TASK_DEFINITION"] = target));
        result.ExitCode.Should().Be(2);
        rollback.Calls.Should().NotContain(line => line.Contains("update-service"));
    }

    [Fact]
    public void Rolling_back_to_the_revision_already_deployed_is_refused()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_TARGET_ARN"] = Current;
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("nothing to roll back");
    }

    [Fact]
    public void An_inactive_target_revision_is_refused()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_TARGET_STATUS"] = "INACTIVE";
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("INACTIVE");
    }

    [Fact]
    public void A_target_that_is_not_pinned_to_a_digest_is_refused()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_IMAGE"] = "repo.example.invalid/onboarding-api:latest";
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("immutable digest");
        rollback.Calls.Should().NotContain(line => line.Contains("update-service"));
    }

    [Fact]
    public void An_unknown_commit_behind_the_digest_is_refused()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_IMAGE_TAG"] = "None";
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("could not be derived");
        rollback.Calls.Should().NotContain(line => line.Contains("update-service"));
    }

    [Fact]
    public void An_unidentified_rollback_needs_both_the_flag_and_an_explicit_commit()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_IMAGE_TAG"] = "None";
        rollback.Environment["ALLOW_UNIDENTIFIED_ROLLBACK"] = "true";
        // The flag alone must not waive the identity check.
        rollback.Run("--execute").ExitCode.Should().Be(1);

        using var allowed = new Rollback();
        allowed.Environment["AWS_STUB_IMAGE_TAG"] = "None";
        allowed.Environment["ALLOW_UNIDENTIFIED_ROLLBACK"] = "true";
        allowed.Environment["EXPECTED_COMMIT"] = Commit;
        allowed.Run("--execute").ExitCode.Should().Be(0);
    }

    [Fact]
    public void An_unidentified_rollback_still_rejects_a_bad_explicit_commit()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_IMAGE_TAG"] = "None";
        rollback.Environment["ALLOW_UNIDENTIFIED_ROLLBACK"] = "true";
        rollback.Environment["EXPECTED_COMMIT"] = "short";
        rollback.Run("--execute").ExitCode.Should().Be(1);
    }

    [Fact]
    public void A_failed_verification_restores_the_pre_rollback_revision()
    {
        using var rollback = new Rollback();
        rollback.VerifierFails();
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("Rollback failed");
        var updates = rollback.Calls.Where(line => line.Contains("update-service")).ToArray();
        updates.Should().HaveCount(2, "the service must be re-pointed at the pre-rollback revision");
        updates[1].Should().Contain($"--task-definition {Current}");
    }

    [Fact]
    public void A_failed_automatic_restore_is_reported_loudly()
    {
        using var rollback = new Rollback();
        rollback.VerifierFails();
        rollback.Environment["AWS_STUB_UPDATE_SERVICE_FAILS"] = "true";
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("AUTOMATIC RESTORE FAILED");
    }

    [Fact]
    public void Stability_is_waited_for_before_the_edge_is_verified()
    {
        using var rollback = new Rollback();
        rollback.Run("--execute");
        var calls = rollback.Calls;
        var lastWait = Array.FindLastIndex(calls, line => line.StartsWith("ecs wait"));
        var lastUpdate = Array.FindLastIndex(calls, line => line.Contains("update-service"));
        lastWait.Should().BeGreaterThan(lastUpdate);
    }

    [Fact]
    public void A_failing_wait_is_rolled_back()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_WAIT_FAILS"] = "true";
        var result = rollback.Run("--execute");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("Rollback failed");
    }

    [Fact]
    public void Aws_errors_are_not_swallowed()
    {
        using var rollback = new Rollback();
        rollback.Environment["AWS_STUB_DESCRIBE_SERVICES_FAILS"] = "true";
        rollback.Run("--execute").ExitCode.Should().NotBe(0);
    }

    // ── make_kit.sh ──────────────────────────────────────────────────────────────────────

    /// <summary>
    /// A dotnet stub. The real publish needs a package feed and a runtime pack; what the kit
    /// builder must guarantee is the layout and the checksum, so the stub writes the binary the
    /// script requires at the --output it was given.
    /// </summary>
    private const string DotnetStub = """
        #!/usr/bin/env bash
        set -euo pipefail
        output=""
        while [[ $# -gt 0 ]]; do
          if [[ $1 == --output ]]; then output=$2; shift 2; continue; fi
          shift
        done
        [[ -n $output ]] || { echo 'no --output' >&2; exit 1; }
        mkdir -p "$output"
        printf '#!/bin/sh\necho stub\n' > "$output/operations"
        printf 'stray build metadata\n' > "$output/operations.pdb"
        [[ -z ${DOTNET_STUB_SKIPS_BINARY:-} ]] || rm -f "$output/operations"
        """;

    private static readonly string[] RequiredMembers =
    [
        "deploy/compose/slot.yml",
        "deploy/compose/edge.yml",
        "deploy/nginx/nginx.conf",
        "deploy/scripts/bootstrap.sh",
    ];

    private sealed class KitBuilder : IDisposable
    {
        private readonly TemporaryDirectory _work = new();

        internal KitBuilder()
        {
            foreach (var member in RequiredMembers.Concat(["deploy/env/app.env.example"]))
            {
                _work.Write(member, $"content of {member}\n");
            }

            // The builder checks for these two before it will publish anything.
            _work.Write("deploy/scripts/make_kit.sh", File.ReadAllText(Script("deploy/scripts/make_kit.sh")));
            _work.Write("Tools/Operations/Operations.csproj", "<Project />");
            _work.Write("dotnet", DotnetStub);
            MakeExecutable(_work.File("dotnet"));
        }

        internal string Root => _work.Path;

        internal string Output => _work.File("kit.tar.gz");

        internal BashResult Build(string platform = "linux/arm64", string? skipBinary = null) =>
            Bash(_work.File("deploy/scripts/make_kit.sh"), [Output, platform],
                new Dictionary<string, string?>(StringComparer.Ordinal)
                {
                    // Deliberately not the inherited PATH: this stub must shadow a real dotnet,
                    // because the kit builder publishes and the test must not publish for real.
                    ["PATH"] = _work.Path + Path.PathSeparator + "/usr/bin:/bin",
                    ["DOTNET_STUB_SKIPS_BINARY"] = skipBinary,
                });

        internal void Plant(string relative) => _work.Write(relative, "SENTINEL-MUST-NOT-SHIP\n");

        public void Dispose() => _work.Dispose();
    }

    [Fact]
    public void The_kit_builder_prints_only_the_checksum_on_stdout()
    {
        using var kit = new KitBuilder();
        var result = kit.Build();
        result.ExitCode.Should().Be(0, result.Stderr);
        var words = result.Stdout.Split(' ', '\n', StringSplitOptions.RemoveEmptyEntries);
        words.Should().ContainSingle("stdout must carry exactly the checksum");
        words[0].Should().MatchRegex("^[0-9a-f]{64}$");
        result.Stderr.Should().Contain("kit:");
    }

    [Fact]
    public void The_printed_checksum_matches_the_tarball()
    {
        using var kit = new KitBuilder();
        var result = kit.Build();
        result.ExitCode.Should().Be(0, result.Stderr);
        using var stream = File.OpenRead(kit.Output);
        Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(stream))
            .ToLowerInvariant().Should().Be(result.Stdout.Trim());
    }

    [Fact]
    public void The_kit_is_gzip_compressed_and_rooted_at_deploy_and_host()
    {
        using var kit = new KitBuilder();
        kit.Build().ExitCode.Should().Be(0);
        File.ReadAllBytes(kit.Output).Take(2).Should().Equal(0x1f, 0x8b);
        // tar is not a zip container, so list it with tar itself.
        var listing = Tar(kit.Output);
        listing.Should().NotBeEmpty();
        foreach (var name in listing)
        {
            (name == "deploy" || name.StartsWith("deploy/") || name == "host" || name.StartsWith("host/"))
                .Should().BeTrue($"{name} must be inside deploy/ or host/");
        }

        listing.Should().Contain("host/operations");
        foreach (var member in RequiredMembers)
        {
            listing.Should().Contain(member);
        }
    }

    [Fact]
    public void Nothing_but_the_host_binary_ships_from_the_publish_output()
    {
        using var kit = new KitBuilder();
        // The stub leaves a stray .pdb behind, exactly as a real publish does.
        kit.Build().ExitCode.Should().Be(0);
        var listing = Tar(kit.Output);
        listing.Should().Contain("host/operations");
        listing.Should().NotContain("host/operations.pdb",
            "a stray pdb would make the checksum depend on build metadata");
    }

    [Fact]
    public void A_publish_that_produces_no_binary_is_refused()
    {
        using var kit = new KitBuilder();
        var result = kit.Build(skipBinary: "true");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("did not produce an operations binary");
    }

    [Fact]
    public void An_unknown_platform_is_refused_before_anything_is_published()
    {
        using var kit = new KitBuilder();
        var result = kit.Build("windows/amd64");
        result.ExitCode.Should().Be(2);
        result.Stderr.Should().Contain("linux/amd64 or linux/arm64");
    }

    [Theory]
    [InlineData("deploy/secrets/app.env")]
    [InlineData("deploy/keys/host.key.pem")]
    [InlineData("deploy/keys/id_rsa")]
    [InlineData("deploy/state/current.json")]
    [InlineData("deploy/state/previous.json")]
    [InlineData("deploy/state/pending.json")]
    [InlineData("deploy/state/release.lock")]
    public void Secrets_and_host_state_never_ship_inside_a_kit(string relative)
    {
        using var kit = new KitBuilder();
        kit.Plant(relative);
        kit.Build().ExitCode.Should().Be(0);
        Tar(kit.Output).Should().NotContain(relative);
    }

    [Fact]
    public void A_placeholder_example_env_does_ship()
    {
        using var kit = new KitBuilder();
        kit.Build().ExitCode.Should().Be(0);
        Tar(kit.Output).Should().Contain("deploy/env/app.env.example");
    }

    [Fact]
    public void An_incomplete_tree_is_refused_rather_than_published()
    {
        using var kit = new KitBuilder();
        File.Delete(kit.Root + "/deploy/compose/edge.yml");
        var result = kit.Build();
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("kit would be incomplete");
    }

    private static string[] Tar(string archive)
    {
        var info = new ProcessStartInfo
        {
            FileName = "tar",
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
        };
        info.ArgumentList.Add("-tzf");
        info.ArgumentList.Add(archive);
        using var process = Process.Start(info)!;
        var output = process.StandardOutput.ReadToEnd();
        process.WaitForExit();
        return output.Split('\n', StringSplitOptions.RemoveEmptyEntries);
    }

    // ── ecs-verify.sh ────────────────────────────────────────────────────────────────────

    private const string Token = "SUPER-SENTINEL-OPERATIONS-TOKEN";

    /// <summary>Serves configurable probe payloads and records what the script actually sent.</summary>
    private sealed class ProbeServer : IDisposable
    {
        private readonly HttpListener _listener = new();
        private readonly Task _loop;
        private readonly CancellationTokenSource _stop = new();

        internal ProbeServer()
        {
            _listener.Prefixes.Add($"http://127.0.0.1:{Port}/");
            _listener.Start();
            _loop = Task.Run(ServeAsync);
        }

        internal int Port { get; } = Random.Shared.Next(20_000, 60_000);

        internal string Base => $"http://127.0.0.1:{Port}";

        internal string ReadyPayload { get; set; } = "{}";

        internal string StatusPayload { get; set; } = "{}";

        internal int StatusCode { get; set; } = 200;

        internal int FailFirst { get; set; }

        internal int ReadyCalls { get; private set; }

        internal List<string?> SeenAuthorization { get; } = [];

        private async Task ServeAsync()
        {
            while (!_stop.IsCancellationRequested)
            {
                HttpListenerContext context;
                try
                {
                    context = await _listener.GetContextAsync().ConfigureAwait(false);
                }
                catch (Exception)
                {
                    return;
                }

                var path = context.Request.Url?.AbsolutePath ?? "/";
                string body;
                var code = StatusCode;
                if (path.StartsWith("/health/ready"))
                {
                    ReadyCalls++;
                    if (FailFirst > 0 && ReadyCalls <= FailFirst)
                    {
                        body = """{"status":"Unhealthy","ready":false}""";
                        code = 503;
                    }
                    else
                    {
                        body = ReadyPayload;
                    }
                }
                else if (path.StartsWith("/status"))
                {
                    SeenAuthorization.Add(context.Request.Headers["Authorization"]);
                    body = StatusPayload;
                }
                else
                {
                    body = "{}";
                    code = 404;
                }

                var bytes = Encoding.UTF8.GetBytes(body);
                context.Response.StatusCode = code;
                context.Response.ContentType = "application/json";
                context.Response.ContentLength64 = bytes.Length;
                await context.Response.OutputStream.WriteAsync(bytes).ConfigureAwait(false);
                context.Response.Close();
            }
        }

        public void Dispose()
        {
            _stop.Cancel();
            _listener.Close();
        }
    }

    private static string ReadyBody(string commit, string slot = "ecs", bool ready = true) =>
        $$"""{"status":"{{(ready ? "Healthy" : "Unhealthy")}}","ready":{{(ready ? "true" : "false")}},
            "service":"onboarding-api","gitSha":"{{commit}}","slot":"{{slot}}",
            "checks":[{"name":"sqlserver","status":"Healthy"}]}""";

    private static string StatusBody(string commit) =>
        $$"""{"status":"Healthy","ready":true,
            "service":{"name":"onboarding-api","gitSha":"{{commit}}","slot":"ecs"}}""";

    private static BashResult Verify(ProbeServer server, Dictionary<string, string?>? overrides = null)
    {
        var environment = new Dictionary<string, string?>(StringComparer.Ordinal)
        {
            ["PATH"] = InheritedPath,
            ["PUBLIC_READY_URL"] = $"{server.Base}/health/ready",
            ["EXPECTED_COMMIT"] = Commit,
            ["ATTEMPTS"] = "3",
            ["INTERVAL"] = "0",
            ["MAX_TIME"] = "5",
        };
        foreach (var (name, value) in overrides ?? new Dictionary<string, string?>())
        {
            environment[name] = value;
        }

        return Bash(Script("deploy/scripts/ecs-verify.sh"), [], environment);
    }

    [Fact]
    public void Verification_passes_when_readiness_and_status_agree()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        server.StatusPayload = StatusBody(Commit);
        var result = Verify(server, new()
        {
            ["STATUS_URL"] = $"{server.Base}/status",
            ["OPERATIONS_TOKEN"] = Token,
        });
        result.ExitCode.Should().Be(0, result.Stdout + result.Stderr);
        result.LastJson["result"]!.GetValue<string>().Should().Be("verified");
        result.LastJson["commit"]!.GetValue<string>().Should().Be(Commit);
        result.LastJson["slot"]!.GetValue<string>().Should().Be("ecs");
    }

    [Fact]
    public void The_token_is_sent_as_a_bearer_header_and_never_printed()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        server.StatusPayload = StatusBody(Commit);
        var result = Verify(server, new()
        {
            ["STATUS_URL"] = $"{server.Base}/status",
            ["OPERATIONS_TOKEN"] = Token,
        });
        server.SeenAuthorization.Should().Equal($"Bearer {Token}");
        result.Stdout.Should().NotContain(Token);
        result.Stderr.Should().NotContain(Token);
    }

    [Theory]
    [InlineData("commit")]
    [InlineData("ready")]
    [InlineData("slot")]
    public void A_disagreeing_probe_fails_and_names_the_problem(string problem)
    {
        using var server = new ProbeServer();
        server.ReadyPayload = problem switch
        {
            "commit" => ReadyBody(OtherCommit),
            "ready" => ReadyBody(Commit, ready: false),
            _ => ReadyBody(Commit, slot: "blue"),
        };
        var result = Verify(server);
        result.ExitCode.Should().Be(1);
        result.LastJson["problems"]!.AsArray()
            .Should().Contain(node => node!.GetValue<string>().Contains(problem));
    }

    [Fact]
    public void The_expected_slot_can_be_overridden()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit, slot: "canary");
        Verify(server, new() { ["EXPECTED_SLOT"] = "canary" }).ExitCode.Should().Be(0);
    }

    [Fact]
    public void A_status_commit_disagreement_fails_even_when_readiness_passes()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        server.StatusPayload = StatusBody(OtherCommit);
        var result = Verify(server, new()
        {
            ["STATUS_URL"] = $"{server.Base}/status",
            ["OPERATIONS_TOKEN"] = Token,
        });
        result.ExitCode.Should().Be(1);
        result.LastJson["problems"]!.AsArray()
            .Should().Contain(node => node!.GetValue<string>().Contains("/status commit"));
    }

    [Fact]
    public void A_readiness_body_that_is_not_an_object_fails()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = "\"not json\"";
        Verify(server).ExitCode.Should().Be(1);
    }

    [Fact]
    public void Readiness_is_retried_until_it_answers()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        server.FailFirst = 2;
        Verify(server, new() { ["ATTEMPTS"] = "5" }).ExitCode.Should().Be(0);
        server.ReadyCalls.Should().Be(3);
    }

    [Fact]
    public void Readiness_gives_up_after_the_bounded_attempts()
    {
        using var server = new ProbeServer();
        server.FailFirst = 99;
        var result = Verify(server, new() { ["ATTEMPTS"] = "2" });
        result.ExitCode.Should().Be(1);
        result.LastJson["reason"]!.GetValue<string>().Should().Contain("readiness");
        server.ReadyCalls.Should().Be(2, "the attempts bound must be honoured");
    }

    [Fact]
    public void Status_is_reported_skipped_when_it_is_not_configured()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        var result = Verify(server);
        result.ExitCode.Should().Be(0);
        var skipped = result.JsonLines.Select(JsonNode.Parse)
            .FirstOrDefault(node => node?["probe"]?.GetValue<string>() == "status");
        skipped!["result"]!.GetValue<string>().Should().Be("skipped");
    }

    [Fact]
    public void A_required_status_makes_a_skip_a_failure()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        Verify(server, new() { ["STATUS_REQUIRED"] = "true" }).ExitCode.Should().Be(1);
    }

    [Fact]
    public void An_unreachable_status_endpoint_fails()
    {
        using var server = new ProbeServer();
        server.ReadyPayload = ReadyBody(Commit);
        Verify(server, new()
        {
            ["STATUS_URL"] = $"{server.Base}/nope",
            ["OPERATIONS_TOKEN"] = Token,
        }).ExitCode.Should().Be(1);
    }

    [Theory]
    [InlineData("EXPECTED_COMMIT", "abc123")]
    [InlineData("EXPECTED_COMMIT", "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA")]
    [InlineData("PUBLIC_READY_URL", "/health/ready")]
    [InlineData("EXPECTED_SLOT", "Bad Slot")]
    public void An_invalid_identity_or_url_is_refused(string name, string value)
    {
        using var server = new ProbeServer();
        var result = Verify(server, new() { [name] = value });
        result.ExitCode.Should().Be(2);
        result.LastJson["result"]!.GetValue<string>().Should().Be("refused");
    }

    [Fact]
    public void Plain_http_is_refused_for_a_non_loopback_host()
    {
        using var server = new ProbeServer();
        var result = Verify(server, new() { ["PUBLIC_READY_URL"] = "http://alb.internal.invalid/health/ready" });
        result.ExitCode.Should().Be(2);
        result.LastJson["reason"]!.GetValue<string>().Should().Contain("https");
    }

    [Fact]
    public void Missing_required_environment_exits_nonzero() =>
        Bash(Script("deploy/scripts/ecs-verify.sh"), [],
            new Dictionary<string, string?> { ["PATH"] = "/usr/bin:/bin" }).ExitCode.Should().NotBe(0);
}
