# 0012 — Data: TanStack Query, loaders + suspense, preload on intent, optimistic updates

- Status: Accepted (writes amended by [0018](0018-offline-mutations-fail-fast.md))
- Date: 2026-12-11

## Context

Requirements: loading, error and success states handled; failed requests surface to
the user. Goal: with a fast backend, the app should feel like it is barely an SPA — no
spinner flicker, instant navigation.

## Decision

**TanStack Query** (via orval-generated `queryOptions`, ADR 0006) as the single client
cache; the router never holds its own copy of server data.

### Reads

- Route `loader` calls `queryClient.ensureQueryData(xQueryOptions(...))`; the component
  reads with `useSuspenseQuery(sameOptions)` — always defined data, no `isLoading`
  branches in components.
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

- **Optimistic updates** for toggle completion, edit and delete: `onMutate` cancels
  in-flight queries, snapshots and patches the cache (list and detail); `onError`
  restores the snapshot **and shows an error toast**; `onSettled` invalidates.
- **Create is pessimistic**: the server assigns the key (and ID, ADR 0015), so there is
  nothing meaningful to show before it answers. The submit button is disabled while
  pending (no double submit); server validation errors appear under the fields; on
  success the list cache is updated and the user navigates to the list.
- Form validation errors from the API (422 `violations`) map to field errors.

## Consequences

- Components stay declarative; loading/error handling is consistent and centralised.
- Optimistic logic is the most error-prone frontend code → it is covered by component
  tests and E2E (ADR 0014).
