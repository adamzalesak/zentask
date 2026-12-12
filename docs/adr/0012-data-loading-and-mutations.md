# 0012 — Data: TanStack Query, loaders + suspense, preload on intent, optimistic updates

- Status: Accepted
- Date: 2026-12-11

## Context

Requirements: loading, error and success states handled; failed requests surface to
the user. Goal: with a fast backend, the app should feel like it is barely an SPA — no
spinner flicker, instant navigation.

## Decision

**TanStack Query** (via orval-generated `queryOptions`, ADR 0006) as the single client
cache; the router never holds its own copy of server data.

### Reads

- Route `loader` calls `queryClient.query({...xQueryOptions(...), staleTime: 'static'})` (cached data
  if present, else fetch — the replacement of the deprecated `ensureQueryData`); the component
  reads with `useSuspenseQuery(sameOptions)` — always defined data, no `isLoading`
  branches in components.
- These query options are small hand-written `queryOptions()` over the generated request
  functions and query keys (`listTodosQueryOptions`, `meQueryOptions`, `todoOptions`):
  orval's generated `get…QueryOptions` may carry `skipToken` and do not typecheck with
  `useSuspenseQuery`, and its suspense variants drop the typed key (`DataTag`).
- A missing todo (API `404`) is the router's `notFound()`, thrown by the shared loader and
  rendered by the route's `notFoundComponent`; `errorComponent` handles real failures.
- `defaultPreload: 'intent'` — hovering/focusing a link preloads the route's data.
- `defaultPreloadStaleTime: 0` — recommended when an external cache is used, so the
  router always defers freshness to Query.
- Loading and error states live at **route level**:
  - `pendingComponent` with `pendingMs` (~300 ms) / `pendingMinMs`, so a fast response
    never shows a spinner and a slow one does not flicker.
  - `errorComponent` with a retry (`router.invalidate()` / `reset`); `404` from the API
    renders a "Task not found" state with a link back to the list.
- Query defaults: `staleTime` ~30 s; no retries for 4xx; one retry for network/5xx.

### Writes

- Mutations build on the orval-generated hooks (`useCreateTodo`, `useSetTodoCompletion`,
  …, ADR 0006): the request, URL and variables (`{key, data}`) come from the contract; app
  code adds only behaviour (optimistic patches, rollback, scope, invalidation). The mutator
  exports `ErrorType = ApiError`, so generated hooks are typed with the error actually
  thrown.
- **Optimistic updates** for toggle completion, edit and delete: `onMutate` cancels
  in-flight queries, snapshots and patches the cache (list and detail); `onError`
  restores the snapshot **and shows an error toast**; `onSettled` invalidates. A
  successful delete offers **Undo** in a toast, an optimistic restore (ADR 0019).
- **Create is pessimistic**: the server assigns the key (and ID, ADR 0015), so there is
  nothing meaningful to show before it answers. The submit button is disabled while
  pending (no double submit); server validation errors appear under the fields; on
  success the list cache is updated and the user navigates to the list. A resubmit after
  a lost response is safe: it carries the same `Idempotency-Key` (ADR 0018).
- Form validation errors from the API (422 `violations`) map to field errors.
- **Offline, mutations fail fast**: mutations use `networkMode: 'always'` (TanStack
  Query's default `online` would _pause_ them — `onMutate` still shows the optimistic
  change, but nothing is sent, no rollback happens, and the paused mutation is lost on
  reload, so the user sees unsaved state as saved). Sent anyway, the request fails at once
  with `ApiError` status 0 → rollback + "Cannot reach the server" toast, the same path as
  a backend outage. Queries keep `online`: offline they stay pending and continue when
  the connection returns. Rejected: the default silent queue; a queue with an offline
  banner (a second "pending sync" UI state, still lost on reload); persisted mutations
  (real offline support, beyond the MVP).

## Consequences

- Components stay declarative; loading/error handling is consistent and centralised.
- Optimistic logic is the most error-prone frontend code → it is covered by component
  tests and E2E (ADR 0014).
