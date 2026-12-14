#!/usr/bin/env bash
set -euo pipefail
# Promotion only; never build here. Skopeo must be installed/pinned by the delivery runner.
[[ ${1:-} == --execute ]] || { echo 'Explicit --execute required' >&2; exit 1; }
: "${SOURCE_IMAGE:?fully qualified approved staging repository@sha256:digest}"
: "${DESTINATION_REPOSITORY:?fully qualified production ECR repository}"
: "${APPROVED_COMMIT:?full validated revision}"
[[ $SOURCE_IMAGE =~ @sha256:[0-9a-f]{64}$ && $APPROVED_COMMIT =~ ^[0-9a-f]{40}$ ]] || exit 1
# Registry auth must already be in protected authfiles from short-lived GitHub OIDC sessions.
# --preserve-digests fails rather than silently rewriting a manifest.
skopeo copy --all --preserve-digests "docker://$SOURCE_IMAGE" "docker://$DESTINATION_REPOSITORY:$APPROVED_COMMIT"
actual=$(skopeo inspect --format '{{.Digest}}' "docker://$DESTINATION_REPOSITORY:$APPROVED_COMMIT")
[[ $actual == "${SOURCE_IMAGE##*@}" ]]
printf '%s@%s\n' "$DESTINATION_REPOSITORY" "$actual"
