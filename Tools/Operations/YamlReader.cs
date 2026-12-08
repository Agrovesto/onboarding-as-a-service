using System.Globalization;
using System.Text;

namespace NomaOS.Operations;

/// <summary>Raised for YAML this reader will not guess at.</summary>
internal sealed class YamlException : Exception
{
    public YamlException(string message) : base(message)
    {
    }
}

/// <summary>
/// A structural reader for the block-YAML subset this repository uses.
///
/// There is no third-party YAML package here: the tool must restore and publish with no package feed
/// reachable (see Operations.csproj). Rather than approximate a full YAML 1.2 parser, this implements
/// exactly the constructs the deploy manifests, Compose files, monitoring rules and GitHub workflows
/// use — block mappings, block sequences, compact sequence entries, flow sequences and mappings,
/// single/double quoted and plain scalars, literal and folded block scalars, comments and multiple
/// documents — and refuses everything else.
///
/// Refusing is the point. Tabs, anchors, aliases, tags and merge keys raise <see cref="YamlException"/>
/// instead of being silently reinterpreted, so a construct this reader does not understand can never
/// pass a syntax gate.
///
/// Two deliberate simplifications, both safe for this repository and both worth knowing about:
///   • An unquoted `on` stays the string "on" rather than becoming the boolean True, so a workflow's
///     triggers are indexed by name with no special case.
///   • A quoted scalar must start at a token boundary. A quote in the middle of a plain scalar is an
///     ordinary character, which is what lets `run: echo "hi"` and `SHA="$(cat &lt;&lt;EOF` both parse.
/// </summary>
internal static class YamlReader
{
    /// <summary>Parses the first document. An empty document yields null.</summary>
    public static object? Parse(string text) => ParseAll(text).FirstOrDefault();

    /// <summary>Parses every document in a stream, in order.</summary>
    public static List<object?> ParseAll(string text)
    {
        var lines = Scan(text);
        var documents = new List<object?>();
        var index = 0;
        while (true)
        {
            index = SkipSeparators(lines, index);
            if (index >= lines.Count)
            {
                break;
            }

            var node = ParseNode(lines, ref index, lines[index].Indent);
            documents.Add(node);
            // Blanks only: a `---` boundary has to survive so the next document can start at it.
            index = SkipBlanks(lines, index);
            if (index < lines.Count && !lines[index].IsEnd)
            {
                // Anything left that is not a document boundary means the parser stopped early.
                throw new YamlException($"line {lines[index].Number}: unexpected content after a document");
            }
        }

        if (documents.Count == 0)
        {
            documents.Add(null);
        }

        return documents;
    }

    public static object? ParseFile(string path)
    {
        string text;
        try
        {
            text = File.ReadAllText(path);
        }
        catch (IOException exception)
        {
            throw new YamlException($"{path}: {exception.Message}");
        }

        try
        {
            return Parse(text);
        }
        catch (YamlException exception)
        {
            throw new YamlException($"{path}: {exception.Message}");
        }
    }

    // ── Line scanning ────────────────────────────────────────────────────────────────────

    private sealed class Line
    {
        public Line(int number, int indent, string raw, string text, bool isEnd, bool isEmpty, bool isComment)
        {
            Number = number;
            Indent = indent;
            Raw = raw;
            Text = text;
            IsEnd = isEnd;
            IsEmpty = isEmpty;
            IsComment = isComment;
        }

        public int Number { get; }

        /// <summary>Column of the first significant character.</summary>
        public int Indent { get; }

        /// <summary>The whole original line, untouched. Block scalars read this.</summary>
        public string Raw { get; }

        /// <summary>
        /// Content from Indent onward, right-trimmed, with comments NOT removed.
        ///
        /// Stripping happens where a line is interpreted as structure, never here: inside a block
        /// scalar a `#` is content, and a shell line may legitimately carry an unbalanced quote.
        /// Stripping eagerly would corrupt both.
        /// </summary>
        public string Text { get; }

