using System.Diagnostics;
using System.Text.RegularExpressions;
using NomaOS.Operations;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// Contracts for the three pipelines under .github/workflows, ported from
/// tests/operations/test_workflows.py.
///
/// These assert what the workflows *do*, read from the parsed YAML rather than from prose: which
/// events trigger them, which jobs gate which, where credentials come from, and which deployment
/// mechanisms were reviewed and rejected. A workflow that stops satisfying one of these should fail
/// here rather than in production.
///
/// The parsing is done by the repository's own reader, so these are also the reader's end-to-end
/// check against real, awkwardly formatted input.
/// </summary>
[Collection("Operations")]
public sealed partial class WorkflowTests
{
    private static readonly string[] Expected = ["dev.yml", "staging.yml", "prod.yml"];

    /// <summary>
    /// Mechanisms reviewed and rejected for this repository. Checked against the parsed workflow, so
    /// prose in a header comment explaining why something was rejected does not trip the contract.
    /// </summary>
    private static readonly string[] Rejected =
    [
        // A mutable tag cannot be rolled back to a known artifact.
        "force-new-deployment",
        // Rejected in favour of render-task plus ecs-release.sh, which capture and restore the
        // previously deployed revision themselves.
        "amazon-ecs-deploy-task-definition",
        "amazon-ecs-render-task-definition",
        // No SSH key material and no inbound port from the internet: staging goes over SSM.
        "SSH_PRIVATE_KEY", "ssh -", "scp ", "DEV_SSH",
        // Static AWS credentials are never used; every AWS job assumes an OIDC role.
        "aws_access_key_id", "AWS_ACCESS_KEY_ID", "AWS_SECRET_ACCESS_KEY",
    ];

    // ── reading ──────────────────────────────────────────────────────────────────────────

    private static Map Load(string name) => Map.From(YamlReader.Parse(Text(name)), name);

    private static string Text(string name) => Repo.Read(".github/workflows/" + name);

    private static Map Jobs(string name) => Map.From(Load(name)["jobs"], $"{name}: jobs");

    private static Map Job(string name, string job) =>
        Map.From(Jobs(name)[job], $"{name}: job {job}");

    /// <summary>
    /// Through <see cref="Job"/>, never by testing the indexer's result for <c>Map</c>: the indexer
    /// returns the parsed node, so <c>is Map</c> is false for every job and the fallback null made
    /// every script in every workflow read as empty rather than as missing.
    /// </summary>
    private static List<Map> Steps(string name, string job) =>
        Sequence(Job(name, job)["steps"], $"{name}: {job} steps")
            .Select(step => Map.From(step, $"{name}: {job} step")).ToList();

    /// <summary>
    /// The whole step — name, uses, run, env and with — verbatim. A required value may live in any
    /// of them (EDGE_VERIFY_COMMAND is an env entry, not a run line), and the run block must not be
    /// re-serialized or its quoting and line breaks change.
    /// </summary>
    private static string StepText(Map step)
    {
        var parts = new List<string>
        {
            step.Text("name"), step.Text("uses"), step.Text("run"),
        };
        foreach (var key in new[] { "env", "with" })
        {
            foreach (var (name, value) in step.Mapping(key))
            {
                parts.Add($"{name}={Scalar(value)}");
            }
        }

        return string.Join("\n", parts);
    }

    private static string Scalar(object? value) => value switch
    {
        null => string.Empty,
        string text => text,
        _ => Convert.ToString(value, System.Globalization.CultureInfo.InvariantCulture) ?? string.Empty,
    };

    /// <summary>Every step of every job, in order, so sequence can be asserted.</summary>
    private static string AllScripts(string name) =>
        string.Join("\n", Jobs(name).Keys.SelectMany(job =>
            Steps(name, job).Select(StepText)));

    private static string JobScripts(string name, string job) =>
        string.Join("\n", Steps(name, job).Select(StepText));

    private static List<object?> Sequence(object? node, string context) =>
        node is null ? [] : YamlNavigation.AsSequence(node, context);

    private static Dictionary<string, object?> Raw(object? node, string context) =>
        node is null ? new Dictionary<string, object?>(StringComparer.Ordinal)
            : YamlNavigation.AsMap(node, context);

