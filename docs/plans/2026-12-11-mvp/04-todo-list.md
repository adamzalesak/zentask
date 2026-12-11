# 04 — Todo List Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The home screen: open and completed sections, empty state, quick actions menu,
optimistic completion toggle and delete, strict data isolation.

**Architecture:** Slices `SetTodoCompletion` and `DeleteTodo` (command bus; `ListTodos`
exists from plan 03); every lookup via `TodoRepository::getByOwnerAndKey`. Frontend: list
route loader + `useSuspenseQuery`, optimistic per-todo mutation hooks in
`_authenticated/-hooks/use-todo-mutations.ts`.

**Tech Stack:** as plan 01.

**Spec:** `docs/specs/2026-12-11-mvp/04-todo-list.md`

## Global Constraints

See [README.md](README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- List ordered by `number` ascending; split client-side into open / completed.
- Unknown, foreign or lower-cased key → `404 not-found`.
- `PUT /api/todos/{key}/completion` is idempotent.
- Optimistic mutations on one todo run serially: `useMutation({scope: {id: 'todo:' + key}, mutationKey: ['todo']})`;
  `onSettled` invalidates the list only when `queryClient.isMutating({mutationKey: ['todo']}) === 1`
  (no other todo mutation still in flight).

## Review Focus

1. **Rapid double toggle** ends in the last requested state without flicker. → Task 3
   hook test.
2. **Menu or checkbox click must not navigate** to the detail. → Task 3 component test.
3. **Long unbroken titles** (`'a'.repeat(200)`) wrap. → Task 2 component test.
4. **Foreign key on completion/delete** leaves the owner's todo unchanged. → Task 1 test.
5. **Interactive elements inside a link** (invalid HTML). → Task 2: stretched-link
   pattern, test asserts the checkbox is not inside the `<a>`.

---

### Task 1: Completion and delete endpoints

**Files:**

- Create: `backend/src/Todo/SetTodoCompletion/{SetTodoCompletionController,CompletionInput,SetTodoCompletionCommand,SetTodoCompletionHandler}.php`,
  `backend/src/Todo/DeleteTodo/{DeleteTodoController,DeleteTodoCommand,DeleteTodoHandler}.php`
- Test: `backend/tests/Api/Todo/{SetTodoCompletionApiTest,DeleteTodoApiTest}.php`

**Interfaces:**

- Produces: `SetTodoCompletionCommand(Uuid $ownerId, string $key, bool $completed)`
  implements `Command<TodoView>` (`PUT /api/todos/{key}/completion`, `setTodoCompletion`);
  `DeleteTodoCommand(Uuid $ownerId, string $key)` implements `Command<null>`
  (`DELETE /api/todos/{key}`, `deleteTodo`, 204).

- [ ] **Step 1: Failing API tests**

```php
test_complete_and_reopen()                       // true → completed, completedAt set; false → completedAt null
test_completion_is_idempotent()                  // true twice → same completedAt
test_delete_removes_todo()                       // 204; list empty
test_deleted_key_is_not_reused()                 // create 1, 2; DELETE ZEN00002; create → 'ZEN00003'
test_foreign_key_is_not_found_and_unchanged()    // B → completion/delete on A's 'ZEN00001' → 404; A's todo unchanged
test_unknown_and_lowercase_keys_are_not_found()  // 'ZEN99999', 'zen00001' → 404
test_requires_session_and_csrf()
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** both slices via `getByOwnerAndKey`.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(todo): completion toggle and delete endpoints`

---

### Task 2: List screen

**Files:**

- Modify: `frontend/src/routes/_authenticated/index.tsx`
- Create: `frontend/src/routes/_authenticated/-components/{TodoList,TodoItem,EmptyState}.tsx`,
  `frontend/src/routes/_authenticated/-lib/split-todos.ts`,
  `frontend/src/assets/empty-flower.svg` (the prototype's `FLOWER`)
- Test: `frontend/src/routes/_authenticated/-lib/split-todos.test.ts`,
  `frontend/src/routes/_authenticated/-components/TodoItem.test.tsx`

**Interfaces:**

- Consumes: `getListTodosQueryOptions`, `meQueryOptions`, `formatToday`.
- Produces: `splitTodos(todos: TodoView[]): {open: TodoView[]; completed: TodoView[]}`
  (keeps input order); `TodoItem({todo, onToggle, actions})` — stretched-link pattern:
  the title is a `<Link to="/todos/$key">` whose `::after` covers the row; checkbox and
  actions are siblings with `relative z-10`.

- [ ] **Step 1: Failing tests**

```ts
expect(splitTodos([open1, done1, open2])).toEqual({
  open: [open1, open2],
  completed: [done1],
});
// TodoItem: title, key badge, one-line description; completed variant styled (line-through)
// TodoItem: checkbox is not a descendant of the <a>
// TodoItem: title 'a'.repeat(200) has the wrapping utility class (break-words / overflow-wrap:anywhere)
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — loader `ensureQueryData(getListTodosQueryOptions())`;
      `useSuspenseQuery`; layout per spec ("Hello {firstName}!", date, "Add task +",
      "To-do" / "Completed" sections, empty state copy and illustration).
- [ ] **Step 4: Run** `make fe-check` — Expected: green.
- [ ] **Step 5: Commit** — `feat(frontend): todo list screen`

---

### Task 3: Quick actions and optimistic toggle/delete

**Files:**

- Create: `frontend/src/routes/_authenticated/-components/TodoQuickActions.tsx`,
  `frontend/e2e/list.spec.ts`
- Modify: `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.ts`,
  `frontend/src/routes/_authenticated/-components/TodoItem.tsx`
- Test: `frontend/src/routes/_authenticated/-components/TodoQuickActions.test.tsx`,
  `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.test.tsx` (extend)

**Interfaces:**

- Produces: `useSetCompletionMutation(key: string)` → `mutate({completed})`;
  `useDeleteTodoMutation(key: string)` → `mutate()`. Both: `cancelQueries`, snapshot,
  patch the list cache, rollback + `toast.error(getErrorMessage(e))` on error, settle
  rule from Global Constraints (plan 05 extends them to the detail cache).
  `TodoQuickActions({todo, onToggle, onDelete})` — plan 05 adds "Edit".

- [ ] **Step 1: Failing tests**

```ts
// TodoQuickActions: open → "Complete" (open todo) / "Mark as incomplete" (completed), "Delete"
// TodoQuickActions: Escape closes; outside click closes; item click calls handler; trigger click does not navigate
// hooks: toggle → item moves to completed immediately; server 500 → moves back + toast
// hooks: delete → removed immediately; server 500 → back + toast
// hooks: two quick toggles with the first response delayed → requests sent in order; final cache = last intent; no intermediate flip
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — shadcn `DropdownMenu` (Base UI), trigger `icon-more.svg`,
      "Delete" in danger color; hooks used inside `TodoItem` (one instance per todo).
- [ ] **Step 4: E2E** `list.spec.ts` — create two todos → `ZEN00001`, `ZEN00002` → complete
      one → under "Completed" → delete it → gone after reload; pending state: delay
      `**/api/todos` by 1 s via `page.route` → pending UI visible; return 500 → error state,
      "Try again" recovers (spec 01 AC 8).
- [ ] **Step 5: Run** `make fe-check && make e2e` — Expected: green.
- [ ] **Step 6: Commit** — `feat(frontend): quick actions with optimistic toggle and delete`
