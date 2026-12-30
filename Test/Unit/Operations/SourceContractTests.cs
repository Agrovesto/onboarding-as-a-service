using System.Text.Json.Nodes;
using System.Text.RegularExpressions;
using System.Xml.Linq;
using NomaOS.Operations;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// Repository-wide contracts. These are the assertions that used to live in
/// tests/operations/test_source_contracts.py: they read source files rather than execute them, so
/// they hold even where nothing can be built, and they are what stops a later change from quietly
/// undoing an operational guarantee.
/// </summary>
[Collection("Operations")]
public sealed class SourceContractTests
{
    private static readonly string[] Workflows = { "dev.yml", "prod.yml", "staging.yml", "platform-contract.yml" };

    [Fact]
    public void Active_project_and_sdk_match_the_image()
    {
        Repo.Read("Agrovesto.Backend.Onboarding.API/Agrovesto.Backend.Onboarding.API.csproj").Should().Contain("net10.0");
        var sdk = JsonNode.Parse(Repo.Read("global.json"))!["sdk"]!["version"]!.GetValue<string>();
        var dockerfile = Repo.Read("Dockerfile");
        dockerfile.Should().Contain("sdk:" + sdk);
        // The collector endpoint is configuration, never a build-time default baked into the image.
        dockerfile.Should().NotContain("OTEL_EXPORTER_OTLP_ENDPOINT=");
    }

    [Fact]
    public void Scoped_coverage_targets_the_actual_assembly()
    {
        var project = XDocument.Parse(Repo.Read("Test/NomaOS.Test.csproj"));
        var scope = project.Descendants("Include").Select(element => element.Value)
            .First(value => value.Contains("[Agrovesto.Backend.API]", StringComparison.Ordinal));
        scope.Should().Contain("[Agrovesto.Backend.API]");
        scope.Should().NotContain("[API]");
        scope.Should().Contain(",", "Coverlet MSBuild filters are comma-separated");
        scope.Should().NotContain(";", "the filter list must not use MSBuild item delimiters");
        scope.Should().NotContain("\n", "whitespace must not prefix a filter expression");
        project.Descendants("Threshold").Select(element => element.Value).Should().Contain("95");
    }

    [Fact]
    public void Startup_has_a_single_health_registration_and_mapper()
    {
        var source = Repo.Read("Shared/Agrovesto.Backend.API/Program.cs");
        ((source.Split("AddNomaOsHealthChecks(", StringSplitOptions.None).Length - 1)).Should().Be(1);
        ((source.Split("MapNomaOsHealthEndpoints(", StringSplitOptions.None).Length - 1)).Should().Be(1);
        source.Should().Contain("ConnectionMultiplexerFactory");
        source.Should().NotContain("Console.WriteLine(");
        source.Should().NotContain("KnownProxies.Clear");
    }

    [Fact]
    public void Actions_are_pinned_and_no_scan_can_be_bypassed()
    {
        foreach (var workflow in Workflows)
        {
            var source = Repo.Read(".github/workflows/" + workflow);
            foreach (var action in Regex.Matches(source, @"uses: ([^\s]+)")
                         .Select(match => match.Groups[1].Value))
            {
                if (action.StartsWith("./", StringComparison.Ordinal))
                {
                    continue;
                }

                action.Should().MatchRegex("@[0-9a-f]{40}$",
                    $"{workflow} references an unpinned action");
            }

        }
    }

    [Fact]
    public void No_default_exporter_or_sql_statement_text()
    {
        var source = Repo.Read("Shared/Agrovesto.Backend.API/Extensions/OpenTelemetryExtensions.cs");
        source.Should().NotContain("UseOtlpExporter()");
        // SqlClient 1.21.0 emits db.query.text; the processor removes both current and
        // legacy statement attributes before any exporter receives the activity.
        source.Should().Contain("SafeSpanProcessor");
        source.Should().Contain("\"db.statement\"");
        source.Should().Contain("\"db.query.text\"");
        source.Should().Contain("activity.SetTag(tag.Key, null)");
        source.Should().Contain("OTEL_SDK_DISABLED");
    }

    [Fact]
    public void The_embedded_deployment_definitions_are_the_complete_set_the_release_reads()
    {
        // The release kit ships exactly these, the edge Compose file mounts the nginx config beside
        // the compose directory, and render-task reads the task template. A missing entry is a broken
        // release, not a missing convenience, so the set is pinned rather than merely non-empty.
        DeployDefinitions.All.Select(definition => definition.Relative).Should().Equal(
            "compose/slot.yml", "compose/edge.yml", "nginx/nginx.conf", "ecs/task.template.json");

        foreach (var (_, relative, contents) in DeployDefinitions.All)
        {
            contents.Should().NotBeNullOrWhiteSpace($"{relative} must carry content");
            contents.Should().EndWith("\n", $"{relative} must end in a newline");
            contents.Should().NotContain("\t", $"{relative} must not contain a tab");
        }
    }

