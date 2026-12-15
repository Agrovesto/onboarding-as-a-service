namespace NomaOS.Operations;

/// <summary>
/// The operational toolchain: repository-specific build, release and deployment operations behind one
/// command line. The deployment definitions it reads are embedded in DeployDefinitions rather than kept in a
/// repository tree, so they cannot drift from the code that consumes them.
///
/// Conventions shared by all subcommands:
///   • A rejection before any change is made exits 2 and prints {"result":"refused","reason":...}.
///     The reason names the offending field, never its value: these commands handle Vault addresses,
///     connection strings, ARNs and digests.
///   • An attempted-and-failed operation exits 1 and prints {"result":"failed",...}.
///   • Success exits 0. Anything a caller must act on is printed as one JSON object per line.
///   • GITHUB_OUTPUT and GITHUB_STEP_SUMMARY are honoured when set and ignored when not, so every
///     command runs unchanged on a workstation and in a workflow.
///   • Nothing here talks to a shell. External commands are started with an argument list, so no
///     value is ever re-parsed by a shell.
/// </summary>
internal static class Program
{
    private static readonly (string Name, string Summary)[] Commands =
    {
        ("metadata", "derive build identity from git and the event payload"),
        ("validate-syntax", "structurally validate the YAML and JSON this repository ships"),
        ("coverage-gate", "reject an empty, mis-scoped or sub-95% coverage report"),
        ("coverage-summary", "print the coverage rates as markdown table rows"),
        ("dependency-gate", "fail on any vulnerable NuGet package, including transitive"),
        ("render-task", "render the embedded ECS task template with an immutable digest"),
        ("task-audit", "prove a task definition is complete and digest-pinned"),
        ("task-summary", "print the sanitized shape of a rendered task definition"),
        ("verify-image", "prove a built image carries the revision it was built from"),
        ("publish-manifest", "assert a pushed image's identity and write its release manifest"),
        ("plan-release", "validate a requested staging release before anything touches AWS"),
        ("ssm-deploy", "run the staging release transaction on an EC2 host over SSM"),
        ("release", "the host-side blue/green transaction: deploy, rollback, recover, status"),
        ("seed-route", "write the initial unavailable-slot nginx route"),
        ("probe-summary", "reduce a health response to the fields the contract checks"),
        ("verify-verdict", "judge a probe against the commit and slot being released"),
        ("smoke-assert", "assert the disposable container's liveness and readiness contract"),
        ("logs-assert", "assert every line of container output is one JSON object"),
        ("json-array", "print one line per element of a JSON array"),
        ("release-record", "write the sanitized record of a staging or production release"),
        ("emit-deploy-tree", "write the embedded compose, nginx and task definitions to disk"),
    };

    /// <summary>
    /// Runs one command and maps a refusal to its exit status. Exposed so the suite drives the same
    /// path a workflow does, including the JSON a refusal prints.
    /// </summary>
    internal static int Invoke(string[] args) => Run(args);

    private static int Main(string[] args) => Run(args);

    private static int Run(string[] args)
    {
        if (args.Length == 0)
        {
            Usage();
            return ExitCodes.Refused;
        }

        var name = args[0];
        if (name is "--help" or "-h" or "help")
        {
            Usage();
            return ExitCodes.Ok;
        }

        var arguments = new Arguments(args.Skip(1));
        if (arguments.Flag("help"))
        {
            Usage();
            return ExitCodes.Ok;
        }

        try
        {
            return Dispatch(name, arguments);
        }
        catch (RefusalException refusal)
        {
            Report.Refused(refusal.Message);
            return ExitCodes.Refused;
        }
        catch (YamlException yaml)
        {
            Report.Refused(yaml.Message);
            return ExitCodes.Refused;
        }
        catch (ReleaseException failure)
        {
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["errorType"] = failure.GetType().Name,
                ["reason"] = failure.Reason,
                ["result"] = "failed",
            });
            return ExitCodes.Failed;
        }
        catch (Exception exception) when (exception is IOException
                                         || exception is UnauthorizedAccessException
                                         || exception is System.Text.Json.JsonException
                                         || exception is ArgumentException
                                         || exception is InvalidOperationException)
        {
            // A real fault, not a decision. Named by type so nothing caller-supplied is echoed.
            Report.Line(new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["errorType"] = exception.GetType().Name,
                ["result"] = "failed",
            });
            return ExitCodes.Failed;
        }
    }

    private static int Dispatch(string name, Arguments arguments) => name switch
    {
        "metadata" => BuildCommands.Metadata(arguments),
        "validate-syntax" => BuildCommands.ValidateSyntax(arguments),
        "coverage-gate" => BuildCommands.CoverageGate(arguments),
        "coverage-summary" => PublishCommands.CoverageSummary(arguments),
        "dependency-gate" => BuildCommands.DependencyGate(arguments),
        "render-task" => PublishCommands.RenderTask(arguments),
        "task-audit" => PublishCommands.TaskAudit(arguments),
        "task-summary" => PublishCommands.TaskSummary(arguments),
        "verify-image" => PublishCommands.VerifyImage(arguments),
        "publish-manifest" => PublishCommands.PublishManifest(arguments),
        "plan-release" => DeployCommands.PlanRelease(arguments),
        "ssm-deploy" => DeployCommands.SsmDeploy(arguments),
        "release" => ReleaseTransaction.Run(arguments),
        "seed-route" => DeployCommands.SeedRoute(arguments),
        "probe-summary" => DeployCommands.ProbeSummary(arguments),
        "verify-verdict" => DeployCommands.VerifyVerdict(arguments),
        "smoke-assert" => DeployCommands.SmokeAssert(arguments),
        "logs-assert" => DeployCommands.LogsAssert(arguments),
        "json-array" => DeployCommands.JsonArray(arguments),
        "release-record" => DeployCommands.ReleaseRecord(arguments),
        "emit-deploy-tree" => DeployDefinitions.EmitTree(arguments),
        _ => Unknown(name),
    };

    private static int Unknown(string name)
    {
        Report.Refused($"unknown command: {name}");
        Usage();
        return ExitCodes.Refused;
    }

    private static void Usage()
    {
        Console.Error.WriteLine("operations — the NomaOS.Onboarding operational toolchain");
        Console.Error.WriteLine();
        Console.Error.WriteLine("usage: operations <command> [--name value] [--flag]");
        Console.Error.WriteLine();
        foreach (var entry in Commands)
        {
            Console.Error.WriteLine($"  {entry.Name,-18} {entry.Summary}");
        }

        Console.Error.WriteLine();
        Console.Error.WriteLine("Exit statuses: 0 done and verified, 1 attempted and failed,");
        Console.Error.WriteLine("2 refused before any change was made.");
    }
}
