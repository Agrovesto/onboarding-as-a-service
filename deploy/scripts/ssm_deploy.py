#!/usr/bin/env python3
"""Run the staging release transaction on an EC2 host through AWS SSM Run Command.

Why this exists: deploy/scripts/release.py is a host-local tool. It shells out to
`docker compose exec`, probes 127.0.0.1 and keeps its journal in /var/lib/onboarding/staging,
so it cannot be driven from a CI runner directly. This script is the runner-side half: it ships a
checksummed release kit, invokes release.py under SSM, polls to a bounded deadline, propagates the
exit status and prints a sanitized summary.

Transport and trust model:
  • The kit is a tarball of the repository's deploy/ tree uploaded to S3 by the calling workflow.
    The host downloads it and verifies its SHA-256 before extraction, so the code performing the
    deployment is the code that was reviewed. A checksum mismatch aborts before anything runs.
  • The kit lands in /var/lib/onboarding/kit, deliberately separate from the protected state
    directory /var/lib/onboarding/staging, which holds the 0600 env file, the nginx route, the
    release journal and the current/previous identity. Shipping a kit never touches state.
  • Exactly one instance id is accepted. An inventory of one is the approved target count; a
    wildcard or a list is refused rather than fanned out.
  • No SSH key, no inbound port and no long-lived AWS credential are involved.

Output discipline: release.py sanitizes its own stdout and reports {"result": ...} there, so
stdout is echoed (bounded). stderr is NOT echoed — docker and aws CLI errors can interpolate
configuration — only its length is reported. Full stderr stays in SSM/CloudWatch, which is already
access-controlled.
"""
import argparse
import json
import re
import subprocess
import sys
import time

KIT_ROOT = '/var/lib/onboarding/kit'

INSTANCE = re.compile(r'^i-[0-9a-f]{8,17}$')
IMAGE = re.compile(r'^[a-zA-Z0-9./_-]+@sha256:[0-9a-f]{64}$')
COMMIT = re.compile(r'^[0-9a-f]{40}$')
VHOST = re.compile(r'^[a-z0-9.-]+$')
S3_URI = re.compile(r'^s3://[a-z0-9][a-z0-9.-]{1,61}[a-z0-9]/[A-Za-z0-9._/-]+$')
SHA256 = re.compile(r'^[0-9a-f]{64}$')
DOCUMENT = re.compile(r'^[A-Za-z0-9._-]{1,128}$')
PLATFORMS = ('linux/amd64', 'linux/arm64')
ACTIONS = ('deploy', 'rollback', 'recover', 'status')
TERMINAL = {'Success', 'Failed', 'Cancelled', 'TimedOut', 'AccessDenied'}
MAX_STDOUT = 8000


class DeploymentError(RuntimeError):
    pass


def require(pattern, value, label):
    """Reject anything that is not provably shell-safe before it is embedded in a remote script."""
    if not isinstance(value, str) or not pattern.match(value):
        raise DeploymentError(f'{label} is not in the accepted form')
    return value


def port(value, label):
    try:
        number = int(value)
    except (TypeError, ValueError):
        raise DeploymentError(f'{label} must be an integer') from None
    if not 1024 <= number <= 65535:
        raise DeploymentError(f'{label} must be an unprivileged port')
    return number


def validate(args):
    require(INSTANCE, args.instance_id, 'instance id')
    require(S3_URI, args.kit_uri, 'kit URI')
    require(SHA256, args.kit_sha256, 'kit checksum')
    require(DOCUMENT, args.document_name, 'SSM document name')
    if args.platform not in PLATFORMS:
        raise DeploymentError('platform must be linux/amd64 or linux/arm64')
    if args.action not in ACTIONS:
        raise DeploymentError('unknown action')

    blue = port(args.blue_port, 'blue port')
    green = port(args.green_port, 'green port')
    edge = port(args.edge_port, 'edge port')
    if len({blue, green, edge}) != 3:
        raise DeploymentError('blue, green and edge ports must be distinct')

    resolved = {'blue': blue, 'green': green, 'edge': edge}
    if args.action == 'deploy':
        require(IMAGE, args.image, 'image')
        require(COMMIT, args.commit, 'commit')
        resolved['image'] = args.image
        resolved['commit'] = args.commit
    if args.action in ('deploy', 'rollback', 'recover', 'status'):
        require(VHOST, args.vhost, 'vhost')
    return resolved


