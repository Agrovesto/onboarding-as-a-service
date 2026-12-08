import contextlib
import importlib.util
import io
import json
from pathlib import Path
from types import SimpleNamespace
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('ssm_deploy', ROOT / 'deploy/scripts/ssm_deploy.py')
ssm = importlib.util.module_from_spec(spec)
spec.loader.exec_module(ssm)

IMAGE = 'registry.example.invalid/onboarding-api@sha256:' + 'c' * 64
COMMIT = 'd' * 40
CHECKSUM = 'e' * 64
COMMAND_ID = 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'

BASE = dict(action='deploy', region='eu-west-1', instance_id='i-0123456789abcdef0',
            kit_uri='s3://kit-bucket/staging/kit.tar.gz', kit_sha256=CHECKSUM,
            vhost='staging.internal', platform='linux/amd64', image=IMAGE, commit=COMMIT,
            blue_port=5011, green_port=5012, edge_port=18080,
            document_name='AWS-RunShellScript', timeout=600, remote_timeout=500,
            poll_interval=0, aws_timeout=5, execute=False, print_script=True)


def args(**over):
    return SimpleNamespace(**{**BASE, **over})


def argv(**over):
    flags = {'action': '--action', 'region': '--region', 'instance_id': '--instance-id',
             'kit_uri': '--kit-uri', 'kit_sha256': '--kit-sha256', 'vhost': '--vhost',
             'platform': '--platform', 'image': '--image', 'commit': '--commit',
             'blue_port': '--blue-port', 'green_port': '--green-port', 'edge_port': '--edge-port',
             'document_name': '--document-name', 'timeout': '--timeout',
             'remote_timeout': '--remote-timeout', 'poll_interval': '--poll-interval'}
    out = []
    for key, flag in flags.items():
        value = over.get(key, BASE[key])
        if value is not None:
            out += [flag, str(value)]
    if over.get('execute'):
        out.append('--execute')
    if over.get('print_script'):
        out.append('--print-script')
    return out


def run(**over):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        code = ssm.main(argv(**over))
    return code, out.getvalue()


class FakeAws:
    """Stands in for the aws CLI. Dispatches on the SSM --query the script asks for."""

    def __init__(self, statuses, stdout='', stderr=''):
        self.statuses = list(statuses)
        self.stdout = stdout
        self.stderr = stderr
        self.calls = []
        self.status_calls = 0

    def __call__(self, arguments, *command):
        self.calls.append(command)
        if 'send-command' in command:
            return COMMAND_ID
        query = command[command.index('--query') + 1]
        if query == 'status':
            self.status_calls += 1
            index = min(self.status_calls - 1, len(self.statuses) - 1)
            return self.statuses[index]
        if query == 'standardOutputContent':
            return self.stdout
        if query == 'standardErrorContent':
            return self.stderr
        raise AssertionError(f'unexpected query {query}')


class Clock:
    """Deterministic monotonic clock so deadline tests do not actually wait."""

    def __init__(self, step=1000):
        self.now = 0
        self.step = step
        self.sleeps = []

    def monotonic(self):
        self.now += self.step
        return self.now

    def sleep(self, seconds):
        self.sleeps.append(seconds)


