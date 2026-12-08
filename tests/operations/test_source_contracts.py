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
    # ── Vault KV location is declared in appsettings, credentials never are ─────────────
    def test_vault_location_declared_per_environment_without_credentials(self):
        declared = {
            'API/appsettings.json': 'kv/onboarding/production/appsetting',
            'API/appsettings.Staging.json': 'kv/onboarding/staging/appsetting',
        }
        for name, expected in declared.items():
            vault = json.loads((ROOT/name).read_text())['Vault']
            self.assertEqual(vault['Path'], expected, name)
            # A committed disable would silently turn a hosted environment into a no-secrets mode.
            self.assertNotIn('Enabled', vault, name)
            for credential in ('RoleId', 'SecretId', 'RoleID', 'SecretID', 'Token', 'Address'):
                self.assertNotIn(credential, vault, f'{name} must not carry {credential}')
        # Development files use // comments, which .NET's JSON provider accepts but json.loads does not.
        for name in ('API/appsettings.Development.json', 'API/appsettings.dev.json'):
            source = (ROOT/name).read_text()
            self.assertIn('"Path": "kv/onboarding/dev/appsetting"', source)
            self.assertNotIn('"RoleId"', source)
            self.assertNotIn('"SecretId"', source)

    def test_vault_resolved_from_configuration_not_hardcoded_environment(self):
        source = (ROOT/'API/Program.cs').read_text()
        self.assertIn('VaultSettings.Resolve(', source)
        for legacy in ('VAULT_SECRET_PATH', 'VAULT_KV_MOUNT', 'VAULT_ROLE_ID', 'VAULT_SECRET_ID'):
            self.assertNotIn(f'builder.Configuration["{legacy}"]', source, legacy)
        # Credentials still come from the protected environment, never from a checked-in file.
        self.assertIn('VAULT_ROLE_ID', (ROOT/'API/Operations/VaultSettings.cs').read_text())

    # ── Uptime endpoint ─────────────────────────────────────────────────────────────────
    def test_uptime_endpoint_is_mapped_and_treated_as_a_probe(self):
        endpoints = (ROOT/'API/Extensions/HealthCheckExtensions.cs').read_text()
        self.assertIn('"/health/uptime"', endpoints)
        self.assertIn('WriteUptimeAsync', endpoints)
        # Probes must be exempt from HTTPS redirection or orchestrators receive 307s.
        operations = (ROOT/'API/Operations/OperationalConfiguration.cs').read_text()
        self.assertIn('/health/uptime', operations)
        self.assertIn('UptimeHealthCheck', endpoints)
        self.assertTrue((ROOT/'API/HealthChecks/UptimeHealthCheck.cs').exists())

    # ── Request logging privacy ─────────────────────────────────────────────────────────
    def test_request_logging_emits_route_template_never_raw_path(self):
        logging_extension = (ROOT/'API/Extensions/RequestLoggingExtensions.cs').read_text()
        self.assertNotIn('{RequestPath}', logging_extension)
        self.assertIn('{RequestRoute}', logging_extension)
        self.assertIn('Operational:', logging_extension)
        formatter = (ROOT/'API/Operations/OperationalLogging.cs').read_text()
        self.assertIn('"RequestRoute"', formatter)
        # The raw path Serilog captures must stay off the allowlist so it cannot reach the output.
        self.assertNotIn('"RequestPath"', formatter)
