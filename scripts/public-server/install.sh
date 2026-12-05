#!/usr/bin/env bash
set -euo pipefail
umask 077

host=${1:?Usage: install.sh PUBLIC_HOST}
if [[ ! "$host" =~ ^[a-zA-Z0-9]([a-zA-Z0-9.-]*[a-zA-Z0-9])?$ ]]; then
  echo "Invalid public hostname" >&2
  exit 1
fi
here=$(cd -- "$(dirname -- "$0")" && pwd)
units="$HOME/.config/systemd/user"
mkdir -p "$units" "$HOME/.local/bin" "$HOME/.config/aldia-public" \
  "$HOME/aldia-public/data/photos" "$HOME/aldia-public/download" "$HOME/aldia-public/backups"
for unit in "$here"/aldia-public.{target,service,timer} "$here"/aldia-public-*.{service,timer}; do
  [[ -f "$unit" ]] || continue
  sed "s/aldia\.example\.ts\.net/$host/g" "$unit" > "$units/${unit##*/}"
done
sed "s/aldia\.example\.ts\.net/$host/g" "$here/deploy.sh" > "$HOME/.local/bin/aldia-public-deploy"
chmod 700 "$HOME/.local/bin/aldia-public-deploy"
python3 - "$HOME/.config/aldia-public/api-secrets.conf" <<'PY'
import os
import secrets
import sys

try:
    fd = os.open(sys.argv[1], os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
except FileExistsError:
    pass
else:
    with os.fdopen(fd, 'w') as f:
        f.write('PHONE_HASH_KEY=' + secrets.token_urlsafe(48) + '\n')
PY
systemctl --user daemon-reload
systemctl --user enable --now aldia-public.target aldia-public-verifier.service \
  aldia-public-api.service aldia-public-portal.service aldia-public-download.service aldia-public-backup.timer
cat <<'COMMANDS'
Enable HTTPS certificates and the Funnel node attribute in the Tailscale admin console, then run:
tailscale funnel --bg --https=443 --set-path=/ http://127.0.0.1:4173
tailscale funnel --bg --https=443 --set-path=/api http://127.0.0.1:8000/api
tailscale funnel --bg --https=443 --set-path=/download http://127.0.0.1:8090
tailscale funnel status
COMMANDS