class ValidationTests(unittest.TestCase):
    def test_accepts_the_documented_staging_shape(self):
        resolved = ssm.validate(args())
        self.assertEqual(resolved['blue'], 5011)
        self.assertEqual(resolved['green'], 5012)
        self.assertEqual(resolved['edge'], 18080)
        self.assertEqual(resolved['image'], IMAGE)

    def test_rejects_shell_metacharacters_in_every_interpolated_value(self):
        # Each of these is embedded in a generated remote script, so none may carry quoting,
        # whitespace, expansion or command-substitution characters.
        cases = {
            'vhost': ["x'; rm -rf /; '", 'two words', 'a`id`.internal', '$(id)', 'A.UPPER', 'a|b'],
            'image': ['repo:latest', 'repo', 'r$HOME@sha256:' + 'c' * 64,
                      'r@sha256:' + 'c' * 63, 'r@sha256:' + 'z' * 64],
            'commit': ['abc123', 'D' * 40, COMMIT + '0'],
            'kit_uri': ['https://evil.example/kit.tar.gz', 's3://bucket/kit.tar.gz; rm -rf /',
                        's3://ab/kit.tar.gz', 'file:///etc/passwd'],
            'kit_sha256': ['E' * 64, 'e' * 63, CHECKSUM + ';id'],
            'instance_id': ['not-an-instance', 'i-XYZ', '*'],
            'document_name': ['AWS-RunShellScript;id', 'a' * 129],
        }
        for field, values in cases.items():
            for value in values:
                with self.subTest(field=field, value=value):
                    with self.assertRaises(ssm.DeploymentError):
                        ssm.validate(args(**{field: value}))

    def test_rejects_bad_platform(self):
        with self.assertRaises(ssm.DeploymentError):
            ssm.validate(args(platform='windows/amd64'))

    def test_ports_must_be_distinct_and_unprivileged(self):
        for over in [{'blue_port': 5011, 'green_port': 5011},
                     {'edge_port': 80}, {'blue_port': 70000}]:
            with self.subTest(**over):
                with self.assertRaises(ssm.DeploymentError):
                    ssm.validate(args(**over))

    def test_deploy_requires_image_and_commit(self):
        with self.assertRaises(ssm.DeploymentError):
            ssm.validate(args(image=None))
        with self.assertRaises(ssm.DeploymentError):
            ssm.validate(args(commit=None))

    def test_rollback_recover_and_status_need_no_image(self):
        for action in ('rollback', 'recover', 'status'):
            with self.subTest(action=action):
                resolved = ssm.validate(args(action=action, image=None, commit=None))
                self.assertNotIn('image', resolved)


class RemoteScriptTests(unittest.TestCase):
    def script(self, **over):
        values = args(**over)
        return ssm.remote_script(values.action, ssm.validate(values), values)

    def test_verifies_the_checksum_before_extracting(self):
        script = self.script()
        self.assertLess(script.index('sha256sum -c'), script.index('tar -xzf'),
                        'the kit must be checksummed before it is unpacked')
        self.assertLess(script.index('aws s3 cp'), script.index('sha256sum -c'))

    def test_kit_lands_outside_the_protected_state_directory(self):
        script = self.script()
        self.assertIn(ssm.KIT_ROOT, script)
        # /var/lib/onboarding/staging holds the 0600 env file, route, journal and identities.
        self.assertNotIn('/var/lib/onboarding/staging', script)

    def test_rejects_a_kit_that_does_not_contain_the_deploy_tree(self):
        self.assertIn('[ -d "$work/deploy" ]', self.script())

    def test_passes_release_arguments_through_quoted(self):
        script = self.script()
        last = script.strip().splitlines()[-1]
        self.assertTrue(last.startswith('python3 deploy/scripts/release.py deploy --execute'))
        for expected in ["--host 'staging.internal'", "--platform 'linux/amd64'",
                         '--blue-port 5011', '--green-port 5012', '--edge-port 18080',
                         f"--image '{IMAGE}'", f"--commit '{COMMIT}'"]:
            self.assertIn(expected, last)

    def test_rollback_omits_image_and_commit(self):
        last = self.script(action='rollback', image=None, commit=None).strip().splitlines()[-1]
        self.assertIn('release.py rollback --execute', last)
        self.assertNotIn('--image', last)
        self.assertNotIn('--commit', last)

    def test_fails_closed_under_set_e(self):
        script = self.script()
        self.assertTrue(script.startswith('set -euo pipefail'))
        self.assertIn("trap 'rm -rf \"$work\"' EXIT", script)

    def test_no_unquoted_interpolation_of_validated_values(self):
        # Every validated value must appear only inside single quotes.
        script = self.script()
        for value in (IMAGE, COMMIT, CHECKSUM, 'staging.internal', 's3://kit-bucket/staging/kit.tar.gz'):
            for occurrence in range(script.count(value)):
                start = script.index(value, 0 if occurrence == 0 else start + len(value))
                self.assertEqual(script[start - 1], "'", f'{value} is not single-quoted')


