#!/usr/bin/env bash
set -euo pipefail
# The single entry point for the .NET operational toolchain.
#
# Every workflow step and every shell script in deploy/scripts/ calls this instead of a language
# runtime, so there is exactly one place that decides how the tool is built and invoked. On a GitHub
# runner it builds framework-dependent and runs the assembly; on the staging EC2 host the kit ships a
# self-contained binary and this script is not involved at all (see deploy/scripts/make_kit.sh).
#
# The build is incremental: a second call in the same job costs a no-op MSBuild evaluation, not a
# rebuild. Set OPERATIONS_SKIP_BUILD=1 to run an already-built tool.

root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
configuration=${OPERATIONS_CONFIGURATION:-Release}
project="$root/Tools/Operations/Operations.csproj"
# --output overrides the TFM-segmented default, so the path never depends on the target framework.
out=${OPERATIONS_OUTPUT:-$root/Tools/Operations/bin/tool/$configuration}

if [[ ${OPERATIONS_SKIP_BUILD:-0} != 1 ]]; then
  dotnet build "$project" --configuration "$configuration" --output "$out" --nologo --verbosity quiet
fi

if [[ ! -f "$out/operations.dll" ]]; then
  printf 'operations.dll is missing from %s\n' "$out" >&2
  exit 1
fi

exec dotnet "$out/operations.dll" "$@"
