import json
from pathlib import Path
import os
import stat
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / 'deploy/scripts/ecs-rollback.sh'
CURRENT = 'arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:7'
TARGET = 'arn:aws:ecs:eu-west-1:123456789012:task-definition/onboarding-api:6'
DIGEST = 'sha256:' + 'c' * 64
COMMIT = 'd' * 40

STUB = r'''#!/usr/bin/env python3
"""Stands in for the aws CLI. Scenario comes from AWS_STUB_STATE; every call is logged."""
import json, os, sys

state = json.load(open(os.environ['AWS_STUB_STATE']))
calls = os.environ['AWS_STUB_CALLS']
argv = sys.argv[1:]
with open(calls, 'a') as log:
    log.write(' '.join(argv) + '\n')


def query():
    return argv[argv.index('--query') + 1]


def fail(message):
    print(message, file=sys.stderr)
    raise SystemExit(state.get('exitCode', 1))


if argv[0] == 'ecs' and argv[1] == 'describe-services':
    if state.get('describeServicesFails'):
        fail('An error occurred (ServiceNotFoundException)')
    print(state.get('current', '%s'))
elif argv[0] == 'ecs' and argv[1] == 'describe-task-definition':
    requested = argv[argv.index('--task-definition') + 1]
    if not requested.startswith('arn:'):
        # The real API resolves family:revision to a fully qualified ARN.
        requested = 'arn:aws:ecs:eu-west-1:123456789012:task-definition/' + requested
    if '--query' in argv:
        if query().startswith('taskDefinition.['):
            print(json.dumps([state.get('targetArn', requested), state.get('targetStatus', 'ACTIVE'), 'FARGATE']))
        else:
            print(state.get('image', 'repo.example.invalid/onboarding-api@' + 'sha256:' + 'c' * 64))
    else:
        print(json.dumps({'taskDefinition': {'taskDefinitionArn': requested}}))
elif argv[0] == 'ecs' and argv[1] == 'update-service':
    if state.get('updateServiceFails'):
        fail('An error occurred (InvalidParameterException)')
    print('')
elif argv[0] == 'ecs' and argv[1] == 'wait':
    if state.get('waitFails'):
        fail('Waiter ServicesStable failed')
    print('')
elif argv[0] == 'ecr' and argv[1] == 'describe-images':
    if state.get('ecrFails'):
        fail('An error occurred (ImageNotFoundException)')
    print(state.get('imageTag', 'd' * 40))
else:
    fail('unexpected aws invocation: ' + ' '.join(argv))
'''