        /// <summary>A `---` or `...` document boundary.</summary>
        public bool IsEnd { get; }

        /// <summary>Nothing but spaces.</summary>
        public bool IsEmpty { get; }

        /// <summary>The first significant character is `#`.</summary>
        public bool IsComment { get; }

        /// <summary>Skipped when reading structure, but content when inside a block scalar.</summary>
        public bool IsBlank => IsEmpty || IsComment;

        public bool IsSequenceEntry => !IsBlank && !IsEnd
            && (Text == "-" || Text.StartsWith("- ", StringComparison.Ordinal));
    }

    private static List<Line> Scan(string text)
    {
        var normalized = text.Replace("\r\n", "\n").Replace('\r', '\n');
        var rawLines = normalized.Split('\n').ToList();
        if (rawLines.Count > 1 && rawLines[^1].Length == 0)
        {
            // The final newline terminates the last line; it does not add an empty one. Keeping it
            // would give a `|+` block scalar one break too many.
            rawLines.RemoveAt(rawLines.Count - 1);
        }

        var result = new List<Line>();
        var number = 0;
        foreach (var raw in rawLines)
        {
            number++;
            var indent = 0;
            while (indent < raw.Length && raw[indent] == ' ')
            {
                indent++;
            }

            if (indent < raw.Length && raw[indent] == '\t')
            {
                throw new YamlException($"line {number}: a tab may not be used for indentation");
            }

            var rest = raw.Substring(indent);
            if (rest.TrimEnd().Length == 0)
            {
                result.Add(new Line(number, indent, raw, string.Empty, false, true, false));
                continue;
            }

            if (rest == "---" || rest == "...")
            {
                result.Add(new Line(number, indent, raw, rest, true, false, false));
                continue;
            }

            if (rest.StartsWith("--- ", StringComparison.Ordinal))
            {
                // An inline document start may carry a scalar node, but not a compact mapping or a
                // sequence: YAML forbids both there, so refuse rather than invent a reading.
                var content = rest.Substring(4).TrimStart();
                if (content == "-" || content.StartsWith("- ", StringComparison.Ordinal)
                    || MappingKeyLength(content) >= 0)
                {
                    throw new YamlException(
                        $"line {number}: a document start may not carry a mapping or a sequence inline");
                }

                result.Add(new Line(number, indent, raw, content, false, false,
                    content.StartsWith("#", StringComparison.Ordinal)));
                continue;
            }

            result.Add(new Line(number, indent, raw, rest.TrimEnd(), false, false, rest[0] == '#'));
        }

        return result;
    }

    /// <summary>
    /// Removes a trailing comment. A `#` only starts one at the beginning of the content or after
    /// whitespace, and a quote only opens a scalar at a token boundary — so an apostrophe inside a
    /// word, and an unbalanced quote inside a shell command, are ordinary characters.
    /// </summary>
    private static string StripComment(string text)
    {
        var atTokenStart = true;
        var index = 0;
        while (index < text.Length)
        {
            var character = text[index];
            if (character == '#' && atTokenStart)
            {
                return text.Substring(0, index);
            }

            if ((character == '\'' || character == '"') && atTokenStart)
            {
                index = SkipQuoted(text, index);
                atTokenStart = false;
                continue;
            }

            atTokenStart = character == ' ' || character == '\t' || character is '[' or '{' or ',';
            index++;
        }

        return text;
    }

    /// <summary>Returns the index just past the quoted scalar starting at start.</summary>
    private static int SkipQuoted(string text, int start)
    {
        var quote = text[start];
        var index = start + 1;
        while (index < text.Length)
        {
            if (text[index] == '\\' && quote == '"')
            {
                index += 2;
                continue;
            }

            if (text[index] == quote)
            {
                if (quote == '\'' && index + 1 < text.Length && text[index + 1] == '\'')
                {
                    index += 2;
                    continue;
                }

                return index + 1;
            }

            index++;
        }

        // An unterminated quote on a structural line is not a comment problem: treat the rest of the
        // line as the scalar's text rather than failing, because a plain scalar may contain a quote.
        return text.Length;
    }

