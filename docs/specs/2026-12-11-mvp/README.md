# Zentask MVP — design

- Date: 2026-12-11
- Scope: the whole entry task, split into five vertical features (backend + frontend +
  tests each), built in order. After each feature the app is in a working state.
- Inputs: `README.md` (assignment brief), `prototype/index.html` (target UI)
- Decisions: [`docs/adr/`](../../adr/) — these documents never restate _why_ or _how_
  something was chosen; they link the ADR and specify **what** gets built.
- Later iterations changed parts of this one (they are not rewritten here):
  [offline fail fast](../2026-12-11-offline-fail-fast.md),
  [form validation](../2026-12-11-form-validation.md),
  [review rounds](../2026-12-11-review-rounds.md),
  [idempotent create](../2026-12-12-idempotent-create.md),
  [delete with Undo](../2026-12-12-soft-delete-undo.md) — which supersedes the
  non-goal "Delete confirmation or undo" and spec 04's hard delete.

## Intent

Zentask is a hiring entry task: a full-stack todo app matching the prototype. The
reviewers evaluate the result **and the reasoning**, and the author will **extend the
app live** in a follow-up interview. Code is produced largely by AI agents as an
application of the ADRs, guarded by deterministic quality gates.

So the solution must be: correct under the brief's hard rules, small and idiomatic,
easy to extend under time pressure, and fully explainable by its author.

## Goals, non-goals, anti-goals

**Goals**

- Every box in the brief's "Before you submit" checklist ticks on a clean machine.
- All features below behave as specified, visually matching the prototype.
- Every significant choice is traceable to an ADR.

**Non-goals**

- Pagination, search, filtering, custom ordering.
- Password reset, email, profile editing, account deletion.
- Multi-tab real-time sync (beyond refetch on window focus).
- Production deployment, local HTTPS, languages other than English.
- Delete confirmation or undo (the prototype deletes immediately).

**Anti-goals** — a failure even if everything else works:

- User A can read, infer or modify anything of user B's.
- A todo key is ever duplicated or reused, including under concurrent requests.
- Any token or secret in `localStorage` / `sessionStorage`.
- Code the author cannot explain (unexplained magic, needless abstraction).
- Anything needed beyond `docker compose up` + `npm install && npm start`.

## Constraints (from the brief)

- Backend from scratch, cookie-based auth (register/login/logout), CSRF is a bonus.
- Todo CRUD + complete/incomplete; strict per-user ownership.
- Keys like `ZEN00001`: prefix and digit count in backend config; per user, sequential,
  unique, never reused; generated in application code (no auto-increment, sequences,
  triggers, stored procedures).
- OpenAPI schema delivered; README says where.
- `docker compose up` starts backend + database; `npm start` serves the frontend on
  `http://localhost:5173` against it.
- `npm test`, `npm run lint`, `npm run format:check`, `npm run typecheck` pass, using the
  repo's eslint/prettier/tsconfig.
- Frontend: stateful fetching, errors surfaced to the user, a component system, at
  least one utility tested with Jest.

## Features

| #   | Feature                                                | Delivers                                                                             |
| --- | ------------------------------------------------------ | ------------------------------------------------------------------------------------ |
| 01  | [Foundation](01-foundation.md)                         | Running stack, error format, CSRF, frontend shell & design system, quality gates, CI |
| 02  | [Accounts & sessions](02-accounts-and-sessions.md)     | Register, log in, log out, session expiry                                            |
| 03  | [Todo creation & keys](03-todo-creation-and-keys.md)   | Todo aggregate, per-user keys, create endpoint + form                                |
| 04  | [Todo list](04-todo-list.md)                           | List, quick actions, completion toggle, delete, data isolation                       |
| 05  | [Todo detail & editing](05-todo-detail-and-editing.md) | Detail, edit, delete from detail                                                     |

Each feature specifies the part of the domain model and API contract it introduces.
The full picture at any time is the code + the generated `openapi.json`.

"AC" = acceptance criteria. Each AC is covered by at least one automated test (unit,
API, component or E2E — the builder chooses the level). Copy comes from the prototype
verbatim, routed through i18next keys.

## Repository layout

```
/                      npm workspaces root: package.json (workspaces: ["frontend"]) with
                       proxy scripts start, test, lint, format:check, typecheck, eslint,
                       prettify, generate:api, test:e2e → the brief's commands work from the root
  compose.yaml, compose.dev.yaml, Makefile, .github/workflows/
  openapi.json         generated API contract, shared by backend and frontend
  backend/             Symfony app
  frontend/            React app: src/, public/, index.html, e2e/, and its own configs
                       (vite, tsconfig, jest, babel, eslint, prettier — the scaffold's files,
                       moved unchanged except where an ADR says otherwise)
  docs/                ADRs, specs, plans
```

ESLint and Prettier cover only `frontend/`; the backend has PHP-CS-Fixer and PHPStan.
Node ≥ 22.18 (required by orval and TanStack Router tooling), pinned in `.nvmrc`.

## Shared conventions

- API base `/api`, JSON; errors are Problem Details ([ADR 0013](../../adr/0013-api-errors-problem-details.md));
  unsafe methods require `X-CSRF-Token` ([ADR 0004](../../adr/0004-csrf-protection.md)).
- 🔒 marks endpoints that require a session (`401` otherwise).
- Todos are addressed by key in the API and in frontend URLs
  ([ADR 0015](../../adr/0015-uuidv7-identifiers.md)); internal UUIDv7 IDs never appear
  in the API.
- `operationId`s listed in the features are fixed (orval derives names from them).
- Timestamps are UTC, ISO 8601.

## Calls made while writing this (for review)

- Usernames are lowercased on register and login (one column, case-insensitive in
  effect); the UI greets by first name, so casing of the username does not matter.
- First and last name are required at registration (1–50 chars each).
- Base `compose.yaml` runs `APP_ENV=prod` with no bind mount (reviewer experience);
  live editing and tests use `compose.dev.yaml`. No `compose.override.yaml` (Compose
  would load it automatically and hide the image's `vendor/`).
- The concurrency test runs parallel **processes** (console command), not HTTP requests:
  one user's HTTP requests are serialised by the session lock and would not exercise the
  row lock.
- Network failures become an `ApiError` with `status: 0` and are retried once, like 5xx.
- Problem `type` values are relative URIs `/problems/<slug>`.
- `AGENTS.md` is updated: layout, link to `docs/`, quality gates.
- Jest ignores `e2e/`.

## Left to the builder

Library minor versions, Tailwind classes, file-internal organisation, test helpers and
the test level per AC, exact copy of messages not in the prototype — as long as ADRs are
respected and the gates pass. A choice that would contradict an ADR is raised, not
made.
