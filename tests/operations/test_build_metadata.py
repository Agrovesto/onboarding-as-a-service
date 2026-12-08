import contextlib
import datetime
import importlib.util
import io
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
spec = importlib.util.spec_from_file_location('build_metadata', ROOT / 'scripts/build_metadata.py')
metadata_module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(metadata_module)

NOW = datetime.datetime(2026, 12, 8, 9, 30, 0, tzinfo=datetime.timezone.utc)
KNOWN_COMMIT = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, check=True,
                              capture_output=True, text=True).stdout.strip()
UNKNOWN_COMMIT = 'f' * 40

BASE = {
    'EVENT_NAME': 'push', 'HEAD_SHA': KNOWN_COMMIT, 'PR_HEAD_SHA': '', 'PR_NUMBER': '',
    'REF_NAME': 'dev', 'BASE_REF': '', 'HEAD_REF': '', 'REPOSITORY': 'Agrovesto/onboarding-as-a-service',
    'RUN_ID': '42', 'SERVER_URL': 'https://github.com',
}


def build(**over):
    return metadata_module.build({**BASE, **over}, NOW)


class ResolveCommitTests(unittest.TestCase):
    def test_push_uses_the_head_sha(self):
        self.assertEqual(build()['commit'], KNOWN_COMMIT)

    def test_pull_request_uses_the_pr_head_not_the_merge_commit(self):
        head = 'a' * 40
        metadata = build(EVENT_NAME='pull_request', HEAD_SHA='b' * 40, PR_HEAD_SHA=head, PR_NUMBER='7')
        self.assertEqual(metadata['commit'], head)
        self.assertEqual(metadata['branch'], 'pr-7')
        self.assertTrue(metadata['is_pull_request'])
        self.assertFalse(metadata['is_push'])

    def test_pull_request_without_a_head_sha_is_refused(self):
        # Publishing the synthetic merge commit would produce an image nobody can trace back.
        with self.assertRaises(metadata_module.MetadataError):
            build(EVENT_NAME='pull_request', PR_HEAD_SHA='')

    def test_a_short_or_uppercase_revision_is_refused(self):
        for bad in ['abc123', 'A' * 40, KNOWN_COMMIT + '0', '']:
            with self.subTest(revision=bad[:12]):
                with self.assertRaises(metadata_module.MetadataError):
                    build(HEAD_SHA=bad)

    def test_an_unhandled_event_is_refused(self):
        with self.assertRaises(metadata_module.MetadataError):
            build(EVENT_NAME='issue_comment')

    def test_dispatch_and_call_events_are_accepted(self):
        for event in ('workflow_dispatch', 'workflow_call', 'schedule'):
            with self.subTest(event=event):
                self.assertEqual(build(EVENT_NAME=event)['commit'], KNOWN_COMMIT)


class CommitVerificationTests(unittest.TestCase):
    def test_a_revision_present_in_the_clone_is_reported_verified(self):
        metadata = build()
        self.assertTrue(metadata['commit_in_clone'])
        self.assertEqual(metadata['labels']['org.opencontainers.image.revision.verified'], 'true')

    def test_an_absent_revision_is_reported_unverified_but_not_silently_accepted(self):
        # A caller can still choose to publish, but it cannot claim the label was verified.
        metadata = build(HEAD_SHA=UNKNOWN_COMMIT)
        self.assertFalse(metadata['commit_in_clone'])
        self.assertEqual(metadata['labels']['org.opencontainers.image.revision.verified'], 'false')


class LabelTests(unittest.TestCase):
    def test_labels_carry_the_revision_version_and_creation_time(self):
        labels = build()['labels']
        self.assertEqual(labels['org.opencontainers.image.revision'], KNOWN_COMMIT)
        self.assertEqual(labels['org.opencontainers.image.created'], '2026-12-08T09:30:00Z')
        self.assertEqual(labels['org.opencontainers.image.title'], 'onboarding-api')
        self.assertEqual(labels['org.opencontainers.image.source'],
                         'https://github.com/Agrovesto/onboarding-as-a-service')
        self.assertEqual(labels['org.opencontainers.image.url'],
                         'https://github.com/Agrovesto/onboarding-as-a-service/actions/runs/42')

    def test_every_label_value_is_a_single_line(self):
        for key, value in build()['labels'].items():
            with self.subTest(label=key):
                self.assertNotIn('\n', value)
                self.assertNotIn('\n', key)

    def test_version_embeds_the_branch_and_the_short_commit(self):
        metadata = build(REF_NAME='feature/VAULT path!')
        self.assertIn(KNOWN_COMMIT[:8], metadata['version'])
        self.assertIn('feature-vault-path', metadata['version'])

    def test_an_unusable_version_prefix_is_refused(self):
        with self.assertRaises(metadata_module.MetadataError):
            build(VERSION_PREFIX='1.0.0; rm -rf /')

    def test_missing_run_context_omits_the_run_url_label(self):
        labels = build(RUN_ID='', REPOSITORY='')['labels']
        self.assertNotIn('org.opencontainers.image.url', labels)


