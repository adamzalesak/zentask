# Zentask — architecture & specifications

This folder is the source of truth for **what** we build and **why**. Code is an
application of these decisions (largely written by AI agents); if code and docs
disagree, the docs win until an ADR says otherwise.

## Layout

- [`adr/`](adr/) — architecture decision records: **why** and **how**, one decision
  each (MADR format). Durable across iterations.
- [`specs/`](specs/) — design documents: **what** gets built in one iteration
  (features, acceptance criteria, contracts). An iteration is one file
  `YYYY-MM-DD-<topic>.md`, or a folder `YYYY-MM-DD-<topic>/` with one file per feature
  when it has several; never rewritten afterwards — the current state of the system is
  the code + `openapi.json` + ADRs.
  - [`2026-12-11-mvp/`](specs/2026-12-11-mvp/README.md) — the MVP (features 01–05)
  - [`2026-12-11-offline-fail-fast.md`](specs/2026-12-11-offline-fail-fast.md) —
    mutations fail instead of pausing offline
  - [`2026-12-11-form-validation.md`](specs/2026-12-11-form-validation.md) — Zod
    from the contract, TanStack Form
  - [`2026-12-11-review-rounds.md`](specs/2026-12-11-review-rounds.md) — record of
    the review rounds
  - [`2026-12-12-idempotent-create.md`](specs/2026-12-12-idempotent-create.md) —
    safe create retries
  - [`2026-12-12-soft-delete-undo.md`](specs/2026-12-12-soft-delete-undo.md) —
    delete with Undo
- [`plans/`](plans/) — implementation plans for agents, one per spec feature, same
  folder naming. Like specs, plans are the record of their iteration and are not
  rewritten: names and paths in them may have changed since.
  - [`2026-12-11-mvp/`](plans/2026-12-11-mvp/README.md)
  - [`2026-12-11-form-validation.md`](plans/2026-12-11-form-validation.md)
  - Iterations implemented directly have no plan; their spec says so.

## Architecture decision records

| #                                                  | Decision                                                        |
| -------------------------------------------------- | --------------------------------------------------------------- |
| [0001](adr/0001-backend-framework-symfony.md)      | Backend framework: Symfony 7.4 LTS                              |
| [0002](adr/0002-persistence-postgresql.md)         | Persistence: PostgreSQL + Doctrine ORM                          |
| [0003](adr/0003-session-based-authentication.md)   | Authentication: stateful server sessions stored in PostgreSQL   |
| [0004](adr/0004-csrf-protection.md)                | CSRF: same-origin proxy + SameSite=Lax + synchronizer token     |
| [0005](adr/0005-todo-key-generation.md)            | Todo keys: per-user sequence aggregate with row lock            |
| [0006](adr/0006-code-first-openapi.md)             | API contract: code-first OpenAPI → committed schema → orval     |
| [0007](adr/0007-backend-vertical-slices.md)        | Backend structure: vertical slices, aggregates, Messenger buses |
| [0008](adr/0008-runtime-frankenphp-compose.md)     | Runtime: FrankenPHP + PostgreSQL in Docker Compose              |
| [0009](adr/0009-ui-shadcn-base-ui.md)              | UI components: shadcn/ui on Base UI + Tailwind CSS v4           |
| [0010](adr/0010-design-tokens-in-css.md)           | Design tokens live in CSS; `tokens.ts` removed                  |
| [0011](adr/0011-frontend-routing-and-structure.md) | Routing & structure: TanStack Router, file-based, colocation    |
| [0012](adr/0012-data-loading-and-mutations.md)     | Data: TanStack Query, loaders + suspense, preload, optimistic   |
| [0013](adr/0013-api-errors-problem-details.md)     | API errors: RFC 9457 Problem Details                            |
| [0014](adr/0014-testing-and-quality-gates.md)      | Testing & quality gates as deterministic fitness functions      |
| [0015](adr/0015-uuidv7-identifiers.md)             | Identifiers: server-generated UUIDv7; todos addressed by key    |
| [0016](adr/0016-synchronous-domain-events.md)      | Domain events: recorded by aggregates, handled synchronously    |
| [0017](adr/0017-form-validation-generated-zod.md)  | Form validation: Zod generated from OpenAPI, TanStack Form      |
| [0018](adr/0018-idempotent-todo-creation.md)       | Idempotent todo creation (`Idempotency-Key`)                    |
| [0019](adr/0019-soft-delete-with-undo.md)          | Deleting moves a todo to the trash; Undo restores it            |

New decision → new ADR (`NNNN-kebab-title.md`). A change to an existing decision updates
that ADR in place, so each ADR always describes the current state; git history keeps the
previous versions. Implementation agents never edit ADRs — they raise the conflict.

The repository is an npm workspace (see the MVP spec's "Repository layout"): frontend
paths in ADRs (`src/…`) are relative to `frontend/`.
