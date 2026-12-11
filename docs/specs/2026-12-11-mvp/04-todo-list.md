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

| Method | Path                            | operationId         | Body                   | Success                                 | Problems           |
| ------ | ------------------------------- | ------------------- | ---------------------- | --------------------------------------- | ------------------ |
| GET    | `/api/todos` 🔒                 | `listTodos`         | —                      | 200 `{items: TodoView[]}` by number asc | 401                |
| PUT    | `/api/todos/{id}/completion` 🔒 | `setTodoCompletion` | `{completed: boolean}` | 200 `TodoView` (idempotent)             | 401, 403, 404, 422 |
| DELETE | `/api/todos/{id}` 🔒            | `deleteTodo`        | —                      | 204                                     | 401, 403, 404      |

Unknown or foreign `id` → `404 not-found`.

## Frontend

| URL | Access | Screen |
| --- | ------ | ------ |
| `/` | user   | List   |

- Prototype `viewApp`: card with "Hello {username}!", today's date (`formatToday`),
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
7. User B calling `listTodos`, `setTodoCompletion` or `deleteTodo` with user A's todo
   `id` gets `404` (or an empty list without it) and A's todo is unchanged.
8. Toggling a todo created a moment ago (response not yet arrived) works.
