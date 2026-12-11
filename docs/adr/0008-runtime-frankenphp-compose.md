# 0008 — Runtime: FrankenPHP + PostgreSQL in Docker Compose

- Status: Accepted
- Date: 2026-12-11

## Context

"`docker compose up` must start your backend (and database). If we can't run it in 5
minutes, we can't review it." Reviewers use a clean machine; the author has no local
PHP — everything PHP runs in containers.

## Considered options

1. **FrankenPHP** (Caddy + PHP in one process; base of the official `symfony-docker` template)
2. nginx + PHP-FPM (two containers)

## Decision

**FrankenPHP**, compose file at the repo root with two services:

- `database` — `postgres:18-alpine` (latest stable major, ≥ 18), named volume, `pg_isready` healthcheck.
- `php` — built from `backend/Dockerfile` (FrankenPHP image, PHP 8.4, Composer install
  at build time), `depends_on: database: condition: service_healthy`, serves plain
  HTTP on container port 8080 (`SERVER_NAME=:8080`, no automatic HTTPS locally), published
  as **`localhost:8000`**.
- The entrypoint waits for the database, runs `doctrine:migrations:migrate
--no-interaction`, then starts the server. No manual steps after `docker compose up`.
- The base `compose.yaml` is what reviewers run: `APP_ENV=prod`, no bind mount,
  `vendor/` baked into the image.
- The prod image runs as a non-root user `app` with no capabilities (FrankenPHP's
  documented setup for an unprivileged port — `CAP_NET_BIND_SERVICE` would be ignored
  under `no-new-privileges` and by some rootless Dockers), write access only to `var/`
  and Caddy's data/config;
  the code is root-owned and read-only for the server. Production PHP settings
  (`docker/php/app.prod.ini`): OPcache without timestamp checks and with preloading.
  `composer dump-env prod` compiles `.env`.
- Live editing uses a separate `compose.dev.yaml` (`make dev`: bind-mounts `backend/`,
  `APP_ENV=dev`; the entrypoint runs `composer install` when `vendor/` is missing).
  Deliberately **not** `compose.override.yaml`: Compose loads that automatically, and the
  mount would hide the image's `vendor/` on a clean machine.
- All config via env with safe local defaults in `backend/.env` (committed);
  `APP_SECRET` and DB password are dev-only values, documented as such.

## Rejected

- **nginx + FPM** — the classic setup, but two containers and more config for no
  benefit here.

## Consequences

- Frontend runs on the host (`npm start`, as the assignment requires) and proxies
  `/api` to `localhost:8000` (ADR 0004).
- Backend tooling (PHPUnit, PHPStan, CS-Fixer, console) runs via
  `docker compose exec php …`, wrapped in `make` targets (ADR 0014).
