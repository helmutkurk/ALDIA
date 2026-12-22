# Aldia

Citizens report street problems with a photo. A verifier checks each photo. A portal shows all reports on a map
so a government can act on them. Working name until the MVP.

Goal of the MVP: prove to a government that verified photo reports work. Rewards for citizens (taxes, discounts on
public bills) and other open topics are decided together with the first government that accepts the MVP.

Product reference: the **portal** follows FixMyStreet, the **app** follows SeeClickFix; Aldia is both, in Spanish, for
Guatemala, plus photo verification. We take flows and ideas, not code (licenses):
[reference](documentation/research/reference-fixmystreet-seeclickfix.md).

| Folder | Content | Stack | Owner |
|---|---|---|---|
| `app/` | Citizen app | Flutter / Dart | Fernando, Helmut |
| `portal/` | Government portal, map of all reports | JavaScript, Vite, Leaflet | Isa |
| [`website/`](website/README.md) | Public website and pitch | React 19, JavaScript, Vite | Helmut |
| `backend/api/` | Reports API | Python 3.12, FastAPI, PostgreSQL | Lorenz |
| `backend/verifier/` | Photo verifier (stub until a model exists) | Python 3.12, FastAPI, Pillow | Lorenz |
| `documentation/` | API contract, decisions, research, setup | Markdown | Helmut |

## Quick start

```bash
mise install                     # pinned Node, Python, uv, Flutter (.mise.toml)
cp .env.example .env             # then set POSTGRES_PASSWORD (local only, never committed)
make up                          # db + verifier + api + portal in Docker
# portal http://localhost:8080 · API docs http://localhost:8000/docs
make check                       # lint and tests for all five areas
```

For the public website and pitch, follow the [website quick start](website/README.md#run-locally).

### Without Docker

With the pinned toolchains installed (`mise install`), plus Bash, curl and the Linux utilities `setsid`, `flock`
and `timeout`:

```bash
make dev-all                     # verifier :8001 + migrated SQLite API :8000 + seeded portal :5173
make dev-status                  # from another terminal; nonzero if stopped or unhealthy
make dev-stop                    # or Ctrl-C in the startup terminal
make dev-all SMOKE=1              # start and run the real curl smoke test, then stay running
make dev-all MODEL=1              # verifier in model mode (backend/verifier/README.md, local model mode)
```

Open http://localhost:5173. Dependencies are prepared automatically; data, photos and logs stay in git-ignored
`.local/`. No environment file is loaded. Random staff/supervisor tokens exist only in memory and child environments;
the smoke test inherits them without printing or saving them. Repeated starts reuse the running stack; restarts keep
the SQLite data and seed without duplicates. See [local setup](documentation/dev-setup.md#without-docker) for details.

Testing guide (automated checks, manual QA, demo checklist): [documentation/testing.md](documentation/testing.md).
Android Studio, Xcode and running the app: [documentation/dev-setup.md](documentation/dev-setup.md).
API contract (the single source of truth for all three codebases): [documentation/api-contract.md](documentation/api-contract.md).

Branches: `main` (stable) and `develop` (work). Open feature branches from `develop` and merge back by pull request.
Never commit secrets, environment files or personal photos. Install the git hooks once per clone:
`bash scripts/install-githooks.sh`.

## License

Proprietary, all rights reserved ([LICENSE](LICENSE)). The code and documents are visible for collaboration only:
nobody may copy, run, modify, redistribute or use them, and especially not commercially, without the written permission
of all the authors.
