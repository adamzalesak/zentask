# Form Validation Implementation Plan

> Iteration [`2026-12-11-form-validation`](../specs/2026-12-11-form-validation.md).
> Written as plan 06 of the MVP folder, before the implementation; moved here when
> every iteration got its own folder.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Client-side form validation driven by Zod schemas that orval generates from
`openapi.json`, forms on TanStack Form, `/login`'s search params validated with Zod — with
unchanged user-facing behaviour.

**Architecture:** Backend constraints → Nelmio → `openapi.json` → orval (`client: 'zod'`) →
`frontend/src/api/generated/*.zod.ts` → thin `frontend/src/lib/form-schemas.ts` (trim,
not-blank, i18n messages, limits read from the generated schemas) → TanStack Form
validators. See [ADR 0017](../adr/0017-form-validation-generated-zod.md).

**Tech Stack:** as plan 01, plus `zod` (v4), `@tanstack/react-form`.

**Spec:** [the iteration spec](../specs/2026-12-11-form-validation.md),
[ADR 0017](../adr/0017-form-validation-generated-zod.md); behaviour of the forms
as specified in `docs/specs/2026-12-11-mvp/02-accounts-and-sessions.md` and
`03-todo-creation-and-keys.md` / `05-todo-detail-and-editing.md` (unchanged).

## Global Constraints

