#!/usr/bin/env bash
set -euo pipefail
# Build the staging release kit and print its SHA-256 on stdout.
#
# The kit is the reviewed deploy/ tree plus the host tool that executes it, nothing else.
# deploy/scripts/ssm_deploy ships it to the EC2 host, which verifies this checksum before unpacking,
# so the code that performs the deployment is provably the code that was reviewed. Only the checksum
# reaches stdout; progress goes to stderr so `sha=$(bash make_kit.sh out.tar.gz linux/arm64)`
# captures exactly one value.
#
# The protected host state directory (/var/lib/onboarding/staging: 0600 env file, nginx route,
# release journal, current/previous identity) is deliberately NOT part of the kit and is never
# overwritten by shipping one.
#
# host/operations is published self-contained for the target platform, so the host needs no .NET
# runtime of its own and deploy/scripts/bootstrap.sh still installs nothing. That publish does need
# a reachable package feed for the runtime pack, which is why it happens here on the runner and never
# on the host.
output=${1:?output tarball path required}
platform=${2:?target platform required: linux/amd64 or linux/arm64}
root=$(cd "$(dirname "$0")/../.." && pwd)

case $platform in
  linux/amd64) rid=linux-x64 ;;
  linux/arm64) rid=linux-arm64 ;;
  *) echo "platform must be linux/amd64 or linux/arm64, not: $platform" >&2; exit 2 ;;
esac

[[ -d $root/deploy/scripts && -f $root/Tools/Operations/Operations.csproj ]] ||
  { echo 'deploy/scripts or Tools/Operations missing; refusing to build an incomplete kit' >&2; exit 1; }
for required in deploy/compose/slot.yml deploy/compose/edge.yml deploy/nginx/nginx.conf; do
  [[ -f $root/$required ]] || { echo "kit would be incomplete: $required" >&2; exit 1; }
done

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
install -d -m 0755 "$tmp/deploy" "$tmp/host"
cp -a "$root/deploy/." "$tmp/deploy/"

echo "publishing the host tool for $rid" >&2
dotnet publish "$root/Tools/Operations/Operations.csproj" \
  --configuration Release \
  --runtime "$rid" \
  --self-contained true \
  -p:PublishSingleFile=true \
  -p:EnableCompressionInSingleFile=true \
  -p:DebugType=none \
  --output "$tmp/host" \
  --nologo >&2

[[ -f $tmp/host/operations ]] ||
  { echo "the host publish did not produce an operations binary for $rid" >&2; exit 1; }
chmod 0755 "$tmp/host/operations"
# Nothing but the binary ships: a stray pdb or native sidecar would make the checksum depend on
# build metadata rather than on the reviewed source.
find "$tmp/host" -mindepth 1 -type f ! -name operations -print -delete >&2

# Defence in depth: the kit must not carry secrets or host state even if someone later adds them
# under deploy/. A placeholder example is fine to ship; anything that looks like real config is not.
find "$tmp/deploy" \( -name 'app.env' -o -name '*.pem' -o -name 'id_*' -o -name 'current.json' \
  -o -name 'previous.json' -o -name 'pending.json' -o -name 'release.lock' \) -print -delete >&2

# Deterministic-ish archive: fixed owner and sorted members keep the tarball stable for a given tree.
tar --owner=0 --group=0 --numeric-owner --sort=name -czf "$output" -C "$tmp" deploy host

echo "kit: $(wc -c <"$output") bytes" >&2
sha256sum "$output" | cut -d' ' -f1