    // ── Node parsing ─────────────────────────────────────────────────────────────────────

    private static int SkipSeparators(List<Line> lines, int index)
    {
        while (index < lines.Count && (lines[index].IsBlank || lines[index].IsEnd))
        {
            index++;
        }

        return index;
    }

    private static int SkipBlanks(List<Line> lines, int index)
    {
        while (index < lines.Count && lines[index].IsBlank)
        {
            index++;
        }

        return index;
    }

    private static object? ParseNode(List<Line> lines, ref int index, int indent)
    {
        index = SkipBlanks(lines, index);
        if (index >= lines.Count)
        {
            return null;
        }

        var line = lines[index];
        if (line.IsEnd)
        {
            return null;
        }

        if (line.IsSequenceEntry)
        {
            return ParseSequence(lines, ref index, indent);
        }

        if (MappingKeyLength(line.Text) >= 0)
        {
            return ParseMapping(lines, ref index, indent);
        }

        // A document whose root is a plain scalar. A multi-line plain scalar is not supported: the
        // document loop refuses the continuation rather than guessing where the scalar ends.
        index++;
        return ParseInlineValue(line.Text, lines, ref index, indent - 1, line.Number);
    }

    private static List<object?> ParseSequence(List<Line> lines, ref int index, int indent)
    {
        var items = new List<object?>();
        while (true)
        {
            index = SkipBlanks(lines, index);
            if (index >= lines.Count)
            {
                break;
            }

            var line = lines[index];
            if (line.IsEnd || line.Indent < indent || !line.IsSequenceEntry)
            {
                break;
            }

            if (line.Indent > indent)
            {
                throw new YamlException($"line {line.Number}: a sequence entry is over-indented");
            }

            // Content after "- ". Its column becomes the indent of any mapping the entry starts.
            var content = line.Text.Length > 1 ? line.Text.Substring(2).TrimStart() : string.Empty;
            var contentColumn = line.Indent + (line.Text.Length - content.Length);
            index++;

            if (content.Length == 0)
            {
                index = SkipBlanks(lines, index);
                if (index < lines.Count && !lines[index].IsEnd && lines[index].Indent > indent)
                {
                    items.Add(ParseNode(lines, ref index, lines[index].Indent));
                }
                else
                {
                    items.Add(null);
                }

                continue;
            }

            if (content == "-" || content.StartsWith("- ", StringComparison.Ordinal))
            {
                // A nested sequence: re-read this line as though its content started at its own
                // column, so `- - a` yields a list inside a list rather than the text "- a".
                lines[index - 1] = new Line(line.Number, contentColumn, line.Raw, content, false, false, false);
                var nested = index - 1;
                items.Add(ParseSequence(lines, ref nested, contentColumn));
                index = nested;
                continue;
            }

            if (MappingKeyLength(content) < 0)
            {
                items.Add(ParseInlineValue(content, lines, ref index, contentColumn, line.Number));
                continue;
            }

            // A compact mapping: the first pair sits on the dash line and further keys align under it.
            items.Add(ParseCompactMapping(lines, ref index, content, contentColumn));
        }

        return items;
    }

