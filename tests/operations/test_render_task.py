import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('render_task', ROOT / 'deploy/scripts/render_task.py')
render_task = importlib.util.module_from_spec(spec)
spec.loader.exec_module(render_task)

TEMPLATE = ROOT / 'deploy/ecs/task.template.json'
DIGEST = 'sha256:' + 'a' * 64
IMAGE = f'123456789012.dkr.ecr.eu-west-1.amazonaws.com/onboarding-api@{DIGEST}'

GOOD = {
    'REPLACE_EXECUTION_ROLE_ARN': 'arn:aws:iam::123456789012:role/ecsTaskExecution',
    'REPLACE_TASK_ROLE_ARN': 'arn:aws:iam::123456789012:role/onboarding-task',
    'REPLACE_PRIVATE_VAULT_URL': 'https://vault.internal.invalid:8200',
    'REPLACE_TLS_COLLECTOR_URL': 'https://collector.internal.invalid:4317',
    'REPLACE_APPROVED_PROXY_IPS': '10.0.1.5',
    'REPLACE_ROLE_ID_SECRET_ARN': 'arn:aws:secretsmanager:eu-west-1:123456789012:secret:vault-role-id-Ab1Cd2',
    'REPLACE_SECRET_ID_SECRET_ARN': 'arn:aws:secretsmanager:eu-west-1:123456789012:secret:vault-secret-id-Ef3Gh4',
    'REPLACE_COLLECTOR_AUTH_SECRET_ARN': 'arn:aws:secretsmanager:eu-west-1:123456789012:secret:otel-auth-Ij5Kl6',
    'REPLACE_REGION': 'eu-west-1',
}


class RenderTests(unittest.TestCase):
    def text(self):
        return TEMPLATE.read_text()

    def test_every_template_token_except_the_image_is_required(self):
        tokens = render_task.find_tokens(self.text()) - render_task.RESERVED
        self.assertEqual(tokens, set(GOOD))

    def test_renders_valid_json_with_digest_image_and_no_placeholders(self):
        out = render_task.render(self.text(), dict(GOOD), IMAGE)
        self.assertNotIn('REPLACE_', out)
        task = json.loads(out)
        container = task['containerDefinitions'][0]
        self.assertEqual(container['image'], IMAGE)
        self.assertEqual(task['executionRoleArn'], GOOD['REPLACE_EXECUTION_ROLE_ARN'])
        self.assertEqual(task['taskRoleArn'], GOOD['REPLACE_TASK_ROLE_ARN'])
        # The committed non-secret settings must survive rendering untouched.
        env = {e['name']: e['value'] for e in container['environment']}
        self.assertEqual(env['Vault__Path'], 'kv/onboarding/production/appsetting')
        self.assertEqual(env['WORKERS_ENABLED'], 'false')
        self.assertEqual(env['VAULT_ADDR'], GOOD['REPLACE_PRIVATE_VAULT_URL'])

    def test_missing_tokens_are_named(self):
        values = {k: v for k, v in GOOD.items() if k != 'REPLACE_REGION'}
        with self.assertRaises(render_task.RenderError) as ctx:
            render_task.render(self.text(), values, IMAGE)
        self.assertIn('REPLACE_REGION', str(ctx.exception))
        # Names only; no configured value is echoed.
        self.assertNotIn(GOOD['REPLACE_PRIVATE_VAULT_URL'], str(ctx.exception))

    def test_unknown_token_is_rejected(self):
        values = dict(GOOD, REPLACE_NOT_IN_TEMPLATE='x')
        with self.assertRaises(render_task.RenderError) as ctx:
            render_task.render(self.text(), values, IMAGE)
        self.assertIn('REPLACE_NOT_IN_TEMPLATE', str(ctx.exception))

    def test_image_placeholder_cannot_be_supplied_through_set(self):
        for reserved in sorted(render_task.RESERVED):
            with self.assertRaises(render_task.RenderError) as ctx:
                render_task.render(self.text(), dict(GOOD, **{reserved: 'x'}), IMAGE)
            self.assertIn('--image', str(ctx.exception))

    def test_malformed_arn_is_rejected_by_token_name(self):
        for token in sorted(render_task.ARN_TOKENS):
            values = dict(GOOD, **{token: 'not-an-arn'})
            with self.assertRaises(render_task.RenderError) as ctx:
                render_task.render(self.text(), values, IMAGE)
            self.assertIn(token, str(ctx.exception))

    def test_arn_shape_accepts_empty_region_and_china_partition(self):
        for arn in ['arn:aws:iam::123456789012:role/r',
                    'arn:aws-cn:secretsmanager:cn-north-1:123456789012:secret:s-Xy1',
                    'arn:aws-us-gov:ecs:us-gov-west-1:123456789012:service/a/b']:
            self.assertRegex(arn, render_task.ARN)
        for arn in ['arn:aws:iam::12345678901:role/r', 'arn:aws:iam::1234567890123:role/r',
                    'https://example.com/role']:
            self.assertNotRegex(arn, render_task.ARN)

    def test_mutable_tag_and_untagged_images_are_rejected(self):
        for image in ['repo:latest', 'repo:onboarding-dev', 'repo',
                      'repo@sha256:' + 'a' * 63, 'repo@sha256:' + 'z' * 64]:
            with self.assertRaises(render_task.RenderError):
                render_task.render(self.text(), dict(GOOD), image)

    def test_value_that_would_break_json_is_refused(self):
        values = dict(GOOD, REPLACE_REGION='eu"west')
        with self.assertRaises(render_task.RenderError) as ctx:
            render_task.render(self.text(), values, IMAGE)
        self.assertIn('not valid JSON', str(ctx.exception))

    def test_template_without_the_image_placeholder_is_refused(self):
        with self.assertRaises(render_task.RenderError) as ctx:
            render_task.render('{"containerDefinitions":[{"name":"app","image":"x"}]}', dict(GOOD), IMAGE)
        self.assertIn('image placeholder', str(ctx.exception))

    def test_empty_value_is_refused(self):
        with self.assertRaises(render_task.RenderError):
            render_task.parse_sets(['REPLACE_REGION=   '])

    def test_set_without_separator_is_refused(self):
        with self.assertRaises(render_task.RenderError):
            render_task.parse_sets(['REPLACE_REGION'])

    def test_duplicate_set_is_refused(self):
        with self.assertRaises(render_task.RenderError) as ctx:
            render_task.parse_sets(['REPLACE_REGION=a', 'REPLACE_REGION=b'])
        self.assertIn('duplicate', str(ctx.exception))

    def test_parse_sets_keeps_values_verbatim(self):
        values = render_task.parse_sets(['REPLACE_REGION=eu-west-1', 'REPLACE_A=b=c'])
        self.assertEqual(values, {'REPLACE_REGION': 'eu-west-1', 'REPLACE_A': 'b=c'})


