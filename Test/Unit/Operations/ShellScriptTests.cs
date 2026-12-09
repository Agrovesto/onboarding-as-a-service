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
            # Both describe-task-definition queries begin with "taskDefinition.", so dispatch on the
            # projected field instead: answering the image lookup with the revision array made every
            # rollback past this point fail the digest check before the verifier was ever called.
            if [[ $q == *containerDefinitions* ]]; then
              printf '%s\n' "${AWS_STUB_IMAGE}"
            else
              printf '["%s","%s","FARGATE"]\n' "${AWS_STUB_TARGET_ARN:-$requested}" "${AWS_STUB_TARGET_STATUS:-ACTIVE}"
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
            return Bash(Script("scripts/ecs-rollback.sh"), arguments, Environment);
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
        var result = Bash(Script("scripts/ecs-rollback.sh"), ["--execute"],
            Prepared(rollback, environment => environment["EDGE_VERIFY_COMMAND"] = rollback.Root + "/absent.sh"));
        result.ExitCode.Should().Be(2);
        result.Stderr.Should().Contain("approved file");
    }

    [Fact]
    public void A_verifier_supplied_as_a_shell_string_is_refused()
    {
        using var rollback = new Rollback();
        var result = Bash(Script("scripts/ecs-rollback.sh"), ["--execute"],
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
        var result = Bash(Script("scripts/ecs-rollback.sh"), ["--execute"],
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
    /// A dotnet stub. The real publish needs a package feed and a runtime pack; what the kit builder
    /// must guarantee is the layout and the checksum, so the stub writes the binary the script
    /// requires at the --output it was given.
    ///
    /// That binary is a stub too, because make_kit.sh *executes* the published tool to emit the
    /// deployment definitions rather than copying a tree. So the stub has to produce the four files
    /// the real one does. Two knobs drive the failure modes the builder guards against: KIT_STUB_SKIPS
    /// withholds one definition, and KIT_STUB_PLANT adds a file that must never ship.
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
        cat > "$output/operations" <<'HOSTTOOL'
        #!/bin/sh
        # Stands in for the self-contained host tool. Only emit-deploy-tree is exercised here, and
        # it writes the same four definitions the real binary carries inside itself.
        command=${1:-none}
        shift 2>/dev/null || true
        out=
        while [ $# -gt 0 ]; do
          case $1 in
            --output) out=${2:-}; shift 2 ;;
            *) shift ;;
          esac
        done
        if [ "$command" != emit-deploy-tree ]; then exit 0; fi
        if [ -z "$out" ]; then echo 'no --output' >&2; exit 1; fi
        emit() {
          if [ "${KIT_STUB_SKIPS:-}" = "$1" ]; then return 0; fi
          mkdir -p "$(dirname "$out/$1")"
          printf 'stub content of %s\n' "$1" > "$out/$1"
        }
        emit compose/slot.yml
        emit compose/edge.yml
        emit nginx/nginx.conf
        emit ecs/task.template.json
        if [ -n "${KIT_STUB_PLANT:-}" ]; then
          mkdir -p "$(dirname "$out/$KIT_STUB_PLANT")"
          printf 'SENTINEL-MUST-NOT-SHIP\n' > "$out/$KIT_STUB_PLANT"
        fi
        exit 0
        HOSTTOOL
        chmod 0755 "$output/operations"
        printf 'stray build metadata\n' > "$output/operations.pdb"
        [[ -z ${DOTNET_STUB_SKIPS_BINARY:-} ]] || rm -f "$output/operations"
        """;

    /// <summary>
    /// What a kit must contain. These are the members the remote script in DeployCommands checks for
    /// before it will run a release, so the list is the contract, not a description of one build.
    /// </summary>
    private static readonly string[] RequiredMembers =
    {
        "definitions/compose/slot.yml",
        "definitions/compose/edge.yml",
        "definitions/nginx/nginx.conf",
        "definitions/ecs/task.template.json",
        "host/bootstrap.sh",
    };

    private sealed class KitBuilder : IDisposable
    {
        private readonly TemporaryDirectory _work = new();

        internal KitBuilder()
        {
            // The builder checks for the project and the bootstrap script before it publishes.
            _work.Write("scripts/make_kit.sh", File.ReadAllText(Script("scripts/make_kit.sh")));
            _work.Write("scripts/bootstrap.sh", File.ReadAllText(Script("scripts/bootstrap.sh")));
            _work.Write("Tools/Operations/Operations.csproj", "<Project />");
            _work.Write("dotnet", DotnetStub);
            MakeExecutable(_work.File("dotnet"));
        }

        internal string Root => _work.Path;

        internal string Output => _work.File("kit.tar.gz");

        internal BashResult Build(string platform = "linux/arm64", string? skipBinary = null,
            string? skips = null, string? plant = null) =>
            Bash(_work.File("scripts/make_kit.sh"), [Output, platform],
                new Dictionary<string, string?>(StringComparer.Ordinal)
                {
                    // Deliberately not the inherited PATH: this stub must shadow a real dotnet,
                    // because the kit builder publishes and the test must not publish for real.
                    ["PATH"] = _work.Path + Path.PathSeparator + "/usr/bin:/bin",
                    ["DOTNET_STUB_SKIPS_BINARY"] = skipBinary,
                    ["KIT_STUB_SKIPS"] = skips,
                    ["KIT_STUB_PLANT"] = plant,
                });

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
    public void The_kit_is_gzip_compressed_and_rooted_at_definitions_and_host()
    {
        using var kit = new KitBuilder();
        kit.Build().ExitCode.Should().Be(0);
        File.ReadAllBytes(kit.Output).Take(2).Should().Equal(0x1f, 0x8b);
        // tar is not a zip container, so list it with tar itself.
        var listing = Tar(kit.Output);
        listing.Should().NotBeEmpty();
        foreach (var name in listing)
        {
            (name == "definitions" || name.StartsWith("definitions/") || name == "host" || name.StartsWith("host/"))
                .Should().BeTrue($"{name} must be inside definitions/ or host/");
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
    [InlineData("secrets/app.env")]
    [InlineData("keys/host.key.pem")]
    [InlineData("keys/id_rsa")]
    [InlineData("state/current.json")]
    [InlineData("state/previous.json")]
    [InlineData("state/pending.json")]
    [InlineData("state/release.lock")]
    public void Secrets_and_host_state_never_ship_inside_a_kit(string relative)
    {
        using var kit = new KitBuilder();
        // Planted by the emitted-tool stub, because the definitions directory is created inside the
        // builder's own scratch directory and is not reachable from the test any other way.
        kit.Build(plant: relative).ExitCode.Should().Be(0);
        Tar(kit.Output).Should().NotContain("definitions/" + relative);
    }

    [Fact]
    public void The_bootstrap_script_ships_beside_the_tool_it_invokes()
    {
        using var kit = new KitBuilder();
        kit.Build().ExitCode.Should().Be(0);
        // A host must be able to prepare itself from the kit alone, with no repository checkout.
        Tar(kit.Output).Should().Contain("host/bootstrap.sh");
    }

    [Fact]
    public void A_kit_missing_a_definition_is_refused_rather_than_shipped()
    {
        using var kit = new KitBuilder();
        var result = kit.Build(skips: "compose/edge.yml");
        result.ExitCode.Should().Be(1);
        result.Stderr.Should().Contain("kit would be incomplete");
        result.Stderr.Should().Contain("definitions/compose/edge.yml");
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
        $$"""
        {"status":"{{(ready ? "Healthy" : "Unhealthy")}}","ready":{{(ready ? "true" : "false")}},
         "service":"onboarding-api","gitSha":"{{commit}}","slot":"{{slot}}",
         "checks":[{"name":"sqlserver","status":"Healthy"}]}
        """;

    private static string StatusBody(string commit) =>
        $$"""
        {
          "status":"Healthy","ready":true,
          "service":{"name":"onboarding-api","gitSha":"{{commit}}","slot":"ecs"}
        }
        """;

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

        return Bash(Script("scripts/ecs-verify.sh"), [], environment);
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
        // Not Select(JsonNode.Parse): JsonNode.Parse also has a generic overload constrained to
        // IReadOnlyList<byte>, and a method group containing it stops Enumerable.Select from
        // inferring its type arguments (CS0411). The explicit lambda resolves like every other
        // Parse call in this file.
        var skipped = result.JsonLines.Select(line => JsonNode.Parse(line))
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
        Bash(Script("scripts/ecs-verify.sh"), [],
            new Dictionary<string, string?> { ["PATH"] = "/usr/bin:/bin" }).ExitCode.Should().NotBe(0);

    // ── report-image-findings.sh ───────────────────────────────────────

    /// <summary>
    /// A trivy report in the shape <c>--format json</c> produces: an operating system result, an
    /// application-package result and a secret result. The secret carries the text it matched, which
    /// is exactly what the reporter must never repeat.
    /// </summary>
    private const string TrivyReport = """
        {"SchemaVersion": 2, "ArtifactName": "onboarding:amd64", "ArtifactType": "container_image",
         "Results": [
           {"Target": "onboarding:amd64 (ubuntu 24.04)", "Class": "os-pkgs", "Type": "ubuntu",
            "Vulnerabilities": [
              {"VulnerabilityID": "CVE-2025-60001", "PkgName": "libssl3t64",
               "InstalledVersion": "3.0.13-0ubuntu3.5", "FixedVersion": "3.0.13-0ubuntu3.6",
               "Severity": "HIGH", "Title": "openssl: a stack overflow in %s handling"}]},
           {"Target": "app/API.deps.json", "Class": "lang-pkgs", "Type": "dotnet-core",
            "Vulnerabilities": [
              {"VulnerabilityID": "GHSA-0000-0000-0000", "PkgName": "Microsoft.Data.SqlClient",
               "InstalledVersion": "6.0.2", "FixedVersion": "6.0.3", "Severity": "CRITICAL",
               "Title": "An encryption vulnerability"}]},
           {"Target": "app/appsettings.json", "Class": "secret",
            "Secrets": [{"RuleID": "generic-api-key", "Category": "secret", "Severity": "CRITICAL",
                         "Title": "Generic API Key", "StartLine": 12,
                         "Match": "SENTINEL-VALUE-THAT-MUST-NOT-BE-REPEATED"}]}]}
        """;

    private static BashResult Report(string report, string status, string? scannerLog = null)
    {
        using var work = new TemporaryDirectory();
        var arguments = new List<string> { work.Write("trivy.json", report), status };
        if (scannerLog is not null)
        {
            arguments.Add(work.Write("trivy.log", scannerLog));
        }

        return Bash(Script("scripts/report-image-findings.sh"), arguments,
            new Dictionary<string, string?> { ["PATH"] = InheritedPath });
    }

    [Fact]
    public void Findings_become_annotations_that_name_the_package_and_the_version_that_fixes_it()
    {
        var result = Report(TrivyReport, "1");

        // The reporter explains a verdict it does not own: the workflow re-raises trivy's own status.
        result.ExitCode.Should().Be(0, result.Stderr);
        result.Stdout.Should().Contain("::error title=image scan findings::3 finding(s)");
        result.Stdout.Should().Contain("CRITICAL 2, HIGH 1");
        result.Stdout.Should().Contain(
            "libssl3t64 3.0.13-0ubuntu3.5, fixed in 3.0.13-0ubuntu3.6, CVE-2025-60001");
        result.Stdout.Should().Contain(
            "Microsoft.Data.SqlClient 6.0.2, fixed in 6.0.3, GHSA-0000-0000-0000");
        result.Stdout.Should().Contain("::notice title=image scan remedy::",
            "the class of a finding decides what has to change, and os-pkgs is not a word an operator reads");
        result.Stdout.Should().Contain("openssl: a stack overflow in %25s handling",
            "a percent sign is GitHub's escape character and has to arrive escaped");
    }

    [Fact]
    public void A_secret_finding_names_the_leak_without_repeating_the_value()
    {
        var result = Report(TrivyReport, "1");

        result.Stdout.Should().Contain("generic-api-key");
        result.Stdout.Should().Contain("rotate it");
        result.Stdout.Should().NotContain("SENTINEL-VALUE-THAT-MUST-NOT-BE-REPEATED",
            "an annotation is copied into the check run, its API response and every notification the run sends");
        result.Stderr.Should().NotContain("SENTINEL-VALUE-THAT-MUST-NOT-BE-REPEATED");
    }

    [Fact]
    public void A_scanner_that_wrote_no_report_is_reported_as_the_scanner_with_its_own_log()
    {
        // --exit-code 1 is also what trivy exits with when it cannot load its database, and the two
        // call for opposite responses: one changes the image, the other changes nothing.
        var result = Report("2025-12-08T10:00:00Z\tFATAL\tunable to initialize a scanner", "1",
            "2025-12-08T10:00:09Z\tFATAL\tinit DB error: failed to download: 403 Forbidden");

        result.ExitCode.Should().Be(0);
        result.Stdout.Should().Contain("::error title=image scan produced no findings report::");
        result.Stdout.Should().Contain("was not JSON");
        result.Stdout.Should().Contain("403 Forbidden", "the scanner's own log is the only evidence left");
    }

    [Fact]
    public void A_clean_scan_publishes_nothing() =>
        Report("""
            {"SchemaVersion": 2, "ArtifactName": "onboarding:amd64", "Results": []}
            """, "0").Stdout.Should().BeEmpty("a passing scan has nothing to explain");

    [Fact]
    public void Findings_past_the_cap_are_counted_rather_than_dropped_silently()
    {
        var vulnerabilities = string.Join(",", Enumerable.Range(0, 23).Select(index => $$"""
            {"VulnerabilityID": "CVE-2025-{{index}}", "PkgName": "pkg{{index:00}}",
             "InstalledVersion": "1.0", "FixedVersion": "1.1", "Severity": "HIGH"}
            """));
        var result = Report($$"""
            {"Results": [{"Target": "ubuntu 24.04", "Class": "os-pkgs",
                          "Vulnerabilities": [{{vulnerabilities}}]}]}
            """, "1");

        result.Stdout.Should().Contain("23 finding(s)");
        result.Stdout.Should().Contain("::warning title=image scan findings omitted::8 further finding(s)");
    }
}
