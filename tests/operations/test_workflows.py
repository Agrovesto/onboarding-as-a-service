"""Contracts for the three pipelines under .github/workflows.

These assert what the workflows *do*, from the parsed YAML rather than from prose: which events
trigger them, which jobs gate which, where credentials come from, and which deployment mechanisms
were explicitly rejected. A workflow that stops satisfying one of these should fail here rather
than in production.
"""
from pathlib import Path
import re
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[2]
WORKFLOWS = ROOT / '.github/workflows'
EXPECTED = {'dev.yml', 'staging.yml', 'prod.yml'}

# Mechanisms reviewed and rejected for this repository. Checked against the *parsed* workflow, so
# prose in a header comment explaining why something was rejected does not trip the contract.
REJECTED = [
    # A mutable tag cannot be rolled back to a known artifact.
    'force-new-deployment',
    # Rejected in favour of render_task.py + ecs-release.sh, which capture and restore the
    # previously deployed revision themselves.
    'amazon-ecs-deploy-task-definition',
    'amazon-ecs-render-task-definition',
    # No SSH key material and no inbound port from the internet: staging goes over SSM.
    'SSH_PRIVATE_KEY', 'ssh -', 'scp ', 'DEV_SSH',
    # Static AWS credentials are never used; every AWS job assumes an OIDC role.
    'aws_access_key_id', 'AWS_ACCESS_KEY_ID', 'AWS_SECRET_ACCESS_KEY',
]


def load(name):
    document = yaml.safe_load((WORKFLOWS / name).read_text())
    # YAML parses a bare `on:` key as the boolean True.
    document['triggers'] = document.pop(True, None) or document.get('on')
    return document


def text(name):
    return (WORKFLOWS / name).read_text()


def steps(document, job):
    return document['jobs'][job]['steps']


def step_text(step):
    """The whole step — name, uses, run, env and with — verbatim.

    A required value may live in any of them (EDGE_VERIFY_COMMAND is an env entry, not a run
    line), and the run block must not be re-serialized or its quoting and line breaks change.
    """
    parts = [str(step.get('name', '')), str(step.get('uses', '')), str(step.get('run', ''))]
    for mapping in ('env', 'with'):
        for key, value in (step.get(mapping) or {}).items():
            parts.append(f'{key}={value}')
    return '\n'.join(parts)


def all_scripts(document):
    """Every step of every job, in order, so sequence can be asserted."""
    return '\n'.join(step_text(step) for job in document['jobs'].values() for step in job['steps'])


def job_scripts(document, job):
    return '\n'.join(step_text(step) for step in document['jobs'][job]['steps'])


def prose(source):
    """Comment markers removed and whitespace collapsed.

    The header comments carry the reasoning behind each pipeline and are wrapped to a fixed width,
    so a sentence often spans two lines. Matching it needs the markers gone and the lines joined.
    """
    lines = []
    for line in source.splitlines():
        stripped = line.strip()
        while stripped.startswith('#'):
            stripped = stripped[1:].strip()
        if stripped:
            lines.append(stripped)
    return ' '.join(lines)


class ContractCase(unittest.TestCase):
    maxDiff = 600


class WorkflowInventoryTests(ContractCase):
    def test_exactly_the_three_approved_workflows_exist(self):
        present = {path.name for path in WORKFLOWS.glob('*.yml')}
        self.assertEqual(present, EXPECTED)

    def test_the_superseded_workflows_are_gone(self):
        # dev.yml absorbed PR validation and the ECR push; leaving either file behind would give
        # two authorities over the same branch.
        for name in ('validation.yml', 'publish.yml'):
            self.assertFalse((WORKFLOWS / name).exists(), name)

    def test_nothing_is_named_after_a_deleted_workflow(self):
        for name in sorted(EXPECTED):
            with self.subTest(workflow=name):
                self.assertNotIn(load(name)['name'],
                                 ('Operational validation', 'Publish validated candidate'))

    def test_no_workflow_depends_on_a_workflow_run_trigger(self):
        # That is how the deleted publish.yml was chained, and it silently stops firing when the
        # named workflow is renamed or removed. Each pipeline here is self-contained.
        for name in sorted(EXPECTED):
            with self.subTest(workflow=name):
                self.assertNotIn('workflow_run', load(name)['triggers'])

    def test_the_root_reference_file_is_not_an_active_workflow(self):
        # dotnet-api.yml at the repository root is documentation of an older design. It is not in
        # .github/workflows, so it never runs; assert that has not quietly changed.
        self.assertTrue((ROOT / 'dotnet-api.yml').exists())
        self.assertFalse((WORKFLOWS / 'dotnet-api.yml').exists())

    def test_every_workflow_parses_and_declares_least_privilege_permissions(self):
        for name in sorted(EXPECTED):
            with self.subTest(workflow=name):
                document = load(name)
                # Not `write-all`, and not omitted: an omitted permissions block inherits the
                # repository default, which is frequently write-everything.
                self.assertEqual(document['permissions'], {'contents': 'read'})

    def test_no_job_widens_permissions_beyond_identity_and_contents_read(self):
        for name in sorted(EXPECTED):
            document = load(name)
            for job_name, job in document['jobs'].items():
                permissions = job.get('permissions')
                if permissions is None:
                    continue
                with self.subTest(workflow=name, job=job_name):
                    self.assertEqual(permissions, {'contents': 'read', 'id-token': 'write'})