    /// <summary>
    /// Reads a mapping whose first key/value pair was already taken off a `- ` line. Later keys are
    /// expected at column.
    /// </summary>
    private static Dictionary<string, object?> ParseCompactMapping(List<Line> lines, ref int index,
        string firstLine, int column)
    {
        var map = new Dictionary<string, object?>(StringComparer.Ordinal);
        var keyLength = MappingKeyLength(firstLine);
        var key = UnquoteKey(firstLine.Substring(0, keyLength));
        var remainder = firstLine.Substring(keyLength + 1).TrimStart();
        map[key] = remainder.Length == 0
            ? ParseChildBlock(lines, ref index, column)
            : ParseInlineValue(remainder, lines, ref index, column, 0);

        while (true)
        {
            index = SkipBlanks(lines, index);
            if (index >= lines.Count)
            {
                break;
            }

            var line = lines[index];
            if (line.IsEnd || line.Indent != column || line.IsSequenceEntry)
            {
                break;
            }

            var length = MappingKeyLength(line.Text);
            if (length < 0)
            {
                throw new YamlException($"line {line.Number}: expected a mapping key");
            }

            index++;
            var nextKey = UnquoteKey(line.Text.Substring(0, length));
            var nextRemainder = line.Text.Substring(length + 1).TrimStart();
            map[nextKey] = nextRemainder.Length == 0
                ? ParseChildBlock(lines, ref index, column)
                : ParseInlineValue(nextRemainder, lines, ref index, column, line.Number);
        }

        return map;
    }

    private static Dictionary<string, object?> ParseMapping(List<Line> lines, ref int index, int indent)
    {
        var map = new Dictionary<string, object?>(StringComparer.Ordinal);
        while (true)
        {
            index = SkipBlanks(lines, index);
            if (index >= lines.Count)
            {
                break;
            }

            var line = lines[index];
            if (line.IsEnd || line.Indent < indent || line.IsSequenceEntry)
            {
                break;
            }

            if (line.Indent > indent)
            {
                throw new YamlException($"line {line.Number}: a mapping key is over-indented");
            }

            var keyLength = MappingKeyLength(line.Text);
            if (keyLength < 0)
            {
                throw new YamlException($"line {line.Number}: expected a mapping key, found a scalar");
            }

            var key = UnquoteKey(line.Text.Substring(0, keyLength));
            if (key == "<<")
            {
                throw new YamlException($"line {line.Number}: merge keys are not supported");
            }

            var remainder = line.Text.Substring(keyLength + 1).TrimStart();
            index++;
            map[key] = remainder.Length == 0
                ? ParseChildBlock(lines, ref index, indent)
                : ParseInlineValue(remainder, lines, ref index, indent, line.Number);
        }

        return map;
    }

    /// <summary>
    /// The value of a key with nothing after it: either a more-indented block, or a sequence written
    /// at the same indentation as its key, which is how every workflow in this repository lists steps.
    /// </summary>
    private static object? ParseChildBlock(List<Line> lines, ref int index, int parentIndent)
    {
        index = SkipBlanks(lines, index);
        if (index >= lines.Count)
        {
            return null;
        }

        var line = lines[index];
        if (line.IsEnd)
        {
            return null;
        }

        if (line.Indent > parentIndent)
        {
            return ParseNode(lines, ref index, line.Indent);
        }

        if (line.Indent == parentIndent && line.IsSequenceEntry)
        {
            return ParseSequence(lines, ref index, parentIndent);
        }

        return null;
    }

    /// <summary>
    /// Length of the key in a `key: value` line, or -1 when the line is not a mapping entry. The
    /// separator is the first colon followed by a space (or ending the line) that is not inside a
    /// quoted key or a flow collection.
    /// </summary>
    private static int MappingKeyLength(string text)
    {
        if (text.Length == 0 || text[0] == '[' || text[0] == '{')
        {
            return -1;
        }

        var index = 0;
        if (text[0] == '\'' || text[0] == '"')
        {
            index = SkipQuoted(text, 0);
            if (index >= text.Length || text[index] != ':'
                || (index + 1 < text.Length && text[index + 1] != ' '))
            {
                return -1;
            }

            return index;
        }

        while (index < text.Length)
        {
            var character = text[index];
            if (character == ':' && (index + 1 == text.Length || text[index + 1] == ' '))
            {
                return index;
            }

            if (character is '[' or '{' or '\'' or '"')
            {
                return -1;
            }

            index++;
        }

        return -1;
    }

