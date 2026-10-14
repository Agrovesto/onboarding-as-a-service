import importlib.util
import json
from pathlib import Path
from types import SimpleNamespace
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('release', ROOT / 'deploy/scripts/release.py')
release = importlib.util.module_from_spec(spec)
spec.loader.exec_module(release)

OLD = dict(slot='blue', image='registry/app@sha256:' + 'a'*64, commit='a'*40, port=18081)
NEW = dict(slot='green', image='registry/app@sha256:' + 'b'*64, commit='b'*40, port=18082)


class Host:
    def __init__(self, state, failure=None):
        self.state = state
        self.args = SimpleNamespace(host='app.example.invalid', environment='staging')
        self.failure = failure
        self.calls = []

    def prepare(self, target): self.calls.append(('prepare', target['slot']))
    def candidate(self, target):
        self.calls.append(('candidate', target['slot']))
        if self.failure == 'candidate': raise RuntimeError('bad candidate')
    def reload(self):
        self.calls.append(('reload', None))
        if self.failure == 'reload':
            self.failure = None
            raise RuntimeError('nginx -t failure')
    def verify_edge(self, target):
        self.calls.append(('verify', target['slot']))
        if self.failure in ('edge', 'interrupt') and target['slot'] == 'green':
            if self.failure == 'interrupt': raise KeyboardInterrupt()
            raise RuntimeError('bad edge')


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.state = Path(self.temp.name)
        (self.state/'routes').mkdir()
        self.original = release.route('app.example.invalid', 'staging', 'blue')
        (self.state/'routes/onboarding.conf').write_text(self.original)
        (self.state/'current.json').write_text(json.dumps(OLD))
        (self.state/'routes/unrelated.conf').write_text('unrelated app')

    def test_healthy_commit_retains_previous_identity(self):
        host = Host(self.state)
        release.transaction(host, NEW)
        self.assertEqual(json.loads((self.state/'current.json').read_text()), NEW)
        self.assertEqual(json.loads((self.state/'previous.json').read_text()), OLD)
        self.assertFalse((self.state/'pending.json').exists())
        self.assertIn('onboarding-staging-green', (self.state/'routes/onboarding.conf').read_text())
        self.assertEqual((self.state/'routes/unrelated.conf').read_text(), 'unrelated app')

    def test_failures_restore_route_and_state(self):
        for stage in ('candidate', 'reload', 'edge', 'interrupt'):
            with self.subTest(stage=stage):
                host = Host(self.state, stage)
                with self.assertRaises((RuntimeError, KeyboardInterrupt)):
                    release.transaction(host, NEW)
                self.assertEqual((self.state/'routes/onboarding.conf').read_text(), self.original)
                self.assertEqual(json.loads((self.state/'current.json').read_text()), OLD)
                self.assertFalse((self.state/'pending.json').exists())

    def test_live_slot_is_never_recreated(self):
        host = Host(self.state)
        with self.assertRaises(RuntimeError): release.transaction(host, OLD)
        self.assertEqual(host.calls, [])

    def test_manual_rollback_uses_real_previous_digest(self):
        host = Host(self.state)
        release.transaction(host, NEW)
        previous = json.loads((self.state/'previous.json').read_text())
        release.transaction(host, previous)
        self.assertEqual(json.loads((self.state/'current.json').read_text()), OLD)
        self.assertEqual((self.state/'routes/onboarding.conf').read_text(), self.original)

    def test_killed_transaction_blocks_next_release_until_recovered(self):
        release.atomic(self.state/'pending.json', json.dumps({'previous': OLD, 'route': self.original}))
        release.atomic(self.state/'routes/onboarding.conf', release.route('app.example.invalid', 'staging', 'green'))
        host = Host(self.state)
        with self.assertRaises(RuntimeError): release.transaction(host, NEW)
        release.recover(host)
        self.assertEqual((self.state/'routes/onboarding.conf').read_text(), self.original)

    def test_concurrent_deployments_rejected(self):
        with release.deployment_lock(self.state):
            with self.assertRaises(BlockingIOError):
                with release.deployment_lock(self.state): pass

    def test_probe_requires_identity_and_real_dependency_checks(self):
        body = dict(gitSha=NEW['commit'], slot='green', status='Healthy', ready=True,
                    checks=[dict(name=n,status='Healthy') for n in ['sqlserver','redis','vault']])
        release.require_probe(body, NEW)
        for override in ({'checks':[]}, {'gitSha':OLD['commit']}, {'slot':'blue'}, {'ready':False}, {'status':'Unhealthy'}):
            with self.subTest(override=override), self.assertRaises(RuntimeError): release.require_probe(dict(body, **override), NEW)

    def test_route_defers_dns_and_validates_untrusted_input(self):
        self.assertIn('proxy_pass http://$backend;', self.original)
        self.assertNotIn('upstream ', self.original)
        with self.assertRaises(ValueError): release.route('x; include /evil;', 'staging', 'blue')
        with self.assertRaises(ValueError): release.route('x', '../other', 'blue')
        with self.assertRaises(ValueError): release.route('x', 'staging', 'red')

    def test_atomic_files_have_correct_permissions(self):
        release.atomic(self.state/'routes/onboarding.conf', self.original)
        release.atomic(self.state/'current.json', '{}')
        self.assertEqual((self.state/'routes/onboarding.conf').stat().st_mode & 0o777, 0o644)
        self.assertEqual((self.state/'current.json').stat().st_mode & 0o777, 0o600)

    def test_failed_recovery_keeps_journal(self):
        release.atomic(self.state/'pending.json', json.dumps({'previous': OLD, 'route': self.original}))
        with self.assertRaises(RuntimeError): release.recover(Host(self.state, 'reload'))
        self.assertTrue((self.state/'pending.json').exists())