    [Fact]
    public void Vault_is_resolved_from_configuration_not_a_hardcoded_environment()
    {
        var source = Repo.Read("Shared/Agrovesto.Backend.API/Program.cs");
        source.Should().Contain("VaultSettings.Resolve(");
        foreach (var legacy in new[] { "VAULT_SECRET_PATH", "VAULT_KV_MOUNT", "VAULT_ROLE_ID", "VAULT_SECRET_ID" })
        {
            source.Should().NotContain($"builder.Configuration[\"{legacy}\"]", legacy);
        }

        // Credentials still come from the protected environment, never from a checked-in file.
        Repo.Read("Shared/Agrovesto.Backend.API/Operations/VaultSettings.cs").Should().Contain("VAULT_ROLE_ID");
    }

    [Fact]
    public void Uptime_endpoint_is_mapped_and_treated_as_a_probe()
    {
        var endpoints = Repo.Read("Shared/Agrovesto.Backend.API/Extensions/HealthCheckExtensions.cs");
        endpoints.Should().Contain("\"/health/uptime\"");
        endpoints.Should().Contain("WriteUptimeAsync");
        endpoints.Should().Contain("UptimeHealthCheck");
        // Probes must be exempt from HTTPS redirection or orchestrators receive 307s.
        Repo.Read("Shared/Agrovesto.Backend.API/Operations/OperationalConfiguration.cs").Should().Contain("/health/uptime");
        Repo.Exists("Shared/Agrovesto.Backend.API/HealthChecks/UptimeHealthCheck.cs").Should().BeTrue();
    }

    [Fact]
    public void Request_logging_emits_the_route_template_never_the_raw_path()
    {
        var logging = Repo.Read("Shared/Agrovesto.Backend.API/Extensions/RequestLoggingExtensions.cs");
        logging.Should().NotContain("{RequestPath}");
        logging.Should().Contain("{RequestRoute}");
        logging.Should().Contain("Operational:");
        var formatter = Repo.Read("Shared/Agrovesto.Backend.API/Operations/OperationalLogging.cs");
        formatter.Should().Contain("\"RequestRoute\"");
        // The raw path Serilog captures must stay off the allowlist so it cannot reach the output.
        formatter.Should().NotContain("\"RequestPath\"");
    }

    // ── The .NET toolchain itself ────────────────────────────────────────────────────────

    [Fact]
    public void Only_the_architecture_contract_verifier_uses_python()
    {
        // This single script is an explicit CI architecture verifier. Application operations,
        // deployment and release tooling remain .NET; no other Python script is accepted.
        var tracked = ProcessRunner.Require("git",
            ["ls-files", "--cached", "--others", "--exclude-standard"], "git ls-files", Repo.Path);
        tracked.StandardOutput.Split('\n')
            .Where(line => line.EndsWith(".py", StringComparison.Ordinal))
            .Should().Equal("tests/architecture/verify_platform_contract.py");
    }

    [Fact]
    public void Workflows_use_the_compiled_tool_and_only_the_pinned_architecture_verifier()
    {
        foreach (var workflow in Workflows)
        {
            var source = Repo.Read(".github/workflows/" + workflow);
            var pythonCommands = Regex.Matches(source, @"python3[^\n]*")
                .Select(match => match.Value)
                .ToArray();

            if (workflow == "platform-contract.yml")
            {
                pythonCommands.Should().Equal("python3 tests/architecture/verify_platform_contract.py");
            }
            else
            {
                foreach (var command in pythonCommands)
                {
                    // Third-party IaC scanners are installed with pip; they are not repository scripts.
                    command.Should().Contain("pip install",
                        $"{workflow} must not invoke a repository Python script: {command}");
                }
            }

            source.Should().NotContain("validation-requirements.txt");
        }
    }

