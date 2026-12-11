# 0018 — Offline: mutations fail fast instead of pausing

- Status: Accepted
- Date: 2026-12-11
- Amends: [0012](0012-data-loading-and-mutations.md) (writes)

## Context

TanStack Query's default `networkMode: 'online'` pauses a mutation while the browser is
offline. `onMutate` still runs, so the optimistic change is shown (a todo appears
completed), but no request is sent and neither `onError` nor the rollback happens. The
mutation is sent when the connection returns — or is lost silently if the page is
reloaded or closed meanwhile, because paused mutations are not persisted. The user sees
a saved state that is not saved.

## Considered options

1. Keep the default (silent queue, lost on reload)
2. Keep the queue and show an offline banner / pending markers
3. **`networkMode: 'always'` for mutations — send immediately, fail, roll back, toast**
4. Persist paused mutations (`persistQueryClient` + `resumePausedMutations`)

## Decision

**Option 3.** Mutations default to `networkMode: 'always'` in `createQueryClient()`.
Offline, the request fails at once with `ApiError` status 0, the optimistic change rolls
back and the toast "Cannot reach the server. Check your connection." appears — the same
path as a backend outage. What the user sees is always what the server has.

Queries keep the default (`online`): a query paused offline shows the pending state and
continues when the connection returns, which is honest (nothing pretends to be loaded).

## Rejected

- **Default** — shows unsaved state as saved; silently loses changes on reload.
- **Queue + banner** — honest, but a second UI state ("pending sync") for every action,
  still lost on reload without persistence.
- **Persistence** — real offline support; far beyond a todo-app MVP.

## Consequences

- No offline editing. If offline support becomes a requirement, revisit with option 4
  (client-generated IDs, see ADR 0015's rejected option, would come back with it).
