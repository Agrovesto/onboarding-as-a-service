import http.server
import json
from pathlib import Path
import subprocess
import threading
import unittest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / 'deploy/scripts/ecs-verify.sh'
COMMIT = 'a' * 40
OTHER_COMMIT = 'b' * 40
TOKEN = 'SUPER-SENTINEL-OPERATIONS-TOKEN'


class Handler(http.server.BaseHTTPRequestHandler):
    """Serves configurable probe payloads and records what the script actually sent."""

    ready_payload = {}
    status_payload = {}
    status_code = 200
    ready_calls = 0
    fail_first = 0
    seen_authorization = []

    def log_message(self, *arguments):
        pass

    def _send(self, payload, code=None):
        body = json.dumps(payload).encode()
        self.send_response(code if code is not None else Handler.status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path.startswith('/health/ready'):
            Handler.ready_calls += 1
            if Handler.fail_first and Handler.ready_calls <= Handler.fail_first:
                self._send({'status': 'Unhealthy', 'ready': False}, code=503)
                return
            self._send(Handler.ready_payload)
            return
        if self.path.startswith('/status'):
            Handler.seen_authorization.append(self.headers.get('Authorization'))
            self._send(Handler.status_payload)
            return
        self._send({}, code=404)


class EcsVerifyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), Handler)
        cls.base = f'http://127.0.0.1:{cls.server.server_address[1]}'
        threading.Thread(target=cls.server.serve_forever, daemon=True).start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()

    def setUp(self):
        Handler.ready_payload = {
            'status': 'Healthy', 'ready': True,
            'service': 'onboarding-api', 'gitSha': COMMIT, 'slot': 'ecs',
            'checks': [{'name': 'sqlserver', 'status': 'Healthy'}],
        }
        Handler.status_payload = {
            'status': 'Healthy', 'ready': True,
            'service': {'name': 'onboarding-api', 'gitSha': COMMIT, 'slot': 'ecs'},
        }
        Handler.status_code = 200
        Handler.ready_calls = 0
        Handler.fail_first = 0
        Handler.seen_authorization = []

    def run_script(self, **env):
        environment = {
            'PATH': '/usr/bin:/bin',
            'PUBLIC_READY_URL': f'{self.base}/health/ready',
            'EXPECTED_COMMIT': COMMIT,
            'ATTEMPTS': '3', 'INTERVAL': '0', 'MAX_TIME': '5',
        }
        environment.update({k: v for k, v in env.items() if v is not None})
        result = subprocess.run(['bash', str(SCRIPT)], env=environment,
                                capture_output=True, text=True, timeout=60)
        return result

    def last_json(self, result):
        lines = [line for line in result.stdout.splitlines() if line.startswith('{')]
        return json.loads(lines[-1])

    # ── Happy path ──────────────────────────────────────────────────────────────────────

    def test_verified_when_readiness_and_status_agree(self):
        result = self.run_script(STATUS_URL=f'{self.base}/status', OPERATIONS_TOKEN=TOKEN)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.last_json(result), {'result': 'verified', 'commit': COMMIT, 'slot': 'ecs'})

    def test_token_is_sent_as_a_bearer_header(self):
        self.run_script(STATUS_URL=f'{self.base}/status', OPERATIONS_TOKEN=TOKEN)
        self.assertEqual(Handler.seen_authorization, [f'Bearer {TOKEN}'])

    def test_token_never_appears_in_output(self):
        result = self.run_script(STATUS_URL=f'{self.base}/status', OPERATIONS_TOKEN=TOKEN)
        self.assertNotIn(TOKEN, result.stdout)
        self.assertNotIn(TOKEN, result.stderr)

    # ── Identity and readiness failures ─────────────────────────────────────────────────

    def test_wrong_commit_in_readiness_fails(self):
        Handler.ready_payload['gitSha'] = OTHER_COMMIT
        result = self.run_script()
        self.assertEqual(result.returncode, 1)
        problems = self.last_json(result)['problems']
        self.assertTrue(any('commit' in p for p in problems), problems)

    def test_not_ready_fails(self):
        Handler.ready_payload.update({'ready': False, 'status': 'Unhealthy'})
        result = self.run_script()
        self.assertEqual(result.returncode, 1)
        self.assertTrue(any('ready' in p for p in self.last_json(result)['problems']))

    def test_wrong_slot_fails(self):
        Handler.ready_payload['slot'] = 'blue'
        result = self.run_script()
        self.assertEqual(result.returncode, 1)
        self.assertTrue(any('slot' in p for p in self.last_json(result)['problems']))

    def test_expected_slot_can_be_overridden(self):
        Handler.ready_payload['slot'] = 'canary'
        result = self.run_script(EXPECTED_SLOT='canary')
        self.assertEqual(result.returncode, 0, result.stdout)

    def test_status_commit_disagreement_fails_even_when_ready(self):
        Handler.status_payload['service']['gitSha'] = OTHER_COMMIT
        result = self.run_script(STATUS_URL=f'{self.base}/status', OPERATIONS_TOKEN=TOKEN)
        self.assertEqual(result.returncode, 1)
        self.assertTrue(any('/status commit' in p for p in self.last_json(result)['problems']))

    def test_non_json_readiness_fails(self):
        Handler.ready_payload = 'not json'
        # json.dumps of a str produces a quoted string, which is not an object.
        result = self.run_script()
        self.assertEqual(result.returncode, 1)

    def test_retries_until_readiness_answers(self):
        Handler.fail_first = 2
        result = self.run_script(ATTEMPTS='5')
        self.assertEqual(result.returncode, 0, result.stdout)
        self.assertEqual(Handler.ready_calls, 3)

    def test_gives_up_after_the_bounded_attempts(self):
        Handler.fail_first = 99
        result = self.run_script(ATTEMPTS='2')
        self.assertEqual(result.returncode, 1)
        self.assertEqual(self.last_json(result)['reason'], 'public readiness never answered')
        self.assertEqual(Handler.ready_calls, 2)

    # ── /status is optional but never silently assumed ──────────────────────────────────

    def test_status_is_reported_skipped_when_not_configured(self):
        result = self.run_script()
        self.assertEqual(result.returncode, 0)
        lines = [json.loads(line) for line in result.stdout.splitlines() if line.startswith('{')]
        skipped = [line for line in lines if line.get('probe') == 'status']
        self.assertEqual(skipped[0]['result'], 'skipped')

    def test_status_required_makes_a_skip_a_failure(self):
        result = self.run_script(STATUS_REQUIRED='true')
        self.assertEqual(result.returncode, 1)

    def test_unreachable_status_endpoint_fails(self):
        result = self.run_script(STATUS_URL=f'{self.base}/nope', OPERATIONS_TOKEN=TOKEN)
        self.assertEqual(result.returncode, 1)

    # ── Argument validation ─────────────────────────────────────────────────────────────

    def test_refuses_a_short_commit(self):
        result = self.run_script(EXPECTED_COMMIT='abc123')
        self.assertEqual(result.returncode, 2)
        self.assertEqual(self.last_json(result)['result'], 'refused')

    def test_refuses_an_uppercase_commit(self):
        self.assertEqual(self.run_script(EXPECTED_COMMIT='A' * 40).returncode, 2)

    def test_refuses_plain_http_for_a_non_loopback_host(self):
        result = self.run_script(PUBLIC_READY_URL='http://alb.internal.invalid/health/ready')
        self.assertEqual(result.returncode, 2)
        self.assertIn('https', self.last_json(result)['reason'])

    def test_refuses_a_relative_url(self):
        self.assertEqual(self.run_script(PUBLIC_READY_URL='/health/ready').returncode, 2)

    def test_refuses_an_unexpected_slot_shape(self):
        self.assertEqual(self.run_script(EXPECTED_SLOT='Bad Slot').returncode, 2)

    def test_missing_required_environment_exits_nonzero(self):
        result = subprocess.run(['bash', str(SCRIPT)], env={'PATH': '/usr/bin:/bin'},
                                capture_output=True, text=True, timeout=30)
        self.assertNotEqual(result.returncode, 0)


if __name__ == '__main__':
    unittest.main()
