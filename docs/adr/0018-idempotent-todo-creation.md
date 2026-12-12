# 0018 — Idempotent todo creation (`Idempotency-Key`)

- Status: Accepted
- Date: 2026-12-12

## Context

Creating a todo is pessimistic (ADR 0012): the server assigns the key, the client waits.
When the response is lost — a timeout, a dropped connection, a proxy error — the client
cannot tell whether the todo was created. The user's natural reaction is to submit again,
which creates a **second todo**. Because keys are sequential and never reused (ADR 0005),
the duplicate is permanent and burns a number: deleting it leaves a gap the user never
asked for.

The disabled submit button prevents double clicks, not retries after an error. A retry
of a non-idempotent `POST` is the general problem; the industry answer is an idempotency
key (Stripe, IETF draft `draft-ietf-httpapi-idempotency-key-header`).

## Considered options

1. **`Idempotency-Key` request header, the result recorded with the todo in one
   transaction**
2. Deduplicate by content (same title within N seconds = same todo)
3. Client-generated todo IDs (`PUT /api/todos/{id}`)
4. Accept duplicates; the user deletes the extra one

## Decision

**Option 1.**

- **Contract.** `POST /api/todos` accepts an optional `Idempotency-Key` header, a UUID.
  A request without it behaves as before. A key that is not a UUID is `400
malformed-request`.
- **Scope.** Keys are per user: the record's primary key is `(owner_id,
idempotency_key)`, so one user cannot see or collide with another's.
- **Replay.** A request whose key already created a todo gets the **first response**
  back — `201`, the same body and `Location` — with `Idempotent-Replayed: true`
  (`false` on a first create). Nothing is created and no number is taken. The stored
  response is returned even if the todo has been changed or deleted since: a retry must
  never recreate what the user deleted.
- **Misuse.** The same key with a different body (`sha256` of title and description) is
  `422 idempotency-key-reused`: a key stands for one intent.
- **Only successes are recorded.** A request rejected by validation or a domain rule
  leaves nothing behind (the transaction rolls back), so the corrected request may reuse
  the key.
- **Concurrency without a new lock.** The handler first takes the owner's key-sequence
  row lock (`SELECT … FOR UPDATE`, ADR 0005), then looks the key up. All creates of one
  user are already serialized there, so a concurrent retry waits and then finds the
  record. The record (`todo_create_request`) is inserted in the same transaction as the
  todo: both exist, or neither. Tested with parallel processes racing on one key.
- **Where it lives.** The record is slice-private persistence of `CreateTodo`
  (`CreateRequest`, ADR 0007), not part of the domain model: it is about requests, not
  todos.
- **Client.** The new-todo form generates a key per intent: a resubmit of the same
  values reuses it, changed values get a new one (`useCreateTodoSubmit`). The console
  command takes `--idempotency-key` for scripts that retry.

## Consequences

- A lost response followed by a retry yields exactly one todo and one number (API,
  concurrency and E2E tests simulate it).
- Records are kept for the life of the user (deleted with it). Unbounded growth is
  negligible at this scale; at volume, a periodic purge of records older than a retry
  window (e.g. 24 h, as Stripe does) would keep the guarantee where it matters.
- Toggle, edit and delete need no key: `PUT` and `DELETE` are idempotent by definition
  (deleting twice is a `404`, which the client treats as already deleted, ADR 0012).
- Option 2 would merge two genuinely identical todos the user meant to create; option 3
  would expose internal IDs (ADR 0015) and still not make the key sequence idempotent.
