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
    private static readonly string[] Workflows = { "dev.yml", "prod.yml", "staging.yml" };

    [Fact]
    public void Active_project_and_sdk_match_the_image()
    {
        Repo.Read("API/NomaOS.Onboarding.API.csproj").Should().Contain("net10.0");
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
            .First(value => value.Contains("[NomaOS.Onboarding.API]", StringComparison.Ordinal));
        scope.Should().Contain("[NomaOS.Onboarding.API]");
        scope.Should().NotContain("[API]");
        project.Descendants("Threshold").Select(element => element.Value).Should().Contain("95");
    }

    [Fact]
    public void Startup_has_a_single_health_registration_and_mapper()
    {
        var source = Repo.Read("API/Program.cs");
        Count(source, "AddNomaOsHealthChecks(").Should().Be(1);
        Count(source, "MapNomaOsHealthEndpoints(").Should().Be(1);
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

            // A raw substring check, so even a comment mentioning it fails: a bypass that is
            // documented but not used still tends to become used.
            source.Should().NotContain("continue-on-error", $"{workflow} must not weaken a gate");
        }
    }

    [Fact]
    public void No_default_exporter_or_sql_statement_text()
    {
        var source = Repo.Read("API/Extensions/OpenTelemetryExtensions.cs");
        source.Should().NotContain("UseOtlpExporter()");
        source.Should().Contain("SetDbStatementForText = false");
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
        var source = Repo.Read("API/Program.cs");
        source.Should().Contain("VaultSettings.Resolve(");
        foreach (var legacy in new[] { "VAULT_SECRET_PATH", "VAULT_KV_MOUNT", "VAULT_ROLE_ID", "VAULT_SECRET_ID" })
        {
            source.Should().NotContain($"builder.Configuration[\"{legacy}\"]", legacy);
        }

        // Credentials still come from the protected environment, never from a checked-in file.
        Repo.Read("API/Operations/VaultSettings.cs").Should().Contain("VAULT_ROLE_ID");
    }

    [Fact]
    public void Uptime_endpoint_is_mapped_and_treated_as_a_probe()
    {
        var endpoints = Repo.Read("API/Extensions/HealthCheckExtensions.cs");
        endpoints.Should().Contain("\"/health/uptime\"");
        endpoints.Should().Contain("WriteUptimeAsync");
        endpoints.Should().Contain("UptimeHealthCheck");
        // Probes must be exempt from HTTPS redirection or orchestrators receive 307s.
        Repo.Read("API/Operations/OperationalConfiguration.cs").Should().Contain("/health/uptime");
        Repo.Exists("API/HealthChecks/UptimeHealthCheck.cs").Should().BeTrue();
    }

    [Fact]
    public void Request_logging_emits_the_route_template_never_the_raw_path()
    {
        var logging = Repo.Read("API/Extensions/RequestLoggingExtensions.cs");
        logging.Should().NotContain("{RequestPath}");
        logging.Should().Contain("{RequestRoute}");
        logging.Should().Contain("Operational:");
        var formatter = Repo.Read("API/Operations/OperationalLogging.cs");
        formatter.Should().Contain("\"RequestRoute\"");
        // The raw path Serilog captures must stay off the allowlist so it cannot reach the output.
        formatter.Should().NotContain("\"RequestPath\"");
    }

    // ── The .NET toolchain itself ────────────────────────────────────────────────────────

    [Fact]
    public void No_python_survives_in_the_repository()
    {
        // Asked of git, not of the directory: what the repository contains is the tracked tree plus
        // anything a developer has added and not ignored. A local virtualenv under an ignored path
        // is not part of the repository and must not decide this contract.
        var tracked = ProcessRunner.Require("git",
            ["ls-files", "--cached", "--others", "--exclude-standard"], "git ls-files", Repo.Path);
        tracked.StandardOutput.Split('\n')
            .Where(line => line.EndsWith(".py", StringComparison.Ordinal))
            .Should().BeEmpty("the operational toolchain is .NET");
    }

    [Fact]
    public void Workflows_call_the_tool_never_an_interpreter()
    {
        foreach (var workflow in Workflows)
        {
            var source = Repo.Read(".github/workflows/" + workflow);
            // MatchCollection exposes its non-generic GetEnumerator publicly, so `var` here would
            // be object and match.Value would not compile.
            foreach (Match match in Regex.Matches(source, @"python3[^\n]*"))
            {
                // Third-party IaC scanners are installed with pip; they are not this repository's
                // scripts and have no .NET equivalent.
                match.Value.Should().Contain("pip install",
                    $"{workflow} still runs python directly: {match.Value}");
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
            .Should().Be("operations", "workflow jobs invoke the compiled Operations entry point");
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
    public void Production_audits_the_rendered_task_before_registering_it_and_restores_on_failure()
    {
        var workflow = Repo.Read(".github/workflows/prod.yml");
        var audit = workflow.IndexOf("task-audit rendered-task.json", StringComparison.Ordinal);
        var capture = workflow.IndexOf("describe-services", StringComparison.Ordinal);
        var register = workflow.IndexOf("aws ecs register-task-definition", StringComparison.Ordinal);
        var restore = workflow.IndexOf("restore_previous()", StringComparison.Ordinal);

        audit.Should().BeGreaterThan(-1, "the rendered task must be audited");
        capture.Should().BeGreaterThan(-1, "the currently deployed task must be captured");
        register.Should().BeGreaterThan(-1);
        restore.Should().BeGreaterThan(-1, "a failed release must restore the previous task");
        audit.Should().BeLessThan(register, "audit before registering");
        capture.Should().BeLessThan(register, "capture rollback target before registering");
        restore.Should().BeLessThan(register, "install automatic rollback before service mutation");
        workflow.Should().Contain("aws ecs wait services-stable");
        workflow.Should().Contain("verify-verdict");
    }

    [Fact]
    public void Production_rollback_resolves_an_active_immutable_revision_and_verifies_its_identity()
    {
        var workflow = Repo.Read(".github/workflows/prod.yml");
        workflow.Should().Contain("aws ecs describe-task-definition");
        workflow.Should().Contain("aws ecr describe-images");
        workflow.Should().Contain("sha256:");
        workflow.Should().Contain("restore_current()");
        workflow.Should().Contain("verify-verdict");
    }

    [Fact]
    public void Workflow_host_kit_is_self_contained_and_contains_the_reviewed_deploy_definitions()
    {
        var staging = Repo.Read(".github/workflows/staging.yml");
        staging.Should().Contain("dotnet publish Tools/Operations/Operations.csproj");
        staging.Should().Contain("--self-contained true");
        staging.Should().Contain("-p:PublishSingleFile=true");
        staging.Should().Contain("-p:IncludeNativeLibrariesForSelfExtract=true");
        staging.Should().Contain("emit-deploy-tree");
        staging.Should().Contain("sha256sum kit.tar.gz");
        staging.Should().Contain("tar -C");
        staging.Should().Contain("kit.tar.gz host definitions");
    }

    [Fact]
    public void Workflows_do_not_depend_on_repository_shell_script_files()
    {
        foreach (var workflow in Workflows)
        {
            var source = Repo.Read(".github/workflows/" + workflow);
            source.Should().Contain("Tools/Operations/Operations.csproj",
                $"{workflow} must invoke the compiled operational tool");
            source.Should().NotContain("scripts/",
                $"{workflow} must not depend on the deleted scripts directory");
            source.Should().NotContain(".sh",
                $"{workflow} must not invoke a repository shell-script file");
        }
    }

    [Fact]
    public void Production_triggers_on_the_branch_that_carries_the_operational_tree()
    {
        // Production is promoted only after dev and staging have passed; master is the
        // sole branch that is allowed to deploy the production ECS service.
        var document = YamlNavigation.AsMap(YamlReader.Parse(Repo.Read(".github/workflows/prod.yml")), "prod.yml");
        var on = YamlNavigation.AsMap(YamlNavigation.Child(document, "on", "prod.yml"), "prod.yml triggers");
        foreach (var trigger in new[] { "pull_request", "push" })
        {
            var branches = YamlNavigation.AsSequence(
                YamlNavigation.Child(YamlNavigation.Child(on, trigger, trigger), "branches", trigger),
                trigger + " branches");
            branches.Should().Equal("master");
        }
    }

    [Fact]
    public void The_host_kit_ships_a_self_contained_binary_so_bootstrap_installs_nothing()
    {
        var kit = Repo.Read("scripts/make_kit.sh");
        kit.Should().Contain("--self-contained true");
        kit.Should().Contain("-p:PublishSingleFile=true");
        // Without this the runtime's native sidecars land beside the binary and the scrub below
        // removes them, shipping a tool that cannot start on a host with no .NET installed.
        kit.Should().Contain("-p:IncludeNativeLibrariesForSelfExtract=true");
        kit.Should().Contain("definitions host", "the kit must archive both trees");
        // The definitions come out of the binary that will execute them, so the checksum covers the
        // reviewed source and the kit cannot disagree with the tool inside it.
        kit.Should().Contain("emit-deploy-tree");
        var bootstrap = Repo.Read("scripts/bootstrap.sh");
        bootstrap.Should().Contain("host/operations");
        bootstrap.Should().NotContain("apt-get");
        bootstrap.Should().NotContain("dotnet-install");
    }

    private static int Count(string text, string needle) =>
        Regex.Matches(text, Regex.Escape(needle)).Count;
}
