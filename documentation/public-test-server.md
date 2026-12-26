# Temporary public test server

This laptop setup exposes a test instance to the internet, not a production service.
It uses the units in `scripts/public-server/` and keeps data outside the repository.

```text
Internet -> Tailscale Funnel (HTTPS, PUBLIC_HOST)
  /         -> 127.0.0.1:4173  Vite preview (built portal)
  /api      -> 127.0.0.1:8000/api  API -> SQLite + photos
                                      -> 127.0.0.1:8001 verifier (heuristic)
  /download -> 127.0.0.1:8090  APK directory
```

## One-time setup

1. Keep the laptop plugged in, with its encrypted disk unlocked and home internet connected. Reboots need the disk passphrase locally. Install Tailscale, Python, Node/npm, `uv` and the project's dependencies; place the checkout on `develop` at `~/Projects/aldia/repo` as required by the units. Build the portal and sync the Python environments before starting the services. For example, from that checkout:

   ```sh
   uv sync --frozen --project backend/verifier
   uv sync --frozen --project backend/api
   (cd portal && npm ci && npm run build)
   ```

2. In the Tailscale admin console enable HTTPS certificates and the Funnel node attribute for this tailnet. Choose the node's full hostname, without `https://` or a path:

   ```sh
   cd ~/Projects/aldia/repo
   scripts/public-server/install.sh <host>.<tailnet>.ts.net
   ```

   The installer creates private data/config directories, creates the mode-600 `PHONE_HASH_KEY` file only if absent, installs the units and deploy command, and enables the services and backup timer. Keep that file private and backed up securely; changing the key affects phone hashes. Re-running the installer preserves it. After changing the hostname on an existing installation, run `systemctl --user restart aldia-public.target` to apply the updated units. Installed units use `~/.config/aldia-public/api-secrets.conf` through systemd `EnvironmentFile`.
3. Run the three Funnel commands printed by the installer and check `tailscale funnel status`. Funnel supports ports 443, 8443 and 10000; this setup uses 443. Check `https://<host>.<tailnet>.ts.net/api/health` and the portal. Enable user lingering if the services must run without a logged-in session: `loginctl enable-linger "$USER"`.

## Daily operations

```sh
systemctl --user status aldia-public.target aldia-public-api.service aldia-public-backup.timer
journalctl --user -u 'aldia-public-*' -n 100 --no-pager
aldia-public-deploy                 # fast-forward develop, sync, build, restart, health-check
systemctl --user restart aldia-public.target
tailscale funnel status
```

`aldia-public-deploy --no-pull` skips the pull. The deploy command uses the installed hostname; set `PUBLIC_HOST` to override the displayed URL. The target starts the verifier, API, portal and download server. The API runs one Uvicorn process in production mode, trusts forwarded headers only from 127.0.0.1 and uses SQLite. The verifier is private.

### Backups and restore

The timer runs at 03:00 and 15:00, using SQLite's backup API and a photos tarball; it retains the 14 newest directories in `~/aldia-public/backups`. Check with `systemctl --user list-timers aldia-public-backup.timer`; run a manual backup with `systemctl --user start aldia-public-backup.service`. These backups are local to the same laptop, and database and photos are captured separately while the API can write, so they are not an atomic pair. Keep a protected off-host copy and stop writers before a backup when a consistent pair is needed.

For a live restore, stop the target and timer, preserve the current `~/aldia-public/data` directory elsewhere, and restore a trusted backup into a new data directory. With the API stopped, ensure no old SQLite WAL or shared-memory files are carried into the new directory. Copy the backup's `aldia.db` there, extract `photos.tar.gz` there, restrict access to the service user, then start the target and timer. Check `/api/health` and representative reports and photos. Test restores in an isolated environment first; see [operations](operations.md#restore-drill-isolated-environment).

### Staff accounts

Run the CLI with the API's production environment and secret file, using a transient user unit so the secret is not printed or passed as an argument:

```sh
cd ~/Projects/aldia/repo/backend/api
systemd-run --user --wait --pty --same-dir \
  -p "EnvironmentFile=$HOME/.config/aldia-public/api-secrets.conf" \
  -p "Environment=ENV=production" \
  -p "Environment=DATABASE_URL=sqlite:///$HOME/aldia-public/data/aldia.db" \
  -p "Environment=PHOTO_DIR=$HOME/aldia-public/data/photos" \
  -p "Environment=VERIFIER_URL=http://127.0.0.1:8001" \
  -p "Environment=CORS_ORIGINS=https://<host>.<tailnet>.ts.net" \
  -p "Environment=REQUIRE_CITIZEN_LOGIN=false" \
  -p "Environment=CITIZEN_SMS_PROVIDER=null" \
  uv run --frozen --no-env-file python -m app.cli create-admin --username <name>
```

Enter the password at the prompt, never as an argument.

### Publish an APK

Run the **Mobile debug builds** workflow with `workflow_dispatch`, setting `api_base_url` to `https://<host>.<tailnet>.ts.net/api` and `public_portal_url` to `https://<host>.<tailnet>.ts.net`. Download the completed artifact with `gh run download <run-id>`, then copy its debug APK to `~/aldia-public/download/aldia-debug.apk`. The public download path is `/download/aldia-debug.apk`.

## Security and limits

The API applies per-process rate limits, request and photo upload limits, `no-store` on sensitive responses and security headers; the API also caps photo storage (`MAX_PHOTO_STORAGE_BYTES`, default 1 GiB) and keeps a free-disk reserve (`MIN_FREE_DISK_BYTES`, default 256 MiB), answering 503 `storage_full` instead of filling the disk. Details and defaults are in the [API README](../backend/api/README.md) and [operations](operations.md). These controls do not replace ingress protection. Citizens report anonymously or use the app's local test account; there is no SMS provider. Verified photos are publicly retrievable by ID by default and are not redacted: use synthetic or consenting team photos without faces or number plates. The verifier's freshness window is 10 minutes. The place check admits Guatemala, Colombia and Mexico; for team tests elsewhere set `EXTRA_PLACE_BOUNDS` on the verifier unit (for example `DE:5.8,47.2,15.1,55.1` for Germany). A single laptop, home internet, one API process and SQLite limit availability and capacity; loss of power or a locked disk takes the service offline.

## Teardown

Run `tailscale funnel reset`, then `systemctl --user disable --now aldia-public-backup.timer aldia-public.target aldia-public-verifier.service aldia-public-api.service aldia-public-portal.service aldia-public-download.service`. Preserve or dispose of the data, backups and private key according to the test's requirements; disabling services does not delete them.