    private static string UnquoteKey(string key)
    {
        var trimmed = key.TrimEnd();
        if (trimmed.Length >= 2 && ((trimmed[0] == '\'' && trimmed[^1] == '\'')
                                    || (trimmed[0] == '"' && trimmed[^1] == '"')))
        {
            return Unquote(trimmed);
        }

        RejectUnsupportedToken(trimmed);
        return trimmed;
    }

    /// <summary>
    /// A value written on the same line as its key: a scalar, a flow collection or the header of a
    /// block scalar. The trailing comment is removed here, where the line is known to be structure.
    /// </summary>
    private static object? ParseInlineValue(string value, List<Line> lines, ref int index, int parentIndent, int number)
    {
        var content = StripComment(value).TrimEnd();
        if (content.Length == 0)
        {
            return null;
        }

        RejectUnsupportedToken(content, number);
        if (content[0] == '|' || content[0] == '>')
        {
            return ParseBlockScalar(content, lines, ref index, parentIndent, number);
        }

        if (content[0] == '[' || content[0] == '{')
        {
            var end = SkipFlow(content, 0);
            if (end != content.Length)
            {
                throw new YamlException($"line {number}: trailing content after a flow collection");
            }

            var cursor = 0;
            return ParseFlow(content, ref cursor);
        }

        if (content[0] == '\'' || content[0] == '"')
        {
            var end = SkipQuoted(content, 0);
            if (end != content.Length)
            {
                throw new YamlException($"line {number}: trailing content after a quoted scalar");
            }

            return Unquote(content);
        }

        return Scalar(content);
    }

    private static void RejectUnsupportedToken(string value, int number = 0)
    {
        // Anchors, aliases and tags change meaning in ways this reader does not model.
        if (value.Length > 0 && (value[0] == '&' || value[0] == '*' || value[0] == '!'))
        {
            var where = number > 0 ? $"line {number}: " : string.Empty;
            throw new YamlException($"{where}anchors, aliases and tags are not supported: {value[0]}");
        }
    }

    /// <summary>
    /// Literal (`|`) and folded (`&gt;`) block scalars, with their chomping indicator.
    ///
    /// The body is taken from each line's raw text, so shell comments, unbalanced quotes and trailing
    /// spaces inside a workflow `run:` block survive exactly as written. A comment-only line is
    /// content when it is indented inside the block, and structure when it is not.
    /// </summary>
    private static string ParseBlockScalar(string header, List<Line> lines, ref int index, int parentIndent, int number)
    {
        var folded = header[0] == '>';
        var chomp = ' ';
        foreach (var character in header.Substring(1))
        {
            if (character == '-' || character == '+')
            {
                chomp = character;
            }
            else if (!char.IsDigit(character))
            {
                throw new YamlException($"line {number}: unsupported block scalar header");
            }
        }

        // An explicit indentation indicator is legal YAML but unused here; refuse rather than guess.
        if (header.Substring(1).Any(char.IsDigit))
        {
            throw new YamlException($"line {number}: an explicit block scalar indent is not supported");
        }

        var body = new List<string>();
        var blockIndent = -1;
        while (index < lines.Count)
        {
            var line = lines[index];
            if (line.IsEnd)
            {
                break;
            }

            if (line.IsEmpty)
            {
                body.Add(string.Empty);
                index++;
                continue;
            }

            if (line.Indent <= parentIndent)
            {
                break;
            }

            if (blockIndent < 0)
            {
                blockIndent = line.Indent;
            }

            if (line.Indent < blockIndent)
            {
                break;
            }

            body.Add(line.Raw.Length > blockIndent ? line.Raw.Substring(blockIndent) : string.Empty);
            index++;
        }

        // Built in the "keep" form — every break present — so the chomping indicator can then trim
        // it. Trimming entries instead of breaks loses a trailing newline to a `|+` block.
        var text = folded ? Fold(body) : body.Count > 0 ? string.Join("\n", body) + "\n" : string.Empty;
        if (chomp == '-')
        {
            text = text.TrimEnd('\n');
        }
        else if (chomp != '+')
        {
            text = text.TrimEnd('\n');
            if (text.Length > 0)
            {
                text += "\n";
            }
        }

        return text;
    }

