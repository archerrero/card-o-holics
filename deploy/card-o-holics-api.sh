#!/usr/bin/env bash
# Root-owned process starter. systemd injects the environment from
# /etc/card-o-holics/api.env. This file does not contain secrets.
set -euo pipefail

release=/opt/card-o-holics/current
if [[ ! -d "${release}/apps/api" ]]; then
  echo "No release is installed at ${release}."
  exit 1
fi

if [[ -f "${release}/node_modules/drizzle-kit/bin.cjs" ]]; then
  drizzle_kit="${release}/node_modules/drizzle-kit/bin.cjs"
elif [[ -f "${release}/apps/api/node_modules/drizzle-kit/bin.cjs" ]]; then
  drizzle_kit="${release}/apps/api/node_modules/drizzle-kit/bin.cjs"
else
  echo "drizzle-kit is missing from the release."
  exit 1
fi

cd "${release}/apps/api"
node "${drizzle_kit}" migrate
exec node dist/main.js