def remote_script(action, resolved, args):
    """A fixed, reviewed script. Every interpolated value was validated by require()/port()."""
    release_args = [
        action, '--execute',
        '--host', f"'{args.vhost}'",
        '--platform', f"'{args.platform}'",
        '--blue-port', str(resolved['blue']),
        '--green-port', str(resolved['green']),
        '--edge-port', str(resolved['edge']),
    ]
    if action == 'deploy':
        release_args += ['--image', f"'{resolved['image']}'", '--commit', f"'{resolved['commit']}'"]

    # Quoting: values are embedded as shell single-quoted words and none of the accepted character
    # classes contain a single quote, so no escaping path exists.
    return '\n'.join([
        'set -euo pipefail',
        f"kit_root='{KIT_ROOT}'",
        'work=$(mktemp -d)',
        'trap \'rm -rf "$work"\' EXIT',
        # Instance profile needs s3:GetObject on the kit prefix only.
        f"aws s3 cp '{args.kit_uri}' \"$work/kit.tar.gz\" >/dev/null",
        f"printf '%s  %s\\n' '{args.kit_sha256}' \"$work/kit.tar.gz\" | sha256sum -c - >/dev/null",
        'tar -xzf "$work/kit.tar.gz" -C "$work"',
        '[ -d "$work/deploy" ] || { echo \'{"result":"failed","errorType":"KitLayout"}\'; exit 1; }',
        'install -d -m 0755 "$kit_root"',
        # Atomic-ish swap that always leaves a usable deploy tree beside the protected state dir.
        'rm -rf "$kit_root/deploy.incoming"',
        'mv "$work/deploy" "$kit_root/deploy.incoming"',
        'rm -rf "$kit_root/deploy.previous"',
        'if [ -d "$kit_root/deploy" ]; then mv "$kit_root/deploy" "$kit_root/deploy.previous"; fi',
        'mv "$kit_root/deploy.incoming" "$kit_root/deploy"',
        'cd "$kit_root"',
        'python3 deploy/scripts/release.py ' + ' '.join(release_args),
    ]) + '\n'


def aws(args, *command):
    result = subprocess.run(('aws', *command, '--region', args.region),
                            capture_output=True, text=True, timeout=args.aws_timeout)
    if result.returncode:
        # stderr from the AWS CLI can carry account and resource detail; report the call, not the text.
        raise DeploymentError(f'aws {command[0]} failed with exit {result.returncode}')
    return result.stdout.strip()


def send(args, script):
    parameters = json.dumps({
        'commands': [script],
        'executionTimeout': [str(args.remote_timeout)],
    })
    output = aws(args, 'ssm', 'send-command',
                 '--document-name', args.document_name,
                 '--targets', json.dumps([{'Key': 'InstanceIds', 'Values': [args.instance_id]}]),
                 '--parameters', parameters,
                 '--comment', f'onboarding staging {args.action}',
                 '--query', 'Command.CommandId', '--output', 'text')
    if not re.fullmatch(r'[0-9a-f-]{36}', output):
        raise DeploymentError('SSM did not return a command id')
    return output


def invocation(args, command_id, query):
    return aws(args, 'ssm', 'get-command-invocation',
               '--command-id', command_id, '--instance-id', args.instance_id,
               '--query', query, '--output', 'text')