    /// <summary>
    /// A folded block scalar, in its "keep" form.
    ///
    /// Between two content lines separated by k empty lines the number of literal breaks is k + 1
    /// when either line is more-indented, and k otherwise; zero breaks folds to a single space. The
    /// last content line contributes one break plus one per trailing empty line, and a body with no
    /// content at all is just its empty lines. Those three rules together are what make
    /// `a / (indented) b / (blank) / c` fold to "a\n  b\n\nc".
    /// </summary>
    private static string Fold(List<string> body)
    {
        var content = new List<int>();
        for (var position = 0; position < body.Count; position++)
        {
            if (body[position].Length > 0)
            {
                content.Add(position);
            }
        }

        if (content.Count == 0)
        {
            return new string('\n', body.Count);
        }

        var builder = new StringBuilder();
        builder.Append('\n', content[0]);
        for (var nth = 0; nth < content.Count; nth++)
        {
            var position = content[nth];
            var entry = body[position];
            builder.Append(entry);
            if (nth + 1 < content.Count)
            {
                var following = content[nth + 1];
                var empties = following - position - 1;
                var moreIndented = entry.StartsWith(' ') || body[following].StartsWith(' ');
                var breaks = empties + (moreIndented ? 1 : 0);
                builder.Append(breaks == 0 ? " " : new string('\n', breaks));
            }
            else
            {
                builder.Append('\n', 1 + body.Count - position - 1);
            }
        }

        return builder.ToString();
    }

    // ── Flow collections ─────────────────────────────────────────────────────────────────

    private static int SkipFlow(string text, int start)
    {
        var open = text[start];
        var close = open == '[' ? ']' : '}';
        var depth = 0;
        var index = start;
        while (index < text.Length)
        {
            var character = text[index];
            if (character == '\'' || character == '"')
            {
                index = SkipQuoted(text, index);
                continue;
            }

            if (character == open)
            {
                depth++;
            }
            else if (character == close)
            {
                depth--;
                if (depth == 0)
                {
                    return index + 1;
                }
            }

            index++;
        }

        throw new YamlException("an unterminated flow collection");
    }

    private static object? ParseFlow(string text, ref int cursor)
    {
        cursor = SkipFlowSpace(text, cursor);
        if (cursor >= text.Length)
        {
            throw new YamlException("a flow collection ended early");
        }

        if (text[cursor] == '[')
        {
            cursor++;
            var items = new List<object?>();
            cursor = SkipFlowSpace(text, cursor);
            if (cursor < text.Length && text[cursor] == ']')
            {
                cursor++;
                return items;
            }

            while (cursor < text.Length)
            {
                items.Add(ParseFlow(text, ref cursor));
                cursor = SkipFlowSpace(text, cursor);
                if (cursor < text.Length && text[cursor] == ',')
                {
                    cursor++;
                    continue;
                }

                if (cursor < text.Length && text[cursor] == ']')
                {
                    cursor++;
                    return items;
                }

                throw new YamlException("a malformed flow sequence");
            }

            throw new YamlException("an unterminated flow sequence");
        }