class SharedHygieneTests(ContractCase):
    def test_rejected_mechanisms_appear_nowhere(self):
        for name in sorted(EXPECTED):
            # safe_dump drops comments, so only executable configuration is inspected.
            structure = yaml.safe_dump(load(name))
            for rejected in REJECTED:
                with self.subTest(workflow=name, rejected=rejected):
                    self.assertNotIn(rejected, structure)

    def test_every_action_reference_is_pinned_to_a_full_commit_sha(self):
        for name in sorted(EXPECTED):
            for action in re.findall(r'uses: ([^\s]+)', text(name)):
                with self.subTest(workflow=name, action=action):
                    self.assertRegex(action, r'@[0-9a-f]{40}$')

    def test_no_step_may_soft_fail(self):
        for name in sorted(EXPECTED):
            document = load(name)
            for job_name, job in document['jobs'].items():
                for step in job['steps']:
                    with self.subTest(workflow=name, job=job_name, step=step.get('name')):
                        self.assertNotIn('continue-on-error', step)

    def test_every_job_that_touches_aws_assumes_an_oidc_role(self):
        for name in sorted(EXPECTED):
            document = load(name)
            for job_name, job in document['jobs'].items():
                source = yaml.safe_dump(job)
                if 'aws ' not in source and 'configure-aws-credentials' not in source:
                    continue
                with self.subTest(workflow=name, job=job_name):
                    self.assertEqual(job['permissions']['id-token'], 'write')
                    self.assertEqual(job['permissions']['contents'], 'read')
                    self.assertIn('role-to-assume', source)
                    self.assertNotIn('aws-access-key-id', source)

    def test_every_job_that_changes_a_running_system_declares_an_environment(self):
        # Environments carry the required-reviewer and branch-policy controls, so a deployment
        # without one is an unguarded deployment.
        for name, deploy_jobs in (('dev.yml', ['publish-image']),
                                  ('staging.yml', ['release']),
                                  ('prod.yml', ['build-push', 'deploy-ecs', 'rollback-ecs'])):
            document = load(name)
            for job_name in deploy_jobs:
                with self.subTest(workflow=name, job=job_name):
                    self.assertIn('environment', document['jobs'][job_name])

    def test_concurrency_never_cancels_a_run_that_can_deploy(self):
        for name in ('dev.yml', 'prod.yml'):
            concurrency = load(name)['concurrency']
            with self.subTest(workflow=name):
                # Cancelling is allowed only while a pull request is being superseded. Anything
                # that can publish or deploy is serialized and runs to completion.
                self.assertEqual(concurrency['cancel-in-progress'],
                                 "${{ github.event_name == 'pull_request' }}")
        staging = load('staging.yml')['concurrency']
        self.assertFalse(staging['cancel-in-progress'])
        self.assertEqual(staging['group'], 'onboarding-staging-release')


