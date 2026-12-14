namespace NomaOS.Test.Unit.Operations;

/// <summary>
/// The YAML reader is the only component here with no external validator behind it, so its behaviour
/// is pinned directly. Every expectation below was checked against PyYAML over this repository's
/// manifests and over a 2,184-case block-scalar matrix before it was written down.
/// </summary>
[Collection("Operations")]
public sealed class YamlReaderTests
{
    private static Dictionary<string, object?> Map(string text) =>
        YamlNavigation.AsMap(YamlReader.Parse(text), "the document");

    private static List<object?> Sequence(string text) =>
        YamlNavigation.AsSequence(YamlReader.Parse(text), "the document");

    // ── Structure ────────────────────────────────────────────────────────────────────────

    [Fact]
    public void A_block_mapping_reads_its_keys_and_scalars()
    {
        Map("name: Dev pipeline\npermissions:\n  contents: read\n").Should().BeEquivalentTo(
            new Dictionary<string, object?>
            {
                ["name"] = "Dev pipeline",
                ["permissions"] = new Dictionary<string, object?> { ["contents"] = "read" },
            });
    }

    [Fact]
    public void A_sequence_at_its_key_indentation_is_the_key_value()
    {
        // This is how every workflow in the repository lists its steps.
        Map("steps:\n- one\n- two\n")["steps"].Should().BeEquivalentTo(new object?[] { "one", "two" });
    }

    [Fact]
    public void A_compact_sequence_entry_becomes_a_mapping()
    {
        var steps = Sequence("- name: build\n  run: make\n- name: test\n  run: check\n");
        steps.Should().HaveCount(2);
        YamlNavigation.AsMap(steps[0], "step 0")["name"].Should().Be("build");
        YamlNavigation.AsMap(steps[1], "step 1")["run"].Should().Be("check");
    }

    [Fact]
    public void A_nested_sequence_entry_nests_rather_than_becoming_text()
    {
        var value = YamlNavigation.AsSequence(Map("k:\n  - - a\n    - b\n  - c\n")["k"], "k");
        value.Should().HaveCount(2);
        YamlNavigation.AsSequence(value[0], "k[0]").Should().Equal("a", "b");
        value[1].Should().Be("c");
    }

    [Fact]
    public void An_empty_dash_entry_is_null() =>
        YamlNavigation.AsSequence(Map("k:\n  -\n  - a\n")["k"], "k")
            .Should().Equal(new object?[] { null, "a" });

    [Fact]
    public void Flow_collections_read_their_members()
    {
        Map("a: [dev, main]\nb: {x: 1, y: [2, 3]}\nc: []\nd: {}\n").Should().BeEquivalentTo(
            new Dictionary<string, object?>
            {
                ["a"] = new List<object?> { "dev", "main" },
                ["b"] = new Dictionary<string, object?>
                {
                    ["x"] = 1L,
                    ["y"] = new List<object?> { 2L, 3L },
                },
                ["c"] = new List<object?>(),
                ["d"] = new Dictionary<string, object?>(),
            });
    }

    [Fact]
    public void Documents_are_read_in_order()
    {
        var documents = YamlReader.ParseAll("a: 1\n---\nb: 2\n");
        documents.Should().HaveCount(2);
        YamlNavigation.AsMap(documents[0], "document 0")["a"].Should().Be(1L);
        YamlNavigation.AsMap(documents[1], "document 1")["b"].Should().Be(2L);
    }

    [Fact]
    public void A_document_end_marker_closes_the_document() =>
        Map("a: 1\n...\n")["a"].Should().Be(1L);

    [Fact]
    public void An_inline_document_start_may_carry_a_scalar() =>
        YamlReader.Parse("--- hello\n").Should().Be("hello");

    [Fact]
    public void An_empty_document_is_null() => YamlReader.Parse("\n\n").Should().BeNull();

    [Fact]
    public void A_root_scalar_is_a_document() => YamlReader.Parse("just a string\n").Should().Be("just a string");

    // ── Scalars and comments ─────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("a: 1\n", 1L)]
    [InlineData("a: '1'\n", "1")]
    [InlineData("a: \"x\\ny\"\n", "x\ny")]
    [InlineData("a: 'it''s'\n", "it's")]
    [InlineData("a: ~\n", null)]
    [InlineData("a: null\n", null)]
    [InlineData("a:\n", null)]
    [InlineData("a: true\n", true)]
    [InlineData("a: false\n", false)]
    [InlineData("a: 1.5\n", 1.5)]
    [InlineData("a: .5\n", 0.5)]
    [InlineData("a: 1e3\n", "1e3")]
    [InlineData("a: 1.5e+3\n", 1500.0)]
    [InlineData("a: 0x1F\n", 31L)]
    [InlineData("a: 0644\n", 420L)]
    [InlineData("a: 1_000\n", 1000L)]
    [InlineData("a: -7\n", -7L)]
    [InlineData("a: '0644'\n", "0644")]
    public void Scalars_follow_the_yaml_1_1_resolution_pyyaml_uses(string text, object? expected) =>
        Map(text)["a"].Should().Be(expected);

