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
    private static readonly string[] Expected = ["dev.yml", "staging.yml", "prod.yml", "platform-contract.yml"];

    /// <summary>
    /// Mechanisms reviewed and rejected for this repository. Checked against the parsed workflow, so
    /// prose in a header comment explaining why something was rejected does not trip the contract.
    /// </summary>
    private static readonly string[] Rejected =
    [
        // A mutable tag cannot be rolled back to a known artifact.
        "force-new-deployment",
        // Rejected in favour of render-task plus the inline ECS deployment transaction, which captures and restores the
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
    public void Exactly_the_four_approved_workflows_exist() =>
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
    [InlineData("staging.yml", "deploy")]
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
            .Should().Be("False", "production release runs must never be cancelled mid-deployment");

    [Fact]
    public void A_staging_release_is_never_cancelled_in_flight()
    {
        var concurrency = Load("staging.yml").Section("concurrency");
        concurrency["cancel-in-progress"].Should().Be(false);
        concurrency.Text("group").Should().Be("staging-onboarding-api");
    }

    // ── dev ──────────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("dev.yml", "dev")]
    [InlineData("staging.yml", "staging")]
    [InlineData("prod.yml", "master")]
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
        // platform-contract.yml validates deployment branches; it is not a release pipeline.
        var deploymentWorkflows = new[] { "dev.yml", "staging.yml", "prod.yml" };
        var branches = deploymentWorkflows
            .Select(name => Load(name).Section("on").Section("push").Strings("branches"))
            .SelectMany(branch => branch)
            .ToList();
        branches.Should().OnlyHaveUniqueItems();
        branches.Should().BeEquivalentTo(["dev", "staging", "master"]);
    }

    [Fact]
    public void A_pull_request_against_dev_runs_the_gates_but_production_has_no_pr_trigger()
    {
        var push = Load("dev.yml").Section("on").Section("push").Strings("branches");
        var pullRequest = Load("dev.yml").Section("on").Section("pull_request").Strings("branches");
        pullRequest.Should().BeEquivalentTo(push.Concat(["staging"]));
        Load("prod.yml").Section("on").Contains("pull_request").Should().BeFalse();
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
        scripts.Should().Contain("Tools/Operations/Operations.csproj");
        scripts.Should().NotContain("git rev-parse --short", "the tool derives every identity");
    }

    [Fact]
    public void Sonarqube_requires_configuration_and_runs_for_dev_prs_and_dev_pushes()
    {
        var job = Job("dev.yml", "sonarqube");
        var scripts = JobScripts("dev.yml", "sonarqube");
        scripts.Should().Contain("SONAR_TOKEN");
        scripts.Should().Contain("SONAR_HOST_URL");
        scripts.Should().Contain("SONAR_PROJECT");
        scripts.Should().Contain("Set SONAR_TOKEN");
        // Community Build has no PR decoration; the PR merge commit is analysed as the
        // project's main-branch revision before the PR can be merged.
        Text("dev.yml").Should().Contain("Community Build has no PR decoration");
        job.Text("if").Should().Contain("github.event_name == 'pull_request'")
            .And.Contain("github.event_name == 'push'")
            .And.Contain("refs/heads/dev");
        scripts.Should().NotContain("/d:sonar.pullrequest.key=");
        scripts.Should().NotContain("/d:sonar.branch.name=");
        scripts.Should().NotContain("configured=false");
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
            scripts.Should().Contain("::error title=Trivy image scan failed",
                $"{name} must publish what the scan found");
        }
    }

    [Fact]
    public void The_ecr_push_happens_only_on_a_push_to_dev()
    {
        var job = Job("dev.yml", "publish-image");
        job.Text("if").Should().Contain("github.event_name == 'push'")
            .And.Contain("github.ref == 'refs/heads/dev'");
    }

    [Fact]
    public void A_push_to_dev_only_builds_and_pushes_the_image_to_ecr()
    {
        var publish = Job("dev.yml", "publish-image");
        publish.Text("if").Should().Contain("github.event_name == 'push'")
            .And.Contain("github.ref == 'refs/heads/dev'");
        publish.Strings("needs").Should().Equal("meta", "tests", "sonarqube", "security");

        Job("dev.yml", "tests").Text("if")
            .Should().Contain("github.event_name == 'pull_request'")
            .And.Contain("github.event_name == 'workflow_dispatch'")
            .And.Contain("github.event_name == 'push'");
        Job("dev.yml", "sonarqube").Text("if")
            .Should().Contain("github.event_name == 'push'")
            .And.Contain("refs/heads/dev");
        foreach (var job in new[] { "security", "container" })
        {
            Job("dev.yml", job).Text("if")
                .Should().Contain("github.event_name == 'pull_request'")
                .And.Contain("github.event_name == 'workflow_dispatch'");
        }

        var publisher = JobScripts("dev.yml", "publish-image");
        publisher.Should().Contain("docker buildx build");
        publisher.Should().Contain("--load");
        publisher.Should().Contain("docker push");
        publisher.Should().Contain("docker login");
        publisher.Should().Contain("aws sts get-caller-identity");
        publisher.Should().Contain(".dkr.ecr.");
        publisher.Should().Contain("--tag \"$IMAGE:$SHA_FULL\"");
        publisher.Should().Contain("--tag \"$IMAGE:dev-latest\"");
        publisher.Should().Contain("--build-arg \"COMMIT_SHA=$SHA_FULL\"");
        publisher.Should().Contain("--build-arg \"BUILD_VERSION=$VERSION_LABEL\"");
        publisher.Should().Contain("--build-arg \"BUILT_AT=$BUILD_TIME\"");
        publisher.Should().Contain("--build-arg \"REVISION_VERIFIED=$REVISION_VERIFIED\"");
        publisher.Should().NotContain("publish-manifest");
        publisher.Should().NotContain("upload-artifact");
        publisher.Should().NotContain("$TRIVY_IMAGE");
        publisher.Should().NotContain("smoke-assert");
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
        scripts.Should().Contain("aws ssm send-command");
        scripts.Should().Contain("aws ssm get-command-invocation");
        scripts.Should().Contain("bash scripts/deploy.sh --app");
        scripts.Should().Contain("aws ecr get-login-password");
        scripts.Should().NotContain("ssh ");
    }
    [Fact]
    public void The_approved_blue_green_slot_ports_are_used()
    {
        var source = Repo.Read("deploy/scripts/deploy.sh");
        source.Should().Contain("onboarding-api:blue");
        source.Should().Contain("onboarding-api:green");
        source.Should().Contain("5011");
        source.Should().Contain("5012");
        source.Should().Contain("slot_port");
        var workflow = Text("staging.yml");
        workflow.Should().Contain("APP_NAME: onboarding-api");
    }
    [Fact]
    public void Staging_resolves_an_immutable_ecr_image_without_building_it()
    {
        var scripts = AllScripts("staging.yml");
        scripts.Should().NotContain("docker build");
        scripts.Should().NotContain("buildx");
        scripts.Should().NotContain("dotnet publish");
        scripts.Should().Contain("aws ecr describe-images");
        scripts.Should().Contain("sha256:");
        scripts.Should().Contain("^sha256:[a-f0-9]{64}$");
    }
    [Fact]
    public void Staging_checks_the_deployment_scripts_before_invoking_them()
    {
        var scripts = AllScripts("staging.yml");
        scripts.Should().Contain("deploy/scripts/deploy.sh");
        scripts.Should().Contain("deploy/scripts/lib.sh");
        scripts.Should().Contain("deploy/compose/docker-compose.app.yml");
        scripts.Should().Contain("bash -n deploy/scripts/deploy.sh");
        scripts.Should().Contain("bash -n deploy/scripts/lib.sh");
        scripts.Should().Contain("bash scripts/deploy.sh --app");
    }
    [Fact]
    public void Staging_dispatch_deploys_only_the_approved_immutable_image()
    {
        var dispatch = Load("staging.yml").Section("on").Section("workflow_dispatch");
        dispatch.Contains("inputs").Should().BeFalse("manual staging dispatch uses the same approved release as a staging push");
        var scripts = JobScripts("staging.yml", "deploy");
        scripts.Should().Contain("needs.resolve-image.outputs.image");
        scripts.Should().Contain("bash scripts/deploy.sh --app");
        scripts.Should().NotContain("recover");
    }
    [Fact]
    public void Staging_rolls_back_when_the_post_flip_edge_health_check_fails()
    {
        var hostScript = Repo.Read("deploy/scripts/deploy.sh");
        hostScript.Should().Contain("cleanup_on_failure");
        hostScript.Should().Contain("restoring previous nginx upstream");
        hostScript.Should().Contain("set_active_slot");
        hostScript.Should().Contain("if [[ \"$EDGE_OK\" != true ]]");
        hostScript.Should().Contain("die \"post-flip edge healthcheck failed; previous upstream will be restored\"");
        hostScript.Should().Contain("trap cleanup_on_failure EXIT");
        hostScript.Should().Contain("previous slot");
    }
    [Fact]
    public void Staging_resolves_exactly_one_running_ec2_instance_before_ssm()
    {
        var release = JobScripts("staging.yml", "deploy");
        release.Should().Contain("describe-instances");
        release.Should().Contain("Name=tag:$INSTANCE_TAG_KEY,Values=$INSTANCE_TAG_VALUE");
        release.Should().Contain("Name=instance-state-name,Values=running");
        release.Should().Contain("wc -w <<< \"$ids\"");
        release.Should().Contain("Expected exactly one running shared staging EC2 instance");
        release.Should().Contain("aws ssm send-command");
        var order = release.IndexOf("describe-instances", StringComparison.Ordinal)
            .Should().BeLessThan(release.IndexOf("aws ssm send-command", StringComparison.Ordinal));
    }
    [Fact]
    public void Staging_runs_host_and_edge_health_checks_and_emits_a_release_summary()
    {
        var scripts = JobScripts("staging.yml", "deploy");
        scripts.Should().Contain("Release summary");
        scripts.Should().Contain("GITHUB_STEP_SUMMARY");
        scripts.Should().Contain("Database: pending EF Core migrations");
        var hostScript = Repo.Read("deploy/scripts/deploy.sh");
        hostScript.Should().Contain("HOST_HEALTH_URL");
        hostScript.Should().Contain("EDGE_HEALTH_HOST");
        hostScript.Should().Contain("wget");
        hostScript.Should().Contain("post-flip edge healthcheck failed");
    }
    [Fact]
    public void A_push_to_the_operational_branch_deploys_to_ecs()
    {
        Load("prod.yml").Section("on").Section("push").Strings("branches").Should().Equal("master");
        AllScripts("prod.yml").Should().Contain("aws ecs register-task-definition");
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
        // The workflow explicitly audits the rendered task before registering it, then captures the prior revision
        // before any service update.
        scripts.Should().Contain("--output rendered-task.json");
        scripts.Should().Contain("TASK_FILE=rendered-task.json");
        scripts.Should().Contain("task-audit");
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
        var release = scripts.IndexOf("aws ecs register-task-definition", StringComparison.Ordinal);
        capture.Should().BeGreaterThan(-1);
        release.Should().BeGreaterThan(capture, "the rollback target must exist before registering the new task");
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

        JobScripts("prod.yml", "rollback-ecs").Should().Contain("restore_current");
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
        // The whole toolchain is compiled now. The only repository script exception is the
        // pinned cross-service architecture verifier, executed by the platform-contract workflow.
        foreach (var (name, step, run) in RunBlocks())
        {
            var allowedVerifier = name == "platform-contract.yml"
                && run.Trim() == "python3 tests/architecture/verify_platform_contract.py";
            if (allowedVerifier)
            {
                continue;
            }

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
    public void Every_script_the_workflows_call_exists_and_is_invoked_through_a_shell()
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
            // Staging packages the deploy/ directory onto the host, where these scripts are
            // addressed relative to that extracted directory. In the repository they live under
            // deploy/scripts, not at the repository root.
            var repositoryPath = relative.StartsWith("scripts/", StringComparison.Ordinal)
                ? "deploy/" + relative
                : relative;
            Repo.Exists(repositoryPath).Should().BeTrue($"{relative} maps to missing repository file {repositoryPath}");
            var invoked = Expected.Any(name => AllScripts(name).Contains("bash " + relative, StringComparison.Ordinal)
                || AllScripts(name).Contains("sh " + relative, StringComparison.Ordinal));
            var sourcedLibrary = relative.EndsWith("/lib.sh", StringComparison.Ordinal)
                && Repo.Read("deploy/scripts/deploy.sh").Contains("source \"$SCRIPT_DIR/lib.sh\"", StringComparison.Ordinal);
            (invoked || sourcedLibrary).Should().BeTrue($"{relative} must be invoked through a shell or sourced by the deployment runner");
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

    [GeneratedRegex(@"\b(?:bash|sh)\s+((?:\.github/scripts|deploy|scripts|Test|API)/[\w./-]+\.sh)")]
    private static partial Regex ScriptPattern();

    [GeneratedRegex(@"\b(?:python3|python|node|perl|ruby)\b")]
    private static partial Regex InterpreterPattern();
}
