# 0019 — Deleting moves a todo to the trash; Undo restores it

- Status: Accepted
- Date: 2026-12-12

## Context

Deleting a todo was immediate and final. A misclick in the quick-actions menu lost the
todo for good, and because keys are never reused (ADR 0005) it could not even be
recreated under its key. A confirmation dialog would slow down every intended delete to
protect against the rare mistake; the established pattern is to act at once and offer
**Undo** (Gmail, Todoist, Slack).

## Considered options

1. **Soft delete on the server + a restore endpoint**; Undo calls it
2. Delayed delete on the client: hide the todo, send `DELETE` only after the Undo window
3. Undo re-creates the todo with `POST`
4. Confirmation dialog

## Decision

**Option 1.**

- **Domain.** `Todo::delete($now)` sets `deletedAt` (a second delete keeps the first
  time); `Todo::restore()` clears it. A todo in the trash keeps its key, number and
  state, so a restore brings back exactly what was deleted.
- **API.** `DELETE /api/todos/{key}` moves the todo to the trash (`204`, as before).
  `POST /api/todos/{key}/restore` takes it out (`200` with the todo; a no-op for a todo
  that is not deleted; `404` for an unknown, foreign or purged one; CSRF like every
  unsafe method).
- **A todo in the trash does not exist for the rest of the API**: the repository leaves
  it out of every lookup (`404` for get, update, toggle, delete; not listed). Only the
  restore uses the lookup that includes it. Explicit `deletedAt IS NULL` in the
  repository was chosen over a global Doctrine filter: it is visible where it applies,
  and the one exception is a method name, not a disabled filter.
- **Retention.** `app:todo:purge-deleted` (run by cron in production; `--days`, default 30) deletes for good what has been in the trash longer than that. Until then a deleted
  todo's data is still stored — the retention is the stated limit.
- **Client.** After a successful delete, a toast says "“title” deleted" with **Undo**
  for 8 s (paused while hovered or focused). Undo is optimistic like the other changes:
  the todo returns to its place at once, the server confirms it, a failure takes it out
  again with an error toast. The row that deleted the todo is gone by then, so the
  restore runs through a TanStack Query `MutationObserver` — still a todo mutation (same
  scope, list refresh when idle, session epoch). A session reset dismisses all toasts.

## Consequences

- A delete is reversible from any tab or device until the purge; closing the tab or
  logging out right after a delete loses nothing and leaves nothing half-done (the
  delete already happened on the server).
- Keys stay unique and never reused: the row stays, so the restored todo has its own
  key; the key sequence is untouched either way (ADR 0005).
- Every new todo query must go through the repository (or filter `deletedAt` itself).
- Option 2 keeps deleted todos visible to other tabs during the window and needs a
  "flush on `pagehide`/logout" path; option 3 would give the todo a new key; option 4
  taxes every delete.
