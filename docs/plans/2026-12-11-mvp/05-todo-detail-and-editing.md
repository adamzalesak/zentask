# 05 — Todo Detail & Editing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Detail screen by key, edit screen reusing `TodoForm`, optimistic update,
toggle/delete from detail, the final E2E suite and the clean-clone submission check.

**Architecture:** Slices `GetTodo` (query bus) and `UpdateTodo` (command bus). Frontend
routes `todos/$key/index.tsx` and `todos/$key/edit.tsx`; detail data seeded from the list
cache, else loaded by key.

**Tech Stack:** as plan 01.

**Spec:** `docs/specs/2026-12-11-mvp/05-todo-detail-and-editing.md`

## Global Constraints

See [README.md](README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- `PUT /api/todos/{key}` replaces title and description; never touches completion.
- The edit form mirrors server limits client-side (title 1–200 after trim, description
  ≤ 5000); a `422` on save shows as a toast.
- Same mutation rules as plan 04 (per-todo `scope`, `mutationKey: ['todo']`, settle rule).

## Review Focus

1. **Deep link / refresh on `/todos/ZEN00003`** with an empty cache loads by key. →
   Task 2 options test.
2. **Saving a todo another tab deleted** → 404 → rollback + toast. → Task 3 hook test.
3. **Delete from detail** must not flash an error/not-found state. → Task 2: delete
   removes the detail query before navigating; component test.
4. **Description with newlines** keeps line breaks. → Task 2 component test.
5. **Lowercase key in URL** → "Task not found". → Task 2 test.

---

### Task 1: Get and update endpoints

**Files:**

- Create: `backend/src/Todo/GetTodo/{GetTodoController,GetTodoQuery,GetTodoHandler}.php`,
  `backend/src/Todo/UpdateTodo/{UpdateTodoController,UpdateTodoCommand,UpdateTodoHandler}.php`
  (body: the shared `App\Todo\TodoInput`)
- Test: `backend/tests/Api/Todo/{GetTodoApiTest,UpdateTodoApiTest}.php`

**Interfaces:**

- Produces: `GetTodoQuery(Uuid $ownerId, string $key)` implements `Query<TodoView>`
  (`GET /api/todos/{key}`, `getTodo`); `UpdateTodoCommand(Uuid $ownerId, string $key, string $title, ?string $description)`
  implements `Command<TodoView>` (`PUT /api/todos/{key}`, `updateTodo`).

- [ ] **Step 1: Failing API tests**

```php
test_get_by_key()
test_key_lookup_is_case_sensitive()                    // 'zen00001' → 404
test_foreign_key_is_not_found()                        // B → A's key → 404 (GET and PUT); A's todo unchanged
test_update_replaces_title_and_description()           // GET shows new values, updatedAt increased, completed unchanged
test_update_with_null_or_blank_description_clears_it()
test_update_validation()                               // blank title → 422 field 'title'
test_requires_session_and_csrf()
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** both slices.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(todo): get and update endpoints`

---

### Task 2: Detail screen

**Files:**

- Create: `frontend/src/routes/_authenticated/todos/$key/index.tsx`,
  `frontend/src/routes/_authenticated/todos/$key/-components/{TodoDetail,TodoNotFound}.tsx`,
  `frontend/src/routes/_authenticated/todos/-lib/todo-options.ts`
- Modify: `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.ts` (patch the
  detail cache `getGetTodoQueryKey(key)` too; delete: `onMutate` snapshots the detail
  data then `removeQueries` it, `onError` restores list and detail)
- Test: `frontend/src/routes/_authenticated/todos/-lib/todo-options.test.ts`,
  `frontend/src/routes/_authenticated/todos/$key/-components/TodoDetail.test.tsx`

**Interfaces:**

- Produces: `todoOptions(queryClient: QueryClient, key: string)` — `getGetTodoQueryOptions(key)`
  plus `initialData` from the list cache entry with that key and `initialDataUpdatedAt`
  from the list query state. Route `errorComponent`: `ApiError` 404 → `TodoNotFound`
  ("Task not found", link "Back to tasks"), else the default error state.
  "Edit →" is added in Task 3 (its route does not exist yet).

- [ ] **Step 1: Failing tests**

```ts
// todo-options: list cache has the key → initialData is that todo; empty cache → no initialData
// TodoDetail: title, key badge, description with whitespace-pre-wrap; null → "No description."
// TodoDetail: toggle label "Mark as completed" / "Mark as incomplete"; click → onToggle
// TodoDetail: Delete → onDelete; the screen awaits navigate('/') before mutate(); no GET /api/todos/{key} is issued after delete
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — loader `ensureQueryData(todoOptions(...))`; screen per spec
      (prototype `viewDetail`); delete → `await navigate({to: '/'})`, then `useDeleteTodoMutation(key).mutate()`;
      toggle → `useSetCompletionMutation(key)`.
- [ ] **Step 4: Run** `make fe-check` — Expected: green.
- [ ] **Step 5: Commit** — `feat(frontend): todo detail screen`

---

### Task 3: Edit screen with optimistic update

**Files:**

- Create: `frontend/src/routes/_authenticated/todos/$key/edit.tsx`
- Modify: `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.ts`,
  `frontend/src/routes/_authenticated/-components/TodoQuickActions.tsx` ("Edit" item
  between toggle and Delete), `frontend/src/routes/_authenticated/todos/$key/-components/TodoDetail.tsx`
  ("Edit →" primary button)
- Test: `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.test.tsx` (extend),
  `frontend/src/routes/_authenticated/-components/TodoQuickActions.test.tsx` (extend)

**Interfaces:**

- Consumes: `TodoForm`, `todoOptions`.
- Produces: `useUpdateTodoMutation(key: string)` → `mutate({title, description})`;
  patches list and detail caches; rollback + toast on error.

- [ ] **Step 1: Failing tests**

```ts
// update success → list and detail caches show the new title immediately
// update 404 → caches restored, toast with getErrorMessage text
// TodoForm edit mode: prefilled; clearing description submits null; title over 200 → client error, no request
// TodoQuickActions: "Edit" links to /todos/ZEN00001/edit
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — screen per spec (prototype `viewForm(t)`: heading = title +
      key badge, "Discard changes" → `/`, "Save changes →"); on submit mutate + navigate
      to `/`.
- [ ] **Step 4: Run** `make fe-check` — Expected: green.
- [ ] **Step 5: Commit** — `feat(frontend): edit screen with optimistic update`

---

### Task 4: Final E2E suite and submission check

**Files:**

- Create: `frontend/e2e/todo-flow.spec.ts`, `frontend/e2e/isolation.spec.ts`, `frontend/e2e/screenshots.spec.ts`,
  `docs/screenshots/*.png`
- Modify: `README.md` (final pass), `Makefile` (`screenshots`), Playwright config
  (`grepInvert: /@screenshots/` for `make e2e`)

- [ ] **Step 1: Write E2E**

```ts
// todo-flow: register → empty state → create "First", "Second" → ZEN00001, ZEN00002
//   → complete First (Completed section) → open Second → Edit → "Second (edited)" → Save → list shows it
//   → open it → Discard on edit returns to / unchanged → delete from detail → log out → log in
//   → First still completed, Second gone
// isolation: user A creates a todo; user B (new browser context) opens /todos/ZEN00001 → "Task not found"; B's list empty
```

- [ ] **Step 2: Run** `make e2e` — Expected: PASS.
- [ ] **Step 3: README final pass** — every URL and command in it works.
- [ ] **Step 4: Run** `make check` — Expected: green.
- [ ] **Step 5: Commit** — `test(e2e): full todo flow and data isolation`; push; CI green.
- [ ] **Step 6: Submission check on a clean clone (after the commit)** — `make down`;
      `git clone` into a temp dir; `docker compose up -d --build --wait` (time it);
      `npm install && npm start`; walk the brief's checklist in a browser; `npm test`;
      `npm run lint && npm run format:check && npm run typecheck`. Expected: every box
      ticks; remove the clone.
- [ ] **Step 7: Screenshots** — `make screenshots` (stack up) — Expected: the ten PNGs in
      `docs/screenshots/`; open each and check it matches the prototype. Commit
      `docs: app screenshots`; push `feat/mvp`; stop and report (see README "Workflow").