class MainTests(unittest.TestCase):
    def test_print_script_sends_nothing(self):
        code, out = run(print_script=True)
        self.assertEqual(code, 0)
        self.assertIn('release.py deploy', out)

    def test_without_execute_nothing_is_sent(self):
        code, out = run(print_script=False, execute=False)
        self.assertEqual(code, 2)
        self.assertEqual(json.loads(out)['result'], 'refused')
        self.assertIn('--execute', json.loads(out)['reason'])

    def test_validation_refusal_exits_two_with_a_reason_only(self):
        code, out = run(print_script=False, vhost="x'; rm -rf /; '")
        self.assertEqual(code, 2)
        report = json.loads(out)
        self.assertEqual(report['result'], 'refused')
        self.assertNotIn('rm -rf', report['reason'])

    def test_remote_timeout_must_be_shorter_than_the_polling_deadline(self):
        with self.assertRaises(SystemExit):
            run(timeout=100, remote_timeout=100, print_script=True)

    def send(self, statuses, stdout='', stderr='', clock_step=1, **over):
        fake = FakeAws(statuses, stdout, stderr)
        clock = Clock(clock_step)
        original_aws, original_time = ssm.aws, ssm.time
        ssm.aws, ssm.time = fake, clock
        try:
            code, out = run(print_script=False, execute=True, timeout=600,
                            remote_timeout=500, poll_interval=0, **over)
        finally:
            ssm.aws, ssm.time = original_aws, original_time
        return code, json.loads(out), fake

    def test_success_requires_release_py_to_report_verified(self):
        code, report, _ = self.send(['Success'], stdout='{"result": "verified", "slot": "green", "commit": "%s"}' % COMMIT)
        self.assertEqual(code, 0)
        self.assertEqual(report['result'], 'verified')
        self.assertEqual(report['release']['slot'], 'green')

    def test_green_ssm_without_a_verified_release_still_fails(self):
        code, report, _ = self.send(['Success'], stdout='something unparseable')
        self.assertEqual(code, 1, 'a successful invocation is not by itself a verified release')
        self.assertEqual(report['result'], 'verified')
        self.assertNotIn('release', report)

    def test_failed_invocation_fails(self):
        code, report, _ = self.send(['Failed'], stdout='{"result": "failed", "errorType": "RuntimeError"}')
        self.assertEqual(code, 1)
        self.assertEqual(report['result'], 'failed')
        self.assertEqual(report['ssmStatus'], 'Failed')
        self.assertEqual(report['release']['errorType'], 'RuntimeError')

    def test_polls_until_terminal(self):
        code, report, fake = self.send(
            ['Pending', 'InProgress', 'InProgress', 'Success'],
            stdout='{"result": "verified"}')
        self.assertEqual(code, 0)
        self.assertEqual(fake.status_calls, 4)

    def test_bounded_deadline_when_never_terminal(self):
        # Each monotonic read advances far past the deadline, so the loop cannot spin forever.
        code, report, _ = self.send(['InProgress'] * 100, clock_step=10_000)
        self.assertEqual(code, 1)
        self.assertEqual(report['errorType'], 'DeploymentError')
        self.assertIn('terminal state', report['reason'])

    def test_stderr_is_measured_but_never_echoed(self):
        sentinel = 'Data Source=Server=secret-host;Password=SUPER-SENTINEL'
        code, report, _ = self.send(['Success'], stdout='{"result": "verified"}', stderr=sentinel)
        self.assertEqual(report['stderrBytes'], len(sentinel))
        self.assertNotIn('SUPER-SENTINEL', json.dumps(report))

    def test_stdout_is_bounded(self):
        code, report, _ = self.send(['Success'], stdout='x' * (ssm.MAX_STDOUT * 3) + '\n{"result": "verified"}')
        self.assertLessEqual(len(report['stdout']), ssm.MAX_STDOUT)

    def test_status_action_does_not_require_a_verified_result(self):
        code, report, _ = self.send(['Success'], stdout='{"slot": "blue", "commit": "%s"}' % COMMIT,
                                    action='status', image=None, commit=None)
        self.assertEqual(code, 0)

    def test_aws_failure_is_reported_without_cli_stderr(self):
        def boom(arguments, *command):
            raise ssm.DeploymentError('aws ssm failed with exit 1')
        original = ssm.aws
        ssm.aws = boom
        try:
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = ssm.main(argv(print_script=False, execute=True))
        finally:
            ssm.aws = original
        self.assertEqual(code, 1)
        report = json.loads(out.getvalue())
        self.assertEqual(report['errorType'], 'DeploymentError')

    def test_send_command_rejects_a_malformed_command_id(self):
        fake = FakeAws(['Success'], stdout='{"result": "verified"}')
        fake_return = 'not-a-uuid'
        original = ssm.aws
        ssm.aws = lambda arguments, *command: fake_return if 'send-command' in command else fake(arguments, *command)
        try:
            out = io.StringIO()
            with contextlib.redirect_stdout(out):
                code = ssm.main(argv(print_script=False, execute=True))
        finally:
            ssm.aws = original
        self.assertEqual(code, 1)
        self.assertIn('command id', json.loads(out.getvalue())['reason'])


if __name__ == '__main__':
    unittest.main()