class DevWorkflowTests(ContractCase):
    @classmethod
    def setUpClass(cls):
        cls.document = load('dev.yml')
        cls.source = text('dev.yml')

    def test_a_pull_request_to_dev_and_a_push_to_dev_both_trigger_it(self):
        self.assertEqual(self.document['triggers']['pull_request']['branches'], ['dev'])
        self.assertEqual(self.document['triggers']['push']['branches'], ['dev'])

    def test_the_requested_gates_all_run_on_a_pull_request(self):
        # None of these is conditioned on the event, so a PR runs the whole set.
        for job_name in ('meta', 'tests', 'sonarqube', 'security', 'container'):
            with self.subTest(job=job_name):
                self.assertNotIn('if', self.document['jobs'][job_name])

    def test_git_metadata_is_derived_by_the_shared_script(self):
        scripts = all_scripts(self.document)
        self.assertIn('scripts/build_metadata.py', scripts)

    def test_unit_tests_and_the_coverage_gate_run(self):
        scripts = all_scripts(self.document)
        self.assertIn('Test/run-tests-with-coverage.sh', scripts)
        self.assertIn('scripts/validate.sh --static', scripts)

    def test_sonarqube_waits_for_the_quality_gate(self):
        self.assertIn('sonar.qualitygate.wait=true', self.source)
        self.assertIn('sonar.cs.cobertura.reportsPaths', self.source)

    def test_sonar_is_skipped_explicitly_when_unconfigured_rather_than_soft_failing(self):
        # A skipped gate must be visible as a skip, and the job must still be green only because
        # it decided not to run — not because a failure was swallowed.
        self.assertIn("configured=false' >> \"$GITHUB_OUTPUT\"", self.source)
        self.assertIn("steps.sonar-config.outputs.configured == 'true'", self.source)
        self.assertIn('skipped, not passed', self.source)

    def test_trivy_scans_dependencies_and_the_built_image(self):
        scripts = all_scripts(self.document)
        # Dependency scope: the vulnerable-package gate plus the Trivy filesystem scan inside it.
        self.assertIn('scripts/dependency_gate.py', scripts)
        self.assertIn('scripts/security.sh', scripts)
        self.assertIn('trivy', (ROOT / 'scripts/security.sh').read_text())
        # Image scope: the built image, scanned before it can be pushed.
        self.assertIn('image --exit-code 1', scripts)

    def test_the_image_scan_fails_the_build_on_high_and_critical(self):
        self.assertEqual(self.document['env']['TRIVY_SEVERITY'], 'HIGH,CRITICAL')
        self.assertIn('--exit-code 1', all_scripts(self.document))

    def test_the_ecr_push_happens_only_on_a_push(self):
        job = self.document['jobs']['publish-image']
        self.assertIn("github.event_name == 'push'", job['if'])
        self.assertIn('docker push', all_scripts(self.document))

    def test_the_push_is_gated_on_every_other_job(self):
        self.assertEqual(sorted(self.document['jobs']['publish-image']['needs']),
                         ['container', 'meta', 'security', 'sonarqube', 'tests'])

    def test_the_pushed_image_is_scanned_and_smoke_tested_before_it_is_pushed(self):
        scripts = job_scripts(self.document, 'publish-image')
        push_at = scripts.index('docker push')
        self.assertLess(scripts.index('image --exit-code 1'), push_at)
        self.assertLess(scripts.index('scripts/container-smoke.sh'), push_at)
        self.assertLess(scripts.index('docker buildx build'), push_at)

    def test_the_published_digest_is_recorded_as_an_artifact(self):
        uploads = [step for step in steps(self.document, 'publish-image')
                   if 'upload-artifact' in step.get('uses', '')]
        self.assertEqual(uploads[0]['with']['name'], 'release')
        self.assertEqual(uploads[0]['with']['if-no-files-found'], 'error')

    def test_no_attestation_manifest_list_is_pushed(self):
        # A manifest list would give the digest a shape release.py cannot pin as one image.
        self.assertIn('--provenance=false', all_scripts(self.document))

    def test_the_single_required_gate_covers_every_job(self):
        gate = self.document['jobs']['required']
        self.assertEqual(gate['if'], 'always()')
        self.assertEqual(sorted(gate['needs']),
                         sorted(['meta', 'tests', 'sonarqube', 'security', 'container', 'publish-image']))
        # A push must publish; a pull request must not.
        script = step_text(gate['steps'][0])
        self.assertIn('push', script)
        self.assertIn('skipped', script)


