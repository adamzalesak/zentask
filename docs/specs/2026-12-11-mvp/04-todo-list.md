# 04 — Todo list

The home screen: the user's todos split into open and completed, with quick actions.

ADRs: [0007](../../adr/0007-backend-vertical-slices.md),
[0012](../../adr/0012-data-loading-and-mutations.md)

## Domain

- `complete()` / `reopen()` on Todo — idempotent; completing an already-completed todo
  keeps the original `completedAt`.
- Delete is a hard delete; the key sequence is untouched, so the key is never reused.
- Every todo lookup goes through the owner; another user's todo behaves exactly like a
  missing one.

## API

`listTodos` exists from feature 03.

| Method | Path                             | operationId         | Body                   | Success                     | Problems           |
| ------ | -------------------------------- | ------------------- | ---------------------- | --------------------------- | ------------------ |
| PUT    | `/api/todos/{key}/completion` 🔒 | `setTodoCompletion` | `{completed: boolean}` | 200 `TodoView` (idempotent) | 401, 403, 404, 422 |
| DELETE | `/api/todos/{key}` 🔒            | `deleteTodo`        | —                      | 204                         | 401, 403, 404      |

Key lookup is exact (case-sensitive); unknown or foreign key → `404 not-found`.

## Frontend

| URL | Access | Screen |
| --- | ------ | ------ |
| `/` | user   | List   |

- Prototype `viewApp`: card with "Hello {firstName}!", today's date (`formatToday`),
  primary "Add task +" → `/todos/new`.
- Section "To-do" (open) and "Completed" (hidden when empty), each ordered by key
  number ascending.
- No open todos → flower illustration (SVG from the prototype, saved to `src/assets/`),
  "You are amazing!", "There is no more task to do."
- Item: round checkbox, title, key badge, description truncated to one line (if any);
  completed styling as in the prototype. The item is a link to `/todos/$key` (preloads on
  hover); checkbox and menu do not navigate.
- Quick actions: "⋮" (`icon-more.svg`) opens a menu: "Complete" / "Mark as incomplete",
  "Edit" (→ `/todos/$key/edit`, delivered in feature 05), "Delete" (danger color). The
  brief lists delete and complete; Edit stays because the prototype has it.
- Toggle and delete are optimistic: immediate UI change, rollback + error toast on
  failure.

## Acceptance criteria

1. The list shows exactly the logged-in user's todos, split and ordered as above.
2. Checkbox and menu toggle move the item between sections immediately; on failure it
   moves back and an error toast appears.
3. Delete removes the item immediately; on failure it reappears with a toast.
4. After deleting the newest todo, the next created todo gets a new number (never the
   deleted one).
5. The menu is keyboard accessible and closes on Escape and outside click.
6. Long titles/descriptions without spaces do not break the layout.
7. User B calling `setTodoCompletion` or `deleteTodo` with user A's key gets `404`, B's
   `listTodos` never contains A's todos, and A's todo is unchanged.
8. Lower-case key (`zen00001`) → `404`.
