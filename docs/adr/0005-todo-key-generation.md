# 0005 — Todo keys: per-user sequence aggregate with row lock

- Status: Accepted
- Date: 2026-12-11

## Context

"Each todo gets a Jira-like key (e.g. `ZEN00001`): prefix and digit count are set in
backend config. Keys are per user, sequential, unique and never reused. Generate them
in application code: no DB auto-increment, sequences, triggers or stored procedures."

Hazards: two concurrent creates by the same user (two tabs, double click, retries)
reading the same "last number"; reuse after delete if the next number is derived from
`MAX(number)` of existing todos.

## Considered options

1. **Counter row per user (`todo_key_sequence`), locked with `SELECT … FOR UPDATE`**
2. Counter column on the user table (`app_user.next_todo_number`)
3. `MAX(number) + 1` over the user's todos + unique constraint + retry on conflict
4. Optimistic locking on the counter (version column) + retry

## Decision

**Option 1** — a dedicated `TodoKeySequence` aggregate in the Todo module.

- Table `todo_key_sequence(owner_id PK/FK, next_number INT NOT NULL)`. The row is
  created when a user registers: the Todo module reacts to the User module's
  `UserRegistered` domain event (ADR 0016), so User knows nothing about keys. The
  owner is the primary key, mapped as a `OneToOne` identity association to `User`
  (`onDelete: CASCADE`), so the foreign key is part of the mapping and
  `doctrine:migrations:diff` never proposes dropping it (`make be-schema` checks that
  mapping and schema agree). A migration backfills rows for users that existed before.
- In the `CreateTodo` command (wrapped in a transaction by the Messenger
  `doctrine_transaction` middleware, ADR 0007):
  1. `SELECT … FROM todo_key_sequence WHERE owner_id = :id FOR UPDATE`
     (Doctrine `LockMode::PESSIMISTIC_WRITE`) — concurrent creates for the same user
     serialize here; other users are unaffected.
  2. `number = sequence.take()` → returns `next_number` and increments it.
  3. Build `TodoKey(prefix, number, digits)`, persist the todo, commit.
- The counter is **never decremented**; deleting a todo does not touch it → keys are
  never reused. (A deleted todo stays in the trash until purged and keeps its key when
  restored, ADR 0019.)
- Stored on `todo`: `number INT` and `key VARCHAR` (the formatted string, immutable).
  If the transaction fails, the counter increment rolls back with it — no gaps.
  Unique constraints `(owner_id, number)` and `(owner_id, key)` are a second line of
  defence.
- Config: env `TODO_KEY_PREFIX` (default `ZEN`), `TODO_KEY_DIGITS` (default `5`),
  injected as parameters; validated by `KeyFormat`, which the container entrypoint builds at start
  (`bin/console app:config:check`) — bad config stops the container with a clear message
  (prefix `^[A-Z]{1,10}$`, digits 1–10: the number columns are `INT`).
- Formatting: `prefix + zero-padded number`. If a number exceeds the configured digit
  count it is **not truncated** (`ZEN100000`) — uniqueness beats cosmetics.
- Changing the config later affects only new keys; existing keys are stored strings
  and never change.

## Rejected

- **Column on user** — works identically, but couples the User module to a Todo
  concern; a separate aggregate keeps `User` about identity.
- **`MAX + 1`** — reuses keys after deleting the latest todo; violates "never reused".
- **Optimistic retry** — correct, but adds retry loops for a case the DB solves with a
  lock in one statement; the lock is per user, so contention is negligible.

## Consequences

- Concurrency correctness is verified by a dedicated test running parallel
  transactions against real PostgreSQL (ADR 0014).
- The lock is held only for the duration of one short transaction.