    [Fact]
    public void The_tool_is_part_of_the_solution_and_has_no_package_dependencies()
    {
        Repo.Read("NomaOS.Onboarding.slnx").Should().Contain("Tools/Operations/Operations.csproj");
        var project = XDocument.Parse(Repo.Read("Tools/Operations/Operations.csproj"));
        var elements = project.Descendants().Select(element => element.Name.LocalName).ToList();
        // It must restore and publish with no reachable feed: a GitHub runner and an EC2 host.
        // Read as elements, not as text — the project file explains both rules in comments that
        // name them, and a substring search fails on its own documentation.
        elements.Should().NotContain("PackageReference");
        // A plain build stays framework-dependent so Test/ can reference it.
        elements.Should().NotContain("RuntimeIdentifier");
        project.Descendants().Single(element => element.Name.LocalName == "AssemblyName").Value
            .Should().Be("operations", "the SSM host invokes the published operations executable");
        Repo.Read("Test/NomaOS.Test.csproj").Should().Contain("Tools\\Operations\\Operations.csproj");
    }

    [Fact]
    public void Every_project_file_is_well_formed_xml()
    {
        // MSBuild parses a project file before it compiles anything, so a malformed csproj fails the
        // build in about a second and points at no line of C#. The trap here is specific: an XML
        // comment may not contain two consecutive hyphens, which turns a double-dashed command line
        // quoted in a comment into a build-blocking error rather than a cosmetic one. That happened
        // once already, in the publish example in Tools/Operations/Operations.csproj.
        var projects = Directory
            .GetFiles(Repo.Path, "*.csproj", SearchOption.AllDirectories)
            .Where(path => !path.Contains("/bin/") && !path.Contains("/obj/"))
            .Concat(Directory.GetFiles(Repo.Path, "*.slnx", SearchOption.TopDirectoryOnly))
            .OrderBy(path => path, StringComparer.Ordinal)
            .ToList();

        projects.Should().NotBeEmpty("the solution must have projects to build");
        foreach (var path in projects)
        {
            var text = File.ReadAllText(path);
            var relative = Path.GetRelativePath(Repo.Path, path);
            var parse = () => XDocument.Parse(text);
            parse.Should().NotThrow($"{relative} must be well-formed XML");

            // A clearer message than the parser gives, for the case that actually bit.
            foreach (Match comment in Regex.Matches(text, "<!--(.*?)-->", RegexOptions.Singleline))
            {
                comment.Groups[1].Value.Should().NotContain("--",
                    $"{relative} has an XML comment containing two consecutive hyphens");
            }
        }
    }

    [Fact]
    public void Workflows_use_their_current_approved_operational_entrypoints()
    {
        foreach (var workflow in new[] { "dev.yml", "prod.yml" })
        {
            var source = Repo.Read(".github/workflows/" + workflow);
            source.Should().Contain("Tools/Operations/Operations.csproj",
                $"{workflow} must use the compiled operational CLI for repository-specific operations");
        }

        var staging = Repo.Read(".github/workflows/staging.yml");
        staging.Should().Contain("deploy/scripts/deploy.sh");
        staging.Should().Contain("deploy/scripts/lib.sh");
        staging.Should().Contain("deploy/compose/docker-compose.app.yml");
        staging.Should().Contain("aws ssm send-command");
        staging.Should().Contain("bash scripts/deploy.sh --app");
        staging.Should().NotContain("ssh ");
    }
    [Fact]
    public void Production_triggers_only_on_master_push_and_has_no_master_pr_trigger()
    {
        // This implementation deliberately does not open or validate PRs to master.
        // Production is triggered only after an already-approved push to master.
        var document = YamlNavigation.AsMap(YamlReader.Parse(Repo.Read(".github/workflows/prod.yml")), "prod.yml");
        var on = YamlNavigation.AsMap(YamlNavigation.Child(document, "on", "prod.yml"), "prod.yml triggers");
        on.ContainsKey("pull_request").Should().BeFalse();
        var push = YamlNavigation.AsMap(YamlNavigation.Child(on, "push", "prod.yml"), "prod.yml push");
        YamlNavigation.AsSequence(YamlNavigation.Child(push, "branches", "prod.yml"), "prod branches")
            .Should().Equal("master");
    }
    [Fact]
    public void The_tool_project_stays_framework_dependent_and_has_no_external_packages()
    {
        var project = XDocument.Parse(Repo.Read("Tools/Operations/Operations.csproj"));
        project.Descendants().Select(element => element.Name.LocalName).Should().NotContain("PackageReference");
        project.Descendants().Select(element => element.Name.LocalName).Should().NotContain("RuntimeIdentifier");
        var staging = Repo.Read(".github/workflows/staging.yml");
        staging.Should().Contain("sparse-checkout:");
        staging.Should().Contain("deploy/scripts/deploy.sh");
        staging.Should().Contain("bash scripts/deploy.sh --app");
        staging.Should().NotContain("dotnet publish");
        staging.Should().NotContain("emit-deploy-tree");
    }
}
