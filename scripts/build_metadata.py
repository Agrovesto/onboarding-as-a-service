#!/usr/bin/env python3
"""Derive build identity for a workflow run and emit it as job outputs.

Every job that labels, tags, pushes or deploys an image takes its build identity from here rather
than re-deriving it, so the tag, the OCI labels, the manifest and the deployed digest cannot drift
apart. Nothing is invented: the revision must be present in the checkout, and that fact is reported
as an output so a later job can refuse to publish an image labelled with a commit nobody can find.

Inputs arrive as environment variables (see WORKFLOW_ENV) so this can be run and tested locally
without a workflow. Outputs are appended to $GITHUB_OUTPUT when it is set, and a durable
`build-metadata.json` record is always written next to the checkout.

Usage:
    EVENT_NAME=push HEAD_SHA=<sha> REPOSITORY=owner/name RUN_ID=1 \\
        python3 scripts/build_metadata.py [--output-file build-metadata.json]
"""
from __future__ import annotations

import argparse
import datetime
import json
import os
from pathlib import Path
import re
import subprocess
import sys

COMMIT = re.compile(r'[0-9a-f]{40}')

# Names read from the environment, and the GitHub expression each one is fed from. Keeping the
# mapping here documents the contract without burying it in workflow YAML.
WORKFLOW_ENV = {
    'EVENT_NAME': '${{ github.event_name }}',
    'HEAD_SHA': '${{ github.sha }}',
    'PR_HEAD_SHA': '${{ github.event.pull_request.head.sha }}',
    'PR_NUMBER': '${{ github.event.pull_request.number }}',
    'REF_NAME': '${{ github.ref_name }}',
    'BASE_REF': '${{ github.base_ref }}',
    'HEAD_REF': '${{ github.head_ref }}',
    'REPOSITORY': '${{ github.repository }}',
    'RUN_ID': '${{ github.run_id }}',
    'SERVER_URL': '${{ github.server_url }}',
    'VERSION_PREFIX': "literal, default '0.0.0'",
}

LABEL_PREFIX = 'org.opencontainers.image.'


class MetadataError(RuntimeError):
    """Raised for a run whose identity cannot be established. The message names no secret."""


def resolve_commit(event_name: str, head_sha: str, pr_head_sha: str) -> str:
    """The revision under review, not the synthetic merge commit GitHub checks out for a PR."""
    if event_name == 'pull_request':
        if not pr_head_sha:
            raise MetadataError('a pull_request run needs the PR head SHA from the event payload')
        return pr_head_sha
    if event_name not in {'push', 'workflow_dispatch', 'workflow_call', 'schedule', 'merge_group'}:
        raise MetadataError(f'unhandled triggering event: {event_name}')
    if not head_sha:
        raise MetadataError(f'a {event_name} run needs a head SHA')
    return head_sha


def commit_is_in_clone(commit: str) -> bool:
    """Confirm the revision exists in this checkout before anything is labelled with it."""
    probe = subprocess.run(['git', 'cat-file', '-e', f'{commit}^{{commit}}'],
                           capture_output=True)
    return probe.returncode == 0


def branch_label(event_name: str, ref_name: str, pr_number: str) -> str:
    if event_name == 'pull_request' and pr_number:
        return f'pr-{pr_number}'
    return ref_name or 'unknown'


def sanitize(value: str) -> str:
    """A form safe to embed in a tag or a label: lowercase alphanumerics, dash and underscore."""
    cleaned = ''.join(character if character.isalnum() or character in '-_' else '-'
                      for character in value).strip('-').lower()
    return cleaned or 'unknown'


