# Idempotent todo creation — design

- Date: 2026-12-12
- Follows: [`2026-12-11-review-rounds`](2026-12-11-review-rounds.md)
- Decision: [ADR 0018](../adr/0018-idempotent-todo-creation.md)
- How it was made: the design (contract, lock reuse, client key per intent) was agreed in
  conversation before coding and implemented directly (no plan); ADR 0018 was written
  with the implementation, this document afterwards.

## Intent

Create is pessimistic (MVP spec 03): the server assigns the key. When the answer is lost
— timeout, dropped connection — the user cannot know whether the todo exists and submits
again, which creates a duplicate. Keys are never reused, so the duplicate is permanent
and its number is burned for good.

## API

| Method | Path            | operationId  | Headers                            | Success                                           | Problems                |
| ------ | --------------- | ------------ | ---------------------------------- | ------------------------------------------------- | ----------------------- |
| POST   | `/api/todos` 🔒 | `createTodo` | `Idempotency-Key` (UUID, optional) | 201 `TodoView`, `Location`, `Idempotent-Replayed` | 400, 401, 403, 415, 422 |

- Without the header the endpoint behaves as in MVP spec 03.
- A key already used by this user with the **same body** → the first response again
  (`201`, same body and `Location`, `Idempotent-Replayed: true`); nothing is created.
- The same key with a **different body** → `422 idempotency-key-reused`.
- A key that is not a UUID → `400 malformed-request`.
- Keys are per user. Only created todos are recorded: a rejected request leaves the key
  free. The stored response is returned even if the todo was changed or deleted since.
- `app:todo:create --idempotency-key=<uuid>` does the same for scripts.

## Frontend

The new-todo form gives each intent a key: submitting the same values again reuses it,
changed values get a new one (`useCreateTodoSubmit`).

## Acceptance criteria

1. A retry with the same key and body returns the first todo; the next create gets the
   next number (none burned).
2. The same key with another body is `422`; nothing is created.
3. A retry after the todo was deleted does not recreate it.
4. Two users may use the same key independently.
5. Twelve parallel requests with one key create exactly one todo (`ZEN00001`).
6. In the browser: the server creates the todo, the answer is dropped, the user submits
   again → one todo, `ZEN00001` only.

Tests: `IdempotentCreateApiTest`, `KeyGenerationConcurrencyTest`,
`use-todo-mutations.test.tsx`, E2E `todo-flow.spec.ts`.
