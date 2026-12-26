.DEFAULT_GOAL := help
COMPOSE ?= docker compose

.PHONY: help up down logs ps check api-check verifier-check portal-check website-check app-check portal-dev api-dev verifier-dev app-run

help: ## Show targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  %-16s %s\n", $$1, $$2}'

up: ## Build and start db, verifier, api and portal (Docker)
	$(COMPOSE) up --build -d

down: ## Stop the stack
	$(COMPOSE) down

logs: ## Follow the stack logs
	$(COMPOSE) logs -f --tail=100

ps: ## Show running services
	$(COMPOSE) ps

check: api-check verifier-check portal-check website-check app-check ## Lint and test everything

api-check: ## Lint and test backend/api
	$(MAKE) -C backend/api lint test

verifier-check: ## Lint and test backend/verifier
	$(MAKE) -C backend/verifier lint test

portal-check: ## Lint, format check, test and build the portal
	cd portal && npm run check

website-check: ## Lint, format check, test and build the website
	cd website && npm run check

app-check: ## Analyze and test the Flutter app
	cd app && mise exec -- flutter analyze && mise exec -- flutter test

api-dev: ## Run the API with reload (needs a database, see backend/api/README.md)
	$(MAKE) -C backend/api dev

verifier-dev: ## Run the verifier with reload
	$(MAKE) -C backend/verifier dev

portal-dev: ## Run the portal dev server (http://localhost:5173)
	cd portal && npm run dev

app-run: ## Run the app on the connected device or emulator
	cd app && mise exec -- flutter run --dart-define=API_BASE_URL=$${API_BASE_URL:-http://10.0.2.2:8000/api}

.PHONY: seed seed-reset

.PHONY: dev-all dev-stop dev-status

dev-all: ## Start the seeded local stack without Docker (foreground; Ctrl-C to stop)
	@ALDIA_VERIFIER_MODEL=$(if $(filter 1,$(MODEL)),1,0) bash scripts/dev-local.sh $(if $(filter 1,$(SMOKE)),--smoke,start)

dev-stop: ## Stop the stack owned by scripts/dev-local.sh
	@bash scripts/dev-local.sh stop

dev-status: ## Check the local supervisor and all three services
	@bash scripts/dev-local.sh status

# Demo data: synthetic reports in Bogotá, or CITY=guatemala (note prefix "[demo]"). Uses DATABASE_URL and PHOTO_DIR
# from the environment; defaults to the local SQLite database of backend/api/README.md. Never run in production.
SEED_ENV = DATABASE_URL=$${DATABASE_URL:-sqlite:///./aldia.db} PHOTO_DIR=$${PHOTO_DIR:-/tmp/aldia-api-photos}

seed: ## Create synthetic demo reports (idempotent, migrates first)
	cd backend/api && $(SEED_ENV) uv run alembic upgrade head && $(SEED_ENV) uv run python scripts/seed_demo.py --city $${CITY:-bogota}

seed-reset: ## Delete the "[demo]" reports and create them again
	cd backend/api && $(SEED_ENV) uv run alembic upgrade head && $(SEED_ENV) uv run python scripts/seed_demo.py --reset --city $${CITY:-bogota}

.PHONY: backup restore-check

backup: ## Back up database and photo volume of the Docker stack: make backup BACKUP_DIR=/srv/aldia-backups
	@test -n "$(BACKUP_DIR)" || { echo "set BACKUP_DIR (outside the repo)"; exit 2; }
	@bash scripts/backup.sh "$(BACKUP_DIR)"

restore-check: ## Timed restore drill in throwaway containers: make restore-check BACKUP=<dir>/<timestamp>
	@test -n "$(BACKUP)" || { echo "set BACKUP to one backup directory"; exit 2; }
	@bash scripts/restore-check.sh "$(BACKUP)"
