using System.Text.Json;
using System.Text.Json.Nodes;
using NomaOS.Operations;

namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The host-side release transaction, ported from tests/operations/test_release.py.
///
/// This is the one part of the system that changes live traffic, so what is being tested is the
/// ordering: prepare and admit before anything durable is written, the journal before the route,
/// the route before the reload, and the journal deleted last. Every stage is made to fail in turn
/// and the state must come back to where it was.
/// </summary>
[Collection("Operations")]
public sealed class ReleaseTests : IDisposable
{
    private const string Vhost = "app.example.invalid";

    private static readonly ReleaseIdentity Old =
        new("registry/app@sha256:" + new string('a', 64), new string('a', 40), "blue", 5011);

    private static readonly ReleaseIdentity New =
        new("registry/app@sha256:" + new string('b', 64), new string('b', 40), "green", 5012);

    private readonly TemporaryDirectory _directory = new();

    private readonly string _originalRoute;

    public ReleaseTests()
    {
        Directory.CreateDirectory(_directory.File("routes"));
        _originalRoute = ReleaseTransaction.Route(Vhost, "staging", "blue");
        File.WriteAllText(_directory.File("routes/onboarding.conf"), _originalRoute);
        File.WriteAllText(_directory.File("current.json"), JsonSerializer.Serialize(Old.ToRecord()));
        // A second vhost's route, to prove the transaction only ever touches its own file.
        File.WriteAllText(_directory.File("routes/unrelated.conf"), "unrelated app");
    }

    public void Dispose() => _directory.Dispose();

    private string State => _directory.Path;

    // OptionsFor, not Options: the property below cannot share a name with a method (CS0102).
    private static ReleaseOptions OptionsFor(string state, bool execute = true) => new()
    {
        Command = "deploy",
        Environment = "staging",
        StateDirectory = state,
        Host = Vhost,
        Execute = execute,
    };

    private ReleaseOptions Options => OptionsFor(State);

    /// <summary>A host that can be told to fail at one stage, and records the order it was called in.</summary>
    private sealed class FakeHost(string state, string? failure = null) : IReleaseHost
    {
        private string? _failure = failure;

        internal List<(string Stage, string? Slot)> Calls { get; } = [];

        public string StateDirectory => state;

        public void Prepare(ReleaseIdentity release) => Calls.Add(("prepare", release.Slot));

        public void Admit(ReleaseIdentity release)
        {
            Calls.Add(("admit", release.Slot));
            if (_failure == "admit")
            {
                throw new ReleaseException("bad candidate");
            }
        }

        public void ReloadEdge()
        {
            Calls.Add(("reload", null));
            if (_failure == "reload")
            {
                // nginx -t failed once; a retry would succeed, which is not the point.
                _failure = null;
                throw new ReleaseException("nginx -t failure");
            }
        }

        public void VerifyEdge(ReleaseIdentity release)
        {
            Calls.Add(("verify", release.Slot));
            if (_failure is "edge" or "interrupt" && release.Slot == "green")
            {
                if (_failure == "interrupt")
                {
                    // The analogue of the Python suite's KeyboardInterrupt: a termination signal.
                    throw new OperationCanceledException("interrupted");
                }

                throw new ReleaseException("bad edge");
            }
        }
    }

    private static JsonObject Identity(string file) =>
        JsonNode.Parse(File.ReadAllText(file))!.AsObject();

    private static void AssertIdentity(JsonObject node, ReleaseIdentity expected)
    {
        node["slot"]!.GetValue<string>().Should().Be(expected.Slot);
        node["commit"]!.GetValue<string>().Should().Be(expected.Commit);
        node["image"]!.GetValue<string>().Should().Be(expected.Image);
        node["port"]!.GetValue<int>().Should().Be(expected.Port);
    }

    [Fact]
    public void A_healthy_release_retains_the_previous_identity()
    {
        var host = new FakeHost(State);
        ReleaseTransaction.Transact(Options, host, New);

        AssertIdentity(Identity(_directory.File("current.json")), New);
        AssertIdentity(Identity(_directory.File("previous.json")), Old);
        File.Exists(_directory.File("pending.json")).Should().BeFalse("the journal is deleted on success");
        File.ReadAllText(_directory.File("routes/onboarding.conf")).Should().Contain("onboarding-staging-green");
        File.ReadAllText(_directory.File("routes/unrelated.conf")).Should().Be("unrelated app");
        // The reason is an argument, not a fifth expected stage: Equal(params string[]) happily
        // takes it as data, and the assertion then can never pass.
        host.Calls.Select(call => call.Stage).Should()
            .Equal(new[] { "prepare", "admit", "reload", "verify" }, "the release order is the safety property");
    }

