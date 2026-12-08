import importlib.util
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('gate', ROOT/'scripts/coverage_gate.py')
gate = importlib.util.module_from_spec(spec)
spec.loader.exec_module(gate)


class CoverageGateTests(unittest.TestCase):
    names = ['HealthCheckJsonResponseWriter', 'RedisHealthCheck', 'VaultHealthCheck', 'UptimeHealthCheck',
             'AppMetrics', 'OperationalConfiguration', 'VaultSettings', 'SafeJsonFormatter',
             'OpenTelemetryExtensions', 'HealthCheckExtensions', 'RequestLoggingExtensions']
    def report(self, lines=95, branches=95, total=100, names=None):
        f = tempfile.NamedTemporaryFile(mode='w', delete=False)
        self.addCleanup(lambda: Path(f.name).unlink(missing_ok=True))
        f.write(f'<coverage lines-valid="{total}" lines-covered="{lines}" branches-valid="{total}" branches-covered="{branches}"><classes>')
        for name in self.names if names is None else names: f.write(f'<class name="NomaOS.{name}"/>')
        f.write('</classes></coverage>'); f.close()
        return f.name
    def test_pass(self): gate.verify(self.report())
    def test_low_line_or_branch_fails(self):
        for line, branch in [(94,100),(100,94)]:
            with self.assertRaises(ValueError): gate.verify(self.report(line,branch))
    def test_empty_report_fails(self):
        with self.assertRaises(ValueError): gate.verify(self.report(0,0,0))
    def test_wrong_assembly_scope_fails(self):
        with self.assertRaises(ValueError): gate.verify(self.report(names=['Unrelated']))
    def test_missing_report_fails(self):
        with self.assertRaises(FileNotFoundError): gate.verify('/nonexistent/coverage.xml')