class EcsRollbackTests(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        root = Path(self.work.name)

        self.stub_state = root / 'state.json'
        self.stub_state.write_text(json.dumps({'current': CURRENT, 'imageTag': COMMIT}))
        self.calls = root / 'calls.log'
        self.calls.touch()

        aws = root / 'aws'
        aws.write_text(STUB)
        aws.chmod(aws.stat().st_mode | stat.S_IEXEC)

        # A verifier that records the identity it was asked to assert and can be told to fail.
        self.verifier = root / 'verify.sh'
        self.verifier.write_text(
            '#!/usr/bin/env bash\nset -euo pipefail\n'
            f'echo "EXPECTED_COMMIT=$EXPECTED_COMMIT EXPECTED_SLOT=$EXPECTED_SLOT" >> {root}/verify.log\n'
            f'[[ -f {root}/verifier-fails ]] && exit 1\n'
            'echo \'{"result":"verified"}\'\n')
        self.verifier.chmod(self.verifier.stat().st_mode | stat.S_IEXEC)

        self.env = {
            'PATH': f'{root}:/usr/bin:/bin',
            'AWS_STUB_STATE': str(self.stub_state),
            'AWS_STUB_CALLS': str(self.calls),
            'ECS_CLUSTER': 'agrovesto-prod',
            'ECS_SERVICE': 'onboarding-api',
            'EDGE_VERIFY_COMMAND': str(self.verifier),
            'PUBLIC_READY_URL': 'https://api.example.invalid/health/ready',
        }
        self.root = root

    def set_state(self, **over):
        state = json.loads(self.stub_state.read_text())
        state.update(over)
        self.stub_state.write_text(json.dumps(state))

    def run_script(self, *arguments, **env):
        environment = {**self.env, **{k: v for k, v in env.items() if v is not None}}
        return subprocess.run(['bash', str(SCRIPT), *arguments], env=environment,
                              capture_output=True, text=True, timeout=60)

    def log_lines(self):
        return [line for line in self.calls.read_text().splitlines() if line]

    def json_lines(self, result):
        return [json.loads(line) for line in result.stdout.splitlines() if line.startswith('{')]

    def verdict(self, result):
        return self.json_lines(result)[-1]

    # ── Authorization and argument gates ────────────────────────────────────────────────

    def test_refuses_without_execute(self):
        result = self.run_script()
        self.assertEqual(result.returncode, 2)
        self.assertIn('--execute', result.stderr)
        self.assertEqual(self.log_lines(), [], 'nothing may touch AWS before authorization')

    def test_refuses_an_unreadable_cluster(self):
        result = self.run_script('--execute', ECS_CLUSTER='')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('ECS_CLUSTER', result.stderr)

    def test_refuses_a_cluster_name_with_shell_metacharacters(self):
        result = self.run_script('--execute', ECS_CLUSTER='prod; rm -rf /')
        self.assertEqual(result.returncode, 2)
        self.assertEqual(self.log_lines(), [])

    def test_refuses_a_verifier_that_is_not_an_executable_file(self):
        result = self.run_script('--execute', EDGE_VERIFY_COMMAND=str(self.root / 'absent.sh'))
        self.assertEqual(result.returncode, 2)
        self.assertIn('approved file', result.stderr)

    def test_refuses_a_verifier_supplied_as_a_shell_string(self):
        result = self.run_script('--execute', EDGE_VERIFY_COMMAND='curl https://x/health/ready')
        self.assertEqual(result.returncode, 2)

    # ── Target resolution ───────────────────────────────────────────────────────────────

    def test_rolls_back_to_the_previous_revision_of_the_deployed_family(self):
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertEqual(self.verdict(result),
                         {'result': 'rolled_back', 'service': 'onboarding-api',
                          'revision': TARGET, 'commit': COMMIT, 'digest': DIGEST})
        self.assertIn(f'update-service --cluster agrovesto-prod --service onboarding-api '
                      f'--task-definition {TARGET}', ' '.join(self.log_lines()))

    def test_verifier_receives_the_derived_commit(self):
        self.run_script('--execute')
        self.assertIn(f'EXPECTED_COMMIT={COMMIT} EXPECTED_SLOT=ecs',
                      (self.root / 'verify.log').read_text())

    def test_refuses_when_the_deployed_revision_is_the_first(self):
        self.set_state(current=CURRENT.replace(':7', ':1'))
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('no previous revision', result.stderr)
        self.assertFalse(any('update-service' in line for line in self.log_lines()))

    def test_explicit_target_family_and_revision_is_accepted(self):
        result = self.run_script('--execute', TARGET_TASK_DEFINITION='onboarding-api:3')
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn('--task-definition ' + TARGET.replace(':6', ':3'), ' '.join(self.log_lines()))

    def test_refuses_a_malformed_explicit_target(self):
        for target in ['onboarding-api', 'onboarding-api:', 'onboarding-api:latest',
                       'arn:aws:ecs:eu-west-1:123456789012:task-definition/x', 'a;b']:
            with self.subTest(target=target):
                result = self.run_script('--execute', TARGET_TASK_DEFINITION=target)
                self.assertEqual(result.returncode, 2)
                self.assertFalse(any('update-service' in line for line in self.log_lines()))

    def test_refuses_when_the_target_is_the_revision_already_deployed(self):
        self.set_state(targetArn=CURRENT)
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('nothing to roll back', result.stderr)

    def test_refuses_an_inactive_target_revision(self):
        self.set_state(targetStatus='INACTIVE')
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('INACTIVE', result.stderr)

    # ── Identity must be derived, never assumed ─────────────────────────────────────────

    def test_refuses_a_target_that_is_not_pinned_to_a_digest(self):
        self.set_state(image='repo.example.invalid/onboarding-api:latest')
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('immutable digest', result.stderr)
        self.assertFalse(any('update-service' in line for line in self.log_lines()))

    def test_refuses_when_the_commit_behind_the_digest_is_unknown(self):
        self.set_state(imageTag='None')
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('could not be derived', result.stderr)
        self.assertFalse(any('update-service' in line for line in self.log_lines()))

    def test_unidentified_rollback_requires_both_the_flag_and_an_explicit_commit(self):
        self.set_state(imageTag='None')
        refused = self.run_script('--execute', ALLOW_UNIDENTIFIED_ROLLBACK='true')
        self.assertEqual(refused.returncode, 1, 'the flag alone must not waive the identity check')

        allowed = self.run_script('--execute', ALLOW_UNIDENTIFIED_ROLLBACK='true', EXPECTED_COMMIT=COMMIT)
        self.assertEqual(allowed.returncode, 0, allowed.stdout + allowed.stderr)

    def test_unidentified_rollback_still_rejects_a_bad_explicit_commit(self):
        self.set_state(imageTag='None')
        result = self.run_script('--execute', ALLOW_UNIDENTIFIED_ROLLBACK='true', EXPECTED_COMMIT='short')
        self.assertEqual(result.returncode, 1)

    # ── Failure handling: a failed rollback must not leave the service pointing anywhere ─

    def test_restores_the_pre_rollback_revision_when_verification_fails(self):
        (self.root / 'verifier-fails').touch()
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('Rollback failed', result.stderr)
        updates = [line for line in self.log_lines() if 'update-service' in line]
        self.assertEqual(len(updates), 2, 'the service must be re-pointed at the pre-rollback revision')
        self.assertIn(f'--task-definition {CURRENT}', updates[1])

    def test_reports_when_the_automatic_restore_itself_fails(self):
        (self.root / 'verifier-fails').touch()
        self.set_state(updateServiceFails=True)
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('AUTOMATIC RESTORE FAILED', result.stderr)

    def test_waits_for_stability_before_verifying(self):
        self.run_script('--execute')
        lines = self.log_lines()
        wait_index = max(i for i, line in enumerate(lines) if line.startswith('ecs wait'))
        update_index = max(i for i, line in enumerate(lines) if 'update-service' in line)
        self.assertGreater(wait_index, update_index)

    def test_a_failing_wait_is_rolled_back(self):
        self.set_state(waitFails=True)
        result = self.run_script('--execute')
        self.assertEqual(result.returncode, 1)
        self.assertIn('Rollback failed', result.stderr)

    def test_aws_errors_are_not_swallowed(self):
        self.set_state(describeServicesFails=True)
        result = self.run_script('--execute')
        self.assertNotEqual(result.returncode, 0)

    def test_no_secret_values_are_printed(self):
        result = self.run_script('--execute')
        for line in result.stdout.splitlines() + result.stderr.splitlines():
            self.assertNotIn('VAULT_SECRET_ID', line)
            self.assertNotIn('valueFrom', line)


if __name__ == '__main__':
    unittest.main()
