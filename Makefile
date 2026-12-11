# Zentask — every command a developer or CI needs. PHP tooling runs in containers.
DC     = docker compose
DC_DEV = docker compose -f compose.yaml -f compose.dev.yaml
PHP    = $(DC_DEV) exec -T php

.DEFAULT_GOAL := help
.PHONY: help up dev down sh be-test openapi

help: ## List targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

up: ## Start the prod-like stack (what reviewers run) and wait until healthy
	$(DC) up -d --build --wait

dev: ## Start the dev stack (bind-mounted backend, APP_ENV=dev)
	$(DC_DEV) up -d --build --wait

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
