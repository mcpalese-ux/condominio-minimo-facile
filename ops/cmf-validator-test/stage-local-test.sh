#!/usr/bin/env bash
# Prepare an offline installation directory only. Never installs, starts or deploys.
set -euo pipefail
umask 077
[[ $# == 1 ]] || { echo "Usage: bash stage-local-test.sh /absolute/new-directory" >&2; exit 2; }
root="$(cd -- "$(dirname -- "$0")/../.." && pwd -P)"
out="$1"
[[ "$out" == /* && ! -e "$out" && ! -L "$out" ]] || { echo "New absolute output directory required" >&2; exit 2; }
parent="$(cd -- "$(dirname -- "$out")" && pwd -P)"
out="$parent/$(basename -- "$out")"
[[ "$out" != "$root" && "$out" != "$root/"* && "$out" != "/" ]] || { echo "Output must be outside source checkout" >&2; exit 2; }
mkdir -m 700 -- "$out"
mkdir -p "$out/native/validator" "$out/templates"
for f in play-validator.mjs protocol.mjs acknowledged-lookup.mjs host-config.mjs google-identity.mjs local-identity-fixture.mjs local-http.mjs local-service.mjs; do
  install -m 0644 "$root/native/validator/$f" "$out/native/validator/$f"
done
for f in cmf-validator-test.service nginx-local-test.conf README.md; do
  install -m 0644 "$root/ops/cmf-validator-test/$f" "$out/templates/$f"
done
(cd "$out" && find native templates -type f -print0 | sort -z | xargs -0 sha256sum > SHA256SUMS)
echo "Offline test bundle staged; no credentials, installation, service or network activity."
