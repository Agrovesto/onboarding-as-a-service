#!/usr/bin/env python3
"""Additional syntax-only checks. Not a C# compilation, Compose/schema or Nginx validation."""
import json
from pathlib import Path
import subprocess
import yaml
from tree_sitter import Language, Parser
import tree_sitter_c_sharp

root = Path(__file__).resolve().parents[1]
yamls = list((root/'deploy').rglob('*.yml')) + list((root/'.github/workflows').glob('*.yml')) + [root/'scripts/security-rules.yml']
for path in yamls:
    yaml.safe_load(path.read_text())
for path in (root/'deploy').rglob('*.json'):
    json.loads(path.read_text())
parser = Parser(Language(tree_sitter_c_sharp.language()))
# Scope syntax checks to operational source + tests; don't impose unrelated legacy parser constraints.
paths = [root/'API/Program.cs', root/'Infrastructure/GlobalExceptionMiddleware.cs']
for folder in ['API/Operations', 'API/Observability', 'API/HealthChecks',
               'Test/Unit/API/Operations', 'Test/Unit/API/HealthChecks']:
    paths += list((root/folder).glob('*.cs'))
paths += [root/p for p in ['API/Extensions/HealthCheckExtensions.cs', 'API/Extensions/OpenTelemetryExtensions.cs',
                           'API/Extensions/RequestLoggingExtensions.cs',
                           'API/Controllers/HealthController.cs', 'API/Controllers/ObservabilityDemoController.cs',
                           'Test/Integration/ActualStartupTests.cs']]
errors = [str(p.relative_to(root)) for p in paths if parser.parse(p.read_bytes()).root_node.has_error]
if errors:
    raise SystemExit('C# syntax errors: ' + ', '.join(errors))
print(f'Parsed {len(yamls)} YAML files, deployment JSON, {len(paths)} C# files (syntax only)')
