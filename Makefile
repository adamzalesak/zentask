# Zentask — every command a developer or CI needs. PHP tooling runs in containers.
DC     = docker compose
DC_DEV = docker compose -f compose.yaml -f compose.dev.yaml
PHP    = $(DC_DEV) exec -T php

.DEFAULT_GOAL := help
.PHONY: help up dev down sh be-test openapi be-cs be-cs-fix be-stan be-schema be-check openapi-check client-check fe-check e2e check screenshots

help: ## List targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

up: ## Start the prod-like stack (what reviewers run) and wait until healthy
	$(DC) up -d --build --wait

dev: ## Start the dev stack (bind-mounted backend, APP_ENV=dev) and migrate its database
	$(DC_DEV) up -d --build --wait
	$(PHP) bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration -q

down: ## Stop the stack
	$(DC_DEV) down --remove-orphans

sh: dev ## Shell in the php container
	$(DC_DEV) exec php sh

be-test: dev ## Backend tests (PHPUnit against the *_test PostgreSQL database)
	$(PHP) bin/console doctrine:database:create --if-not-exists --env=test -q
	$(PHP) bin/console doctrine:migrations:migrate --no-interaction --allow-no-migration --env=test -q
	$(PHP) bin/phpunit

openapi: dev ## Dump openapi.json from the code and regenerate the frontend client (ADR 0006)
	$(PHP) bin/console nelmio:apidoc:dump --format=json > openapi.json
	npm run generate:api

be-cs: dev ## PHP-CS-Fixer (@Symfony), check only
	$(PHP) vendor/bin/php-cs-fixer fix --dry-run --diff

be-cs-fix: dev ## PHP-CS-Fixer, apply fixes
	$(PHP) vendor/bin/php-cs-fixer fix

be-stan: dev ## PHPStan, level max
	$(PHP) bin/console cache:warmup --env=dev -q
	$(PHP) vendor/bin/phpstan analyse --no-progress --memory-limit=1G

be-check: dev be-cs be-stan be-schema be-test openapi-check ## Every backend gate

be-schema: dev ## Fail if the entity mapping and the migrated schema differ (migration drift)
	$(PHP) bin/console doctrine:schema:validate

openapi-check: dev ## Fail if openapi.json is not what the code produces (drift check)
	@tmp=$$(mktemp); $(PHP) bin/console nelmio:apidoc:dump --format=json > $$tmp; \
	diff -u openapi.json $$tmp && echo "openapi.json is up to date"; status=$$?; rm -f $$tmp; exit $$status

client-check: ## Fail if frontend/src/api/generated is not what orval produces (drift check)
	@tmp=$$(mktemp -d); cp -R frontend/src/api/generated "$$tmp/"; npm run generate:api >/dev/null; \
	diff -r "$$tmp/generated" frontend/src/api/generated && echo "API client is up to date"; status=$$?; rm -rf $$tmp; exit $$status

fe-check: ## Every frontend gate (lint, format, types, Jest, client drift)
	npm run lint
	npm run format:check
	npm run typecheck
	npm test
	$(MAKE) client-check

e2e: up ## End-to-end tests (Playwright) against the prod stack + Vite
	@curl -si http://localhost:8000/api/auth/csrf | grep -iqE 'set-cookie: ZENTASK_SESSID=.*httponly.*samesite=lax' \
		&& echo "Session cookie flags OK" || (echo "Session cookie ZENTASK_SESSID missing HttpOnly/SameSite=Lax" && exit 1)
	npm run test:e2e

screenshots: up ## Save app screenshots to docs/screenshots/ (prod stack + Vite)
	mkdir -p docs/screenshots
	SCREENSHOTS=1 npm run test:e2e

check: ## Every gate: backend, frontend, e2e
	$(MAKE) be-check
	$(MAKE) fe-check
	$(MAKE) e2e