class StagingWorkflowTests(ContractCase):
    @classmethod
    def setUpClass(cls):
        cls.document = load('staging.yml')
        cls.source = text('staging.yml')

    def test_it_deploys_to_ec2_over_ssm(self):
        scripts = all_scripts(self.document)
        self.assertIn('deploy/scripts/ssm_deploy.py', scripts)
        self.assertIn('--execute', scripts)
        self.assertIn('AWS-RunShellScript', self.document['env']['SSM_DOCUMENT'])

    def test_the_approved_blue_green_slot_ports_are_used(self):
        self.assertEqual(self.document['env']['BLUE_PORT'], '5011')
        self.assertEqual(self.document['env']['GREEN_PORT'], '5012')
        self.assertIn('18080', self.source)

    def test_the_image_comes_from_ecr_and_is_pinned_to_a_digest(self):
        scripts = all_scripts(self.document)
        self.assertIn('aws ecr describe-images', scripts)
        self.assertIn('sha256:', scripts)
        # A mutable tag can never be resolved into a digest here.
        self.assertIn('@sha256:[0-9a-f]{64}', self.source)

    def test_staging_never_builds_an_image(self):
        self.assertNotIn('docker build', self.source)
        self.assertNotIn('docker push', self.source)
        self.assertIn('nothing is built', prose(self.source))

    def test_the_released_commit_is_derived_from_the_registry(self):
        # release.py refuses an image whose revision label does not equal --commit, so the commit
        # must come from the digest, not from whatever ref triggered the run.
        scripts = all_scripts(self.document)
        self.assertIn('length(@) == `40`', scripts)
        self.assertIn('refusing to guess it', scripts)

    def test_the_host_code_is_shipped_as_a_checksummed_kit(self):
        scripts = all_scripts(self.document)
        self.assertIn('deploy/scripts/make_kit.sh', scripts)
        self.assertIn('aws s3 cp', scripts)
        self.assertIn('--kit-sha256', scripts)

    def test_rollback_recover_and_status_are_available_to_an_operator(self):
        options = self.document['triggers']['workflow_dispatch']['inputs']['action']['options']
        self.assertEqual(options, ['deploy', 'rollback', 'recover', 'status'])

    def test_the_transactional_rollback_story_is_documented_in_the_file(self):
        for phrase in ('release.py is a transaction', 'previous.json', 'recover',
                       'The previous container is never stopped'):
            self.assertIn(phrase, prose(self.source))

    def test_a_release_in_flight_is_never_cancelled(self):
        self.assertFalse(self.document['concurrency']['cancel-in-progress'])
        self.assertEqual(self.document['concurrency']['group'], 'onboarding-staging-release')

    def test_a_single_instance_is_targeted(self):
        scripts = all_scripts(self.document)
        self.assertIn(r'i-[0-9a-f]{8,17}', scripts)

    def test_the_host_must_report_the_release_verified(self):
        scripts = all_scripts(self.document)
        self.assertIn("payload.get('result') == 'verified'", scripts)
        self.assertIn('staging_accepted', scripts)

    def test_the_gate_requires_the_release_job(self):
        self.assertEqual(sorted(self.document['jobs']['gate']['needs']), ['kit', 'plan', 'release'])


