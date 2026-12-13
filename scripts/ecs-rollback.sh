#!/usr/bin/env bash
set -euo pipefail
# Planned rollback for the ECS rolling release: re-point the service at an earlier, already
# registered task-definition revision and prove it is serving again.
#
# This is the operator-initiated half of the rollback story. The automatic half lives in
# scripts/ecs-release.sh, whose ERR/INT/TERM trap re-applies the revision that was deployed
# before the release started. This script covers the case where the release *succeeded* and was
# verified, and a defect is found afterwards: there is no trap to fire, so an operator runs this.
#
# Usage:
#   ECS_CLUSTER=... ECS_SERVICE=... EDGE_VERIFY_COMMAND=scripts/ecs-verify.sh \
#   PUBLIC_READY_URL=https://.../health/ready \
#     bash scripts/ecs-rollback.sh --execute [--target family:revision|<arn>]
#
# Without --target the previous revision of the family currently deployed is used. The build
# identity of the target is derived, never assumed: its container image digest is looked up in ECR
# and the tag on that digest must be a 40-character commit, which is then asserted by the external
# verifier. A target whose identity cannot be derived is refused rather than rolled back blindly.
#
# Nothing here prints secret values. Only identifiers, digests and a small JSON verdict are emitted.

operations=${OPERATIONS_COMMAND:-$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)/operations.sh}
[[ ${1:-} == --execute ]] || { echo 'Explicit --execute required' >&2; exit 2; }
: "${ECS_CLUSTER:?ECS cluster name required}"
: "${ECS_SERVICE:?ECS service name required}"
: "${EDGE_VERIFY_COMMAND:?approved local script that verifies readiness and build identity}"
[[ -f $EDGE_VERIFY_COMMAND && -x $EDGE_VERIFY_COMMAND ]] ||
  { echo "EDGE_VERIFY_COMMAND must be an executable approved file: $EDGE_VERIFY_COMMAND" >&2; exit 2; }

for value in "$ECS_CLUSTER" "$ECS_SERVICE"; do
  [[ $value =~ ^[A-Za-z0-9_-]{1,255}$ ]] || { echo 'cluster and service names are not in the accepted form' >&2; exit 2; }
done

current=$(aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" \
  --query 'services[0].taskDefinition' --output text)
[[ $current == arn:aws* ]] || { echo "deployed task definition is not an ARN: $current" >&2; exit 1; }

if [[ -n ${TARGET_TASK_DEFINITION:-} ]]; then
  target=$TARGET_TASK_DEFINITION
  [[ $target =~ ^arn:aws[a-zA-Z-]*:ecs:[a-z0-9-]+:[0-9]{12}:task-definition/[A-Za-z0-9_-]{1,255}:[0-9]{1,255}$ \
     || $target =~ ^[A-Za-z0-9_-]{1,255}:[0-9]{1,255}$ ]] ||
    { echo 'target must be a task-definition ARN or family:revision' >&2; exit 2; }
else
  family=${current%:*}
  revision=${current##*:}
  [[ $revision =~ ^[0-9]+$ ]] || { echo "cannot read the deployed revision from $current" >&2; exit 1; }
  [[ $revision -gt 1 ]] || { echo 'revision 1 has no previous revision to roll back to' >&2; exit 1; }
  target="$family:$((revision - 1))"
fi

# Resolve the target to a concrete ARN. This also proves the revision exists and is ACTIVE.
resolved=$(aws ecs describe-task-definition --task-definition "$target" --include TAGS \
  --query 'taskDefinition.[taskDefinitionArn,status,requiresCompatibilities[0]]' --output json)
# One call, one line per projected field: ARN, status, then the first compatibility. The loop is
# deliberate: mapfile is a Bash 4 builtin and macOS ships Bash 3.2.
resolved_fields=()
while IFS= read -r resolved_field; do
  [[ -n $resolved_field ]] && resolved_fields+=("$resolved_field")
done < <(printf '%s' "$resolved" | "$operations" json-array)
target_arn=${resolved_fields[0]:-}
target_status=${resolved_fields[1]:-}
[[ $target_arn == arn:aws* ]] || { echo "resolved target is not an ARN: $target_arn" >&2; exit 1; }
[[ $target_status == ACTIVE ]] || { echo "target revision is $target_status, not ACTIVE" >&2; exit 1; }
[[ $target_arn != "$current" ]] || { echo 'target is the revision already deployed; nothing to roll back' >&2; exit 1; }

image=$(aws ecs describe-task-definition --task-definition "$target_arn" \
  --query 'taskDefinition.containerDefinitions[0].image' --output text)
[[ $image =~ ^([^/@[:space:]]+/[^@[:space:]]+)@sha256:([0-9a-f]{64})$ ]] || {
  echo 'the target revision is not pinned to an immutable digest; refusing to roll back to it' >&2; exit 1; }
repository=${BASH_REMATCH[1]#*/}
digest=${BASH_REMATCH[2]}

# Derive the build identity from the registry rather than from a caller-supplied guess: the tag on
# this exact digest is the commit the image was built from (see the publish jobs in the workflows).
commit=$(aws ecr describe-images --repository-name "$repository" --image-ids "imageDigest=sha256:$digest" \
  --query 'imageDetails[0].imageTags[?length(@) == `40`]|[0]' --output text)
if [[ ${ALLOW_UNIDENTIFIED_ROLLBACK:-false} == true ]]; then
  # Explicitly opted into: the service is restored to a known-good revision whose commit tag was not
  # retained. Readiness is still verified; only the commit assertion is waived, and that is reported.
  commit=${EXPECTED_COMMIT:-}
fi
[[ $commit =~ ^[0-9a-f]{40}$ ]] || {
  echo 'the commit behind the target digest could not be derived from ECR; supply EXPECTED_COMMIT' >&2
  echo 'with ALLOW_UNIDENTIFIED_ROLLBACK=true only after confirming the revision by hand' >&2
  exit 1; }

echo "Rolling back $ECS_SERVICE on $ECS_CLUSTER"
echo "  from: $current"
echo "  to:   $target_arn"
echo "  image digest: sha256:$digest"
echo "  build commit: $commit"

restore() {
  trap - ERR INT TERM
  echo 'Rollback failed; re-applying the revision that was deployed before the rollback.' >&2
  aws ecs update-service --cluster "$ECS_CLUSTER" --service "$ECS_SERVICE" \
    --task-definition "$current" >/dev/null ||
    echo 'AUTOMATIC RESTORE FAILED; the service needs operator attention now.' >&2
  aws ecs wait services-stable --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" || true
  exit 1
}
trap restore ERR INT TERM

aws ecs update-service --cluster "$ECS_CLUSTER" --service "$ECS_SERVICE" \
  --task-definition "$target_arn" >/dev/null
aws ecs wait services-stable --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE"

EXPECTED_COMMIT=$commit EXPECTED_SLOT=${EXPECTED_SLOT:-ecs} "$EDGE_VERIFY_COMMAND"
trap - ERR INT TERM

printf '{"result":"rolled_back","service":"%s","revision":"%s","commit":"%s","digest":"sha256:%s"}\n' \
  "$ECS_SERVICE" "$target_arn" "$commit" "$digest"