        if (text[cursor] == '{')
        {
            cursor++;
            var map = new Dictionary<string, object?>(StringComparer.Ordinal);
            cursor = SkipFlowSpace(text, cursor);
            if (cursor < text.Length && text[cursor] == '}')
            {
                cursor++;
                return map;
            }

            while (cursor < text.Length)
            {
                var keyStart = cursor;
                while (cursor < text.Length && text[cursor] != ':' && text[cursor] != ',')
                {
                    cursor++;
                }

                if (cursor >= text.Length || text[cursor] != ':')
                {
                    throw new YamlException("a flow mapping entry without a key");
                }

                var key = UnquoteKey(text.Substring(keyStart, cursor - keyStart));
                cursor++;
                map[key] = ParseFlow(text, ref cursor);
                cursor = SkipFlowSpace(text, cursor);
                if (cursor < text.Length && text[cursor] == ',')
                {
                    cursor = SkipFlowSpace(text, cursor + 1);
                    continue;
                }

                if (cursor < text.Length && text[cursor] == '}')
                {
                    cursor++;
                    return map;
                }

                throw new YamlException("a malformed flow mapping");
            }

            throw new YamlException("an unterminated flow mapping");
        }

        if (text[cursor] == '\'' || text[cursor] == '"')
        {
            var end = SkipQuoted(text, cursor);
            var value = Unquote(text.Substring(cursor, end - cursor));
            cursor = end;
            return value;
        }

        var scalarStart = cursor;
        while (cursor < text.Length && text[cursor] != ',' && text[cursor] != ']' && text[cursor] != '}')
        {
            cursor++;
        }

        return Scalar(text.Substring(scalarStart, cursor - scalarStart).Trim());
    }

    private static int SkipFlowSpace(string text, int cursor)
    {
        while (cursor < text.Length && char.IsWhiteSpace(text[cursor]))
        {
            cursor++;
        }

        return cursor;
    }

    // ── Scalars ──────────────────────────────────────────────────────────────────────────

    private static string Unquote(string quoted)
    {
        if (quoted.Length < 2)
        {
            return quoted;
        }

        var body = quoted.Substring(1, quoted.Length - 2);
        if (quoted[0] == '\'')
        {
            return body.Replace("''", "'", StringComparison.Ordinal);
        }

        var builder = new StringBuilder(body.Length);
        for (var index = 0; index < body.Length; index++)
        {
            if (body[index] != '\\' || index + 1 >= body.Length)
            {
                builder.Append(body[index]);
                continue;
            }

            index++;
            builder.Append(body[index] switch
            {
                'n' => '\n',
                't' => '\t',
                'r' => '\r',
                '0' => '\0',
                '\\' => '\\',
                '"' => '"',
                _ => body[index],
            });
        }

        return builder.ToString();
    }

    /// <summary>
    /// Scalar typing: null, bool, number, otherwise the text itself. Quoted scalars never reach here,
    /// so `'5011'` stays a string and `5011` becomes a number.
    /// </summary>
    private static object? Scalar(string text)
    {
        var value = text.Trim();
        if (value.Length == 0 || value == "~"
            || string.Equals(value, "null", StringComparison.Ordinal))
        {
            return null;
        }

        if (string.Equals(value, "true", StringComparison.Ordinal))
        {
            return true;
        }

        if (string.Equals(value, "false", StringComparison.Ordinal))
        {
            return false;
        }

        var number = ResolveNumber(value);
        return number ?? value;
    }

    /// <summary>
    /// YAML 1.1 number resolution, matching PyYAML: a float needs both a dot and a signed exponent,
    /// a leading zero is octal, `0x` is hex, and underscores are digit separators. Returns null when
    /// the value is not a number, so it stays text.
    ///
    /// Two PyYAML behaviours are deliberately not reproduced, and both are the safer reading for a
    /// deploy manifest: a timestamp stays text rather than becoming a date, and sexagesimal `1:30`
    /// stays text rather than becoming 90.
    /// </summary>
    private static object? ResolveNumber(string value)
    {
        var sign = 1L;
        var body = value;
        if (body.Length > 0 && (body[0] == '+' || body[0] == '-'))
        {
            sign = body[0] == '-' ? -1L : 1L;
            body = body.Substring(1);
        }

        if (body.Length == 0)
        {
            return null;
        }

        if (string.Equals(body, ".inf", StringComparison.OrdinalIgnoreCase))
        {
            return sign * double.PositiveInfinity;
        }