class ProdWorkflowTests(ContractCase):
    @classmethod
    def setUpClass(cls):
        cls.document = load('prod.yml')
        cls.source = text('prod.yml')

    def test_a_pull_request_builds_from_the_dockerfile_and_pushes_to_ecr(self):
        self.assertIn('pull_request', self.document['triggers'])
        build = self.document['jobs']['build-push']
        # Not conditioned away for pull requests: the PR path publishes the candidate.
        self.assertEqual(build['if'], "github.event.inputs.action != 'rollback'")
        scripts = all_scripts(self.document)
        self.assertIn('-f "$DOCKERFILE"', scripts)
        self.assertIn('docker push', scripts)
        self.assertEqual(self.document['env']['DOCKERFILE'], 'API/Dockerfile')

    def test_a_push_deploys_to_ecs(self):
        deploy = self.document['jobs']['deploy-ecs']
        self.assertIn("github.event_name == 'push'", deploy['if'])
        scripts = job_scripts(self.document, 'deploy-ecs')
        self.assertIn('aws ecs describe-services', scripts)

    def test_the_task_definition_is_rendered_from_the_approved_template(self):
        scripts = all_scripts(self.document)
        self.assertIn('deploy/scripts/render_task.py', scripts)
        self.assertIn('--image "$IMAGE"', scripts)
        self.assertIn('deploy/ecs/task.template.json', self.document['env']['TASK_TEMPLATE'])

    def test_the_release_uses_the_approved_ecs_script(self):
        scripts = all_scripts(self.document)
        self.assertIn('deploy/scripts/ecs-release.sh --execute', scripts)
        self.assertIn('EDGE_VERIFY_COMMAND', scripts)
        self.assertIn('deploy/scripts/ecs-verify.sh', scripts)

    def test_the_previous_revision_is_captured_before_the_release(self):
        scripts = all_scripts(self.document)
        self.assertIn('Capture the revision deployed before this release', self.source)
        self.assertLess(scripts.index('Capture the revision deployed before this release'),
                        scripts.index('deploy/scripts/ecs-release.sh'))

    def test_the_rendered_task_is_never_uploaded_as_an_artifact(self):
        # It holds the private Vault address, trusted proxy ranges and secret ARNs.
        for job_name, job in self.document['jobs'].items():
            for step in job['steps']:
                uploaded = str(step.get('with', {}).get('path', ''))
                with self.subTest(job=job_name, step=step.get('name')):
                    self.assertNotIn('rendered-task.json', uploaded)
        self.assertIn('It is never uploaded as an artifact', prose(self.source))

    def test_external_verification_requires_the_released_commit(self):
        scripts = all_scripts(self.document)
        self.assertIn('EXPECTED_COMMIT', scripts)
        self.assertIn('PRODUCTION_READY_URL', scripts)

    def test_a_rollback_path_exists_and_uses_the_approved_script(self):
        rollback = self.document['jobs']['rollback-ecs']
        self.assertEqual(rollback['if'], "github.event.inputs.action == 'rollback'")
        self.assertIn('deploy/scripts/ecs-rollback.sh --execute', all_scripts(self.document))

    def test_a_rollback_is_not_blocked_by_the_quality_gates(self):
        for job_name in ('tests', 'sonarqube', 'security', 'container', 'build-push'):
            with self.subTest(job=job_name):
                self.assertEqual(self.document['jobs'][job_name]['if'],
                                 "github.event.inputs.action != 'rollback'")
        self.assertIn('an emergency rollback must not be blocked', prose(self.source))

    def test_the_gate_knows_which_jobs_each_event_requires(self):
        script = step_text(self.document['jobs']['required']['steps'][0])
        for case in ('pull_request/none', 'push/none', 'workflow_dispatch/deploy',
                     'workflow_dispatch/rollback'):
            self.assertIn(case, script)
        self.assertIn('unhandled event/action combination', script)

    def test_the_production_platform_matches_the_task_template(self):
        self.assertIn('linux/arm64', self.source)
        template = yaml.safe_load((ROOT / 'deploy/ecs/task.template.json').read_text())
        self.assertEqual(template['runtimePlatform']['cpuArchitecture'], 'ARM64')


class WorkflowGraphTests(ContractCase):
    """Structural checks the Actions runtime would otherwise report as a failed run."""

    def test_every_dispatch_input_that_is_read_is_declared(self):
        for name in sorted(EXPECTED):
            source = text(name)
            document = load(name)
            declared = set((document['triggers'].get('workflow_dispatch') or {}).get('inputs', {}))
            used = set(re.findall(r'github\.event\.inputs\.(\w+)', source))
            with self.subTest(workflow=name):
                self.assertEqual(used - declared, set(), 'an input is read but never declared')
                self.assertEqual(declared - used, set(), 'an input is declared but never read')

    def test_every_needs_reference_names_a_real_job(self):
        for name in sorted(EXPECTED):
            jobs = load(name)['jobs']
            for job_name, job in jobs.items():
                for need in job.get('needs') or []:
                    with self.subTest(workflow=name, job=job_name):
                        self.assertIn(need, jobs)

    def test_no_dependency_cycle_exists(self):
        for name in sorted(EXPECTED):
            jobs = load(name)['jobs']
            seen, done = set(), set()

            def visit(job):
                self.assertNotIn(job, seen, f'{name}: {job} is part of a needs cycle')
                seen.add(job)
                for need in jobs[job].get('needs') or []:
                    if need not in done:
                        visit(need)
                seen.discard(job)
                done.add(job)

            for job in jobs:
                visit(job)

    def test_every_job_output_cites_a_step_that_exists(self):
        for name in sorted(EXPECTED):
            for job_name, job in load(name)['jobs'].items():
                ids = {step.get('id') for step in job['steps']}
                for key, expression in (job.get('outputs') or {}).items():
                    for cited in re.findall(r'steps\.([\w-]+)\.outputs', str(expression)):
                        with self.subTest(workflow=name, job=job_name, output=key):
                            self.assertIn(cited, ids)

    def test_every_artifact_that_is_downloaded_was_uploaded(self):
        for name in sorted(EXPECTED):
            document = load(name)
            uploaded, downloaded = set(), set()
            for job in document['jobs'].values():
                for step in job['steps']:
                    uses = step.get('uses', '')
                    payload = step.get('with') or {}
                    if 'upload-artifact' in uses:
                        uploaded.add(payload.get('name'))
                    elif 'download-artifact' in uses:
                        downloaded.add(payload.get('name'))
            with self.subTest(workflow=name):
                self.assertEqual(downloaded - uploaded, set())
                # A missing artifact must fail the job rather than continue with nothing.
                for job in document['jobs'].values():
                    for step in job['steps']:
                        if 'upload-artifact' in step.get('uses', ''):
                            payload = step.get('with') or {}
                            if payload.get('name') in downloaded:
                                self.assertEqual(payload.get('if-no-files-found'), 'error',
                                                 f"{name}: {payload.get('name')} is consumed downstream")

    def test_every_job_declares_a_timeout(self):
        for name in sorted(EXPECTED):
            for job_name, job in load(name)['jobs'].items():
                with self.subTest(workflow=name, job=job_name):
                    self.assertIn('timeout-minutes', job)