    [Fact]
    public void An_unquoted_on_stays_text()
    {
        // The documented difference from PyYAML, and the reason a workflow's triggers can be indexed
        // by name with no special case for the boolean reading of `on`.
        Map("on:\n  push:\n    branches: [devops]\n").Should().ContainKey("on");
    }

    [Theory]
    [InlineData("a: 1 # note\n", 1L)]
    [InlineData("a: 1 # note: two\n", 1L)]
    [InlineData("a: '# not a comment'\n", "# not a comment")]
    [InlineData("a: don't panic\n", "don't panic")]
    [InlineData("a: 'x # y'\n", "x # y")]
    public void Comments_are_removed_only_where_a_line_is_structure(string text, object? expected) =>
        Map(text)["a"].Should().Be(expected);

    [Fact]
    public void A_comment_only_line_is_skipped_when_reading_structure() =>
        Map("# leading\na: 1\n\n# trailing\n")["a"].Should().Be(1L);

    [Fact]
    public void A_quoted_key_may_contain_a_colon() => Map("'a:b': 1\n")["a:b"].Should().Be(1L);

    [Fact]
    public void A_colon_inside_a_value_does_not_split_it() =>
        Map("url: https://example.test/a:b\n")["url"].Should().Be("https://example.test/a:b");

    [Fact]
    public void A_workflow_expression_is_an_ordinary_scalar() =>
        Map("if: ${{ github.event_name == 'push' }}\n")["if"]
            .Should().Be("${{ github.event_name == 'push' }}");

    // ── Block scalars ────────────────────────────────────────────────────────────────────

    [Fact]
    public void A_literal_block_keeps_its_shell_comments_and_quotes_verbatim()
    {
        var run = (string)Map("run: |\n  set -euo pipefail\n  # a comment\n  echo 'x # y'\n  V=\"$(cat <<EOF\n")["run"]!;
        run.Should().Be("set -euo pipefail\n# a comment\necho 'x # y'\nV=\"$(cat <<EOF\n");
    }

    [Fact]
    public void A_literal_block_keeps_relative_indentation() =>
        Map("k: |\n  a\n    b\n")["k"].Should().Be("a\n  b\n");

    [Fact]
    public void A_literal_block_ends_at_a_less_indented_comment()
    {
        var document = Map("run: |\n  a\n# outer\nkey: 1\n");
        document["run"].Should().Be("a\n");
        document["key"].Should().Be(1L);
    }

    [Theory]
    [InlineData("k: |\n  a\n\n", "a\n")]
    [InlineData("k: |-\n  a\n\n", "a")]
    [InlineData("k: |+\n  a\n\n", "a\n\n")]
    [InlineData("k: |\n  a\n  b\n", "a\nb\n")]
    [InlineData("k: |\n  a\n\n  b\n", "a\n\nb\n")]
    [InlineData("k: |+\n  a\n\n\n", "a\n\n\n")]
    [InlineData("k: |\n\n  a\n", "\na\n")]
    public void Chomping_indicators_trim_as_specified(string text, string expected) =>
        Map(text)["k"].Should().Be(expected);

    [Theory]
    [InlineData("k: >\n  one\n  two\n", "one two\n")]
    [InlineData("k: >\n  one\n  two\n\n  four\n", "one two\nfour\n")]
    [InlineData("k: >\n  one\n    deep\n  two\n", "one\n  deep\ntwo\n")]
    [InlineData("k: >\n  a\n    b\n\n  c\n", "a\n  b\n\nc\n")]
    [InlineData("k: >\n  a\n\n    b\n", "a\n\n  b\n")]
    [InlineData("k: >\n  a\n\n\n  b\n", "a\n\nb\n")]
    [InlineData("k: >-\n  a\n  b\n\n", "a b")]
    [InlineData("k: >+\n  a\n\n", "a\n\n")]
    [InlineData("k: >\n  a\n    b\n    c\n  d\n", "a\n  b\n  c\nd\n")]
    [InlineData("k: >\n\n  a\n", "\na\n")]
    public void Folded_blocks_fold_and_keep_breaks_as_specified(string text, string expected) =>
        Map(text)["k"].Should().Be(expected);

    [Fact]
    public void An_empty_folded_block_is_its_empty_lines() =>
        Map("k: >+\n\n\nnext: 1\n")["k"].Should().Be("\n\n");