class SanitizeTests(unittest.TestCase):
    def test_shell_metacharacters_cannot_survive_into_a_label(self):
        for value, expected in [('dev', 'dev'), ('Feature/X', 'feature-x'),
                                ('a b`c`', 'a-b-c'), ('$(id)', 'id'), ('---', 'unknown'),
                                ('', 'unknown')]:
            with self.subTest(value=value):
                self.assertEqual(metadata_module.sanitize(value), expected)


class EmitTests(unittest.TestCase):
    def test_outputs_include_the_identity_the_build_jobs_consume(self):
        stream = io.StringIO()
        metadata_module.emit_outputs(build(PR_NUMBER=''), stream)
        text = stream.getvalue()
        self.assertIn(f'sha_full={KNOWN_COMMIT}\n', text)
        self.assertIn(f'sha_short={KNOWN_COMMIT[:8]}\n', text)
        self.assertIn('is_push=true\n', text)
        self.assertIn('commit_verified=true\n', text)

    def test_multiline_labels_use_a_heredoc_delimiter(self):
        stream = io.StringIO()
        metadata_module.emit_outputs(build(), stream)
        text = stream.getvalue()
        self.assertIn('oci_labels<<BUILD_METADATA_EOF\n', text)
        self.assertTrue(text.rstrip().endswith('BUILD_METADATA_EOF'))
        block = text.split('oci_labels<<BUILD_METADATA_EOF\n')[1].rsplit('BUILD_METADATA_EOF', 1)[0]
        pairs = dict(line.split('=', 1) for line in block.strip().splitlines())
        self.assertEqual(pairs['org.opencontainers.image.revision'], KNOWN_COMMIT)

    def test_a_newline_in_a_scalar_output_is_refused(self):
        metadata = build()
        metadata['branch'] = 'two\nlines'
        with self.assertRaises(metadata_module.MetadataError):
            metadata_module.emit_outputs(metadata, io.StringIO())


class CliTests(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        self.root = Path(self.work.name)

    def run_cli(self, environment, *arguments):
        result = subprocess.run(
            ['python3', str(ROOT / 'scripts/build_metadata.py'), *arguments],
            env={**environment, 'PATH': os.environ['PATH']}, cwd=ROOT,
            capture_output=True, text=True, timeout=60)
        return result

    def test_writes_the_metadata_record_and_appends_outputs(self):
        outputs = self.root / 'outputs.txt'
        record = self.root / 'build-metadata.json'
        result = self.run_cli(BASE, '--output-file', str(record), '--github-output', str(outputs))
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

        written = json.loads(record.read_text())
        self.assertEqual(written['commit'], KNOWN_COMMIT)
        self.assertIn('sha_full', outputs.read_text())
        summary = json.loads(result.stdout)
        self.assertEqual(summary['commit'], KNOWN_COMMIT)

    def test_refusal_exits_two_and_names_the_reason_only(self):
        result = self.run_cli({**BASE, 'EVENT_NAME': 'pull_request', 'PR_HEAD_SHA': ''},
                              '--output-file', str(self.root / 'x.json'))
        self.assertEqual(result.returncode, 2)
        report = json.loads(result.stdout)
        self.assertEqual(report['result'], 'refused')
        self.assertIn('PR head SHA', report['reason'])

    def test_an_unverified_revision_warns_on_stderr(self):
        result = self.run_cli({**BASE, 'HEAD_SHA': UNKNOWN_COMMIT},
                              '--output-file', str(self.root / 'x.json'))
        self.assertEqual(result.returncode, 0)
        self.assertIn('not present in this checkout', result.stderr)

    def test_env_contract_is_printable_without_a_run_context(self):
        result = self.run_cli({}, '--print-env-contract')
        self.assertEqual(result.returncode, 0)
        contract = dict(line.split('=', 1) for line in result.stdout.splitlines())
        self.assertEqual(contract['HEAD_SHA'], '${{ github.sha }}')
        self.assertIn('EVENT_NAME', contract)
        # Every documented variable is actually read by the builder.
        for name in contract:
            self.assertIn(name, metadata_module.WORKFLOW_ENV)

    def test_outputs_are_not_written_when_no_target_is_configured(self):
        result = self.run_cli({k: v for k, v in BASE.items()},
                              '--output-file', str(self.root / 'x.json'))
        self.assertEqual(result.returncode, 0)
        self.assertEqual(list(self.root.glob('outputs.txt')), [])


if __name__ == '__main__':
    unittest.main()