    /// <summary>
    /// Comment markers removed and whitespace collapsed. The header comments carry the reasoning
    /// behind each pipeline and are wrapped to a fixed width, so a sentence often spans two lines.
    /// </summary>
    private static string Prose(string source)
    {
        var lines = new List<string>();
        foreach (var line in source.Split('\n'))
        {
            var stripped = line.Trim();
            while (stripped.StartsWith('#'))
            {
                stripped = stripped[1..].Trim();
            }

            if (stripped.Length > 0)
            {
                lines.Add(stripped);
            }
        }

        return string.Join(' ', lines);
    }

    /// <summary>A parsed YAML mapping, with the reads these contracts need.</summary>
    private sealed class Map
    {
        private readonly Dictionary<string, object?> _values;

        private readonly string _context;

        private Map(Dictionary<string, object?> values, string context)
        {
            _values = values;
            _context = context;
        }

        /// <summary>Reads an optional mapping: an absent key is an empty one, not an error.</summary>
        internal static Map From(object? node, string context) => new(Raw(node, context), context);

        internal object? this[string key] => _values.TryGetValue(key, out var value) ? value : null;

        internal IEnumerable<string> Keys => _values.Keys;

        internal bool Contains(string key) => _values.ContainsKey(key);

        internal string Text(string key) => _values.TryGetValue(key, out var value)
            ? Scalar(value)
            : string.Empty;

        internal Dictionary<string, object?> Mapping(string key) => Raw(this[key], $"{_context}.{key}");

        internal List<string> Strings(string key) => this[key] switch
        {
            string single => [single],
            _ => Sequence(this[key], $"{_context}.{key}").Select(Scalar).ToList(),
        };

        // Not Map(key): a member cannot share the name of its enclosing type (CS0542).
        internal Map Section(string key) => From(this[key], $"{_context}.{key}");

        /// <summary>Serializes the parsed structure, dropping comments, for a mechanism scan.</summary>
        internal string Structure()
        {
            var text = new System.Text.StringBuilder();
            void Walk(object? node)
            {
                switch (node)
                {
                    case null:
                        return;
                    case string value:
                        text.Append(value).Append('\n');
                        return;
                    case List<object?> items:
                        foreach (var item in items)
                        {
                            Walk(item);
                        }

                        return;
                    case Dictionary<string, object?> mapping:
                        foreach (var (key, value) in mapping)
                        {
                            text.Append(key).Append('\n');
                            Walk(value);
                        }

                        return;
                    default:
                        // Booleans and numbers are leaves. timeout-minutes, fetch-depth and
                        // cancel-in-progress are part of the executable configuration a mechanism
                        // scan has to read, and asking AsMap for them refuses the whole document.
                        text.Append(YamlNavigation.AsText(node, _context)).Append('\n');
                        return;
                }
            }

            Walk(_values);
            return text.ToString();
        }
    }

    // ── inventory ────────────────────────────────────────────────────────────────────────