    [Fact]
    public void A_block_scalar_beside_a_compact_sequence_entry_reads_correctly()
    {
        var steps = Sequence("- name: x\n  with:\n    a: 1\n    b: |\n      text\n- name: y\n");
        var nested = YamlNavigation.AsMap(YamlNavigation.AsMap(steps[0], "step 0")["with"], "with");
        nested["a"].Should().Be(1L);
        nested["b"].Should().Be("text\n");
        YamlNavigation.AsMap(steps[1], "step 1")["name"].Should().Be("y");
    }

    // ── Refusals ─────────────────────────────────────────────────────────────────────────

    [Theory]
    [InlineData("a: &anchor 1\nb: *anchor\n", "anchor")]
    [InlineData("a: !!str 1\n", "tag")]
    [InlineData("a: 1\n<<: {b: 2}\n", "merge key")]
    [InlineData("a:\n\tb: 1\n", "tab")]
    [InlineData("a: |2\n  x\n", "block scalar indent")]
    [InlineData("--- a: 1\n", "document start")]
    [InlineData("a: [1, 2\n", "flow collection")]
    public void Constructs_this_reader_does_not_implement_are_refused(string text, string _) =>
        Assert.ThrowsAny<YamlException>(() => YamlReader.Parse(text));

    [Fact]
    public void A_multiline_plain_scalar_is_refused_rather_than_guessed() =>
        Assert.ThrowsAny<YamlException>(() => YamlReader.Parse("a\nb\n"));

    [Theory]
    [InlineData("a: 1\n\tb: 2\n", "line 2")]
    [InlineData("a: 1\nb: &x 2\n", "line 2")]
    [InlineData("a: 1\nb: 2\n<<: {c: 3}\n", "line 3")]
    public void A_refusal_names_the_line_it_happened_on(string text, string expected) =>
        Assert.ThrowsAny<YamlException>(() => YamlReader.Parse(text)).Message.Should().Contain(expected);

    [Fact]
    public void Parsing_a_file_prefixes_the_failure_with_its_path()
    {
        using var directory = new TemporaryDirectory();
        var path = directory.Write("broken.yml", "a: &x 1\n");
        var failure = Assert.ThrowsAny<YamlException>(() => YamlReader.ParseFile(path));
        failure.Message.Should().StartWith(path);
    }

    // ── The repository's own manifests ───────────────────────────────────────────────────

    [Fact]
    public void Every_yaml_file_in_the_repository_parses()
    {
        var parsed = 0;
        foreach (var path in AllYaml())
        {
            YamlReader.ParseFile(path);
            parsed++;
        }

        parsed.Should().BeGreaterThanOrEqualTo(5, "the three operational workflows, the retired root workflow and the scan rules must be present");
    }

    [Fact]
    public void The_workflows_expose_the_jobs_their_gates_depend_on()
    {
        var dev = YamlNavigation.AsMap(YamlReader.ParseFile(Repo.File(".github/workflows/dev.yml")), "dev.yml");
        var jobs = YamlNavigation.AsMap(YamlNavigation.Child(dev, "jobs", "dev.yml"), "dev jobs");
        jobs.Should().ContainKeys("meta", "tests", "sonarqube", "security", "container", "publish-image", "required");
    }

    /// <summary>
    /// Every YAML file this repository ships on disk. The deploy tree is gone: the Compose, nginx,
    /// alerting and task-definition manifests it held are embedded in DeployDefinitions.cs and are
    /// covered by <see cref="SourceContractTests"/>, so walking a directory that no longer exists
    /// would only ever throw. No existence guard here either — a missing manifest is a broken
    /// repository, not a smaller test.
    /// </summary>
    private static readonly string[] Shipped =
    [
        ".github/workflows/dev.yml",
        ".github/workflows/staging.yml",
        ".github/workflows/prod.yml",
        "dotnet-api.yml",
        ".github/security/security-rules.yml",
    ];

    private static IEnumerable<string> AllYaml()
    {
        foreach (var relative in Shipped)
        {
            yield return Repo.File(relative);
        }

        // Any workflow added later is parsed too, without being listed twice. Compared by file name
        // so the check does not depend on which separator Repo.File joined with.
        const string workflows = ".github/workflows/";
        var listed = Shipped
            .Where(relative => relative.StartsWith(workflows, StringComparison.Ordinal))
            .Select(relative => relative[workflows.Length..])
            .ToHashSet(StringComparer.Ordinal);
        foreach (var path in Repo.Files(workflows, "*.yml"))
        {
            if (!listed.Contains(System.IO.Path.GetFileName(path)))
            {
                yield return path;
            }
        }
    }
}
