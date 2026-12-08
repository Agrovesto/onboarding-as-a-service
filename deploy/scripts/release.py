#!/usr/bin/env python3
"""Fail-closed, app-scoped release transaction. No cloud provisioning. Explicit --execute required."""
import argparse
import contextlib
import fcntl
import json
import os
from pathlib import Path
import re
import signal
import subprocess
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[2]


def atomic(path, data):
    path = Path(path)
    with tempfile.NamedTemporaryFile(dir=path.parent, mode='w', delete=False) as f:
        os.chmod(f.name, 0o644 if path.suffix == '.conf' else 0o600)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    os.replace(f.name, path)
    fd = os.open(path.parent, os.O_DIRECTORY)
    try:
        os.fsync(fd)
    finally:
        os.close(fd)


def route(host, environment, slot):
    if not re.fullmatch(r'[a-z0-9.-]+', host) or not re.fullmatch(r'[a-z0-9-]+', environment):
        raise ValueError('Invalid routing identity')
    if slot not in ('blue', 'green', 'unavailable'):
        raise ValueError('Invalid slot')
    # Variable proxy_pass defers DNS resolution until request time: absent idle slots never break nginx -t.
    return f'''server {{
    listen 8080;
    server_name {host};
    client_max_body_size 50m;
    location = /__edge_health {{ default_type application/json; return 200 '{{"edge":true}}'; }}
    location = /status {{ return 404; }}
    location ~ ^/(internal|hangfire|swagger)(/|$) {{ return 404; }}
    location ~ ^/health/(detailed|database|external|critical)(/|$) {{ return 404; }}
    location = /health.html {{ return 404; }}
    location / {{
        set $backend onboarding-{environment}-{slot}:8080;
        proxy_pass http://$backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        # Private edge accepts only TLS-terminated ingress; infrastructure MUST enforce this.
        proxy_set_header X-Forwarded-Proto https;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_read_timeout 310s;
        proxy_send_timeout 310s;
        proxy_buffering off;
    }}
}}
'''


def require_probe(body, release, ready=True):
    if body.get('gitSha') != release['commit'] or body.get('slot') != release['slot']:
        raise RuntimeError('Probe identity mismatch')
    if body.get('status') not in ('Healthy', 'Degraded'):
        raise RuntimeError('Unhealthy probe')
    if ready:
        checks = {c['name']: c['status'] for c in body.get('checks', [])}
        if not body.get('ready') or not {'sqlserver', 'redis', 'vault'} <= checks.keys():
            raise RuntimeError('Missing required readiness checks')
        if any(checks[n] not in ('Healthy', 'Degraded') for n in ('sqlserver', 'redis', 'vault')):
            raise RuntimeError('Required dependency failed')
    elif 'self' not in body.get('checks', {}):
        raise RuntimeError('Missing liveness check')


class DockerHost:
    def __init__(self, args):
        self.args = args
        self.state = Path(args.state)
        self.env = dict(os.environ, STATE_DIR=str(self.state), ENVIRONMENT=args.environment,
                        EDGE_NETWORK=f'onboarding-{args.environment}-edge', PLATFORM=args.platform,
                        APP_ENV_FILE=str(self.state / 'secrets/app.env'), EDGE_PORT=str(args.edge_port))

    def run(self, *cmd, env=None):
        result = subprocess.run(cmd, env=env or self.env, capture_output=True, text=True, timeout=180, check=False)
        if result.returncode:
            # stderr can include interpolated configuration. Do not print it.
            raise RuntimeError(f'Operator command failed ({cmd[0]}, exit {result.returncode}); inspect protected host logs')
        return result.stdout

    def edge(self, *cmd):
        return self.run('docker', 'compose', '-p', f'onboarding-{self.args.environment}-edge', '-f',
                        str(ROOT / 'deploy/compose/edge.yml'), 'exec', '-T', 'edge', *cmd)

    def prepare(self, release):
        self.run('docker', 'pull', '--platform', self.args.platform, release['image'])
        info = json.loads(self.run('docker', 'image', 'inspect', release['image']))[0]
        if f"{info['Os']}/{info['Architecture']}" != self.args.platform:
            raise RuntimeError('Image architecture mismatch')
        if info.get('Config', {}).get('Labels', {}).get('org.opencontainers.image.revision') != release['commit']:
            raise RuntimeError('Image revision mismatch')
        if release['image'] not in info.get('RepoDigests', []):
            raise RuntimeError('Image digest mismatch')
        env = dict(self.env, IMAGE=release['image'], SLOT=release['slot'], SLOT_PORT=str(release['port']))
        self.run('docker', 'compose', '-p', f"onboarding-{self.args.environment}-{release['slot']}", '-f',
                 str(ROOT / 'deploy/compose/slot.yml'), 'up', '-d', '--no-deps', 'app', env=env)

    def http(self, port, path):
        request = urllib.request.Request(f'http://127.0.0.1:{port}{path}', headers={'Host': self.args.host})
        with urllib.request.urlopen(request, timeout=6) as response:
            if response.status != 200: raise RuntimeError('Probe response not successful')
            return json.load(response)

    def candidate(self, release):
        deadline = time.monotonic() + self.args.deadline
        while True:
            try:
                require_probe(self.http(release['port'], '/health/live'), release, ready=False)
                require_probe(self.http(release['port'], '/health/ready'), release)
                body = json.loads(self.edge('wget', '-q', '-O', '-', f"http://onboarding-{self.args.environment}-{release['slot']}:8080/health/ready"))
                require_probe(body, release)
                return
            except (RuntimeError, OSError, ValueError):
                if time.monotonic() >= deadline: raise RuntimeError('Candidate admission deadline exceeded') from None
                time.sleep(2)

    def reload(self):
        self.edge('nginx', '-t')
        self.edge('nginx', '-s', 'reload')

    def verify_edge(self, release):
        # Fresh connections avoid keep-alive to old workers after a graceful reload.
        for attempt in range(10):
            try:
                require_probe(self.http(self.args.edge_port, '/health/ready'), release)
                return
            except (RuntimeError, OSError, ValueError):
                if attempt == 9: raise RuntimeError('Post-switch edge verification failed') from None
                time.sleep(1)


