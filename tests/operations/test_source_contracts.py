from pathlib import Path
import json
import re
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]


class SourceContracts(unittest.TestCase):
    def test_active_project_and_sdk_match_image(self):
        self.assertIn('net10.0', (ROOT/'API/API.csproj').read_text())
        sdk=json.loads((ROOT/'global.json').read_text())['sdk']['version']
        self.assertIn('sdk:'+sdk, (ROOT/'API/Dockerfile').read_text())
        self.assertNotIn('OTEL_EXPORTER_OTLP_ENDPOINT=', (ROOT/'API/Dockerfile').read_text())
    def test_scoped_coverage_targets_actual_assembly(self):
        tree=ET.parse(ROOT/'Test/Test.csproj')
        scope=tree.find('.//Include').text
        self.assertIn('[API]', scope)
        self.assertNotIn('[NomaOS.Onboarding.API]', scope)
        self.assertEqual(tree.find('.//Threshold').text,'95')
    def test_actual_startup_has_single_health_registration_and_mapper(self):
        source=(ROOT/'API/Program.cs').read_text()
        self.assertEqual(source.count('AddNomaOsHealthChecks('),1)
        self.assertEqual(source.count('MapNomaOsHealthEndpoints('),1)
        self.assertIn('ConnectionMultiplexerFactory',source)
        self.assertNotIn('Console.WriteLine(',source)
        self.assertNotIn('KnownProxies.Clear',source)
    def test_actions_pinned_and_no_scan_bypass(self):
        for path in (ROOT/'.github/workflows').glob('*.yml'):
            source=path.read_text()
            for action in re.findall(r'uses: ([^\s]+)', source):
                if action.startswith('./'): continue
                self.assertRegex(action, r'@[0-9a-f]{40}$')
            self.assertNotIn('continue-on-error',source)
    def test_no_default_exporter_or_sql_text(self):
        source=(ROOT/'API/Extensions/OpenTelemetryExtensions.cs').read_text()
        self.assertNotIn('UseOtlpExporter()',source)
        self.assertIn('SetDbStatementForText = false',source)
        self.assertIn('OTEL_SDK_DISABLED',source)
    def test_dashboard_is_valid_json(self):
        dashboard=json.loads((ROOT/'deploy/monitoring/grafana/dashboard.json').read_text())
        self.assertGreaterEqual(len(dashboard['panels']),10)
