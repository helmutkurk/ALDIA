#!/usr/bin/env bash
# Deploy the latest origin/develop to the Aldia public test server on this laptop.
# Usage: aldia-public-deploy [--no-pull]
set -euo pipefail
REPO="$HOME/Projects/aldia/repo"
PUBLIC_HOST="${PUBLIC_HOST:-aldia.example.ts.net}"
URL="https://$PUBLIC_HOST"
cd "$REPO"
if [[ "${1:-}" != --no-pull ]]; then
  [[ "$(git branch --show-current)" == develop ]] || { echo "repo is not on develop" >&2; exit 1; }
  git pull --ff-only origin develop
fi
uv sync --frozen --project backend/verifier
uv sync --frozen --project backend/api
(cd portal && { [[ -d node_modules && node_modules/.package-lock.json -nt package-lock.json ]] || npm ci; } && npm run build)
systemctl --user restart aldia-public.target
for i in $(seq 1 60); do
  if curl -fs --max-time 2 http://127.0.0.1:8000/api/health >/dev/null && curl -fs --max-time 2 http://127.0.0.1:4173/ >/dev/null; then
    echo "deployed $(git rev-parse --short HEAD); health: $(curl -fsS http://127.0.0.1:8000/api/health)"
    echo "public: $URL"
    exit 0
  fi
  sleep 2
done
echo "health check failed; see: journalctl --user -u 'aldia-public-*' -n 50" >&2
exit 1
