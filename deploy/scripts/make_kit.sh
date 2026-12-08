#!/usr/bin/env bash
set -euo pipefail
# Build the staging release kit and print its SHA-256 on stdout.
#
# The kit is the reviewed deploy/ tree, nothing else. deploy/scripts/ssm_deploy.py ships it to the
# EC2 host, which verifies this checksum before unpacking, so the code that performs the deployment
# is provably the code that was reviewed. Only the checksum reaches stdout; progress goes to stderr
# so `sha=$(bash make_kit.sh out.tar.gz)` captures exactly one value.
#
# The protected host state directory (/var/lib/onboarding/staging: 0600 env file, nginx route,
# release journal, current/previous identity) is deliberately NOT part of the kit and is never
# overwritten by shipping one.
output=${1:?output tarball path required}
root=$(cd "$(dirname "$0")/../.." && pwd)

[[ -d $root/deploy/scripts && -f $root/deploy/scripts/release.py ]] ||
  { echo 'deploy/scripts/release.py missing; refusing to build an incomplete kit' >&2; exit 1; }
for required in deploy/compose/slot.yml deploy/compose/edge.yml deploy/nginx/nginx.conf; do
  [[ -f $root/$required ]] || { echo "kit would be incomplete: $required" >&2; exit 1; }
done

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
install -d -m 0755 "$tmp/deploy"
cp -a "$root/deploy/." "$tmp/deploy/"

# Defence in depth: the kit must not carry secrets or host state even if someone later adds them
# under deploy/. A placeholder example is fine to ship; anything that looks like real config is not.
find "$tmp/deploy" \( -name 'app.env' -o -name '*.pem' -o -name 'id_*' -o -name 'current.json' \
  -o -name 'previous.json' -o -name 'pending.json' -o -name 'release.lock' \) -print -delete >&2

# Deterministic-ish archive: fixed owner and sorted members keep the tarball stable for a given tree.
tar --owner=0 --group=0 --numeric-owner --sort=name -czf "$output" -C "$tmp" deploy

echo "kit: $(wc -c <"$output") bytes" >&2
sha256sum "$output" | cut -d' ' -f1
