#!/usr/bin/env python3
"""Render deploy/ecs/task.template.json into a registerable task definition.

Every REPLACE_* token in the template must be supplied explicitly with --set TOKEN=VALUE, and no
unknown token may be supplied: the rendered output is registered with ECS verbatim, so a silently
unresolved placeholder or an ignored typo would both ship broken configuration.

The image is supplied separately with --image and must be an immutable digest reference. Mutable
tags are rejected because a rollback has to reproduce the exact artifact that was approved.

Values are never echoed. On failure this prints the offending token names only.
"""
import argparse
import json
import re
import sys
from pathlib import Path

TOKEN = re.compile(r'REPLACE_[A-Z0-9_]+')
DIGEST_IMAGE = re.compile(r'^[a-zA-Z0-9._/-]+@sha256:[0-9a-f]{64}$')
IMAGE_TOKEN = 'REPLACE_ECR_REPOSITORY@sha256:REPLACE_APPROVED_DIGEST'
# Tokens whose value must look like an ARN. These are identifiers, not secrets.
ARN_TOKENS = {
    'REPLACE_EXECUTION_ROLE_ARN', 'REPLACE_TASK_ROLE_ARN',
    'REPLACE_ROLE_ID_SECRET_ARN', 'REPLACE_SECRET_ID_SECRET_ARN',
    'REPLACE_COLLECTOR_AUTH_SECRET_ARN',
}
ARN = re.compile(r'^arn:aws[a-zA-Z-]*:[a-z0-9-]+:[a-z0-9-]*:[0-9]{12}:[^\s]+$')
# Injected verbatim rather than through --set, so the digest can never be typo'd or omitted.
RESERVED = {'REPLACE_ECR_REPOSITORY', 'REPLACE_APPROVED_DIGEST'}


class RenderError(ValueError):
    pass


def find_tokens(text):
    return set(TOKEN.findall(text))


def parse_sets(pairs):
    values = {}
    for pair in pairs or []:
        name, separator, value = pair.partition('=')
        if not separator:
            raise RenderError(f'--set requires TOKEN=VALUE, got a value with no "=" for {name!r}')
        if name in values:
            raise RenderError(f'duplicate --set for {name}')
        if not value.strip():
            raise RenderError(f'{name} must not be empty')
        values[name] = value
    return values


def render(template_text, values, image):
    if not DIGEST_IMAGE.match(image):
        raise RenderError('image must be an immutable digest reference repository@sha256:<64 hex>')

    tokens = find_tokens(template_text)
    if IMAGE_TOKEN not in template_text:
        raise RenderError('template does not contain the expected image placeholder')

    supplied = set(values)
    reserved_supplied = sorted(supplied & RESERVED)
    if reserved_supplied:
        raise RenderError('the image placeholder is set with --image, not --set: '
                          + ', '.join(reserved_supplied))

    required = tokens - RESERVED
    missing = sorted(required - supplied)
    if missing:
        raise RenderError('unresolved template tokens: ' + ', '.join(missing))
    unknown = sorted(supplied - required)
    if unknown:
        raise RenderError('tokens not present in the template: ' + ', '.join(unknown))

    for token in sorted(supplied & ARN_TOKENS):
        if not ARN.match(values[token]):
            raise RenderError(f'{token} must be a well-formed ARN')

    rendered = template_text.replace(IMAGE_TOKEN, image)
    for token in sorted(required):
        rendered = rendered.replace(token, values[token])

    leftover = sorted(find_tokens(rendered))
    if leftover:
        raise RenderError('tokens survived substitution: ' + ', '.join(leftover))

    try:
        document = json.loads(rendered)
    except json.JSONDecodeError as error:
        raise RenderError(f'rendered output is not valid JSON ({error.msg} at line {error.lineno})') from None

    containers = document.get('containerDefinitions') or []
    if not containers:
        raise RenderError('rendered task has no containerDefinitions')
    for container in containers:
        if not DIGEST_IMAGE.match(container.get('image', '')):
            raise RenderError(f"container {container.get('name')!r} image is not a digest reference")
    return json.dumps(document, indent=2, sort_keys=False) + '\n'


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument('--template', default='deploy/ecs/task.template.json')
    parser.add_argument('--image', help='repository@sha256:<digest> exactly as published')
    parser.add_argument('--set', action='append', metavar='TOKEN=VALUE', default=[],
                        help='repeatable; one per REPLACE_* token other than the image placeholder')
    parser.add_argument('--output', help='rendered task definition to write')
    parser.add_argument('--print-tokens', action='store_true',
                        help='list the tokens the template requires and exit without rendering')
    args = parser.parse_args()

    template = Path(args.template)
    if not template.is_file():
        raise SystemExit(f'template not found: {template}')
    text = template.read_text()

    if args.print_tokens:
        # Discovery mode: stdout stays a clean token list so a caller can iterate it. The image
        # placeholder is reserved and settable only through --image, so it is reported on stderr.
        for token in sorted(find_tokens(text) - RESERVED):
            print(token)
        print(f'reserved (set with --image): {IMAGE_TOKEN}', file=sys.stderr)
        return

    # --image/--output are not argparse-required so that --print-tokens stands alone; a real
    # render still refuses to proceed without them.
    missing = [flag for flag, value in (('--image', args.image), ('--output', args.output)) if not value]
    if missing:
        parser.error('the following arguments are required: ' + ', '.join(missing))

    try:
        values = parse_sets(args.set)
        rendered = render(text, values, args.image)
    except RenderError as error:
        raise SystemExit(f'render refused: {error}')

    output = Path(args.output)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(rendered)
    print(json.dumps({'result': 'rendered', 'output': str(output),
                      'image': args.image, 'tokens': len(find_tokens(text) - RESERVED)}))


if __name__ == '__main__':
    main()
