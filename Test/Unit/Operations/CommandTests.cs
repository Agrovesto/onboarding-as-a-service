using System.Text.Json.Nodes;
using NomaOS.Operations;

// API/Program.cs declares a public partial Program in the global namespace so that
// WebApplicationFactory can reach the API's entry point. A type declared directly in an enclosing
// namespace outranks one brought in by a using directive, so the bare name Program binds to the
// API's empty class rather than to the tool's; the tool's entry point is spelled out here.
using OperationsProgram = NomaOS.Operations.Program;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The build and publish gates. These are the ports of tests/operations/test_render_task.py,
/// test_build_metadata.py, test_coverage.py and the render/audit half of test_workflows.py.
///
/// The logic is called directly rather than through a spawned process: a refusal has to be assertable
/// as a refusal, and the values these commands handle (digests, ARNs, secret names) must never be
/// echoed into a failure message, which is itself something these tests check.
/// </summary>
[Collection("Operations")]
public sealed class CommandTests
{
    private const string Template = """
        {
          "family": "onboarding-api",
          "cpu": "1024",
          "memory": "2048",
          "containerDefinitions": [
            {
              "name": "app",
              "image": "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST",
              "essential": true,
              "secrets": [
                { "name": "VAULT_ROLE_ID", "valueFrom": "REPLACE_ROLE_ID_SECRET_ARN" }
              ],
              "environment": [
                { "name": "AWS_REGION", "value": "REPLACE_REGION" },
                { "name": "VAULT_ADDR", "value": "REPLACE_PRIVATE_VAULT_URL" }
              ]
            }
          ],
          "executionRoleArn": "REPLACE_EXECUTION_ROLE_ARN",
          "taskRoleArn": "REPLACE_TASK_ROLE_ARN",
          "runtimePlatform": { "cpuArchitecture": "ARM64", "operatingSystemFamily": "LINUX" }
        }
        """;

    private const string Arn = "arn:aws:iam::123456789012:role/onboarding-task";

    private static Arguments Args(params string[] tokens) => new(tokens);

    /// <summary>Drives a command the way a workflow does, through the dispatcher.</summary>
    private static int Run(string command, params string[] tokens) =>
        OperationsProgram.Invoke(new[] { command }.Concat(tokens).ToArray());

    private static List<KeyValuePair<string, string>> CompleteSets() => PublishCommands.ParseSets(new[]
    {
        "REPLACE_REGION=eu-west-1",
        "REPLACE_PRIVATE_VAULT_URL=https://vault.internal:8200",
        "REPLACE_EXECUTION_ROLE_ARN=" + Arn,
        "REPLACE_TASK_ROLE_ARN=" + Arn,
        "REPLACE_ROLE_ID_SECRET_ARN=" + Arn,
    }).ToList();

    // ── render-task ──────────────────────────────────────────────────────────────────────

    [Fact]
    public void Render_replaces_every_token_and_keeps_the_document_valid()
    {
        var rendered = PublishCommands.Render(Template, CompleteSets(), Fixtures.Image);
        rendered.Should().Contain(Fixtures.Image);
        rendered.Should().Contain("eu-west-1");
        rendered.Should().NotContain("REPLACE_");
        JsonNode.Parse(rendered).Should().NotBeNull();
        rendered.Should().EndWith("\n");
    }

    [Fact]
    public void Render_reports_the_tokens_a_template_requires()
    {
        PublishCommands.FindTokens(Template).Should().BeEquivalentTo(new[]
        {
            "REPLACE_ECR_REPOSITORY", "REPLACE_APPROVED_DIGEST", "REPLACE_ROLE_ID_SECRET_ARN",
            "REPLACE_REGION", "REPLACE_PRIVATE_VAULT_URL", "REPLACE_EXECUTION_ROLE_ARN",
            "REPLACE_TASK_ROLE_ARN",
        });
    }

    [Fact]
    public void Render_refuses_a_mutable_tag()
    {
        var failure = Assert.ThrowsAny<RefusalException>(() =>
            PublishCommands.Render(Template, CompleteSets(), "repository/onboarding-api:latest"));
        failure.Message.Should().Contain("immutable digest reference");
    }

    [Fact]
    public void Render_refuses_a_digest_that_is_not_64_hex_characters() =>
        Assert.ThrowsAny<RefusalException>(() =>
            PublishCommands.Render(Template, CompleteSets(), "repo@sha256:abc")).Message
            .Should().Contain("immutable digest reference");

    [Fact]
    public void Render_refuses_an_unresolved_token()
    {
        var failure = Assert.ThrowsAny<RefusalException>(() =>
            PublishCommands.Render(Template, CompleteSets().Take(3).ToList(), Fixtures.Image));
        failure.Message.Should().Contain("unresolved template tokens");
        failure.Message.Should().Contain("REPLACE_ROLE_ID_SECRET_ARN");
    }

