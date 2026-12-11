# 05 — Todo detail & editing

A user opens a todo in full, edits it, completes or deletes it from there.

ADRs: [0007](../../adr/0007-backend-vertical-slices.md),
[0011](../../adr/0011-frontend-routing-and-structure.md),
[0012](../../adr/0012-data-loading-and-mutations.md)

## Domain

- `rename(title)` and `describe(description)` on Todo, same rules as at creation;
  `null`, empty or whitespace description clears it.

## API

| Method | Path                  | operationId  | Body                              | Success        | Problems           |
| ------ | --------------------- | ------------ | --------------------------------- | -------------- | ------------------ |
| GET    | `/api/todos/{key}` 🔒 | `getTodo`    | —                                 | 200 `TodoView` | 401, 404           |
| PUT    | `/api/todos/{key}` 🔒 | `updateTodo` | `TodoInput {title, description?}` | 200 `TodoView` | 401, 403, 404, 422 |

Key lookup is exact (case-sensitive: `zen00001` → `404`). `PUT` replaces title and
description; completion changes only via `/completion`
(feature 04).

## Frontend

| URL                | Access | Screen |
| ------------------ | ------ | ------ |
| `/todos/$key`      | user   | Detail |
| `/todos/$key/edit` | user   | Edit   |

- Detail (prototype `viewDetail`): back arrow → `/`, title, key badge, full description
  or "No description." (tertiary color). Actions: "Edit →" (primary), toggle button
  with checkbox "Mark as completed" / "Mark as incomplete", "Delete" (danger).
- Edit (prototype `viewForm(t)`): heading = todo title + key badge, fields prefilled,
  ghost "Discard changes" → `/`, primary "Save changes →" → `/`. Reuses the form from
  feature 03.
- Data for detail/edit is seeded from the list cache when present (instant navigation
  from the list), otherwise loaded.
- The form mirrors the server limits client-side (title 1–200 after trim, description
  ≤ 5000), so a `422` on save is unexpected and shows as a toast.
- Toggle, edit and delete are optimistic (list and detail caches both patched); rollback and an error
  toast on failure. Delete from detail navigates to `/`.
- Unknown or foreign key → "Task not found" state with a link to the list.

## Acceptance criteria

1. Detail shows the full title and description; long text wraps.
2. Toggle on detail updates immediately and is reflected on the list; rollback + toast
   on failure.
3. Save → user on `/`, changes visible immediately; on failure rolled back with a toast.
4. Clearing the description removes it ("No description." on detail).
5. Discard → `/`, nothing changed.
6. Empty name on edit → "The field is mandatory", no request.
7. Delete from detail → user on `/`, the todo gone.
8. `/todos/ZEN99999` (missing) and another user's key → "Task not found".
9. E2E: register → create two todos (`ZEN00001`, `ZEN00002`) → complete one → open
   detail → edit title → delete → log out → log in → data persisted. Second spec: user
   B (separate browser context) opening `/todos/ZEN00001` sees "Task not found", and
   B's list is empty.
