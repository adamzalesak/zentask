# Delete with Undo — design

- Date: 2026-12-12
- Follows: [`2026-12-12-idempotent-create`](2026-12-12-idempotent-create.md)
- Decision: [ADR 0019](../adr/0019-soft-delete-with-undo.md)
- Supersedes: the MVP non-goal "Delete confirmation or undo" and "Delete is a hard
  delete" (MVP spec 04).
- How it was made: three designs (server trash, delayed client delete, re-create) were
  compared in conversation and the server trash chosen before coding; implemented
  directly (no plan); ADR 0019 written with the implementation, this document
  afterwards.

## Intent

A misclick in the quick-actions menu lost a todo for good, and with keys never reused it
could not even be recreated under its key. Act at once and offer Undo, instead of a
confirmation that slows down every intended delete.

## Domain

- `Todo::delete($now)` moves the todo to the trash (`deletedAt`; a second delete keeps
  the first time); `Todo::restore()` takes it out. Key, number and state are kept.
- A todo in the trash does not exist for the rest of the API.

## API

| Method | Path                          | operationId   | Success                               | Problems      |
| ------ | ----------------------------- | ------------- | ------------------------------------- | ------------- |
| DELETE | `/api/todos/{key}` 🔒         | `deleteTodo`  | 204 (moved to the trash)              | 401, 403, 404 |
| POST   | `/api/todos/{key}/restore` 🔒 | `restoreTodo` | 200 `TodoView` (no-op if not deleted) | 401, 403, 404 |

`app:todo:purge-deleted [--days=30]` (cron) deletes for good what has been in the trash
longer than the retention.

## Frontend

After a successful delete a toast says "“title” deleted" with **Undo** for 8 s (paused
while hovered or focused). Undo is optimistic: the todo returns to its place, the server
confirms it, a failure takes it out again with an error toast. A session reset dismisses
all toasts.

## Acceptance criteria

1. A deleted todo is `404` for get, update, toggle and delete, and is not listed.
2. Restore brings it back with its key, description and completion; the key sequence
   goes on (the next create gets a new number).
3. Restoring a todo that is not deleted is a no-op `200`; an unknown or another user's
   key is `404`; without CSRF `403`.
4. The purge removes only todos deleted longer ago than the retention.
5. In the browser: delete from the menu, click Undo → the todo is back with its key,
   also after a reload.
6. Undo after the session ended sends nothing and writes nothing.

Tests: `RestoreTodoApiTest`, `TodoTest`, `PurgeDeletedTodosCommandTest`,
`use-todo-mutations.test.tsx`, E2E `list.spec.ts`.
