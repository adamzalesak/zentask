# 03 — Todo Creation & Keys Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Todo aggregate, per-user key sequence started by a `UserRegistered` reaction,
`POST /api/todos` + `GET /api/todos`, a CLI create command with a deterministic
concurrency test, and the pessimistic "New task" screen.

**Architecture:** `Todo` module domain (`Todo`, `TodoKey`, `KeyFormat`,
`TodoKeySequence`), event handler `OnUserRegistered/StartKeySequence` on `event.bus`
(ADR 0016), `CreateTodo` slice on `command.bus` (lock sequence row → take number →
insert, ADR 0005), `ListTodos` on `query.bus`.

**Tech Stack:** as plan 01.

**Spec:** `docs/specs/2026-12-11-mvp/03-todo-creation-and-keys.md`

## Global Constraints

See [README.md](README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- `TODO_KEY_PREFIX` default `ZEN`, `^[A-Z]{1,10}$`; `TODO_KEY_DIGITS` default `5`, 1–12;
  invalid config throws a clear `\InvalidArgumentException` when `KeyFormat` is built.
- Title trimmed 1–200; description trimmed ≤ 5000, empty/whitespace → `null`.
- `TodoKeySequence` maps `ownerId` as a scalar `uuid` `#[Id]` (FK to `app_user` declared in
  the migration), not as a Doctrine association.

## Review Focus

1. **Users registered before this feature** have no sequence → creating a todo must not 500. → Task 1 migration backfill, verified in step 4 on a DB with an existing user.
2. **A failing reaction** must roll back the registration. → Task 1 test with a
   throwing fixture handler.
3. **Lock actually exercised** → Task 3 barrier test fails without `FOR UPDATE`.
4. **Number overflow** (`ZEN100000`). → Task 1 unit test.
5. **Whitespace-only title** treated as empty client-side (prototype trims). → Task 4
   form test.

---

### Task 1: Todo domain model and key sequence reaction

**Files:**

- Create: `backend/src/Todo/Domain/{Todo,TodoKey,KeyFormat,TodoKeySequence,TodoRepository,TodoKeySequenceRepository,TodoNotFound,InvalidTodo}.php`,
  `backend/src/Todo/OnUserRegistered/StartKeySequence.php`, migration
- Modify: `backend/config/services.yaml` (`KeyFormat` from env), `backend/.env`
  (`TODO_KEY_PREFIX=ZEN`, `TODO_KEY_DIGITS=5`), `backend/config/services_test.yaml`
  (fixture handler)
- Test: `backend/tests/Unit/Todo/{KeyFormatTest,TodoKeyTest,TodoKeySequenceTest,TodoTest}.php`,
  `backend/tests/Api/Todo/KeySequenceApiTest.php`,
  `backend/tests/Fixtures/ThrowOnUserRegistered.php` (`#[AsMessageHandler(bus: 'event.bus')]`,
  throws only while the static flag `ThrowOnUserRegistered::$enabled` is true;
  `services_test.yaml` registers `App\Tests\Fixtures\` with `autoconfigure: true`)

**Interfaces:**

- Produces:
  - `KeyFormat::__construct(string $prefix, int $digits)`.
  - `TodoKey::create(KeyFormat $format, int $number): self`, `toString(): string`.
  - `TodoKeySequence::start(Uuid $ownerId): self`, `take(): int`.
  - `Todo::create(User $owner, int $number, TodoKey $key, string $title, ?string $description, \DateTimeImmutable $now): self`
    (generates `Uuid::v7()`), `rename(string, \DateTimeImmutable)`,
    `describe(?string, \DateTimeImmutable)`, `complete(\DateTimeImmutable)`,
    `reopen(\DateTimeImmutable)`, getters incl. `getKey()`, `isCompleted()`.
  - `InvalidTodo` (422 `validation-failed` with a `title`/`description` violation),
    `TodoNotFound` (404 `not-found`).
  - `StartKeySequence` — `#[AsMessageHandler(bus: 'event.bus')]`, `__invoke(UserRegistered $event): void`
    adds `TodoKeySequence::start($event->userId)`.

- [ ] **Step 1: Failing unit tests**

```php
KeyFormatTest:       ('ZEN',5) ok; 'zen' / '' / 'TOOLONGPREFIX' / digits 0 / 13 → InvalidArgumentException
TodoKeyTest:         (ZEN,5,1) 'ZEN00001'; (ZEN,5,100000) 'ZEN100000'; (ABC,3,1) 'ABC001'; (ABC,3,1000) 'ABC1000'; number 0 → exception
TodoKeySequenceTest: start → take() 1, 2, 3
TodoTest:
  test_create_trims_title_and_nulls_blank_description()   // '  Buy milk ', " \n " → 'Buy milk', null
  test_blank_title_is_rejected()                           // '   ' → InvalidTodo, violation field 'title'
  test_title_over_200_and_description_over_5000_are_rejected()
  test_complete_is_idempotent_and_keeps_first_completed_at()
  test_reopen_clears_completed_at()
  test_state_changes_bump_updated_at()
```

- [ ] **Step 2: Failing API tests** (`KeySequenceApiTest`)

```php
test_registration_starts_a_key_sequence()           // register → todo_key_sequence row for the user, next_number 1
test_failing_reaction_rolls_back_registration()     // enable the flag (reset in tearDown); register 'boom' → 500; no app_user row 'boom'
```

- [ ] **Step 3: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 4: Implement** entities (table `todo`: unique `(owner_id, number)`,
      `(owner_id, key)`, FK cascade, index `owner_id`; table `todo_key_sequence`: PK
      `owner_id` uuid + FK cascade), `KeyFormat` service from `%env(TODO_KEY_PREFIX)%` /
      `%env(int:TODO_KEY_DIGITS)%`, repositories (`getForUpdate` uses
      `LockMode::PESSIMISTIC_WRITE`), `StartKeySequence`. Migration via diff, then append
      `INSERT INTO todo_key_sequence (owner_id, next_number) SELECT id, 1 FROM app_user ON CONFLICT DO NOTHING`.
      Verify the backfill: `make dev`, register a user via Swagger UI on the plan-02
      schema, run the migration, `SELECT` the row.
- [ ] **Step 5: Run** `make be-test` — Expected: PASS.
- [ ] **Step 6: Commit** — `feat(todo): domain model and key sequence started on registration`

---

### Task 2: CreateTodo and ListTodos

**Files:**

- Create: `backend/src/Todo/CreateTodo/{CreateTodoController,CreateTodoCommand,CreateTodoHandler}.php`,
  `backend/src/Todo/TodoInput.php` (shared request body of create and update),
  `backend/src/Todo/ListTodos/{ListTodosController,ListTodosQuery,ListTodosHandler}.php`,
  `backend/src/Todo/{TodoView,TodoListView}.php`
- Test: `backend/tests/Api/Todo/{CreateTodoApiTest,ListTodosApiTest}.php`

**Interfaces:**

- Produces: `CreateTodoCommand(Uuid $ownerId, string $title, ?string $description)`
  implements `Command<TodoView>`; `POST /api/todos` (`createTodo`) → `201` +
  `Location: /api/todos/{key}`. `ListTodosQuery(Uuid $ownerId)` implements
  `Query<TodoListView>`; `GET /api/todos` (`listTodos`). `TodoView::fromTodo` with
  `DATE_ATOM` dates.

- [ ] **Step 1: Failing API tests**

```php
test_first_todo_gets_first_key()             // 201, key 'ZEN00001', Location '/api/todos/ZEN00001', completed false
test_keys_are_sequential_per_user()          // 2nd → 'ZEN00002'; user B's first → 'ZEN00001'
test_deleted_number_is_not_reused()          // create 1, 2; remove #2 via repository; create → 'ZEN00003'
test_title_validation()                      // '' → 422 field 'title'; 201 chars → 422
test_requires_session_and_csrf()             // anonymous → 401; no csrf → 403
test_list_returns_only_own_todos_ordered_by_number()
test_response_has_no_internal_id()           // TodoView keys exactly: key,title,description,completed,completedAt,createdAt,updatedAt
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** — handler: `getForUpdate($ownerId)` → `take()` → build key →
      `Todo::create` → `add` → return view. Controller: `#[MapRequestPayload] TodoInput`,
      201 + `Location`.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(todo): create with per-user keys and list`

---

### Task 3: CLI create command and concurrency test

**Files:**

- Create: `backend/src/Todo/CreateTodo/CreateTodoConsoleCommand.php`
- Test: `backend/tests/Concurrency/KeyGenerationConcurrencyTest.php`

**Interfaces:**

- Produces: `bin/console app:todo:create <username> <title>` — dispatches
  `CreateTodoCommand`, prints the key.

- [ ] **Step 1: Failing test** — class annotated `#[SkipDatabaseRollback]` (DAMA); creates
      its user by dispatching `RegisterCommand` through `CommandBus` (commits the user and
      its sequence) and deletes the user in `tearDown` (FK cascade removes the rest).

```php
test_parallel_creates_yield_unique_gapless_keys()
// 1. on a separate DBAL connection: BEGIN; LOCK TABLE todo_key_sequence IN ACCESS EXCLUSIVE MODE;
// 2. start 12 Process('bin/console app:todo:create <user> "T$i" --env=test')
// 3. poll pg_locks until 12 backends wait on todo_key_sequence (timeout 20 s)
// 4. COMMIT on the barrier connection; wait for all processes; all exit 0
// 5. SELECT number FROM todo WHERE owner_id = :u ORDER BY number → [1..12]
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL (command missing).
- [ ] **Step 3: Implement** the console command.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS.
- [ ] **Step 5: Prove the test bites** — temporarily drop the lock mode in `getForUpdate`;
      run — Expected: FAIL (duplicate numbers / unique violation); restore.
- [ ] **Step 6: Commit** — `test(todo): deterministic concurrency test for key generation`

---

### Task 4: New task screen (pessimistic create)

**Files:**

- Create: `frontend/src/routes/_authenticated/todos/new.tsx`,
  `frontend/src/routes/_authenticated/todos/-components/TodoForm.tsx`,
  `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.ts`
- Modify: `frontend/src/routes/_authenticated/index.tsx` (loader
  `ensureQueryData(getListTodosQueryOptions())` + plain list `key — title`; the real list
  is plan 04), `frontend/src/i18n/en.json`
- Test: `frontend/src/routes/_authenticated/todos/-components/TodoForm.test.tsx`,
  `frontend/src/routes/_authenticated/-hooks/use-todo-mutations.test.tsx`

**Interfaces:**

- Consumes: generated `createTodo`, `getListTodosQueryKey`, `getListTodosQueryOptions`;
  `toFieldErrors`.
- Produces: `TodoForm({initial?: {title: string; description: string | null}, submitLabel, cancelLabel, onSubmit(values: {title: string; description: string | null}): void, pending: boolean, error?: unknown})`;
  `useCreateTodoMutation()` — `mutateAsync({title, description})`; `onSuccess` appends
  the returned todo to the list cache **only if that cache exists**
  (`setQueryData(key, old => old && …)`), then invalidates the list.

- [ ] **Step 1: Failing tests**

```ts
// TodoForm: name '   ' → "The field is mandatory", onSubmit not called
// TodoForm: title of 201 chars or description of 5001 chars → field error, onSubmit not called
// TodoForm: error ApiError 422 [{field:'title', message:'Too long'}] → "Too long" under Task name
// TodoForm: description '' submitted as null; title sent untrimmed
// TodoForm: pending → submit disabled
// use-todo-mutations: create success with loaded list → todo appended; without list cache → cache stays undefined
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — screen per spec (prototype `viewForm()`); on submit
      `await mutateAsync(values)` then `navigate({to: '/'})`; on error stay with
      field/form errors.
- [ ] **Step 4: Run** `make fe-check`; manual: create a todo → `/` lists `ZEN00001 — …`.
- [ ] **Step 5: Commit** — `feat(frontend): new task screen`
