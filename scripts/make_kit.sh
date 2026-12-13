#!/usr/bin/env bash
set -euo pipefail
# Build the staging release kit and print its SHA-256 on stdout.
#
# The kit is the host tool plus the deployment definitions that tool carries inside itself, and
# nothing else. ssm-deploy ships it to the EC2 host, which verifies this checksum before unpacking,
# so the code that performs the deployment is provably the code that was reviewed. Only the checksum
# reaches stdout; progress goes to stderr so `sha=$(bash make_kit.sh out.tar.gz linux/arm64)`
# captures exactly one value.
#
# Kit layout, which is the contract the remote script in DeployCommands.RemoteScript checks:
#   definitions/compose/{slot,edge}.yml   one Compose project per slot, plus the nginx edge
#   definitions/nginx/nginx.conf          mounted by the edge Compose file as ../nginx/nginx.conf
#   definitions/ecs/task.template.json    the ECS task definition template
#   host/operations                       self-contained tool for the target platform
#   host/bootstrap.sh                     idempotent host preparation, run once by an operator
#
# The definitions are written by `operations emit-deploy-tree`, executed from the binary that was
# just published for this platform. They are therefore byte-identical to what that binary will read
# back on the host, and the checksum covers the reviewed source rather than a copy of it.
#
# The protected host state directory (/var/lib/onboarding/staging: 0600 env file, nginx route,
# release journal, current/previous identity) is deliberately NOT part of the kit and is never
# overwritten by shipping one.
#
# host/operations is published self-contained, so the host needs no .NET runtime of its own and
# bootstrap.sh still installs nothing. That publish does need a reachable package feed for the
# runtime pack, which is why it happens here on the runner and never on the host.
output=${1:?output tarball path required}
platform=${2:?target platform required: linux/amd64 or linux/arm64}
root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)

case $platform in
  linux/amd64) rid=linux-x64 ;;
  linux/arm64) rid=linux-arm64 ;;
  *) echo "platform must be linux/amd64 or linux/arm64, not: $platform" >&2; exit 2 ;;
esac

project=$root/Tools/Operations/Operations.csproj
[[ -f $project && -f $root/scripts/bootstrap.sh ]] ||
  { echo 'Tools/Operations or scripts/bootstrap.sh missing; refusing to build an incomplete kit' >&2; exit 1; }

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
install -d -m 0755 "$tmp/host"

echo "publishing the host tool for $rid" >&2
# IncludeNativeLibrariesForSelfExtract is what makes the single file genuinely standalone: without
# it the runtime's native sidecars are emitted beside the binary, and the scrub below would remove
# them, shipping a tool that cannot start on a host with no .NET installed.
dotnet publish "$project" \
  --configuration Release \
  --runtime "$rid" \
  --self-contained true \
  -p:PublishSingleFile=true \
  -p:IncludeNativeLibrariesForSelfExtract=true \
  -p:EnableCompressionInSingleFile=true \
  -p:DebugType=none \
  --output "$tmp/host" \
  --nologo >&2

[[ -f $tmp/host/operations ]] ||
  { echo "the host publish did not produce an operations binary for $rid" >&2; exit 1; }
chmod 0755 "$tmp/host/operations"
# Nothing but the binary ships from the publish output: a stray pdb or native sidecar would make the
# checksum depend on build metadata rather than on the reviewed source.
find "$tmp/host" -mindepth 1 -type f ! -name operations -exec rm -f {} + >&2

# The definitions come from the binary that will execute them, so this also proves it runs.
echo "emitting the deployment definitions from the published tool" >&2
"$tmp/host/operations" emit-deploy-tree --output "$tmp/definitions" >&2
for required in compose/slot.yml compose/edge.yml nginx/nginx.conf ecs/task.template.json; do
  [[ -f $tmp/definitions/$required ]] || { echo "kit would be incomplete: definitions/$required" >&2; exit 1; }
done

# bootstrap.sh travels with the tool it invokes, so a host needs nothing but the kit to prepare
# itself. Copied after the publish scrub, which is scoped to the publish output.
install -m 0755 "$root/scripts/bootstrap.sh" "$tmp/host/bootstrap.sh"

# Defence in depth: the kit must not carry secrets or host state even if a definition is later added
# that should not ship. Nothing here matches the emitted set today; this is the belt, not the braces.
find "$tmp/definitions" \( -name 'app.env' -o -name '*.pem' -o -name 'id_*' -o -name 'current.json' \
  -o -name 'previous.json' -o -name 'pending.json' -o -name 'release.lock' \) -exec rm -f {} + >&2

# Stable archive: fixed owner and numeric ids keep the tarball reproducible across machines; member
# order follows the filesystem, which is fine because the checksum is computed over this exact file.
tar --owner=0 --group=0 --numeric-owner -czf "$output" -C "$tmp" definitions host

echo "kit: $(wc -c <"$output") bytes" >&2
if command -v sha256sum >/dev/null 2>&1; then
  sha256sum "$output" | cut -d' ' -f1
else
  shasum -a 256 "$output" | cut -d' ' -f1
fi