def await_completion(args, command_id):
    deadline = time.monotonic() + args.timeout
    while True:
        status = invocation(args, command_id, 'status')
        if status in TERMINAL:
            return status
        if time.monotonic() >= deadline:
            raise DeploymentError('SSM command did not reach a terminal state within the deadline')
        time.sleep(args.poll_interval)


def summarize(args, command_id, status):
    stdout = invocation(args, command_id, 'standardOutputContent')
    stderr_length = len(invocation(args, command_id, 'standardErrorContent'))
    report = {
        'result': 'verified' if status == 'Success' else 'failed',
        'action': args.action,
        'instance': args.instance_id,
        'commandId': command_id,
        'ssmStatus': status,
        'stderrBytes': stderr_length,
    }
    result_line = None
    for line in reversed(stdout.splitlines()):
        line = line.strip()
        if line.startswith('{') and line.endswith('}'):
            try:
                parsed = json.loads(line)
            except json.JSONDecodeError:
                continue
            if 'result' in parsed:
                result_line = parsed
                break
    if result_line:
        report['release'] = result_line
    if stdout:
        report['stdout'] = stdout[-MAX_STDOUT:]
    return report, result_line


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--action', required=True, choices=ACTIONS)
    parser.add_argument('--region', required=True)
    parser.add_argument('--instance-id', required=True, help='exactly one approved target instance')
    parser.add_argument('--kit-uri', required=True, help='s3://bucket/prefix/kit.tar.gz')
    parser.add_argument('--kit-sha256', required=True, help='SHA-256 of the kit tarball, lowercase hex')
    parser.add_argument('--vhost', required=True, help='approved ingress hostname for the nginx route')
    parser.add_argument('--platform', required=True, choices=PLATFORMS)
    parser.add_argument('--image', help='repository@sha256:digest; required for deploy')
    parser.add_argument('--commit', help='40-character source revision; required for deploy')
    parser.add_argument('--blue-port', type=int, default=5011)
    parser.add_argument('--green-port', type=int, default=5012)
    parser.add_argument('--edge-port', type=int, default=18080)
    parser.add_argument('--document-name', default='AWS-RunShellScript')
    parser.add_argument('--timeout', type=int, default=1800, help='runner-side polling deadline, seconds')
    parser.add_argument('--remote-timeout', type=int, default=1500, help='SSM executionTimeout, seconds')
    parser.add_argument('--poll-interval', type=int, default=5)
    parser.add_argument('--aws-timeout', type=int, default=120)
    parser.add_argument('--execute', action='store_true')
    parser.add_argument('--print-script', action='store_true',
                        help='print the generated remote script and exit without sending anything')
    args = parser.parse_args(argv)

    if args.remote_timeout >= args.timeout:
        raise SystemExit('remote timeout must be shorter than the runner-side polling deadline')

    try:
        resolved = validate(args)
        script = remote_script(args.action, resolved, args)
    except DeploymentError as error:
        print(json.dumps({'result': 'refused', 'reason': str(error)}))
        return 2

    if args.print_script:
        sys.stdout.write(script)
        return 0
    if not args.execute:
        print(json.dumps({'result': 'refused',
                          'reason': 'no changes made: --execute requires operator authorization'}))
        return 2

    try:
        command_id = send(args, script)
        status = await_completion(args, command_id)
        report, release = summarize(args, command_id, status)
    except (DeploymentError, subprocess.TimeoutExpired) as error:
        print(json.dumps({'result': 'failed', 'action': args.action, 'errorType': type(error).__name__,
                          'reason': str(error)}))
        return 1

    print(json.dumps(report))
    if status != 'Success':
        return 1
    # A green SSM invocation is not by itself a verified release: release.py must have reported one.
    if args.action in ('deploy', 'rollback', 'recover'):
        if not release or release.get('result') != 'verified':
            return 1
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except DeploymentError as error:
        print(json.dumps({'result': 'failed', 'errorType': 'DeploymentError', 'reason': str(error)}))
        sys.exit(1)