def build(environment: dict[str, str], now: datetime.datetime) -> dict:
    event_name = environment.get('EVENT_NAME') or ''
    commit = resolve_commit(event_name, environment.get('HEAD_SHA', ''),
                            environment.get('PR_HEAD_SHA', ''))
    if not COMMIT.fullmatch(commit):
        raise MetadataError(f'the resolved revision is not 40 lowercase hex characters: {commit[:12]}…')

    known = commit_is_in_clone(commit)
    branch = branch_label(event_name, environment.get('REF_NAME', ''), environment.get('PR_NUMBER', ''))
    repository = environment.get('REPOSITORY') or ''
    server_url = (environment.get('SERVER_URL') or 'https://github.com').rstrip('/')
    run_id = environment.get('RUN_ID') or ''
    prefix = environment.get('VERSION_PREFIX') or '0.0.0'
    if not re.fullmatch(r'[0-9]+(\.[0-9]+){0,2}', prefix):
        raise MetadataError('VERSION_PREFIX must look like 0.0.0')

    timestamp = now.strftime('%Y-%m-%dT%H:%M:%SZ')
    version = f'{prefix}-{sanitize(branch)}.{commit[:8]}'
    run_url = f'{server_url}/{repository}/actions/runs/{run_id}' if repository and run_id else ''

    labels = {
        f'{LABEL_PREFIX}title': 'onboarding-api',
        f'{LABEL_PREFIX}revision': commit,
        f'{LABEL_PREFIX}version': version,
        f'{LABEL_PREFIX}created': timestamp,
        f'{LABEL_PREFIX}source': f'{server_url}/{repository}' if repository else server_url,
        f'{LABEL_PREFIX}revision.verified': 'true' if known else 'false',
    }
    if run_url:
        labels[f'{LABEL_PREFIX}url'] = run_url

    return {
        'event': event_name,
        'commit': commit,
        'commit_short': commit[:8],
        'commit_in_clone': known,
        'branch': branch,
        'branch_sanitized': sanitize(branch),
        'pull_request': environment.get('PR_NUMBER') or None,
        'base_ref': environment.get('BASE_REF') or None,
        'head_ref': environment.get('HEAD_REF') or None,
        'version': version,
        'build_timestamp': timestamp,
        'run_url': run_url,
        'is_pull_request': event_name == 'pull_request',
        'is_push': event_name == 'push',
        'labels': labels,
    }


def emit_outputs(metadata: dict, stream) -> None:
    """Append GitHub job outputs. Multi-line values use a unique heredoc delimiter."""
    scalars = {
        'sha_full': metadata['commit'],
        'sha_short': metadata['commit_short'],
        'commit_verified': 'true' if metadata['commit_in_clone'] else 'false',
        'branch': metadata['branch'],
        'branch_sanitized': metadata['branch_sanitized'],
        'pr_number': metadata['pull_request'] or '',
        'base_ref': metadata['base_ref'] or '',
        'head_ref': metadata['head_ref'] or '',
        'is_pr': 'true' if metadata['is_pull_request'] else 'false',
        'is_push': 'true' if metadata['is_push'] else 'false',
        'version_label': metadata['version'],
        'build_timestamp': metadata['build_timestamp'],
        'run_url': metadata['run_url'],
    }
    for name, value in scalars.items():
        if '\n' in value:
            raise MetadataError(f'output {name} must be a single line')
        stream.write(f'{name}={value}\n')
    stream.write('oci_labels<<BUILD_METADATA_EOF\n')
    stream.write('\n'.join(f'{key}={value}' for key, value in sorted(metadata['labels'].items())))
    stream.write('\nBUILD_METADATA_EOF\n')


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--output-file', default='build-metadata.json')
    parser.add_argument('--github-output', default=os.environ.get('GITHUB_OUTPUT'),
                        help='defaults to $GITHUB_OUTPUT; omitted when unset')
    parser.add_argument('--print-env-contract', action='store_true',
                        help='list the environment variables this reads and exit')
    args = parser.parse_args(argv)

    if args.print_env_contract:
        for name, source in WORKFLOW_ENV.items():
            print(f'{name}={source}')
        return 0

    try:
        metadata = build(os.environ, datetime.datetime.now(datetime.timezone.utc))
    except MetadataError as error:
        print(json.dumps({'result': 'refused', 'reason': str(error)}))
        return 2

    path = Path(args.output_file)
    if path.parent and str(path.parent) not in ('', '.'):
        path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(metadata, indent=2, sort_keys=True) + '\n')

    if args.github_output:
        with open(args.github_output, 'a') as stream:
            emit_outputs(metadata, stream)

    # Console output is a summary only; the artifact is the record.
    print(json.dumps({key: metadata[key] for key in
                      ('event', 'commit', 'commit_in_clone', 'branch', 'version')}))
    if not metadata['commit_in_clone']:
        print('warning: the resolved revision is not present in this checkout', file=sys.stderr)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