        if (string.Equals(body, ".nan", StringComparison.OrdinalIgnoreCase))
        {
            return double.NaN;
        }

        if (char.IsAsciiDigit(body[0]) && body.All(character => char.IsAsciiDigit(character) || character == '_'))
        {
            var digits = body.Replace("_", string.Empty);
            if (digits.Length == 0)
            {
                return null;
            }

            try
            {
                if (digits.Length > 1 && digits[0] == '0')
                {
                    // A leading zero is octal, so a file mode written 0644 is the number 420.
                    return digits.All(character => character >= '0' && character <= '7')
                        ? sign * Convert.ToInt64(digits, 8)
                        : null;
                }

                return sign * long.Parse(digits, CultureInfo.InvariantCulture);
            }
            catch (OverflowException)
            {
                return null;
            }
        }

        if (body.Length > 2 && body.StartsWith("0x", StringComparison.OrdinalIgnoreCase)
            && body.Substring(2).All(character => Uri.IsHexDigit(character) || character == '_'))
        {
            try
            {
                return sign * Convert.ToInt64(body.Substring(2).Replace("_", string.Empty), 16);
            }
            catch (OverflowException)
            {
                return null;
            }
        }

        if (body.IndexOf('.') < 0)
        {
            return null;
        }

        var mantissa = body;
        var exponent = string.Empty;
        var marker = body.IndexOfAny(new[] { 'e', 'E' });
        if (marker >= 0)
        {
            mantissa = body.Substring(0, marker);
            exponent = body.Substring(marker + 1);
            // PyYAML resolves an exponent only when it carries an explicit sign, so 1.5e3 is text.
            if (exponent.Length < 2 || (exponent[0] != '+' && exponent[0] != '-')
                || !exponent.Substring(1).All(char.IsAsciiDigit))
            {
                return null;
            }
        }

        var dot = mantissa.IndexOf('.');
        var whole = mantissa.Substring(0, dot).Replace("_", string.Empty);
        var fraction = mantissa.Substring(dot + 1).Replace("_", string.Empty);
        if (whole.Length + fraction.Length == 0
            || !whole.All(char.IsAsciiDigit) || !fraction.All(char.IsAsciiDigit))
        {
            return null;
        }

        var normalized = whole + "." + fraction + (exponent.Length > 0 ? "e" + exponent : string.Empty);
        return double.TryParse(normalized, NumberStyles.Float, CultureInfo.InvariantCulture, out var real)
            ? sign * real
            : null;
    }
}

/// <summary>Navigation over the plain objects <see cref="YamlReader"/> produces.</summary>
internal static class YamlNavigation
{
    public static Dictionary<string, object?> AsMap(object? node, string context) => node switch
    {
        Dictionary<string, object?> map => map,
        null => throw new YamlException($"{context}: expected a mapping, found nothing"),
        _ => throw new YamlException($"{context}: expected a mapping, found {Describe(node)}"),
    };

    public static List<object?> AsSequence(object? node, string context) => node switch
    {
        List<object?> sequence => sequence,
        null => throw new YamlException($"{context}: expected a sequence, found nothing"),
        _ => throw new YamlException($"{context}: expected a sequence, found {Describe(node)}"),
    };

    public static string AsText(object? node, string context) => node switch
    {
        string text => text,
        null => throw new YamlException($"{context}: expected text, found nothing"),
        _ => node.ToString() ?? throw new YamlException($"{context}: expected text"),
    };

    public static object? Child(object? node, string key, string context)
    {
        var map = AsMap(node, context);
        return map.TryGetValue(key, out var value) ? value : null;
    }

    public static string Describe(object? node) => node switch
    {
        null => "nothing",
        string => "text",
        bool => "a boolean",
        long => "an integer",
        double => "a number",
        List<object?> => "a sequence",
        Dictionary<string, object?> => "a mapping",
        _ => node.GetType().Name,
    };
}
