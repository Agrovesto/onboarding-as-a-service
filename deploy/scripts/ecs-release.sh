#!/usr/bin/env bash
set -euo pipefail
[[ ${1:-} == --execute ]] || { echo 'Explicit --execute required' >&2; exit 1; }
script_dir=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
: "${ECS_CLUSTER:?}" "${ECS_SERVICE:?}" "${TASK_FILE:?rendered and approved task JSON file}"
: "${EDGE_VERIFY_COMMAND:?approved local script verifies authenticated /status commit plus public readiness}"
# Refuses an unresolved REPLACE_ token or a container that is not pinned to a digest.
"${OPERATIONS_COMMAND:-$script_dir/../../scripts/operations.sh}" task-audit "$TASK_FILE"
previous=$(aws ecs describe-services --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE" --query 'services[0].taskDefinition' --output text)
[[ $previous == arn:* ]]
new=$(aws ecs register-task-definition --cli-input-json "file://$TASK_FILE" --query 'taskDefinition.taskDefinitionArn' --output text)
restore() {
  trap - ERR INT TERM
  aws ecs update-service --cluster "$ECS_CLUSTER" --service "$ECS_SERVICE" --task-definition "$previous" >/dev/null
  aws ecs wait services-stable --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE"
  echo 'Release failed; previous task restored. Operator must verify previous identity.' >&2
  exit 1
}
trap restore ERR INT TERM
aws ecs update-service --cluster "$ECS_CLUSTER" --service "$ECS_SERVICE" --task-definition "$new" >/dev/null
aws ecs wait services-stable --cluster "$ECS_CLUSTER" --services "$ECS_SERVICE"
# Execute an approved file, not eval of a workflow-provided shell string.
"$EDGE_VERIFY_COMMAND"
trap - ERR INT TERM
printf '%s\n' 'ECS rolling release stable and externally verified'