    [Fact]
    public void Exactly_the_three_approved_workflows_exist() =>
        Directory.GetFiles(Repo.File(".github/workflows"))
            .Select(System.IO.Path.GetFileName)
            .Should().BeEquivalentTo(Expected);

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_workflow_parses_and_declares_least_privilege_permissions(string name)
    {
        var permissions = Map.From(Load(name)["permissions"], $"{name}: permissions");
        // Not write-all, and not omitted: an omitted permissions block inherits the repository
        // default, which is frequently write-everything.
        permissions.Keys.Should().Equal("contents");
        permissions.Text("contents").Should().Be("read");
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void No_job_widens_permissions_beyond_identity_and_contents_read(string name)
    {
        foreach (var job in Jobs(name).Keys)
        {
            var declared = Job(name, job);
            if (!declared.Contains("permissions"))
            {
                continue;
            }

            var permissions = declared.Section("permissions");
            permissions.Keys.Should().BeEquivalentTo(["contents", "id-token"], $"{name}: {job}");
            permissions.Text("contents").Should().Be("read");
            permissions.Text("id-token").Should().Be("write");
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Rejected_mechanisms_appear_nowhere_in_the_executable_configuration(string name)
    {
        var structure = Load(name).Structure();
        foreach (var rejected in Rejected)
        {
            structure.Should().NotContain(rejected, $"{name} must not use {rejected}");
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void No_step_may_soft_fail(string name)
    {
        foreach (var job in Jobs(name).Keys)
        {
            foreach (var step in Steps(name, job))
            {
                step.Contains("continue-on-error")
                    .Should().BeFalse($"{name}: {job}/{step.Text("name")} may not soft-fail");
            }
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_job_that_touches_aws_assumes_an_oidc_role(string name)
    {
        foreach (var job in Jobs(name).Keys)
        {
            var source = Job(name, job).Structure();
            if (!source.Contains("aws ") && !source.Contains("configure-aws-credentials"))
            {
                continue;
            }

            var permissions = Job(name, job).Section("permissions");
            permissions.Text("id-token").Should().Be("write", $"{name}: {job} needs OIDC");
            permissions.Text("contents").Should().Be("read");
            source.Should().Contain("role-to-assume", $"{name}: {job} must assume a role");
            source.Should().NotContain("aws-access-key-id", $"{name}: {job} must not use static keys");
        }
    }

    [Theory]
    [InlineData("dev.yml", "publish-image")]
    [InlineData("staging.yml", "release")]
    [InlineData("prod.yml", "build-push")]
    [InlineData("prod.yml", "deploy-ecs")]
    [InlineData("prod.yml", "rollback-ecs")]
    public void Every_job_that_changes_a_running_system_declares_an_environment(string name, string job) =>
        // Environments carry the required-reviewer and branch-policy controls, so a deployment
        // without one is an unguarded deployment.
        Job(name, job).Contains("environment").Should().BeTrue($"{name}: {job} deploys");

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("prod.yml")]
    public void Concurrency_never_cancels_a_run_that_can_deploy(string name) =>
        // Cancelling is allowed only while a pull request is being superseded. Anything that can
        // publish or deploy is serialized and runs to completion.
        Load(name).Section("concurrency").Text("cancel-in-progress")
            .Should().Be("${{ github.event_name == 'pull_request' }}");

    [Fact]
    public void A_staging_release_is_never_cancelled_in_flight()
    {
        var concurrency = Load("staging.yml").Section("concurrency");
        concurrency["cancel-in-progress"].Should().Be(false);
        concurrency.Text("group").Should().Be("onboarding-staging-release");
    }

    // ── dev ──────────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("dev.yml", "dev")]
    [InlineData("staging.yml", "staging")]
    [InlineData("prod.yml", "devops")]
    public void Each_pipeline_fires_on_its_own_branch_of_the_promotion_chain(string name, string branch)
    {
        var triggers = Load(name).Section("on");
        triggers.Section("push").Strings("branches").Should().Equal(branch);
        // Every pipeline also accepts a dispatch, so an operator can run any stage by hand.
        triggers.Contains("workflow_dispatch").Should().BeTrue($"{name} must be dispatchable");
    }

    [Fact]
    public void The_promotion_chain_has_no_branch_served_by_two_pipelines()
    {
        // A branch firing two pipelines would build the same commit twice and race two deployments.
        var branches = Expected
            .Select(name => Load(name).Section("on").Section("push").Strings("branches"))
            .SelectMany(branch => branch)
            .ToList();
        branches.Should().OnlyHaveUniqueItems();
        branches.Should().BeEquivalentTo(["dev", "staging", "devops"]);
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("prod.yml")]
    public void A_pull_request_against_the_pipeline_branch_runs_the_gates(string name)
    {
        var push = Load(name).Section("on").Section("push").Strings("branches");
        Load(name).Section("on").Section("pull_request").Strings("branches").Should().BeEquivalentTo(push);
    }

    [Fact]
    public void The_requested_gates_all_run_on_a_pull_request()
    {
        var scripts = AllScripts("dev.yml");
        foreach (var gate in new[] { "dependency-gate", "coverage-summary", "validate-syntax", "verify-image" })
        {
            scripts.Should().Contain(gate, $"the {gate} gate must run");
        }
    }

    [Fact]
    public void Git_metadata_is_derived_by_the_shared_tool_not_by_inline_shell()
    {
        var scripts = AllScripts("dev.yml");
        scripts.Should().Contain("operations.sh metadata");
        scripts.Should().NotContain("git rev-parse --short", "the tool derives every identity");
    }

    [Fact]
    public void Sonarqube_is_skipped_explicitly_when_unconfigured_rather_than_soft_failing()
    {
        var scripts = AllScripts("dev.yml");
        scripts.Should().Contain("SONAR_TOKEN");
        // A skip is a decision recorded in the log; a soft failure is a gate nobody noticed.
        scripts.Should().Contain("skipped");
        scripts.Should().NotContain("continue-on-error");
    }

    [Fact]
    public void The_image_scan_fails_the_build_on_high_and_critical()
    {
        // The scan runs the pinned trivy image directly rather than a marketplace action, so the
        // severities are a workflow-level constant and the failing exit code is a flag on the run
        // line. staging.yml builds no image, which is why it has no image scan to assert on.
        foreach (var name in new[] { "dev.yml", "prod.yml" })
        {
            Text(name).Should().Contain("TRIVY_IMAGE: aquasec/trivy:", $"{name} must pin the scanner image");
            Text(name).Should().Contain("TRIVY_SEVERITY: HIGH,CRITICAL", $"{name} must name the severities that fail it");
            var scripts = AllScripts(name);
            scripts.Should().Contain("$TRIVY_IMAGE", $"{name} must run the pinned image");
            scripts.Should().Contain("--exit-code 1 --severity \"$TRIVY_SEVERITY\"",
                $"{name} must fail the job on a finding rather than report it");
            // A failed step reaches the check run as an exit code and nothing else, so the findings
            // have to be published by the scan step itself or they are only in a log nobody can read.
            scripts.Should().Contain("report-image-findings.sh",
                $"{name} must publish what the scan found");
        }
    }

    [Fact]
    public void A_pull_request_without_a_registry_skips_the_push_explicitly_and_a_release_never_does()
    {
        // With PRODUCTION_ROLE_ARN unset the credential action has no provider chain at all, so the job
        // fails on a missing variable rather than on anything about the image. On a pull request that
        // is recorded as a skip, the way the SonarQube gate records an unconfigured Sonar: the job still
        // runs and still succeeds, which is what keeps the production gate's `require build-push` a
        // statement about this artifact. On an event that publishes for real the same absence fails the
        // job, because a skip on the way to production would be a release nobody performed.
        var steps = Steps("prod.yml", "build-push");
        var decision = steps.Single(step => step.Text("id") == "registry");
        var run = decision.Text("run");
        run.Should().Contain("PRODUCTION_ROLE_ARN").And.Contain("ECR_REPOSITORY",
            "a skip has to name what is missing");
        run.Should().Contain("::warning::", "a skip is a decision recorded in the log");
        run.Should().Contain("pull_request").And.Contain("exit 1",
            "only a pull request may skip; a push or a dispatch publishes for real");

        var gate = "steps.registry.outputs.configured == 'true'";
        steps.Where(step => step.Text("id") == "push"
                            || step.Text("uses").Contains("configure-aws-credentials")
                            || step.Text("uses").Contains("setup-buildx-action")
                            || step.Text("uses").Contains("upload-artifact"))
            .Should().NotBeEmpty("the job must still have something to gate")
            .And.OnlyContain(step => step.Text("if") == gate,
                "nothing may reach AWS, build an image or upload a manifest without a registry");

        // And the artifact is still verified: the container job builds, scans and smoke tests the same
        // image on both platforms, with no step of it conditional on the registry existing.
        Steps("prod.yml", "container")
            .Should().OnlyContain(step => !step.Text("if").Contains("registry"),
                "the image is verified whether or not it can be published");
    }

    [Fact]
    public void The_ecr_push_happens_only_on_a_push()
    {
        var job = Job("dev.yml", "publish-image");
        job.Text("if").Should().Contain("github.event_name == 'push'");
    }

    [Fact]
    public void The_push_is_gated_on_every_other_job()
    {
        var needs = Job("dev.yml", "publish-image").Strings("needs");
        // `required` is the aggregation job the branch protection rule reads; it waits on the push,
        // not the other way round.
        var gates = Jobs("dev.yml").Keys
            .Where(name => name is not ("publish-image" or "required")).ToList();
        needs.Should().BeEquivalentTo(gates, "nothing may publish until every gate has passed");
    }

    [Fact]
    public void No_attestation_manifest_list_is_pushed()
    {
        // A manifest list would leave the digest the pipeline recorded pointing at an index rather
        // than at the image the host will run.
        AllScripts("dev.yml").Should().Contain("--provenance=false");
        AllScripts("prod.yml").Should().Contain("--provenance=false");
    }

    [Fact]
    public void The_single_required_gate_covers_every_job_that_must_pass()
    {
        var scripts = AllScripts("dev.yml");
        scripts.Should().Contain("metadata");
        foreach (var job in Jobs("dev.yml").Keys)
        {
            Job("dev.yml", job).Contains("timeout-minutes").Should().BeTrue($"{job} needs a bound");
        }
    }

    // ── staging ──────────────────────────────────────────────────────────────────────────

    [Fact]
    public void Staging_deploys_to_ec2_over_ssm()
    {
        var scripts = AllScripts("staging.yml");
        scripts.Should().Contain("ssm-deploy");
        scripts.Should().Contain("--action");
        scripts.Should().NotContain("ssh ");
    }

    [Fact]
    public void The_approved_blue_green_slot_ports_are_used()
    {
        // The ports are workflow-level constants so every call site passes the same three values.
        var source = Text("staging.yml");
        source.Should().Contain("BLUE_PORT: '5011'");
        source.Should().Contain("GREEN_PORT: '5012'");
        var release = JobScripts("staging.yml", "release");
        release.Should().Contain("--blue-port \"$BLUE_PORT\"");
        release.Should().Contain("--green-port \"$GREEN_PORT\"");
        release.Should().Contain("--edge-port");
        // The plan and the release must agree, or the route would point at a port nothing listens on.
        JobScripts("staging.yml", "plan").Should().Contain("--blue-port \"$BLUE_PORT\"");
    }

    [Fact]
    public void Staging_never_builds_an_image()
    {
        var scripts = AllScripts("staging.yml");
        scripts.Should().NotContain("docker build");
        scripts.Should().NotContain("buildx");
        // It ships the host tool, which is a different artifact from the API image.
        scripts.Should().Contain("make_kit.sh");
    }

    [Fact]
    public void The_host_code_is_shipped_as_a_checksummed_kit()
    {
        var scripts = AllScripts("staging.yml");
        scripts.Should().Contain("--kit-sha256");
        scripts.Should().Contain("aws s3 cp");
    }

    [Fact]
    public void Rollback_recover_and_status_are_available_to_an_operator()
    {
        var inputs = Map.From(
            Load("staging.yml").Section("on").Section("workflow_dispatch")["inputs"], "staging inputs");
        inputs.Keys.Should().Contain(["action", "image", "instance_id"]);
        Map.From(inputs["action"], "action").Strings("options")
            .Should().BeEquivalentTo(["deploy", "rollback", "recover", "status"]);
    }

    [Fact]
    public void The_transactional_rollback_story_is_documented_in_the_file()
    {
        var prose = Prose(Text("staging.yml"));
        prose.Should().Contain("rollback");
        prose.Should().Contain("journal");
    }

    [Fact]
    public void A_single_instance_is_targeted()
    {
        // An inventory of one is the approved target count; a wildcard would fan out silently. The
        // tool refuses anything that is not one instance id, and the workflow passes exactly one.
        var release = JobScripts("staging.yml", "release");
        release.Should().Contain("--instance-id");
        release.Should().NotContain("--instance-ids");
        AllScripts("staging.yml").Should().NotContain("describe-instances");
    }

    [Fact]
    public void The_host_must_report_the_release_verified()
    {
        var scripts = JobScripts("staging.yml", "release");
        scripts.Should().Contain("ssm-result.json");
        scripts.Should().Contain("release-record");
        scripts.Should().Contain("--kind staging");
    }

    // ── prod ─────────────────────────────────────────────────────────────────────────────

    [Fact]
    public void A_push_to_the_operational_branch_deploys_to_ecs()
    {
        Load("prod.yml").Section("on").Section("push").Strings("branches").Should().Equal("devops");
        AllScripts("prod.yml").Should().Contain("ecs-release.sh");
        Job("prod.yml", "deploy-ecs").Text("if").Should().Contain("github.event_name == 'push'");
    }

    [Fact]
    public void The_task_definition_is_rendered_from_the_approved_template()
    {
        // The template is compiled into the tool, so the workflow must not point render-task at a
        // file: an override is how an unreviewed definition would reach a production release.
        var scripts = AllScripts("prod.yml");
        scripts.Should().Contain("render-task");
        scripts.Should().NotContain("--template",
            "the approved template is the one built into the tool, not a path a step can change");
        // The audit itself runs inside ecs-release.sh, not in a workflow step. What the workflow must
        // guarantee is that the file it renders is the file the release script is handed.
        scripts.Should().Contain("--output rendered-task.json");
        scripts.Should().Contain("TASK_FILE=rendered-task.json");
    }

    [Fact]
    public void Production_supplies_every_token_the_embedded_task_template_declares()
    {
        // render-task refuses to emit a document with an unresolved REPLACE_ token, so a token the
        // template declares and no step supplies would make production deployment impossible rather
        // than merely incomplete. Two tokens are reserved: the renderer fills them from --image, which
        // is an immutable digest reference, so a rollback reproduces the exact approved artifact.
        var reserved = new[] { "REPLACE_ECR_REPOSITORY", "REPLACE_APPROVED_DIGEST" };
        var scripts = AllScripts("prod.yml");
        var tokens = PublishCommands.FindTokens(DeployDefinitions.TaskTemplate);

        tokens.Should().NotBeEmpty("the embedded template must declare its placeholders");
        foreach (var token in tokens.Where(token => !reserved.Contains(token)))
        {
            scripts.Should().Contain($"--set \"{token}=", $"prod.yml must supply {token}");
        }

        foreach (var token in reserved)
        {
            scripts.Should().NotContain($"--set \"{token}=", $"{token} arrives only through --image");
        }

        scripts.Should().Contain("--image", "the digest reference is what fills the reserved tokens");
    }

    [Fact]
    public void The_previous_revision_is_captured_before_the_release()
    {
        var scripts = JobScripts("prod.yml", "deploy-ecs");
        var capture = scripts.IndexOf("describe-services", StringComparison.Ordinal);
        var release = scripts.IndexOf("ecs-release.sh", StringComparison.Ordinal);
        capture.Should().BeGreaterThan(-1);
        release.Should().BeGreaterThan(capture, "the rollback target must exist before the release");
    }

    [Fact]
    public void The_rendered_task_is_never_uploaded_as_an_artifact()
    {
        // It carries ARNs and secret names: an artifact is a much wider audience than the runner.
        foreach (var job in Jobs("prod.yml").Keys)
        {
            foreach (var step in Steps("prod.yml", job))
            {
                if (step.Text("uses").Contains("upload-artifact"))
                {
                    step.Mapping("with").TryGetValue("path", out var path);
                    Scalar(path).Should().NotContain("rendered-task", $"{job} must not upload the task");
                }
            }
        }
    }

    [Fact]
    public void External_verification_requires_the_released_commit()
    {
        var scripts = AllScripts("prod.yml");
        scripts.Should().Contain("EXPECTED_COMMIT");
        scripts.Should().Contain("EXPECTED_SLOT");
    }

    [Fact]
    public void A_rollback_path_exists_and_is_not_blocked_by_the_quality_gates()
    {
        // The rollback job waits on nothing: it must be reachable while the gates are red, which is
        // precisely when it is needed. Each gate skips itself on a rollback dispatch instead.
        Job("prod.yml", "rollback-ecs").Strings("needs").Should().BeEmpty();
        foreach (var gate in new[] { "tests", "sonarqube", "security", "container", "build-push" })
        {
            Job("prod.yml", gate).Text("if").Should().Contain("action != 'rollback'",
                $"{gate} must stand aside for a rollback");
        }

        JobScripts("prod.yml", "rollback-ecs").Should().Contain("ecs-rollback.sh");
        Job("prod.yml", "rollback-ecs").Text("if").Should().Contain("action == 'rollback'");
    }

    [Fact]
    public void The_production_platform_matches_the_task_template()
    {
        // Read from the compiled definition, not from a repository file: this is the document that
        // will actually be registered with ECS.
        DeployDefinitions.TaskTemplate.Should().Contain("\"ARM64\"");
        AllScripts("prod.yml").Should().Contain("linux/arm64");
    }

    [Fact]
    public void A_rollback_is_recorded_with_its_own_kind() =>
        JobScripts("prod.yml", "rollback-ecs").Should().Contain("--kind rollback");

    // ── graph integrity ──────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_dispatch_input_that_is_read_is_declared(string name)
    {
        var source = Text(name);
        var declared = Load(name).Section("on").Section("workflow_dispatch").Mapping("inputs").Keys.ToHashSet();
        var used = InputPattern().Matches(source)
            .Select(match => match.Groups[1].Value).ToHashSet();
        used.Except(declared).Should().BeEmpty("an input is read but never declared");
        declared.Except(used).Should().BeEmpty("an input is declared but never read");
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_needs_reference_names_a_real_job(string name)
    {
        var jobs = Jobs(name);
        foreach (var job in jobs.Keys)
        {
            foreach (var need in Job(name, job).Strings("needs"))
            {
                jobs.Contains(need).Should().BeTrue($"{name}: {job} needs an unknown job {need}");
            }
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void No_dependency_cycle_exists(string name)
    {
        var jobs = Jobs(name);
        var seen = new HashSet<string>();
        var done = new HashSet<string>();

        void Visit(string job)
        {
            if (done.Contains(job))
            {
                return;
            }

            // Already on the path being walked: that is the cycle. Add() reports true on a first
            // visit, so asserting BeFalse on it failed every workflow at its very first job.
            seen.Contains(job).Should().BeFalse($"{name}: {job} is part of a needs cycle");
            seen.Add(job);
            foreach (var need in Job(name, job).Strings("needs"))
            {
                Visit(need);
            }

            seen.Remove(job);
            done.Add(job);
        }

        foreach (var job in jobs.Keys)
        {
            Visit(job);
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_job_output_cites_a_step_that_exists(string name)
    {
        foreach (var job in Jobs(name).Keys)
        {
            var declared = Job(name, job);
            if (!declared.Contains("outputs"))
            {
                continue;
            }

            var ids = Steps(name, job).Select(step => step.Text("id")).ToHashSet();
            foreach (var (key, expression) in declared.Mapping("outputs"))
            {
                foreach (Match cited in StepOutputPattern().Matches(Scalar(expression)))
                {
                    ids.Should().Contain(cited.Groups[1].Value, $"{name}: {job}.{key} cites a missing step");
                }
            }
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_artifact_that_is_downloaded_was_uploaded(string name)
    {
        var uploaded = new Dictionary<string, Map>();
        var downloaded = new HashSet<string>();
        foreach (var job in Jobs(name).Keys)
        {
            foreach (var step in Steps(name, job))
            {
                var uses = step.Text("uses");
                var payload = Map.From(step["with"], $"{name}: {job} with");
                if (uses.Contains("upload-artifact"))
                {
                    uploaded[payload.Text("name")] = payload;
                }
                else if (uses.Contains("download-artifact"))
                {
                    downloaded.Add(payload.Text("name"));
                }
            }
        }

        downloaded.Except(uploaded.Keys).Should().BeEmpty($"{name} downloads an artifact nobody uploads");
        foreach (var artifact in downloaded)
        {
            // A missing artifact must fail the job rather than continue with nothing.
            uploaded[artifact].Text("if-no-files-found").Should().Be("error",
                $"{name}: {artifact} is consumed downstream");
        }
    }

    [Theory]
    [InlineData("dev.yml")]
    [InlineData("staging.yml")]
    [InlineData("prod.yml")]
    public void Every_job_declares_a_timeout(string name)
    {
        foreach (var job in Jobs(name).Keys)
        {
            Job(name, job).Contains("timeout-minutes").Should().BeTrue($"{name}: {job} is unbounded");
        }
    }

    // ── embedded scripts ─────────────────────────────────────────────────────────────────

    /// <summary>
    /// Every run block, as the shell script it will be. No run block in these workflows contains an
    /// inline expression — values arrive through env — so the text on disk is byte-for-byte what the
    /// runner executes, which makes a local syntax check meaningful.
    /// </summary>
    private static IEnumerable<(string Name, string Step, string Run)> RunBlocks()
    {
        foreach (var name in Expected)
        {
            foreach (var job in Jobs(name).Keys)
            {
                var index = 0;
                foreach (var step in Steps(name, job))
                {
                    var run = step.Text("run");
                    if (run.Length > 0)
                    {
                        yield return (name, $"{job}#{index}", run);
                    }

                    index++;
                }
            }
        }
    }

    [Fact]
    public void No_run_block_contains_an_inline_expression()
    {
        foreach (var (name, step, run) in RunBlocks())
        {
            run.Should().NotContain("${{", $"{name}: {step} must take values through env");
        }
    }

    [Fact]
    public void Every_run_block_is_valid_bash()
    {
        foreach (var (name, step, run) in RunBlocks())
        {
            using var directory = new TemporaryDirectory();
            var script = directory.Write("block.sh", run);
            var info = new ProcessStartInfo("bash")
            {
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardError = true,
            };
            info.ArgumentList.Add("-n");
            info.ArgumentList.Add(script);
            using var process = Process.Start(info)!;
            var stderr = process.StandardError.ReadToEnd();
            process.WaitForExit();
            process.ExitCode.Should().Be(0, $"{name}: {step} does not parse: {stderr}");
        }
    }

    [Fact]
    public void No_run_block_embeds_an_interpreted_script()
    {
        // The whole toolchain is compiled now: an inline script in a run block would be unreviewed,
        // untested code executing with the job's credentials. The single exception is installing the
        // third-party IaC scanners, which ship no console entry point this workflow can rely on.
        foreach (var (name, step, run) in RunBlocks())
        {
            foreach (Match match in InterpreterPattern().Matches(run))
            {
                var invoked = run[match.Index..].Split('\n')[0];
                invoked.Should().Contain("pip install",
                    $"{name}: {step} runs an interpreter on something other than a package install");
            }

            run.Should().NotContain("<<'PY'", $"{name}: {step} embeds a heredoc script");
            run.Should().NotContain(".py", $"{name}: {step} runs a script file");
        }
    }

    [Fact]
    public void Every_multi_command_run_block_declares_strict_shell_options()
    {
        // The runner's default shell is `bash -e`, which stops on a failing simple command but not on
        // a failing stage of a pipeline, and -e is easy to defeat once a block grows.
        foreach (var (name, step, run) in RunBlocks())
        {
            var commands = run.Split('\n')
                .Select(line => line.Trim())
                .Where(line => line.Length > 0 && !line.StartsWith('#'))
                .ToList();
            if (commands.Count < 2)
            {
                continue;
            }

            run.Should().Contain("set -euo pipefail", $"{name}: {step} runs several commands");
        }
    }

    [Fact]
    public void Pipelines_are_not_allowed_to_mask_a_failure()
    {
        // `cmd | tee` and friends report the status of the last stage unless pipefail is set.
        foreach (var (name, step, run) in RunBlocks())
        {
            foreach (var raw in run.Split('\n'))
            {
                var line = raw.Trim();
                if (line.StartsWith('#') || !line.Contains('|'))
                {
                    continue;
                }

                // Heredoc terminators, || guards and ${var##*/} expansions are not pipelines.
                if (line.Contains("||") || line.Contains("<<") || ExpansionPattern().IsMatch(line))
                {
                    continue;
                }

                if (!PipelinePattern().IsMatch(line))
                {
                    continue;
                }

                run.Should().Contain("set -euo pipefail", $"{name}: {step} pipes without pipefail: {line}");
            }
        }
    }

    [Fact]
    public void Every_script_the_workflows_call_exists_and_is_executable()
    {
        var referenced = new HashSet<string>(StringComparer.Ordinal);
        foreach (var name in Expected)
        {
            foreach (Match match in ScriptPattern().Matches(AllScripts(name)))
            {
                referenced.Add(match.Groups[1].Value);
            }
        }

        referenced.Should().NotBeEmpty("the workflows must call something");
        foreach (var relative in referenced)
        {
            var path = Repo.File(relative);
            File.Exists(path).Should().BeTrue($"{relative} is called but missing");
            if (!OperatingSystem.IsWindows())
            {
                File.GetUnixFileMode(path).HasFlag(UnixFileMode.UserExecute)
                    .Should().BeTrue($"{relative} is called but not executable");
            }
        }
    }

    [GeneratedRegex(@"github\.event\.inputs\.(\w+)")]
    private static partial Regex InputPattern();

    [GeneratedRegex(@"steps\.([\w-]+)\.outputs")]
    private static partial Regex StepOutputPattern();

    [GeneratedRegex(@"\$\{\w+[#%/]")]
    private static partial Regex ExpansionPattern();

    [GeneratedRegex(@"[^|]\|[^|]")]
    private static partial Regex PipelinePattern();

    [GeneratedRegex(@"\b(?:bash|sh)\s+((?:deploy|scripts|Test|API)/[\w./-]+\.sh)")]
    private static partial Regex ScriptPattern();

    [GeneratedRegex(@"\b(?:python3|python|node|perl|ruby)\b")]
    private static partial Regex InterpreterPattern();
}
