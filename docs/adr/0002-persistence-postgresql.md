# 0002 — Persistence: PostgreSQL + Doctrine ORM

- Status: Accepted
- Date: 2026-12-11

## Context

"Persistence is your choice — pick something you can defend." Requirements that
constrain the choice:

- Per-user, sequential, unique, never-reused todo keys generated **in application
  code** (no auto-increment, sequences, triggers, stored procedures) → we need
  atomic read-increment-write under concurrency (ADR 0005).
- Strict per-user data isolation.
- `docker compose up` must start the database.
- The app will be extended live in the interview (likely: tags, sharing, projects,
  filtering — all relational).

## Considered options

1. **PostgreSQL**
2. MySQL / MariaDB
3. SQLite
4. Document DB (MongoDB)
5. Event sourcing (event store + projections)

## Decision

**PostgreSQL (latest stable major, ≥ 18) + Doctrine ORM + Doctrine Migrations.**

Arguments, strongest first:

1. **ACID transactions with row-level locking** (`SELECT … FOR UPDATE`) — a hard
   requirement for key generation, provided natively.
2. **Invariants enforced by the database as a second line of defence**: unique
   `(owner_id, number)`, foreign keys `todo.owner_id → app_user.id`. They hold even
   if application code has a bug.
3. **The data is relational**: User 1:N Todo, and probable extensions are relations
   too. SQL gives arbitrary views (filter, sort, aggregate) without remodelling.
4. **Symfony ecosystem default**: Doctrine + PostgreSQL is the best-documented path,
   familiar to reviewers.
5. **Native `uuid` type and, since 18, `uuidv7()`** — fits time-ordered primary keys
   (ADR 0015).
6. **JSONB** covers future semi-structured data (user settings, custom fields) with
   GIN indexes, without a second database.

Over MySQL specifically: transactional DDL (migrations are atomic), stricter typing,
more standard SQL, richer constraints.

## Rejected

- **SQLite** — database-level write lock instead of row locks; the assignment
  expects a database service in compose; cannot demonstrate proper concurrency
  handling.
- **MongoDB** — atomic `$inc` would work for the counter, but the data is relational,
  Doctrine ODM is a fringe path in Symfony, and cross-collection uniqueness/foreign
  keys are not free.
- **Event sourcing** — a never-reused key falls naturally out of an append-only log,
  but projections, event versioning and eventual consistency are a large cost with
  no requirement (no audit/history) to justify them. If history is needed later: an
  audit table or outbox on top of PostgreSQL.

"Free / open source" and "most popular" are true but do not distinguish PostgreSQL
from the alternatives, so they are not used as arguments.

## Consequences

- One extra container; healthcheck required so the app waits for it (ADR 0008).
- Integration tests run against real PostgreSQL, never SQLite, so locking behaviour
  is actually tested (ADR 0014).
