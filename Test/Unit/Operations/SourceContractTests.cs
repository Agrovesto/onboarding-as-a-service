using System.Text.Json;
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
            .First(value => value.Contains("[API]", StringComparison.Ordinal));
        scope.Should().Contain("[API]");
        scope.Should().NotContain("[NomaOS.Onboarding.API]");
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
    public void Vault_location_is_declared_per_environment_without_credentials()
    {
        var declared = new Dictionary<string, string>
        {
            ["API/appsettings.Production.json"] = "kv/onboarding/production/appsetting",
            ["API/appsettings.Staging.json"] = "kv/onboarding/staging/appsetting",
        };
        foreach (var entry in declared)
        {
            var vault = JsonNode.Parse(Repo.Read(entry.Key))!["Vault"]!.AsObject();
            vault["Path"]!.GetValue<string>().Should().Be(entry.Value, entry.Key);
            // A committed disable would silently turn a hosted environment into a no-secrets mode.
            vault.ContainsKey("Enabled").Should().BeFalse(entry.Key);
            foreach (var credential in new[] { "RoleId", "SecretId", "RoleID", "SecretID", "Token", "Address" })
            {
                vault.ContainsKey(credential).Should().BeFalse($"{entry.Key} must not carry {credential}");
            }
        }

        // Development files use // comments, which .NET's JSON provider accepts and a strict parser
        // does not, so these are read as text.
        foreach (var name in new[] { "API/appsettings.Development.json", "API/appsettings.dev.json" })
        {
            var source = Repo.Read(name);
            source.Should().Contain("\"Path\": \"kv/onboarding/staging/appsetting\"");
            source.Should().NotContain("\"RoleId\"");
            source.Should().NotContain("\"SecretId\"");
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
            .Should().Be("operations", "scripts/operations.sh runs exactly this assembly name");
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
    public void The_release_script_audits_the_rendered_task_before_registering_it()
    {
        // prod.yml hands ecs-release.sh the file render-task wrote and then steps out of the way, so
        // this ordering is the only thing standing between a half-filled template and a task
        // definition registered with ECS. Audit first, capture the rollback target, then register.
        var release = Repo.Read("scripts/ecs-release.sh");
        var audit = release.IndexOf("task-audit", StringComparison.Ordinal);
        var capture = release.IndexOf("describe-services", StringComparison.Ordinal);
        var register = release.IndexOf("register-task-definition", StringComparison.Ordinal);

        audit.Should().BeGreaterThan(-1, "the rendered task must be audited");
        capture.Should().BeGreaterThan(-1, "the rollback target must be captured");
        register.Should().BeGreaterThan(-1);
        capture.Should().BeGreaterThan(audit, "audit before anything is changed");
        register.Should().BeGreaterThan(capture, "the previous revision must exist before registering");
        release.Should().Contain("trap restore ERR INT TERM",
            "a failed release must re-apply the captured revision");
    }

    [Fact]
    public void Every_shell_entry_point_is_executable()
    {
        foreach (var script in new[]
                 {
                     "scripts/operations.sh", "scripts/validate.sh", "scripts/container-smoke.sh",
                     "scripts/security.sh", "scripts/bootstrap.sh", "scripts/make_kit.sh",
                     "scripts/ecs-release.sh", "scripts/ecs-rollback.sh",
                     "scripts/ecs-verify.sh", "scripts/promote-image.sh",
                 })
        {
            var path = Repo.File(script);
            System.IO.File.Exists(path).Should().BeTrue($"{script} is missing");
            System.IO.File.GetUnixFileMode(path).HasFlag(UnixFileMode.UserExecute)
                .Should().BeTrue($"{script} is not executable");
        }
    }

    [Fact]
    public void Production_triggers_on_the_branch_that_carries_the_operational_tree()
    {
        // master holds a different solution layout that these workflows cannot build, so the
        // production pipeline fires on devops until master is reconciled.
        var document = YamlNavigation.AsMap(YamlReader.Parse(Repo.Read(".github/workflows/prod.yml")), "prod.yml");
        var on = YamlNavigation.AsMap(YamlNavigation.Child(document, "on", "prod.yml"), "prod.yml triggers");
        foreach (var trigger in new[] { "pull_request", "push" })
        {
            var branches = YamlNavigation.AsSequence(
                YamlNavigation.Child(YamlNavigation.Child(on, trigger, trigger), "branches", trigger),
                trigger + " branches");
            branches.Should().Equal("devops");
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