See [the MVP plans' README](2026-12-11-mvp/README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- Branch `feat/form-validation` from `main`; one commit per task, pushed; no PR; the author
  merges (README "Workflow" otherwise applies).
- `zod` **v4**; check orval's and TanStack Form's current docs (Context7) for the Zod
  version they target and the exact config options before writing code.
- **No limit is written by hand in the frontend.** Every number (200, 5000, 50, 8, 128,
  the username pattern) comes from the generated schemas. `TITLE_MAX` / `DESCRIPTION_MAX`
  in `TodoForm.tsx` are deleted.
- The server stays authoritative; client validation must never be **stricter** than the
  server (it may be equal).
- User-facing behaviour, copy and existing tests stay as they are; tests are adapted only
  where they referenced removed internals.

## Review Focus

1. **Limits apply to trimmed values** (server uses `normalizer: 'trim'`): a title of 200
   characters plus surrounding spaces is valid. → Task 2 test.
2. **Length counts code points, like Symfony `Length`** (Zod counts UTF-16 units): a title
   of 200 emoji is valid. → Task 2 test.
3. **Drift is real, not cosmetic:** the form limit equals the generated schema's
   `maxLength`, not a constant. → Task 2 test reads the limit from the generated schema.
4. **Anchored username pattern:** `"ab!cd"` (substring `cd` would match an unanchored
   pattern) is invalid on the client. → Task 1 backend test + Task 2 test.
5. **Junk search params** (`/login?redirect[]=x`, `?redirect=//evil.com`) never crash the
   route and never redirect off-site. → Task 4 test.

---

### Task 1: Anchored patterns in the OpenAPI contract

**Files:**

- Modify: `backend/src/User/Register/RegisterInput.php`, `openapi.json`,
  `frontend/src/api/generated/` (regenerated)
- Test: `backend/tests/Api/Foundation/OpenApiContractTest.php`

**Interfaces:**

- Produces: `components.schemas.RegisterInput.properties.username.pattern` =
  `^[A-Za-z0-9._-]{3,32}$`.

- [ ] **Step 1: Failing test**

```php
test_every_exported_pattern_is_anchored()   // GET /api/doc.json; every schema property 'pattern' starts with '^' and ends with '$'
test_constraints_are_exported()             // TodoInput.title.maxLength 200, description.maxLength 5000;
                                            // RegisterInput.password minLength 8 / maxLength 128; firstName/lastName maxLength 50
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL (pattern is exported without anchors:
      Nelmio uses the constraint's HTML pattern, which drops them).
- [ ] **Step 3: Implement** — add `#[OA\Property(pattern: '^[A-Za-z0-9._-]{3,32}$')]` to
      `username` (keep the `Assert\Regex` as the server rule).
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `fix(api): export anchored username pattern in openapi`

---

### Task 2: Generated Zod schemas and form schemas

**Files:**

- Modify: `frontend/orval.config.ts` (second output), `frontend/package.json` (`zod`),
  `frontend/src/i18n/en.json`
- Create: `frontend/src/api/generated/*.zod.ts` (generated), `frontend/src/lib/form-schemas.ts`
- Test: `frontend/src/lib/form-schemas.test.ts`

**Interfaces:**

- Consumes: the generated request-body schemas — names derive from the operationIds
  (orval's default is `<operationId>Body`, e.g. `createTodoBody`, `updateTodoBody`,
  `registerBody`, `loginBody`; use whatever the generated file exports).
- Produces (`form-schemas.ts`):
  - `todoFormSchema` — `{title: string; description: string}` (form values; description
    as an empty string when blank),
  - `registerFormSchema` — `{firstName, lastName, username, password}`,
  - `loginFormSchema` — `{username, password}`,
  - `toTodoInput(values): TodoInput` — `description` `''` → `null`, values sent untrimmed.
  - Rules added on top of the generated schemas, nothing else: trim before checking;
    blank after trim → `common.mandatory`; length measured in code points
    (`Array.from(value).length`) against the generated `maxLength`/`minLength`;
    messages through i18next (`form.tooLong` "Use at most {{max}} characters.",
    `form.tooShort`, `form.invalidUsername` — reuse the server's wording).

- [ ] **Step 1: orval** — add output `zentaskZod` (`client: 'zod'`, same `input`, target
      `src/api/generated/zentask.zod.ts`, `fileExtension: '.zod.ts'` if needed); install
      `zod@^4`; `npm run generate:api`. Expected: the `.zod.ts` file exports body schemas
      with `.max(200)`, `.max(5000)`, `.min(8)`, the anchored regex.
- [ ] **Step 2: Failing tests**

```ts
// limits come from the generated schema, not constants
expect(maxLengthOf(createTodoBody, 'title')).toBe(200);
expect(todoFormSchema.safeParse({title: 'a'.repeat(201), description: ''}).success).toBe(false);
// trimmed limits and code points (Review Focus 1, 2)
expect(
  todoFormSchema.safeParse({
    title: ' ' + 'a'.repeat(200) + ' ',
    description: '',
  }).success
).toBe(true);
expect(todoFormSchema.safeParse({title: '😀'.repeat(200), description: ''}).success).toBe(true);
// blank after trim → mandatory message
expect(firstError(todoFormSchema, {title: '   ', description: ''}, 'title')).toBe(
  'The field is mandatory'
);
expect(todoFormSchema.safeParse({title: 'x', description: 'a'.repeat(5001)}).success).toBe(false);
// register
expect(
  registerFormSchema.safeParse({
    firstName: 'A',
    lastName: 'B',
    username: 'ab!cd',
    password: '12345678',
  }).success
).toBe(false);
expect(
  registerFormSchema.safeParse({
    firstName: 'A',
    lastName: 'B',
    username: 'anette',
    password: 'short',
  }).success
).toBe(false);
// toTodoInput
expect(toTodoInput({title: ' x ', description: '  '})).toEqual({
  title: ' x ',
  description: null,
});
```

- [ ] **Step 3: Run** `npm test` — Expected: FAIL.
- [ ] **Step 4: Implement** `form-schemas.ts` (helpers `maxLengthOf`/`minLengthOf` read the
      generated schema's string checks — Zod v4 exposes `maxLength`/`minLength` on string
      schemas; `firstError` is a test helper).
- [ ] **Step 5: Run** `make fe-check` — Expected: green (client drift check now covers the
      `.zod.ts` file too).
- [ ] **Step 6: Commit** — `feat(frontend): zod schemas generated from openapi for forms`

---

### Task 3: TodoForm on TanStack Form

**Files:**

- Modify: `frontend/src/routes/_authenticated/todos/-components/TodoForm.tsx`,
  `frontend/src/routes/_authenticated/todos/new.tsx`,
  `frontend/src/routes/_authenticated/todos/$key/edit.tsx`, `frontend/package.json`
  (`@tanstack/react-form`)
- Test: `frontend/src/routes/_authenticated/todos/-components/TodoForm.test.tsx`

**Interfaces:**

- Produces: `TodoForm({initial?: TodoFormValues, submitLabel, cancelLabel, onSubmit(input: TodoInput): Promise<void>})`
  — `useForm` with `validators: {onSubmit: todoFormSchema}`; the submit handler calls
  `onSubmit(toTodoInput(value))`; if it throws, `onSubmitAsync` returns
  `{fields: toFieldErrors(error), form: <getErrorMessage when no field errors>}` so server
  `422` violations appear under the fields. The submit button is disabled while
  `isSubmitting` (replaces the `pending` / `error` props).
  `new.tsx`: `onSubmit = async (input) => { await create.mutateAsync(input); await navigate({to: '/'}); }`.
  `edit.tsx` (optimistic): `onSubmit = async (input) => { update.mutate(input); await navigate({to: '/'}); }`.

- [ ] **Step 1: Adapt and extend tests** (behaviour must not change)

```ts
// empty / whitespace name → "The field is mandatory", onSubmit not called
// title of 201 chars → "Use at most 200 characters.", onSubmit not called
// onSubmit rejects with ApiError 422 [{field:'title', message:'Too long'}] → "Too long" under Task name
// onSubmit rejects with ApiError 500 → form-level alert with getErrorMessage text
// while onSubmit is pending → submit button disabled; double click → onSubmit called once
// edit mode: prefilled; clearing description submits description: null
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement**; keep `FormField` for markup (pass the field's first error).
- [ ] **Step 4: Run** `make fe-check` — Expected: green.
- [ ] **Step 5: Commit** — `refactor(frontend): todo form on tanstack form with generated schemas`

---

### Task 4: AuthForm on TanStack Form, Zod search params

**Files:**

- Modify: `frontend/src/routes/-components/AuthForm.tsx`, `frontend/src/routes/login.tsx`,
  `frontend/src/routes/register.tsx`
- Test: `frontend/src/routes/-components/AuthForm.test.tsx`,
  `frontend/src/routes/-lib/login-search.test.ts`

**Interfaces:**

- Produces: `AuthForm({mode, onSubmit(values): Promise<void>})` — `registerFormSchema` /
  `loginFormSchema` (login keeps only "mandatory" checks: a user may have registered under
  older rules); server errors as in Task 3. `routes/-lib/login-search.ts`
  `loginSearchSchema = z.object({redirect: z.string().transform(safeRedirect).optional().catch(undefined)})`,
  used by `/login`'s `validateSearch`; `safeRedirect` and its tests stay.

- [ ] **Step 1: Failing tests**

```ts
expect(loginSearchSchema.parse({redirect: '/todos/new'})).toEqual({
  redirect: '/todos/new',
});
expect(loginSearchSchema.parse({redirect: '//evil.com'})).toEqual({
  redirect: '/',
});
expect(loginSearchSchema.parse({redirect: ['x']})).toEqual({
  redirect: undefined,
});
expect(loginSearchSchema.parse({})).toEqual({});
// AuthForm(register): empty submit → four mandatory messages; username 'ab!cd' → username error; no onSubmit
// AuthForm(register): onSubmit rejects 409 username-taken → form-level alert
// AuthForm(login): onSubmit rejects 401 → form-level alert; pending → button disabled
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement**; delete now-unused `pending` / `error` plumbing in the routes.
- [ ] **Step 4: Run** `make check` — Expected: green (E2E unchanged: auth, list, todo-flow,
      isolation).
- [ ] **Step 5: Commit** — `refactor(frontend): auth form on tanstack form, zod search params`;
      push `feat/form-validation`; report.
