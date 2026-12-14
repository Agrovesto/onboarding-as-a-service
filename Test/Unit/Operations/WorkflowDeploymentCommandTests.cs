using System.Text.Json.Nodes;
using NomaOS.Operations;
using OperationsProgram = NomaOS.Operations.Program;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// Behavioural tests for the .NET Operations commands that the script-free workflows call directly.
/// The workflow's inline AWS CLI sequencing is checked separately by WorkflowTests; these tests keep
/// the shared release-verification and task-audit decisions executable without a shell wrapper or AWS.
/// </summary>
[Collection("Operations")]
public sealed class WorkflowDeploymentCommandTests
{
    private const string Commit = "0123456789abcdef0123456789abcdef01234567";
    private const string OtherCommit = "fedcba9876543210fedcba9876543210fedcba98";
    private const string Image = "123456789012.dkr.ecr.eu-west-1.amazonaws.com/onboarding-api@sha256:" 
        + "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";

    private static int Invoke(params string[] arguments) => OperationsProgram.Invoke(arguments);

    [Fact]
    public void Probe_summary_keeps_only_the_release_identity_fields()
    {
        const string response = """
            {
              "status": "Healthy",
              "ready": true,
              "gitSha": "0123456789abcdef0123456789abcdef01234567",
              "slot": "ecs",
              "databaseConnectionString": "must-never-be-copied-to-the-summary"
            }
            """;

        using var output = new ConsoleCapture();
        var exit = Invoke("probe-summary", "--label", "readiness", "--body", response);

        exit.Should().Be(0);
        var summary = output.LastJson!;
        summary["probe"]!.GetValue<string>().Should().Be("readiness");
        summary["gitSha"]!.GetValue<string>().Should().Be(Commit);
        summary["slot"]!.GetValue<string>().Should().Be("ecs");
        summary["ready"]!.GetValue<bool>().Should().BeTrue();
        output.Out.Should().NotContain("must-never-be-copied-to-the-summary");
    }

    [Fact]
    public void Probe_summary_rejects_a_non_object_response()
    {
        using var output = new ConsoleCapture();

        var exit = Invoke("probe-summary", "--label", "readiness", "--body", "not-json");

        exit.Should().Be(1);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("failed");
        output.LastJson!["reason"]!.GetValue<string>().Should().Contain("JSON object");
    }

    [Fact]
    public void Readiness_verdict_passes_only_for_the_expected_commit_and_slot()
    {
        var summary = new JsonObject
        {
            ["gitSha"] = Commit,
            ["slot"] = "ecs",
            ["ready"] = true,
            ["status"] = "Healthy",
            ["probe"] = "readiness"
        }.ToJsonString();

        using var output = new ConsoleCapture();
        var exit = Invoke("verify-verdict", "--probe", "readiness",
            "--summary", summary, "--expected-commit", Commit, "--expected-slot", "ecs");

        exit.Should().Be(0);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("passed");
        output.LastJson!["problems"]!.AsArray().Should().BeEmpty();
    }

    [Theory]
    [InlineData("commit")]
    [InlineData("slot")]
    [InlineData("ready")]
    public void Readiness_verdict_refuses_an_identity_or_readiness_mismatch(string mismatch)
    {
        var summary = new JsonObject
        {
            ["gitSha"] = mismatch == "commit" ? OtherCommit : Commit,
            ["slot"] = mismatch == "slot" ? "blue" : "ecs",
            ["ready"] = mismatch != "ready",
            ["status"] = mismatch == "ready" ? "Unhealthy" : "Healthy",
            ["probe"] = "readiness"
        }.ToJsonString();

        using var output = new ConsoleCapture();
        var exit = Invoke("verify-verdict", "--probe", "readiness",
            "--summary", summary, "--expected-commit", Commit, "--expected-slot", "ecs");

        exit.Should().Be(1);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("failed");
        output.LastJson!["problems"]!.AsArray().Should().NotBeEmpty();
    }

    [Fact]
    public void Status_verdict_checks_identity_without_requiring_a_readiness_flag()
    {
        var summary = new JsonObject
        {
            ["gitSha"] = Commit,
            ["slot"] = "ecs",
            ["ready"] = null,
            ["status"] = "Healthy",
            ["probe"] = "status"
        }.ToJsonString();

        using var output = new ConsoleCapture();
        var exit = Invoke("verify-verdict", "--probe", "status",
            "--summary", summary, "--expected-commit", Commit, "--expected-slot", "ecs");

        exit.Should().Be(0);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("passed");
    }

    [Fact]
    public void Task_audit_accepts_a_complete_digest_pinned_task_matching_the_release_image()
    {
        using var directory = new TemporaryDirectory();
        var task = directory.Write("task.json", new JsonObject
        {
            ["family"] = "onboarding-api",
            ["containerDefinitions"] = new JsonArray(
                new JsonObject { ["name"] = "onboarding-api", ["image"] = Image })
        }.ToJsonString());

        using var output = new ConsoleCapture();
        var exit = Invoke("task-audit", task, "--image", Image);

        exit.Should().Be(0);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("verified");
        output.LastJson!["containers"]!.AsArray()[0]!.GetValue<string>().Should().Be("onboarding-api");
    }

    [Fact]
    public void Task_audit_refuses_a_mutable_or_different_container_image()
    {
        using var directory = new TemporaryDirectory();
        var mutableImage = Image.Split('@')[0] + ":latest";
        var task = directory.Write("task.json", new JsonObject
        {
            ["family"] = "onboarding-api",
            ["containerDefinitions"] = new JsonArray(
                new JsonObject { ["name"] = "onboarding-api", ["image"] = mutableImage })
        }.ToJsonString());

        using var output = new ConsoleCapture();
        var exit = Invoke("task-audit", task, "--image", Image);

        exit.Should().Be(2);
        output.LastJson!["result"]!.GetValue<string>().Should().Be("refused");
        output.LastJson!["reason"]!.GetValue<string>().Should().Contain("Digest required");
    }

    [Fact]
    public void Production_release_record_is_sanitized_and_marks_external_verification()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.File("deployment.json");

        using var output = new ConsoleCapture();
        var exit = Invoke("release-record", "--kind", "production", "--output", path,
            "--image", Image, "--commit", Commit,
            "--previous-arn", "arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:7",
            "--outcome", "success", "--run-url", "https://github.com/example/repo/actions/runs/1");

        exit.Should().Be(0);
        var record = JsonNode.Parse(File.ReadAllText(path))!.AsObject();
        record["deployed"]!.GetValue<bool>().Should().BeTrue();
        record["externally_verified"]!.GetValue<bool>().Should().BeTrue();
        record["image"]!.GetValue<string>().Should().Be(Image);
        record["commit"]!.GetValue<string>().Should().Be(Commit);
        record.ToJsonString().Should().NotContain("OPERATIONS_TOKEN");
        output.LastJson!["result"]!.GetValue<string>().Should().Be("recorded");
    }

    [Fact]
    public void Production_release_record_does_not_claim_success_after_a_failed_deploy()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.File("deployment.json");

        using var output = new ConsoleCapture();
        var exit = Invoke("release-record", "--kind", "production", "--output", path,
            "--image", Image, "--commit", Commit, "--previous-arn",
            "arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:7",
            "--outcome", "failure", "--run-url", "https://github.com/example/repo/actions/runs/2");

        exit.Should().Be(0);
        var record = JsonNode.Parse(File.ReadAllText(path))!.AsObject();
        record["deployed"]!.GetValue<bool>().Should().BeFalse();
        record["externally_verified"]!.GetValue<bool>().Should().BeFalse();
    }
}