class EmbeddedScriptTests(ContractCase):
    """Every run block is checked as the shell script it will be.

    No run block in these workflows contains an inline `${{ }}` expression — values arrive through
    `env:` — so the text on disk is byte-for-byte what the runner executes. That makes a local
    syntax check meaningful, and a syntax error here is caught before it costs a failed deploy.
    """

    def run_blocks(self):
        for name in sorted(EXPECTED):
            document = load(name)
            for job_name, job in document['jobs'].items():
                for index, step in enumerate(job['steps']):
                    if step.get('run'):
                        yield name, f'{job_name}#{index}', step['run']

    def test_no_run_block_contains_an_inline_expression(self):
        for name, step_id, run in self.run_blocks():
            with self.subTest(workflow=name, step=step_id):
                self.assertNotIn('${{', run)

    def test_every_run_block_is_valid_bash(self):
        import subprocess
        import tempfile
        for name, step_id, run in self.run_blocks():
            with self.subTest(workflow=name, step=step_id):
                with tempfile.NamedTemporaryFile('w', suffix='.sh', delete=False) as handle:
                    handle.write(run)
                    script = handle.name
                result = subprocess.run(['bash', '-n', script], capture_output=True, text=True)
                Path(script).unlink()
                self.assertEqual(result.returncode, 0, result.stderr)

    def test_every_embedded_python_heredoc_compiles(self):
        for name, step_id, run in self.run_blocks():
            for marker in re.findall(r"<<-?'?(\w+)'?", run):
                body = run.split(f"<<'{marker}'", 1)
                if len(body) < 2:
                    continue
                code = body[1].split(f'\n{marker}', 1)[0]
                with self.subTest(workflow=name, step=step_id, marker=marker):
                    try:
                        compile(code, f'{name}:{step_id}:{marker}', 'exec')
                    except SyntaxError as error:
                        self.fail(f'embedded {marker} block does not compile: {error}')

    def test_every_multi_command_run_block_declares_strict_shell_options(self):
        # The runner's default shell is `bash -e`, which already stops on a failing simple command.
        # It does not stop on a failing stage of a pipeline, and `-e` is easy to defeat once a block
        # grows, so any block with more than one command sets the options explicitly.
        for name, step_id, run in self.run_blocks():
            commands = [line.strip() for line in run.splitlines()
                        if line.strip() and not line.strip().startswith('#')]
            if len(commands) < 2:
                continue
            with self.subTest(workflow=name, step=step_id):
                self.assertIn('set -euo pipefail', run)

    def test_pipelines_are_not_allowed_to_mask_a_failure(self):
        # `cmd | tee` and friends report the status of the last stage unless pipefail is set.
        for name, step_id, run in self.run_blocks():
            for line in run.splitlines():
                stripped = line.strip()
                if stripped.startswith('#') or '|' not in stripped:
                    continue
                # Heredoc terminators, `||` guards and `${var##*/}` expansions are not pipelines.
                if '||' in stripped or '<<' in stripped or re.search(r'\$\{\w+[#%/]', stripped):
                    continue
                if not re.search(r'[^|]\|[^|]', stripped):
                    continue
                with self.subTest(workflow=name, step=step_id, line=stripped[:60]):
                    self.assertIn('set -euo pipefail', run)


if __name__ == '__main__':
    unittest.main()