class CliTests(unittest.TestCase):
    def run_cli(self, *extra):
        import subprocess
        return subprocess.run(
            ['python3', str(ROOT / 'deploy/scripts/render_task.py'), *extra],
            capture_output=True, text=True)

    def test_print_tokens_lists_required_tokens_only(self):
        result = self.run_cli('--print-tokens', '--image', 'x', '--output', '/dev/null')
        self.assertEqual(result.returncode, 0)
        printed = result.stdout.split()
        self.assertEqual(set(printed), set(GOOD))
        for reserved in render_task.RESERVED:
            self.assertNotIn(reserved, printed)

    def test_print_tokens_stands_alone_and_keeps_stdout_iterable(self):
        # A workflow can discover what a template needs without inventing an image reference, and
        # stdout stays a clean token list because the reserved note goes to stderr.
        result = self.run_cli('--print-tokens')
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertEqual(set(result.stdout.split()), set(GOOD))
        self.assertIn('reserved', result.stderr)
        self.assertIn('--image', result.stderr)

    def test_a_render_still_refuses_to_run_without_an_image_or_an_output(self):
        for extra in (['--output', '/tmp/x.json'], ['--image', IMAGE]):
            with self.subTest(extra=extra):
                result = self.run_cli(*extra)
                self.assertNotEqual(result.returncode, 0)
                self.assertIn('required', result.stderr)

    def test_missing_template_exits_nonzero(self):
        result = self.run_cli('--template', 'nope.json', '--image', IMAGE, '--output', '/tmp/x.json')
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('template not found', result.stderr)

    def test_render_failure_exits_nonzero_without_writing_output(self):
        with tempfile.TemporaryDirectory() as work:
            out = Path(work) / 'task.json'
            result = self.run_cli('--image', IMAGE, '--output', str(out))
            self.assertNotEqual(result.returncode, 0)
            self.assertIn('render refused', result.stderr)
            self.assertFalse(out.exists())

    def test_successful_render_reports_a_summary_not_the_values(self):
        with tempfile.TemporaryDirectory() as work:
            out = Path(work) / 'task.json'
            args = ['--image', IMAGE, '--output', str(out)]
            for token, value in GOOD.items():
                args += ['--set', f'{token}={value}']
            result = self.run_cli(*args)
            self.assertEqual(result.returncode, 0, result.stderr)
            summary = json.loads(result.stdout)
            self.assertEqual(summary['result'], 'rendered')
            self.assertEqual(summary['tokens'], len(GOOD))
            self.assertTrue(out.is_file())
            self.assertNotIn('REPLACE_', out.read_text())


if __name__ == '__main__':
    unittest.main()
