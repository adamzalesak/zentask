# AGENTS.md

Guide for AI coding agents working in this repository.

## Project

Zentask, a full-stack todo app (hiring entry task): Symfony 7.4 API + PostgreSQL in
Docker Compose, React 19 SPA built against it, matching `prototype/index.html`.

**Read [`docs/README.md`](docs/README.md) first.** ADRs in `docs/adr/` are binding and
describe the current state; specs (`docs/specs/`) and plans (`docs/plans/`) are the record
of the iteration they were written for — the current state is the code, `openapi.json` and
the ADRs. Agents never edit ADRs: a change that would contradict one is raised with the
author, who updates the ADR.

## Structure

- `backend/` — Symfony app. Modules `Shared`, `Auth`, `User`, `Todo`; each has `Domain/`
  and `Features/<UseCase>/` (controller, input, command/query, handler) — ADR 0007.
- `frontend/` — React app (npm workspace). Routes in `src/routes/` (TanStack Router,
  file-based); colocated `-components/`, `-hooks/`, `-lib/` folders (ADR 0011);
  primitives in `src/components/ui/`.
- `frontend/src/styles/theme.css` — design tokens (colors, typography) and shadcn
  variables (ADR 0010).
- `openapi.json` — generated API contract; `frontend/src/api/generated/` — generated client.
- `prototype/index.html` — the target UI.
- `docs/` — ADRs, specs, plans.

## Commands

- `docker compose up` / `make up` — prod-like stack (API on :8000)
- `make dev` — dev stack (bind-mounted backend); `make sh` — shell in the php container
- `npm start` — Vite dev server (http://localhost:5173, proxies `/api`)
- `make openapi` — regenerate `openapi.json` and the frontend client after API changes
- `make be-check` — PHP-CS-Fixer, PHPStan max, PHPUnit, OpenAPI drift
- `make fe-check` — `npm run lint && npm run format:check && npm run typecheck && npm test` + client drift
- `make e2e` — Playwright against the prod stack
- `make check` — everything

PHP tooling runs only in containers (never assume local PHP/Composer).

## Definition of done

Tests for the change written and passing; the relevant `make` gates green
(`openapi-check`/`client-check` when the API changed — run `make openapi` and commit
both); no ADR contradicted; README updated when setup or reviewer-visible behaviour
changed.
