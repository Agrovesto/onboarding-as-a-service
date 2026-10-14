#!/usr/bin/env bash
set -euo pipefail
printf '%s\n' 'Retired unsafe legacy deploy entrypoint. See docs/operations.md and deploy/scripts/release.py.' >&2
exit 1