    [Theory]
    [InlineData("admit")]
    [InlineData("reload")]
    [InlineData("edge")]
    [InlineData("interrupt")]
    public void A_failure_at_any_stage_restores_the_route_and_the_identity(string stage)
    {
        var host = new FakeHost(State, stage);
        Assert.ThrowsAny<Exception>(() => ReleaseTransaction.Transact(Options, host, New));

        File.ReadAllText(_directory.File("routes/onboarding.conf")).Should().Be(_originalRoute);
        AssertIdentity(Identity(_directory.File("current.json")), Old);
        File.Exists(_directory.File("pending.json")).Should().BeFalse();
    }

    [Fact]
    public void The_live_slot_is_never_recreated()
    {
        var host = new FakeHost(State);
        var failure = Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Transact(Options, host, Old));
        failure.Reason.Should().Contain("recreate the live slot");
        host.Calls.Should().BeEmpty("nothing may be prepared against the slot serving traffic");
    }

    [Fact]
    public void A_manual_rollback_uses_the_real_previous_digest()
    {
        var host = new FakeHost(State);
        ReleaseTransaction.Transact(Options, host, New);
        var previous = ReleaseIdentity.Parse(JsonText.ParseFile(_directory.File("previous.json")), "previous.json");
        ReleaseTransaction.Transact(Options, host, previous);

        AssertIdentity(Identity(_directory.File("current.json")), Old);
        File.ReadAllText(_directory.File("routes/onboarding.conf")).Should().Be(_originalRoute);
    }

    [Fact]
    public void A_killed_transaction_blocks_the_next_release_until_recovered()
    {
        // Exactly the state a SIGKILL leaves behind: a journal, and a route already pointing at green.
        AtomicFile.Write(_directory.File("pending.json"), JsonSerializer.Serialize(
            new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["previous"] = Old.ToRecord(),
                ["route"] = _originalRoute,
            }));
        AtomicFile.Write(_directory.File("routes/onboarding.conf"), ReleaseTransaction.Route(Vhost, "staging", "green"));

        var blocked = Assert.ThrowsAny<ReleaseException>(() =>
            ReleaseTransaction.Transact(Options, new FakeHost(State), New));
        blocked.Reason.Should().Contain("interrupted transaction present");

        ReleaseTransaction.Recover(Options, new FakeHost(State));
        File.ReadAllText(_directory.File("routes/onboarding.conf")).Should().Be(_originalRoute);
        AssertIdentity(Identity(_directory.File("current.json")), Old);
        File.Exists(_directory.File("pending.json")).Should().BeFalse();
    }

    [Fact]
    public void A_recovery_that_fails_keeps_the_journal()
    {
        AtomicFile.Write(_directory.File("pending.json"), JsonSerializer.Serialize(
            new SortedDictionary<string, object?>(StringComparer.Ordinal)
            {
                ["previous"] = Old.ToRecord(),
                ["route"] = _originalRoute,
            }));
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Recover(Options, new FakeHost(State, "reload")));
        File.Exists(_directory.File("pending.json"))
            .Should().BeTrue("an operator still needs to know a transaction was interrupted");
    }

    [Fact]
    public void Recovering_with_no_journal_is_refused() =>
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Recover(Options, new FakeHost(State)))
            .Reason.Should().Contain("no interrupted transaction");

    [Fact]
    public void Concurrent_releases_are_rejected()
    {
        var lockFile = _directory.File("release.lock");
        UnixInterop.TakeLock(lockFile);
        // flock is per open file description, so a second descriptor in this process still conflicts.
        Assert.ThrowsAny<ReleaseException>(() => UnixInterop.TakeLock(lockFile))
            .Reason.Should().Contain("another release is in progress");
    }

    [Fact]
    public void The_route_defers_dns_and_refuses_untrusted_input()
    {
        _originalRoute.Should().Contain("proxy_pass http://$backend;");
        // An upstream block would make `nginx -t` fail while the idle slot has no container.
        _originalRoute.Should().NotContain("upstream ");
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Route("x; include /evil;", "staging", "blue"));
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Route("x", "../other", "blue"));
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Route("x", "staging", "red"));
    }

    [Fact]
    public void The_route_hides_the_detailed_health_endpoints()
    {
        // /health/live and /health/ready are the only probes an unauthenticated caller may reach.
        _originalRoute.Should().Contain("^/health/(detailed|database|external|critical)(/|$) { return 404; }");
        _originalRoute.Should().Contain("^/(internal|hangfire|swagger)(/|$) { return 404; }");
        _originalRoute.Should().Contain("proxy_set_header X-Forwarded-Proto https;");
    }

    [Fact]
    public void Durable_files_are_written_at_their_intended_mode()
    {
        AtomicFile.Write(_directory.File("routes/onboarding.conf"), _originalRoute);
        AtomicFile.Write(_directory.File("current.json"), "{}");
        if (!OperatingSystem.IsWindows())
        {
            // The edge container reads the route as an unprivileged user; nothing else reads either.
            File.GetUnixFileMode(_directory.File("routes/onboarding.conf"))
                .Should().Be(UnixFileMode.UserRead | UnixFileMode.UserWrite
                             | UnixFileMode.GroupRead | UnixFileMode.OtherRead);
            File.GetUnixFileMode(_directory.File("current.json"))
                .Should().Be(UnixFileMode.UserRead | UnixFileMode.UserWrite);
        }

        // A rename must not leave the temporary file behind.
        Directory.GetFiles(_directory.File("routes"), ".*.tmp-*").Should().BeEmpty();
    }

    [Fact]
    public void The_probe_contract_requires_identity_and_real_dependency_checks()
    {
        var body = new JsonObject
        {
            ["gitSha"] = New.Commit,
            ["slot"] = "green",
            ["status"] = "Healthy",
            ["ready"] = true,
            ["checks"] = new JsonArray
            {
                new JsonObject { ["name"] = "sqlserver", ["status"] = "Healthy" },
                new JsonObject { ["name"] = "redis", ["status"] = "Healthy" },
                new JsonObject { ["name"] = "vault", ["status"] = "Healthy" },
            },
        };
        DockerReleaseHost.RequireProbe(body, New, ready: true);

        // Each of these is a way the probe could pass while the release is not actually good.
        var hostile = new[]
        {
            """{"gitSha":"__commit__","slot":"green","status":"Healthy","ready":true,"checks":[]}""",
            $$"""
            {"gitSha":"{{Old.Commit}}","slot":"green","status":"Healthy","ready":true,
             "checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}
            """,
            $$"""
            {"gitSha":"{{New.Commit}}","slot":"blue","status":"Healthy","ready":true,
             "checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}
            """,
            $$"""
            {"gitSha":"{{New.Commit}}","slot":"green","status":"Healthy","ready":false,
             "checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}
            """,
            $$"""
            {"gitSha":"{{New.Commit}}","slot":"green","status":"Unhealthy","ready":true,
             "checks":[{"name":"sqlserver"},{"name":"redis"},{"name":"vault"}]}
            """,
            $$"""
            {"gitSha":"{{New.Commit}}","slot":"green","status":"Healthy","ready":true,
             "checks":[{"name":"sqlserver"},{"name":"redis"}]}
            """,
        };
        foreach (var text in hostile)
        {
            var node = JsonNode.Parse(text.Replace("__commit__", New.Commit))!;
            // RequireProbe returns void, and the ThrowsAny overload that accepts a user message
            // expects Func<object?>, so the probe text travels with the assertion instead.
            var refusal = Assert.ThrowsAny<ReleaseException>(
                () => DockerReleaseHost.RequireProbe(node, New, ready: true));
            refusal.Message.Should().NotBeEmpty("the probe {0} must be refused with a reason", text);
        }
    }

    [Fact]
    public void A_probe_body_that_is_not_an_object_is_refused() =>
        Assert.ThrowsAny<ReleaseException>(() =>
            DockerReleaseHost.RequireProbe(JsonNode.Parse("[1,2]"), New, ready: true));

    [Fact]
    public void Status_reports_the_recorded_identity_without_touching_the_host()
    {
        using var console = new ConsoleCapture();
        ReleaseTransaction.Execute("status", Options, new FakeHost(State)).Should().Be(ExitCodes.Ok);
        AssertIdentity(console.LastJson!, Old);
    }

    [Fact]
    public void Status_is_refused_before_a_first_release()
    {
        using var empty = new TemporaryDirectory();
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Execute("status",
                new ReleaseOptions { StateDirectory = empty.Path }, new FakeHost(empty.Path)))
            .Reason.Should().Contain("no release has been recorded");
    }

    [Fact]
    public void Nothing_is_executed_without_operator_authorization()
    {
        var host = new FakeHost(State);
        Assert.ThrowsAny<ReleaseException>(() =>
                ReleaseTransaction.Execute("deploy", OptionsFor(State, execute: false), host))
            .Reason.Should().Contain("--execute");
        host.Calls.Should().BeEmpty();
    }

    [Fact]
    public void A_release_is_refused_before_the_runtime_environment_is_provisioned()
    {
        // The env file must be root-owned mode 0600 with workers disabled. A CI test user cannot
        // create that, and neither can a host that skipped bootstrap — which is the point: the gate
        // is checked before anything is prepared, so a half-provisioned host releases nothing.
        var host = new FakeHost(State);
        Assert.ThrowsAny<ReleaseException>(() => ReleaseTransaction.Execute("deploy", Options, host))
            .Reason.Should().Contain("runtime env file is missing");
        host.Calls.Should().BeEmpty();
    }
}