def transaction(host, release):
    state = host.state
    route_file = state / 'routes/onboarding.conf'
    current_file = state / 'current.json'
    journal = state / 'pending.json'
    if journal.exists():
        raise RuntimeError('Interrupted transaction present; run recover before another release')
    old = json.loads(current_file.read_text()) if current_file.exists() else None
    if old and old['slot'] == release['slot']:
        raise RuntimeError('Refusing to recreate the live slot')
    original_route = route_file.read_text()
    # Prepare before journaling: no live route changes yet.
    host.prepare(release)
    host.candidate(release)
    atomic(journal, json.dumps({'previous': old, 'route': original_route}))
    try:
        atomic(route_file, route(host.args.host, host.args.environment, release['slot']))
        host.reload()
        host.verify_edge(release)
        if old:
            atomic(state / 'previous.json', json.dumps(old))
        atomic(current_file, json.dumps(release))
        journal.unlink()
    except BaseException:
        # Also handle termination/interruption; SIGKILL is recovered from the durable journal.
        recover(host)
        raise
    # Keep old container running for draining and rollback; next deployment only replaces the idle slot.


def recover(host):
    journal = host.state / 'pending.json'
    if not journal.exists(): raise RuntimeError('No interrupted transaction to recover')
    pending = json.loads(journal.read_text())
    atomic(host.state / 'routes/onboarding.conf', pending['route'])
    host.reload()
    if pending['previous']:
        host.verify_edge(pending['previous'])
        atomic(host.state / 'current.json', json.dumps(pending['previous']))
    else:
        (host.state / 'current.json').unlink(missing_ok=True)
    journal.unlink()  # Failure above preserves journal and both containers for intervention.


@contextlib.contextmanager
def deployment_lock(state):
    with (Path(state) / 'release.lock').open('a') as lock:
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        yield


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['deploy', 'rollback', 'recover', 'status'])
    parser.add_argument('--environment', choices=['staging'], default='staging')
    parser.add_argument('--state', default='/var/lib/onboarding/staging')
    parser.add_argument('--host', required=True)
    parser.add_argument('--platform', choices=['linux/amd64', 'linux/arm64'], required=True)
    parser.add_argument('--image')
    parser.add_argument('--commit')
    # Approved staging allocation: blue 5011, green 5012, edge 18080. Both slots stay live
    # between releases so the previous one can drain and serve as the rollback target.
    parser.add_argument('--blue-port', type=int, default=5011)
    parser.add_argument('--green-port', type=int, default=5012)
    parser.add_argument('--edge-port', type=int, default=18080)
    parser.add_argument('--deadline', type=int, default=180)
    parser.add_argument('--execute', action='store_true')
    args = parser.parse_args()
    host = DockerHost(args)
    if args.command == 'status':
        print((host.state / 'current.json').read_text())
        return
    if not args.execute: raise RuntimeError('No changes made: --execute requires operator authorization')
    if len({args.blue_port, args.green_port, args.edge_port}) != 3 or not all(1024 <= p <= 65535 for p in [args.blue_port, args.green_port, args.edge_port]):
        raise ValueError('Ports must be distinct unprivileged ports')
    secrets = host.state / 'secrets/app.env'
    stat = secrets.stat()
    if stat.st_uid != 0 or stat.st_mode & 0o777 != 0o600:
        raise RuntimeError('Runtime env must be root owned mode 0600')
    if 'WORKERS_ENABLED=false' not in secrets.read_text().splitlines():
        raise RuntimeError('API release requires workers disabled; worker cutover approval is separate')
    with deployment_lock(host.state):
        if args.command == 'recover': recover(host); return
        if args.command == 'rollback':
            release = json.loads((host.state / 'previous.json').read_text())
        else:
            if not args.image or not re.fullmatch(r'[a-zA-Z0-9./_-]+@sha256:[0-9a-f]{64}', args.image):
                raise ValueError('Immutable image digest required')
            if not args.commit or not re.fullmatch(r'[0-9a-f]{40}', args.commit): raise ValueError('Full source revision required')
            current = json.loads((host.state / 'current.json').read_text()) if (host.state / 'current.json').exists() else None
            slot = 'green' if current and current['slot'] == 'blue' else 'blue'
            release = dict(image=args.image, commit=args.commit, slot=slot, port=args.blue_port if slot == 'blue' else args.green_port)
        transaction(host, release)
    print(json.dumps({'result': 'verified', 'slot': release['slot'], 'commit': release['commit']}))


if __name__ == '__main__':
    signal.signal(signal.SIGTERM, lambda *_: (_ for _ in ()).throw(KeyboardInterrupt()))
    try: main()
    except (RuntimeError, ValueError, OSError, KeyboardInterrupt, subprocess.TimeoutExpired) as e:
        print(json.dumps({'result': 'failed', 'errorType': type(e).__name__}))
        raise SystemExit(1)
