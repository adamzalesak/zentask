# Offline mutations fail fast — design

- Date: 2026-12-11
- Follows: [`2026-12-11-mvp`](2026-12-11-mvp/README.md)
- Decision: [ADR 0012](../adr/0012-data-loading-and-mutations.md) ("Offline, mutations
  fail fast")
- How it was made: the behaviour was found while testing the MVP and agreed in
  conversation; implemented directly (no plan). This document was written afterwards as
  the record of the iteration.

## Intent

With the network off, ticking a todo showed it as completed and nothing ever said
otherwise: TanStack Query's default `networkMode: 'online'` _pauses_ mutations while the
browser is offline — the optimistic change stays on screen, no request is sent, no
rollback happens, and the paused mutation is lost on reload. The user sees unsaved state
as saved, which the MVP spec's own rule ("rollback + error toast on failure") forbids.

## Scope

- Mutations use `networkMode: 'always'`: sent even offline, they fail at once with
  `ApiError` status 0, which goes through the existing rollback + toast path ("Cannot
  reach the server. Check your connection.") — the same as a backend outage.
- Queries keep `networkMode: 'online'`: offline they stay pending and continue when the
  connection returns.

**Non-goals:** an offline queue, an offline banner, persisted mutations (real offline
support).

## Acceptance criteria

1. Offline, toggling, editing or deleting a todo shows the change, then rolls it back with
   the "Cannot reach the server" toast.
2. Offline, creating a todo shows the same message in the form; nothing is lost from the
   form.
3. A query started offline stays pending and completes when the browser is back online.

Tested in `frontend/src/lib/query-client.test.ts` ("fail immediately instead of pausing
while the browser is offline").