    [Fact]
    public void Render_refuses_a_token_the_template_does_not_have()
    {
        var sets = CompleteSets();
        sets.Add(new KeyValuePair<string, string>("REPLACE_NOT_A_TOKEN", "x"));
        var failure = Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(Template, sets, Fixtures.Image));
        failure.Message.Should().Contain("tokens not present in the template");
        failure.Message.Should().Contain("REPLACE_NOT_A_TOKEN");
    }

    [Fact]
    public void Render_refuses_the_reserved_image_tokens_through_set()
    {
        var sets = CompleteSets();
        sets.Add(new KeyValuePair<string, string>("REPLACE_APPROVED_DIGEST", "x"));
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(Template, sets, Fixtures.Image))
            .Message.Should().Contain("set with --image");
    }

    [Fact]
    public void Render_refuses_a_duplicate_set() =>
        Assert.ThrowsAny<RefusalException>(() =>
            PublishCommands.ParseSets(new[] { "REPLACE_REGION=a", "REPLACE_REGION=b" }))
            .Message.Should().Contain("duplicate --set");

    [Fact]
    public void Render_refuses_an_empty_value() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.ParseSets(new[] { "REPLACE_REGION=  " }))
            .Message.Should().Contain("must not be empty");

    [Fact]
    public void Render_refuses_a_set_without_an_equals_sign() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.ParseSets(new[] { "REPLACE_REGION" }))
            .Message.Should().Contain("TOKEN=VALUE");

    [Fact]
    public void Render_refuses_a_malformed_arn_in_an_arn_token()
    {
        var sets = CompleteSets();
        sets[2] = new KeyValuePair<string, string>("REPLACE_EXECUTION_ROLE_ARN", "not-an-arn");
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(Template, sets, Fixtures.Image))
            .Message.Should().Contain("well-formed ARN");
    }

    [Fact]
    public void Render_refuses_a_template_without_the_image_placeholder() =>
        Assert.ThrowsAny<RefusalException>(() =>
            PublishCommands.Render("{\"family\":\"x\"}", new List<KeyValuePair<string, string>>(), Fixtures.Image))
            .Message.Should().Contain("expected image placeholder");

    [Fact]
    public void Render_refuses_a_document_that_is_not_valid_json_after_substitution() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(
            """{"image": "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST", broken""",
            new List<KeyValuePair<string, string>>(), Fixtures.Image)).Message.Should().Contain("not valid JSON");

    [Fact]
    public void Render_refuses_a_task_with_no_containers() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(
            """{"containerDefinitions": [], "x": "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST"}""",
            new List<KeyValuePair<string, string>>(), Fixtures.Image))
            .Message.Should().Contain("no containerDefinitions");

    [Fact]
    public void Render_refuses_a_container_left_on_a_mutable_tag() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(
            """
            {"containerDefinitions": [{"name": "app", "image": "repo:latest"}],
             "x": "REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST"}
            """,
            new List<KeyValuePair<string, string>>(), Fixtures.Image))
            .Message.Should().Contain("not a digest reference");

    [Fact]
    public void Render_never_echoes_a_supplied_value()
    {
        // ARNs and URLs are identifiers, but the discipline is uniform: a refusal names the token.
        var sets = CompleteSets();
        sets.Add(new KeyValuePair<string, string>("REPLACE_NOT_A_TOKEN", "https://secret.internal/x"));
        var failure = Assert.ThrowsAny<RefusalException>(() => PublishCommands.Render(Template, sets, Fixtures.Image));
        failure.Message.Should().NotContain("secret.internal");
    }

    [Fact]
    public void Print_tokens_lists_the_requireable_tokens_without_rendering()
    {
        using var directory = new TemporaryDirectory();
        var template = directory.Write("task.template.json", Template);
        using var console = new ConsoleCapture();
        PublishCommands.RenderTask(Args("--template", template, "--print-tokens")).Should().Be(ExitCodes.Ok);
        console.Lines.Should().Contain("REPLACE_REGION");
        console.Lines.Should().NotContain("REPLACE_APPROVED_DIGEST");
        console.Error.Should().Contain("reserved (set with --image)");
    }

    [Fact]
    public void Rendering_without_an_output_path_is_refused()
    {
        using var directory = new TemporaryDirectory();
        var template = directory.Write("task.template.json", Template);
        using var console = new ConsoleCapture();
        Run("render-task", "--template", template, "--image", Fixtures.Image)
            .Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("--output");
    }

    // ── task-audit ───────────────────────────────────────────────────────────────────────

    [Fact]
    public void Audit_accepts_a_rendered_task()
    {
        var rendered = PublishCommands.Render(Template, CompleteSets(), Fixtures.Image);
        PublishCommands.AuditTask(rendered);
        PublishCommands.AuditTask(rendered, Fixtures.Image);
    }

    [Fact]
    public void Audit_refuses_an_unresolved_token() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.AuditTask(
            """{"containerDefinitions":[{"name":"app","image":"REPLACE_X@sha256:abc"}]}"""))
            .Message.Should().Contain("unresolved configuration");

    [Fact]
    public void Audit_refuses_a_container_not_pinned_to_the_expected_digest() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.AuditTask(
            $$"""{"containerDefinitions":[{"name":"app","image":"{{Fixtures.Image}}"}]}""",
            "other/image@sha256:" + new string('b', 64))).Message.Should().Contain("not pinned to the digest");

    [Fact]
    public void Audit_refuses_a_short_digest() =>
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.AuditTask(
            """{"containerDefinitions":[{"name":"app","image":"repo@sha256:abc"}]}"""))
            .Message.Should().Contain("Digest required");

    [Fact]
    public void Task_summary_lists_secret_names_without_their_values()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("rendered.json", PublishCommands.Render(Template, CompleteSets(), Fixtures.Image));
        using var console = new ConsoleCapture();
        PublishCommands.TaskSummary(Args("--task", path, "--image", Fixtures.Image, "--commit", Fixtures.Commit))
            .Should().Be(ExitCodes.Ok);
        var summary = JsonNode.Parse(console.Out)!;
        summary["family"]!.GetValue<string>().Should().Be("onboarding-api");
        summary["secretNames"]!.AsArray().Should().ContainSingle();
        summary["secretNames"]!.AsArray()[0]!.GetValue<string>().Should().Be("VAULT_ROLE_ID");
        console.Out.Should().NotContain(Arn, "an ARN is an identifier but the summary stays minimal");
    }

    // ── metadata ─────────────────────────────────────────────────────────────────────────

    private static Dictionary<string, string> PushEnvironment(string commit = Fixtures.Commit) =>
        new(StringComparer.Ordinal)
        {
            ["EVENT_NAME"] = "push",
            ["HEAD_SHA"] = commit,
            ["REF_NAME"] = "devops",
            ["REPOSITORY"] = "Agrovesto/onboarding-as-a-service",
            ["RUN_ID"] = "42",
            ["SERVER_URL"] = "https://github.com",
        };

    [Fact]
    public void Metadata_derives_identity_from_a_push()
    {
        var now = new DateTime(2026, 3, 4, 5, 6, 7, DateTimeKind.Utc);
        var record = BuildCommands.Build(PushEnvironment(), now);
        record["commit"].Should().Be(Fixtures.Commit);
        record["commit_short"].Should().Be(Fixtures.Commit.Substring(0, 8));
        record["branch"].Should().Be("devops");
        record["version"].Should().Be($"0.0.0-devops.{Fixtures.Commit.Substring(0, 8)}");
        record["build_timestamp"].Should().Be("2026-03-04T05:06:07Z");
        record["is_push"].Should().Be(true);
        record["is_pull_request"].Should().Be(false);
        record["run_url"].Should().Be("https://github.com/Agrovesto/onboarding-as-a-service/actions/runs/42");
        record["pull_request"].Should().BeNull();
    }

    [Fact]
    public void Metadata_uses_the_pull_request_head_not_the_synthetic_merge_commit()
    {
        var environment = PushEnvironment();
        environment["EVENT_NAME"] = "pull_request";
        environment["HEAD_SHA"] = new string('9', 40);
        environment["PR_HEAD_SHA"] = Fixtures.OtherCommit;
        environment["PR_NUMBER"] = "17";
        var record = BuildCommands.Build(environment, DateTime.UtcNow);
        record["commit"].Should().Be(Fixtures.OtherCommit);
        record["branch"].Should().Be("pr-17");
        record["branch_sanitized"].Should().Be("pr-17");
        record["pull_request"].Should().Be("17");
        record["is_pull_request"].Should().Be(true);
    }

    [Fact]
    public void Metadata_refuses_a_pull_request_run_without_the_event_head()
    {
        var environment = PushEnvironment();
        environment["EVENT_NAME"] = "pull_request";
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Build(environment, DateTime.UtcNow))
            .Message.Should().Contain("PR head SHA");
    }

    [Theory]
    [InlineData("push")]
    [InlineData("workflow_dispatch")]
    [InlineData("workflow_call")]
    [InlineData("schedule")]
    [InlineData("merge_group")]
    public void Metadata_accepts_the_events_it_can_place(string eventName) =>
        BuildCommands.ResolveCommit(eventName, Fixtures.Commit, string.Empty).Should().Be(Fixtures.Commit);

    [Theory]
    [InlineData("release")]
    [InlineData("")]
    [InlineData("issues")]
    public void Metadata_refuses_an_event_it_cannot_place(string eventName) =>
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.ResolveCommit(eventName, Fixtures.Commit, string.Empty))
            .Message.Should().Contain("unhandled triggering event");

    [Fact]
    public void Metadata_refuses_a_revision_that_is_not_40_lowercase_hex()
    {
        var environment = PushEnvironment("ABC123");
        var failure = Assert.ThrowsAny<RefusalException>(() => BuildCommands.Build(environment, DateTime.UtcNow));
        failure.Message.Should().Contain("not 40 lowercase hex characters");
        failure.Message.Should().NotContain("ABC123");
    }

    [Fact]
    public void Metadata_refuses_a_version_prefix_that_is_not_numeric()
    {
        var environment = PushEnvironment();
        environment["VERSION_PREFIX"] = "v1";
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Build(environment, DateTime.UtcNow))
            .Message.Should().Contain("VERSION_PREFIX");
    }

    [Theory]
    [InlineData("feature/JIRA-12_x", "feature-jira-12_x")]
    [InlineData("--weird--", "weird")]
    [InlineData("", "unknown")]
    [InlineData("!!!", "unknown")]
    [InlineData("UPPER", "upper")]
    public void Metadata_sanitizes_a_branch_into_a_tag_safe_form(string value, string expected) =>
        BuildCommands.Sanitize(value).Should().Be(expected);

    [Fact]
    public void Metadata_labels_carry_the_revision_and_its_verification()
    {
        var record = BuildCommands.Build(PushEnvironment(), DateTime.UtcNow);
        var labels = (SortedDictionary<string, object?>)record["labels"]!;
        labels["org.opencontainers.image.revision"].Should().Be(Fixtures.Commit);
        labels["org.opencontainers.image.title"].Should().Be("onboarding-api");
        labels.Should().ContainKey("org.opencontainers.image.revision.verified");
        labels.Should().ContainKey("org.opencontainers.image.url");
    }

    [Fact]
    public void Metadata_outputs_are_single_line_and_the_labels_use_a_heredoc()
    {
        var lines = BuildCommands.OutputLines(BuildCommands.Build(PushEnvironment(), DateTime.UtcNow));
        lines.Should().Contain($"sha_full={Fixtures.Commit}");
        lines.Should().Contain($"sha_short={Fixtures.Commit.Substring(0, 8)}");
        lines.Should().Contain("oci_labels<<BUILD_METADATA_EOF");
        lines.Should().EndWith("BUILD_METADATA_EOF\n");
        // Every label line must be a complete assignment, or the heredoc would swallow a job output.
        var labels = lines.Substring(lines.IndexOf("oci_labels<<", StringComparison.Ordinal));
        foreach (var line in labels.Split('\n').Skip(1).Where(line => line.Length > 0))
        {
            if (line == "BUILD_METADATA_EOF")
            {
                continue;
            }

            line.Should().MatchRegex(@"^org\.opencontainers\.image\.[a-z.]+=.+$");
        }
    }

    [Fact]
    public void Metadata_confirms_the_revision_is_present_in_the_checkout()
    {
        // The checked-out HEAD exists by construction, and a value that cannot exist does not.
        BuildCommands.CommitIsInClone("0000000000000000000000000000000000000000", Repo.Path).Should().BeFalse();
    }

    [Fact]
    public void Metadata_refuses_an_unknown_option()
    {
        using var console = new ConsoleCapture();
        Run("metadata", "--nope", "x").Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("--nope");
    }

    [Fact]
    public void The_environment_contract_is_printable_without_deriving_anything()
    {
        using var console = new ConsoleCapture();
        BuildCommands.Metadata(Args("--print-env-contract")).Should().Be(ExitCodes.Ok);
        console.Out.Should().Contain("HEAD_SHA=${{ github.sha }}");
        console.Out.Should().Contain("PR_HEAD_SHA=${{ github.event.pull_request.head.sha }}");
    }

    // ── coverage-gate ────────────────────────────────────────────────────────────────────

    [Fact]
    public void Coverage_accepts_a_full_report_over_the_required_scope()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("coverage.cobertura.xml", Fixtures.Cobertura(100, 100, 40, 40));
        BuildCommands.Verify(path);
    }

    [Fact]
    public void Coverage_accepts_exactly_the_threshold()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", Fixtures.Cobertura(200, 190, 200, 190));
        BuildCommands.Verify(path);
    }

    [Theory]
    [InlineData(100, 94, 100, 100)]
    [InlineData(100, 100, 100, 94)]
    [InlineData(0, 0, 100, 100)]
    [InlineData(100, 100, 0, 0)]
    public void Coverage_refuses_a_rate_below_the_threshold_or_an_empty_one(
        int lines, int covered, int branches, int branchesCovered)
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", Fixtures.Cobertura(lines, covered, branches, branchesCovered));
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Verify(path))
            .Message.Should().Contain("below 95% or empty");
    }

    [Fact]
    public void Coverage_refuses_a_report_that_omits_an_operational_module()
    {
        using var directory = new TemporaryDirectory();
        // A report that only names one of the eleven says the filter or the assembly changed.
        var path = directory.Write("c.xml", Fixtures.Cobertura(100, 100, 10, 10,
            new[] { "NomaOS.Onboarding.API.HealthChecks.SelfLivenessHealthCheck" }));
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Verify(path))
            .Message.Should().Contain("omits an operational module");
    }

    [Fact]
    public void Coverage_names_the_operational_modules_it_cannot_find()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", Fixtures.Cobertura(100, 100, 10, 10,
            new[]
            {
                "NomaOS.Onboarding.API.HealthChecks.SelfLivenessHealthCheck",
                "NomaOS.Onboarding.API.Extensions.OpenTelemetryExtensions",
            }));

        var refusal = Assert.ThrowsAny<RefusalException>(() => BuildCommands.Verify(path));

        // Eleven modules are required, so the refusal has to say which of them are absent, and how
        // much of the assembly the report did cover, or the filter cannot be reconciled with it.
        refusal.Message.Should().Contain("VaultSettings");
        refusal.Message.Should().Contain("SafeJsonFormatter");
        refusal.Message.Should().Contain("RequestLoggingExtensions");
        refusal.Message.Should().Contain("2 class(es)");
        refusal.Message.Should().NotContain("SelfLivenessHealthCheck", "that module is in the report");
    }

    [Fact]
    public void Coverage_refuses_a_report_with_no_classes_at_all()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", Fixtures.Cobertura(100, 100, 10, 10, Array.Empty<string>()));
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Verify(path))
            .Message.Should().Contain("omits an operational module");
    }

    [Fact]
    public void Coverage_refuses_a_report_that_is_not_xml()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", "not xml at all");
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Verify(path))
            .Message.Should().Contain("not valid XML");
    }

    [Fact]
    public void Coverage_accepts_a_suffix_match_because_coverlet_qualifies_class_names()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("c.xml", Fixtures.Cobertura(100, 100, 10, 10,
            BuildCommands.RequiredCoverageClasses.Select(name => "Some.Namespace.Prefix." + name)));
        BuildCommands.Verify(path);
    }

    // ── dependency-gate ──────────────────────────────────────────────────────────────────

    [Fact]
    public void Dependencies_accept_a_clean_audit() =>
        BuildCommands.Audit(JsonNode.Parse("""
            {"problems": [], "projects": [{"path": "API/NomaOS.Onboarding.API.csproj",
              "frameworks": [{"framework": "net10.0",
                "topLevelPackages": [{"id": "Serilog", "resolvedVersion": "4.0.0", "vulnerabilities": []}],
                "transitivePackages": []}]}]}
            """));

    [Fact]
    public void Dependencies_refuse_a_vulnerable_top_level_package() =>
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Audit(JsonNode.Parse("""
            {"projects": [{"frameworks": [{"topLevelPackages":
              [{"id": "X", "vulnerabilities": [{"severity": "High"}]}]}]}]}
            """))).Message.Should().Contain("Vulnerable dependency detected");

    [Fact]
    public void Dependencies_refuse_a_vulnerable_transitive_package() =>
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Audit(JsonNode.Parse("""
            {"projects": [{"frameworks": [{"transitivePackages":
              [{"id": "X", "vulnerabilities": [{"severity": "Critical"}]}]}]}]}
            """))).Message.Should().Contain("Vulnerable dependency detected");

    /// <summary>
    /// The refusal has to be actionable. Naming only the first flagged package would leave an
    /// operator to rerun the audit to find the rest, and a package whose report entry omits a version
    /// or a severity still has to be identifiable.
    /// </summary>
    [Fact]
    public void Dependencies_name_every_flagged_package_with_its_version_and_severity()
    {
        var refusal = Assert.ThrowsAny<RefusalException>(() => BuildCommands.Audit(JsonNode.Parse(
            """
            {"projects": [{"path": "API/NomaOS.Onboarding.API.csproj", "frameworks": [{
                "framework": "net10.0",
                "topLevelPackages": [
                  {"id": "OpenTelemetry.Api", "resolvedVersion": "1.11.2",
                   "vulnerabilities": [{"severity": "Moderate"}]},
                  {"id": "NoVersionOrSeverity", "vulnerabilities": [{}]},
                  {"id": "Serilog", "resolvedVersion": "4.2.0", "vulnerabilities": []}],
                "transitivePackages": [
                  {"id": "System.Security.Cryptography.Pkcs", "requestedVersion": "9.0.11",
                   "vulnerabilities": [{"severity": "High"}, {"severity": "Moderate"}]}]}]}]}
            """)));

        refusal.Message.Should().Contain("Vulnerable dependency detected");
        refusal.Message.Should().Contain("API/NomaOS.Onboarding.API.csproj: OpenTelemetry.Api 1.11.2 (Moderate)");
        refusal.Message.Should().Contain("System.Security.Cryptography.Pkcs 9.0.11 (High/Moderate)");
        refusal.Message.Should().Contain("API/NomaOS.Onboarding.API.csproj: NoVersionOrSeverity unknown");
        refusal.Message.Should().NotContain("Serilog");
    }

    [Fact]
    public void Dependencies_refuse_an_empty_project_list_because_that_is_not_a_pass() =>
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Audit(JsonNode.Parse("""{"projects": []}""")))
            .Message.Should().Contain("Missing dependency audit results");

    [Fact]
    public void Dependencies_refuse_a_report_that_flagged_problems() =>
        Assert.ThrowsAny<RefusalException>(() => BuildCommands.Audit(JsonNode.Parse("""
            {"problems": ["could not restore"], "projects": [{"frameworks": []}]}
            """))).Message.Should().Contain("Dependency audit reported problems");

    // ── verify-image / publish-manifest ──────────────────────────────────────────────────

    private static string Inspection(string revision, string architecture, string digestReference,
        bool verified = true) => $$"""
        [{"Architecture": "{{architecture}}", "Os": "linux",
          "RepoDigests": ["{{digestReference}}"],
          "Config": {
            "Labels": {
              "org.opencontainers.image.revision": "{{revision}}",
              "org.opencontainers.image.revision.verified": "{{(verified ? "true" : "false")}}"
            }
          }
        }]
        """;

    [Fact]
    public void Verify_image_accepts_an_image_carrying_its_revision()
    {
        using var directory = new TemporaryDirectory();
        var capture = directory.Write("inspect.json",
            Inspection(Fixtures.Commit, "arm64", "repository/onboarding-api@" + Fixtures.Digest));
        using var console = new ConsoleCapture();
        PublishCommands.VerifyImage(Args("--image", "onboarding:arm64", "--commit", Fixtures.Commit,
                "--architecture", "arm64", "--inspect-json", capture))
            .Should().Be(ExitCodes.Ok);
        console.LastJson!["result"]!.GetValue<string>().Should().Be("passed");
    }

    [Fact]
    public void Verify_image_reports_every_problem_it_finds()
    {
        using var directory = new TemporaryDirectory();
        var capture = directory.Write("inspect.json",
            Inspection(Fixtures.OtherCommit, "amd64", "repository/onboarding-api@" + Fixtures.Digest, verified: false));
        using var console = new ConsoleCapture();
        PublishCommands.VerifyImage(Args("--image", "onboarding:arm64", "--commit", Fixtures.Commit,
                "--architecture", "arm64", "--inspect-json", capture))
            .Should().Be(ExitCodes.Failed);
        var problems = console.LastJson!["problems"]!.AsArray().Select(node => node!.GetValue<string>());
        problems.Should().HaveCount(3);
    }

    [Fact]
    public void Publish_manifest_writes_the_record_of_what_was_pushed()
    {
        using var directory = new TemporaryDirectory();
        var capture = directory.Write("inspect.json", Inspection(Fixtures.Commit, "arm64",
            "123456789012.dkr.ecr.eu-west-1.amazonaws.com/onboarding-api@" + Fixtures.Digest));
        var output = directory.File("release.json");
        using var console = new ConsoleCapture();
        PublishCommands.PublishManifest(Args("--repository",
                "123456789012.dkr.ecr.eu-west-1.amazonaws.com/onboarding-api",
                "--commit", Fixtures.Commit, "--platform", "linux/arm64", "--version", "0.0.0-devops.0123",
                "--build-timestamp", "2026-03-04T05:06:07Z", "--run-url", "https://github.com/x/actions/runs/1",
                "--environment", "dev", "--output", output, "--inspect-json", capture))
            .Should().Be(ExitCodes.Ok);

        var manifest = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        manifest["image"]!.GetValue<string>().Should().Be(Fixtures.Image);
        manifest["digest"]!.GetValue<string>().Should().Be(Fixtures.Digest);
        manifest["tag"]!.GetValue<string>().Should().Contain(Fixtures.Commit);
        // Publishing a candidate is not acceptance; staging records that separately.
        manifest["staging_accepted"]!.GetValue<bool>().Should().BeFalse();
        manifest.ContainsKey("deployed").Should().BeFalse();
        console.LastJson!["published"]!.GetValue<string>().Should().Be(Fixtures.Image);
    }

    [Fact]
    public void Publish_manifest_refuses_an_ambiguous_digest()
    {
        using var directory = new TemporaryDirectory();
        var capture = directory.Write("inspect.json", """
            [{"Architecture": "arm64", "Os": "linux",
              "RepoDigests": ["repo@sha256:aaaa", "repo@sha256:bbbb"],
              "Config": {"Labels": {}}}]
            """);
        using var console = new ConsoleCapture();
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.PublishManifest(Args(
                "--repository", "repo", "--commit", Fixtures.Commit, "--environment", "dev",
                "--output", directory.File("release.json"), "--inspect-json", capture)))
            .Message.Should().Contain("exactly one published digest");
    }

    [Fact]
    public void Publish_manifest_refuses_an_image_that_does_not_carry_the_commit()
    {
        using var directory = new TemporaryDirectory();
        var capture = directory.Write("inspect.json",
            Inspection(Fixtures.OtherCommit, "arm64", "repo@" + Fixtures.Digest));
        Assert.ThrowsAny<RefusalException>(() => PublishCommands.PublishManifest(Args(
                "--repository", "repo", "--commit", Fixtures.Commit, "--environment", "production",
                "--output", directory.File("release.json"), "--inspect-json", capture)))
            .Message.Should().Contain("does not carry the revision");
    }

    // ── probe-summary / verify-verdict ───────────────────────────────────────────────────

    [Fact]
    public void A_probe_summary_keeps_only_the_contracted_fields()
    {
        var summary = DeployCommands.SummarizeProbe("readiness",
            """
            {"status":"Healthy","ready":true,"gitSha":"abc","slot":"ecs","service":{"name":"api"},
             "checks":[{"name":"vault","status":"Healthy"}],"connectionString":"secret"}
            """);
        summary!["gitSha"].Should().Be("abc");
        summary!["slot"].Should().Be("ecs");
        summary!["ready"].Should().Be(true);
        summary!.ContainsKey("checks").Should().BeFalse();
        System.Text.Json.JsonSerializer.Serialize(summary).Should().NotContain("secret");
    }

    [Fact]
    public void A_probe_summary_prefers_the_nested_service_identity()
    {
        var summary = DeployCommands.SummarizeProbe("status",
            """{"status":"Healthy","gitSha":"outer","service":{"gitSha":"inner","slot":"ecs"}}""");
        summary!["gitSha"].Should().Be("inner");
    }

    [Fact]
    public void A_probe_summary_reports_a_body_that_is_not_an_object()
    {
        using var console = new ConsoleCapture();
        DeployCommands.SummarizeProbe("readiness", "not json").Should().BeNull();
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("did not return a JSON object");
    }

    [Fact]
    public void A_probe_summary_reports_a_json_array_body()
    {
        using var console = new ConsoleCapture();
        DeployCommands.SummarizeProbe("readiness", "[1,2]").Should().BeNull();
        console.LastJson!["result"]!.GetValue<string>().Should().Be("failed");
    }

    [Fact]
    public void The_readiness_verdict_passes_on_a_matching_identity()
    {
        var summary = System.Text.Json.JsonSerializer.Serialize(DeployCommands.SummarizeProbe("readiness",
            Fixtures.ReadyBody(slot: "ecs")));
        using var console = new ConsoleCapture();
        DeployCommands.VerifyVerdict(Args("--probe", "readiness", "--summary", summary,
                "--expected-commit", Fixtures.Commit, "--expected-slot", "ecs"))
            .Should().Be(ExitCodes.Ok);
        console.LastJson!["result"]!.GetValue<string>().Should().Be("passed");
    }

    [Fact]
    public void The_readiness_verdict_fails_on_a_stable_service_running_the_wrong_commit()
    {
        var summary = System.Text.Json.JsonSerializer.Serialize(DeployCommands.SummarizeProbe("readiness",
            Fixtures.ReadyBody(commit: Fixtures.OtherCommit, slot: "ecs")));
        using var console = new ConsoleCapture();
        DeployCommands.VerifyVerdict(Args("--probe", "readiness", "--summary", summary,
                "--expected-commit", Fixtures.Commit, "--expected-slot", "ecs"))
            .Should().Be(ExitCodes.Failed);
        console.LastJson!["problems"]!.AsArray()[0]!.GetValue<string>()
            .Should().Contain("does not match the released revision");
    }

    [Fact]
    public void The_readiness_verdict_fails_when_ready_is_not_true()
    {
        var summary = System.Text.Json.JsonSerializer.Serialize(DeployCommands.SummarizeProbe("readiness",
            Fixtures.ReadyBody(slot: "ecs", ready: false)));
        using var console = new ConsoleCapture();
        DeployCommands.VerifyVerdict(Args("--probe", "readiness", "--summary", summary,
                "--expected-commit", Fixtures.Commit, "--expected-slot", "ecs"))
            .Should().Be(ExitCodes.Failed);
        console.LastJson!["problems"]!.AsArray().Should().HaveCount(1);
    }

    [Fact]
    public void The_status_verdict_does_not_require_readiness()
    {
        var body = $$"""{"status":"Healthy","gitSha":"{{Fixtures.Commit}}","slot":"ecs"}""";
        var summary = System.Text.Json.JsonSerializer.Serialize(DeployCommands.SummarizeProbe("status", body));
        using var console = new ConsoleCapture();
        DeployCommands.VerifyVerdict(Args("--probe", "status", "--summary", summary,
                "--expected-commit", Fixtures.Commit, "--expected-slot", "ecs"))
            .Should().Be(ExitCodes.Ok);
        console.LastJson!["problems"]!.AsArray().Should().BeEmpty();
    }

    [Fact]
    public void An_unknown_probe_is_refused() =>
        Assert.ThrowsAny<RefusalException>(() => DeployCommands.VerifyVerdict(Args(
                "--probe", "liveness", "--summary", "{}",
                "--expected-commit", Fixtures.Commit, "--expected-slot", "ecs")))
            .Message.Should().Contain("readiness or status");

    // ── smoke-assert / logs-assert / json-array ──────────────────────────────────────────

    [Fact]
    public void The_smoke_contract_accepts_a_live_process_with_unreachable_dependencies()
    {
        using var directory = new TemporaryDirectory();
        var live = directory.Write("live.json", """{"status":"Healthy","checks":[{"name":"self"}]}""");
        var ready = directory.Write("ready.json",
            """
            {"status":"Unavailable","ready":false,"checks":[{"name":"sqlserver"},{"name":"redis"},
             {"name":"vault"}]}
            """);
        using var console = new ConsoleCapture();
        DeployCommands.SmokeAssert(Args("--live", live, "--ready", ready)).Should().Be(ExitCodes.Ok);
        console.LastJson!["checks"]!.AsArray().Should().HaveCount(3);
    }

    [Fact]
    public void The_smoke_contract_refuses_a_ready_response_that_reports_ready()
    {
        using var directory = new TemporaryDirectory();
        var live = directory.Write("live.json", """{"checks":[{"name":"self"}]}""");
        var ready = directory.Write("ready.json",
            """{"ready":true,"checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}""");
        using var console = new ConsoleCapture();
        DeployCommands.SmokeAssert(Args("--live", live, "--ready", ready)).Should().Be(ExitCodes.Failed);
        console.LastJson!["problems"]!.AsArray()[0]!.GetValue<string>().Should().Contain("must be refused");
    }

    [Fact]
    public void The_smoke_contract_refuses_a_missing_dependency_check()
    {
        using var directory = new TemporaryDirectory();
        var live = directory.Write("live.json", """{"checks":[{"name":"self"}]}""");
        var ready = directory.Write("ready.json", """{"ready":false,"checks":[{"name":"sqlserver"}]}""");
        using var console = new ConsoleCapture();
        DeployCommands.SmokeAssert(Args("--live", live, "--ready", ready)).Should().Be(ExitCodes.Failed);
        console.LastJson!["problems"]!.AsArray().Should().HaveCount(2);
    }

    [Fact]
    public void The_smoke_contract_refuses_a_liveness_body_without_the_process_check()
    {
        using var directory = new TemporaryDirectory();
        var live = directory.Write("live.json", """{"checks":[{"name":"uptime"}]}""");
        var ready = directory.Write("ready.json",
            """{"ready":false,"checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}""");
        using var console = new ConsoleCapture();
        DeployCommands.SmokeAssert(Args("--live", live, "--ready", ready)).Should().Be(ExitCodes.Failed);
    }

    [Fact]
    public void Logs_assert_accepts_one_json_object_per_line()
    {
        var previous = Console.In;
        Console.SetIn(new StringReader("{\"a\":1}\n{\"b\":2}\n\n"));
        try
        {
            using var console = new ConsoleCapture();
            DeployCommands.LogsAssert(Args()).Should().Be(ExitCodes.Ok);
            console.LastJson!["lines"]!.GetValue<int>().Should().Be(2);
        }
        finally
        {
            Console.SetIn(previous);
        }
    }

    [Fact]
    public void Logs_assert_refuses_a_line_that_is_not_json()
    {
        var previous = Console.In;
        Console.SetIn(new StringReader("{\"a\":1}\ninfo: plain text\n"));
        try
        {
            using var console = new ConsoleCapture();
            DeployCommands.LogsAssert(Args()).Should().Be(ExitCodes.Failed);
            console.LastJson!["lineNumber"]!.GetValue<int>().Should().Be(2);
        }
        finally
        {
            Console.SetIn(previous);
        }
    }

    [Fact]
    public void Logs_assert_refuses_a_line_that_is_json_but_not_an_object()
    {
        var previous = Console.In;
        Console.SetIn(new StringReader("[1,2]\n"));
        try
        {
            using var console = new ConsoleCapture();
            DeployCommands.LogsAssert(Args()).Should().Be(ExitCodes.Failed);
        }
        finally
        {
            Console.SetIn(previous);
        }
    }

    [Fact]
    public void Logs_assert_refuses_silence()
    {
        var previous = Console.In;
        Console.SetIn(new StringReader("\n\n"));
        try
        {
            using var console = new ConsoleCapture();
            DeployCommands.LogsAssert(Args("--minimum", "1")).Should().Be(ExitCodes.Failed);
            console.LastJson!["reason"]!.GetValue<string>().Should().Contain("no structured log lines");
        }
        finally
        {
            Console.SetIn(previous);
        }
    }

    [Fact]
    public void Json_array_prints_one_line_per_element()
    {
        using var console = new ConsoleCapture();
        DeployCommands.JsonArray(Args("--json", """["arn:aws:x", "ACTIVE", null, 7]"""))
            .Should().Be(ExitCodes.Ok);
        console.RawLines.Should().Equal("arn:aws:x", "ACTIVE", string.Empty, "7");
    }

    [Fact]
    public void Json_array_refuses_an_object() =>
        Assert.ThrowsAny<RefusalException>(() => DeployCommands.JsonArray(Args("--json", "{\"a\":1}")))
            .Message.Should().Contain("not a JSON array");

    // ── seed-route ───────────────────────────────────────────────────────────────────────

    [Fact]
    public void Seeding_a_route_points_at_no_slot()
    {
        using var directory = new TemporaryDirectory();
        using var console = new ConsoleCapture();
        DeployCommands.SeedRoute(Args("--vhost", "staging.example.test", "--state", directory.Path))
            .Should().Be(ExitCodes.Ok);
        var route = File.ReadAllText(directory.File("routes/onboarding.conf"));
        route.Should().Contain("onboarding-staging-unavailable:8080");
        route.Should().Contain("server_name staging.example.test;");
        console.LastJson!["result"]!.GetValue<string>().Should().Be("seeded");
    }

    [Fact]
    public void Seeding_is_idempotent_and_never_overwrites_a_live_route()
    {
        using var directory = new TemporaryDirectory();
        directory.Write("routes/onboarding.conf", "existing");
        using var console = new ConsoleCapture();
        DeployCommands.SeedRoute(Args("--vhost", "staging.example.test", "--state", directory.Path))
            .Should().Be(ExitCodes.Ok);
        File.ReadAllText(directory.File("routes/onboarding.conf")).Should().Be("existing");
        console.LastJson!["result"]!.GetValue<string>().Should().Be("present");
    }

    [Fact]
    public void Seeding_refuses_a_vhost_that_is_not_a_lowercase_hostname() =>
        Assert.ThrowsAny<RefusalException>(() =>
                DeployCommands.SeedRoute(Args("--vhost", "Not A Host", "--state", "/tmp")))
            .Message.Should().Contain("not in the accepted form");

    // ── release-record ───────────────────────────────────────────────────────────────────

    [Fact]
    public void A_staging_record_is_accepted_only_when_the_host_reported_a_verified_release()
    {
        using var directory = new TemporaryDirectory();
        directory.Write("ssm-result.json",
            $$"""
            {
              "result":"verified","action":"deploy","ssmStatus":"Success",
              "release":{
                "result":"verified","slot":"green","commit":"{{Fixtures.Commit}}"
              }
            }
            """);
        var output = directory.File("staging-release.json");
        DeployCommands.ReleaseRecord(Args("--kind", "staging", "--output", output, "--action", "deploy",
                "--commit", Fixtures.Commit, "--lookup-commit", Fixtures.OtherCommit, "--image", Fixtures.Image,
                "--kit-sha256", Fixtures.KitSha, "--instance-id", Fixtures.InstanceId,
                "--run-url", "https://github.com/x/actions/runs/1", "--invocation-result", "success",
                "--result-file", directory.File("ssm-result.json")))
            .Should().Be(ExitCodes.Ok);
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["verified"]!.GetValue<bool>().Should().BeTrue();
        record["staging_accepted"]!.GetValue<bool>().Should().BeTrue();
        record["ssm_status"]!.GetValue<string>().Should().Be("Success");
        record["host_report"]!["slot"]!.GetValue<string>().Should().Be("green");
    }

    [Fact]
    public void A_green_invocation_without_a_host_report_is_not_an_acceptance()
    {
        using var directory = new TemporaryDirectory();
        directory.Write("ssm-result.json", """{"result":"verified","ssmStatus":"Success"}""");
        var output = directory.File("staging-release.json");
        DeployCommands.ReleaseRecord(Args("--kind", "staging", "--output", output, "--action", "deploy",
                "--lookup-commit", Fixtures.Commit, "--kit-sha256", Fixtures.KitSha,
                "--instance-id", Fixtures.InstanceId, "--result-file", directory.File("ssm-result.json")));
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["staging_accepted"]!.GetValue<bool>().Should().BeFalse();
        record["host_report"].Should().BeNull();
    }

    [Fact]
    public void A_missing_host_result_leaves_the_record_unverified_rather_than_failing()
    {
        using var directory = new TemporaryDirectory();
        var output = directory.File("staging-release.json");
        DeployCommands.ReleaseRecord(Args("--kind", "staging", "--output", output, "--action", "status",
                "--lookup-commit", Fixtures.Commit, "--kit-sha256", Fixtures.KitSha,
                "--instance-id", Fixtures.InstanceId, "--result-file", directory.File("absent.json")));
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["verified"]!.GetValue<bool>().Should().BeFalse();
        record["staging_accepted"]!.GetValue<bool>().Should().BeFalse();
    }

    [Fact]
    public void A_production_record_is_deployed_only_when_the_job_succeeded()
    {
        using var directory = new TemporaryDirectory();
        var output = directory.File("deployment.json");
        DeployCommands.ReleaseRecord(Args("--kind", "production", "--output", output, "--image", Fixtures.Image,
            "--commit", Fixtures.Commit, "--previous-arn",
            "arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:7", "--outcome", "success",
            "--run-url", "https://github.com/x/actions/runs/2"));
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["deployed"]!.GetValue<bool>().Should().BeTrue();
        record["externally_verified"]!.GetValue<bool>().Should().BeTrue();
        record["target"]!.GetValue<string>().Should().Be("ecs");
    }

    [Fact]
    public void A_failed_production_job_is_recorded_as_not_deployed()
    {
        using var directory = new TemporaryDirectory();
        var output = directory.File("deployment.json");
        DeployCommands.ReleaseRecord(Args("--kind", "production", "--output", output, "--image", string.Empty,
            "--commit", string.Empty, "--previous-arn", string.Empty, "--outcome", "failure",
            "--run-url", "https://github.com/x/actions/runs/2"));
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["deployed"]!.GetValue<bool>().Should().BeFalse();
        record["image"].Should().BeNull();
    }

    [Fact]
    public void A_rollback_record_reads_the_last_json_line_of_the_script_output()
    {
        using var directory = new TemporaryDirectory();
        // A successful rollback emits two JSON lines; only the second is the report.
        directory.Write("rollback-result.json",
            """{"result":"planned"}""" + "\n"
            + $$"""{"result":"rolled_back","revision":"onboarding-api:6","commit":"{{Fixtures.OtherCommit}}","digest":"{{Fixtures.Digest}}"}""");
        var output = directory.File("rollback.json");
        DeployCommands.ReleaseRecord(Args("--kind", "rollback", "--output", output, "--target", string.Empty,
            "--outcome", "success", "--run-url", "https://github.com/x/actions/runs/3",
            "--result-file", directory.File("rollback-result.json")));
        var record = JsonNode.Parse(File.ReadAllText(output))!.AsObject();
        record["revision"]!.GetValue<string>().Should().Be("onboarding-api:6");
        record["commit"]!.GetValue<string>().Should().Be(Fixtures.OtherCommit);
        record["rolled_back"]!.GetValue<bool>().Should().BeTrue();
        record["requested_target"]!.GetValue<string>().Should().Be("previous revision");
    }

    [Fact]
    public void An_unknown_record_kind_is_refused() =>
        Assert.ThrowsAny<RefusalException>(() => DeployCommands.ReleaseRecord(
                Args("--kind", "canary", "--output", "/tmp/x.json")))
            .Message.Should().Contain("staging, production or rollback");

    // ── emit-deploy-tree ─────────────────────────────────────────────────────────────────
    //
    // The kit builder and scripts/security.sh both depend on this command, and the definitions it
    // writes are what a host actually runs, so "wrote something" is not enough: the bytes have to
    // equal the compiled ones, a re-run has to be safe, and a hand-edited tree has to be refused
    // rather than quietly overwritten.

    /// <summary>
    /// The bytes a definition ships as, which is what EmitTree writes. Compared in preference to the
    /// raw constant because the shipped form is newline-terminated and the literal is not.
    /// </summary>
    private static string Shipped(string relative) =>
        DeployDefinitions.All.Single(definition => definition.Relative == relative).Contents;

    [Fact]
    public void Emitting_the_deploy_tree_writes_every_definition_verbatim()
    {
        using var directory = new TemporaryDirectory();
        using var console = new ConsoleCapture();
        Run("emit-deploy-tree", "--output", directory.Path).Should().Be(ExitCodes.Ok);

        foreach (var (_, relative, contents) in DeployDefinitions.All)
        {
            var path = directory.File(relative);
            File.Exists(path).Should().BeTrue($"{relative} must be written");
            File.ReadAllText(path).Should().Be(contents, $"{relative} must be byte-identical");
        }

        var report = console.LastJson!;
        report["result"]!.GetValue<string>().Should().Be("emitted");
        report["root"]!.GetValue<string>().Should().Be(Path.GetFullPath(directory.Path));
        (report["files"] as JsonArray)!.Count.Should().Be(DeployDefinitions.All.Length);
    }

    [Fact]
    public void Emitting_twice_over_an_unchanged_tree_is_idempotent()
    {
        using var directory = new TemporaryDirectory();
        Run("emit-deploy-tree", "--output", directory.Path).Should().Be(ExitCodes.Ok);
        var before = DeployDefinitions.All.ToDictionary(definition => definition.Relative,
            definition => File.ReadAllText(directory.File(definition.Relative)));

        // Bootstrap and the security scan both re-run this against a tree that already exists; a
        // second run has to succeed and change nothing.
        Run("emit-deploy-tree", "--output", directory.Path).Should().Be(ExitCodes.Ok);

        foreach (var (relative, contents) in before)
        {
            File.ReadAllText(directory.File(relative)).Should().Be(contents);
        }
    }

    [Fact]
    public void A_definition_that_differs_is_refused_rather_than_silently_replaced()
    {
        using var directory = new TemporaryDirectory();
        // A hand-edited kit is an operator decision. Overwriting it unasked would hide the fact that
        // the host is no longer running the reviewed definition.
        directory.Write("compose/edge.yml", "services: {}\n");
        using var console = new ConsoleCapture();

        Run("emit-deploy-tree", "--output", directory.Path).Should().Be(ExitCodes.Refused);
        console.LastJson!["reason"]!.GetValue<string>().Should().Contain("compose/edge.yml");
        File.ReadAllText(directory.File("compose/edge.yml")).Should().Be("services: {}\n",
            "a refusal must not have changed anything");
    }

    [Fact]
    public void Force_replaces_a_differing_definition()
    {
        using var directory = new TemporaryDirectory();
        directory.Write("compose/edge.yml", "services: {}\n");
        Run("emit-deploy-tree", "--output", directory.Path, "--force").Should().Be(ExitCodes.Ok);
        File.ReadAllText(directory.File("compose/edge.yml")).Should().Be(Shipped("compose/edge.yml"));
    }

    [Fact]
    public void Emitting_requires_an_output_directory() =>
        Assert.ThrowsAny<RefusalException>(() => DeployDefinitions.EmitTree(Args()))
            .Message.Should().Contain("--output");

    [Fact]
    public void Emitting_rejects_an_option_it_does_not_implement() =>
        Assert.ThrowsAny<RefusalException>(() =>
                DeployDefinitions.EmitTree(Args("--output", "/tmp/unused", "--root", ".")))
            .Message.Should().Contain("--root");

    [Fact]
    public void The_nginx_config_is_world_readable_and_the_other_definitions_are_not()
    {
        if (OperatingSystem.IsWindows())
        {
            return; // Unix file modes are the whole point of this test.
        }

        using var directory = new TemporaryDirectory();
        Run("emit-deploy-tree", "--output", directory.Path).Should().Be(ExitCodes.Ok);

        // The edge container runs nginx unprivileged and mounts this file read-only, so "other" has
        // to be able to read it. The Compose files and the task template are read by this tool alone.
        File.GetUnixFileMode(directory.File("nginx/nginx.conf"))
            .HasFlag(UnixFileMode.OtherRead)
            .Should().BeTrue("the unprivileged edge must be able to read its config");
        foreach (var relative in new[] { "compose/slot.yml", "compose/edge.yml", "ecs/task.template.json" })
        {
            File.GetUnixFileMode(directory.File(relative))
                .HasFlag(UnixFileMode.OtherRead)
                .Should().BeFalse($"{relative} is read only by the tool");
        }
    }
}
