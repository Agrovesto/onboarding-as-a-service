import hashlib
from pathlib import Path
import shutil
import subprocess
import tarfile
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
REAL_SCRIPT = ROOT / 'deploy/scripts/make_kit.sh'

# Files release.py actually needs on the host.
REQUIRED_MEMBERS = [
    'deploy/scripts/release.py',
    'deploy/compose/slot.yml',
    'deploy/compose/edge.yml',
    'deploy/nginx/nginx.conf',
]
# Host state and credentials must never travel inside a kit.
FORBIDDEN_NAMES = ['app.env', 'current.json', 'previous.json', 'pending.json', 'release.lock', 'host.key.pem']


def build_tree(root):
    """A minimal fake repository whose deploy/ tree the kit builder can consume."""
    root = Path(root)
    for relative in REQUIRED_MEMBERS + ['deploy/env/app.env.example', 'deploy/scripts/bootstrap.sh']:
        path = root / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(f'content of {relative}\n')
    shutil.copy(REAL_SCRIPT, root / 'deploy/scripts/make_kit.sh')
    return root


def plant(root, relative):
    path = Path(root) / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text('SENTINEL-MUST-NOT-SHIP\n')
    return path


def run_script(root, output):
    return subprocess.run(['bash', str(Path(root) / 'deploy/scripts/make_kit.sh'), str(output)],
                          capture_output=True, text=True, timeout=60)


class MakeKitTests(unittest.TestCase):
    def setUp(self):
        self.work = tempfile.TemporaryDirectory()
        self.addCleanup(self.work.cleanup)
        self.root = build_tree(self.work.name)
        self.output = Path(self.work.name) / 'kit.tar.gz'

    def members(self):
        with tarfile.open(self.output) as archive:
            return archive.getnames()

    def test_prints_only_the_checksum_on_stdout(self):
        result = run_script(self.root, self.output)
        self.assertEqual(result.returncode, 0, result.stderr)
        lines = result.stdout.split()
        self.assertEqual(len(lines), 1, 'stdout must carry exactly the checksum')
        self.assertRegex(lines[0], r'^[0-9a-f]{64}$')
        self.assertIn('kit:', result.stderr)

    def test_checksum_matches_the_tarball(self):
        result = run_script(self.root, self.output)
        digest = hashlib.sha256(self.output.read_bytes()).hexdigest()
        self.assertEqual(result.stdout.strip(), digest)

    def test_kit_contains_everything_release_py_needs(self):
        run_script(self.root, self.output)
        names = self.members()
        for member in REQUIRED_MEMBERS:
            self.assertIn(member, names)

    def test_kit_is_gzip_compressed_and_rooted_at_deploy(self):
        run_script(self.root, self.output)
        self.assertTrue(self.output.read_bytes()[:2] == b'\x1f\x8b')
        for name in self.members():
            self.assertTrue(name == 'deploy' or name.startswith('deploy/'), name)

    def test_host_state_and_credentials_are_stripped(self):
        for relative in ['deploy/env/app.env', 'deploy/scripts/current.json',
                         'deploy/scripts/previous.json', 'deploy/scripts/pending.json',
                         'deploy/scripts/release.lock', 'deploy/env/host.key.pem']:
            plant(self.root, relative)

        result = run_script(self.root, self.output)

        self.assertEqual(result.returncode, 0, result.stderr)
        names = self.members()
        for forbidden in FORBIDDEN_NAMES:
            self.assertFalse(any(name.endswith('/' + forbidden) for name in names), forbidden)
        # The strip is reported, so an operator can see something unexpected was present.
        for relative in ['app.env', 'current.json', 'release.lock']:
            self.assertIn(relative, result.stderr)
        # A placeholder example is not a credential and is kept.
        self.assertIn('deploy/env/app.env.example', names)

    def test_archive_is_deterministic_for_an_identical_tree(self):
        first = Path(self.work.name) / 'first.tar.gz'
        second = Path(self.work.name) / 'second.tar.gz'
        run_script(self.root, first)
        run_script(self.root, second)
        with tarfile.open(first) as a, tarfile.open(second) as b:
            self.assertEqual(a.getnames(), b.getnames())
            for name in REQUIRED_MEMBERS:
                self.assertEqual(a.extractfile(name).read(), b.extractfile(name).read())

    def test_refuses_to_build_without_release_py(self):
        (self.root / 'deploy/scripts/release.py').unlink()
        result = run_script(self.root, self.output)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('refusing to build an incomplete kit', result.stderr)
        self.assertFalse(self.output.exists())

    def test_refuses_to_build_without_the_compose_files(self):
        (self.root / 'deploy/compose/slot.yml').unlink()
        result = run_script(self.root, self.output)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn('deploy/compose/slot.yml', result.stderr)

    def test_requires_an_output_path(self):
        result = subprocess.run(['bash', str(REAL_SCRIPT)], capture_output=True, text=True, timeout=30)
        self.assertNotEqual(result.returncode, 0)

    def test_the_shipped_kit_of_this_repository_is_complete(self):
        output = Path(self.work.name) / 'repo-kit.tar.gz'
        result = run_script(ROOT, output)
        self.assertEqual(result.returncode, 0, result.stderr)
        names = self.members_of(output)
        for member in REQUIRED_MEMBERS + ['deploy/scripts/ssm_deploy.py', 'deploy/scripts/ecs-verify.sh']:
            self.assertIn(member, names)
        for forbidden in FORBIDDEN_NAMES:
            self.assertFalse(any(name.endswith('/' + forbidden) for name in names), forbidden)

    @staticmethod
    def members_of(path):
        with tarfile.open(path) as archive:
            return archive.getnames()


if __name__ == '__main__':
    unittest.main()
