# 02 — Accounts & Sessions Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Register (first name, last name, username, password), log in, log out, `me`,
protected routes and the authenticated layout.

**Architecture:** `User` module (entity recording `UserRegistered`, `Register` slice) and
`Auth` module (Symfony `json_login`, custom success/failure handlers, logout route +
listener, 401 entry point, `Me` query). Frontend: guest routes `/login`, `/register`;
pathless `_authenticated` layout route with the guard and topbar.

**Tech Stack:** as plan 01.

**Spec:** `docs/specs/2026-12-11-mvp/02-accounts-and-sessions.md`

## Global Constraints

See [README.md](README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- Username: input lowercased on register and login; stored lowercased; 3–32 chars
  `[a-z0-9._-]` after lowercasing. Password 8–128. First/last name trimmed, 1–50.
- Login throttling: 5 attempts per minute per username+IP → `429 too-many-login-attempts`.
- Same `401 invalid-credentials` response for unknown user and wrong password.
- Symfony clears the CSRF token storage on login (`SessionAuthenticationStrategy`
  migrate) and logout (session invalidation) — no custom listener; the client refetches.
- `access_control` is deny-by-default under `/api`: `^/api/doc` and
  `^/api/auth/(csrf|login|register|logout)$` are `PUBLIC_ACCESS`, then `^/api` requires
  `IS_AUTHENTICATED`.

## Review Focus

1. **Concurrent duplicate registration** → unique violation becomes `409`, not `500`. →
   Task 2 handler unit test.
2. **Logout via cross-site GET** (SameSite=Lax allows top-level GET) must not log out. →
   Task 3 test: `GET /api/auth/logout` → 405, session survives.
3. **Open redirect** (`//evil.com`, `/\evil.com`, `https://…`). → Task 4 `safeRedirect`
   tests.
4. **Redirect loop on guest routes** when `me` returns 401. → Task 5 test: visiting
   `/login` logged-out performs exactly one `/api/auth/me` request.
5. **Whitespace-only names** fail validation. → Task 2 API test.

---

### Task 1: User entity, firewall, `me`

**Files:**

- Create: `backend/src/User/Domain/{User,UserRepository,UserRegistered}.php`, migration,
  `backend/src/Auth/{UserView,UnauthenticatedEntryPoint}.php`,
  `backend/src/Auth/Me/{GetMeController,GetMeQuery,GetMeHandler}.php`
- Modify: `backend/config/packages/security.yaml`
- Test: `backend/tests/Unit/User/UserTest.php`, `backend/tests/Api/Auth/MeApiTest.php`

**Interfaces:**

- Produces: `User::register(string $firstName, string $lastName, string $username, string $passwordHash, \DateTimeImmutable $now): self`
  (generates `Uuid::v7()`, trims names, lowercases username, records
  `UserRegistered($id)`; uses `RecordsDomainEvents`); getters `getId()`, `getUsername()`,
  `getFirstName()`, `getLastName()`; implements `UserInterface`,
  `PasswordAuthenticatedUserInterface`. `UserRepository implements UserLoaderInterface`
  (`loadUserByIdentifier` lowercases). `GetMeQuery(Uuid $userId)` implements
  `Query<UserView>`; `GET /api/auth/me` (`getMe`).

- [ ] **Step 1: Failing tests**

```php
// UserTest
test_register_lowercases_username_and_trims_names()  // ('  Anette ', ' Black ', 'Anette', …) → 'Anette', 'Black', 'anette'
test_register_records_user_registered()              // releaseEvents() == [new UserRegistered($user->getId())]
// MeApiTest
test_me_without_session_returns_401_problem()        // 401 '/problems/unauthenticated'
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** — entity (table `app_user`, unique index on `username`),
      migration via `doctrine:migrations:diff`, repository; firewall `main` (`lazy: true`,
      provider `entity: {class: App\User\Domain\User}` without `property`,
      `entry_point: App\Auth\UnauthenticatedEntryPoint`); `access_control` per Global
      Constraints.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(auth): user entity, firewall and me endpoint`

---

### Task 2: Register

**Files:**

- Create: `backend/src/User/Register/{RegisterController,RegisterInput,RegisterCommand,RegisterHandler}.php`,
  `backend/src/User/Domain/UsernameTaken.php`
- Test: `backend/tests/Api/Auth/RegisterApiTest.php`, `backend/tests/Unit/User/RegisterHandlerTest.php`

**Interfaces:**

- Consumes: `User::register`, `UserRepository`, `CommandBus`, `EventBus`, `ApiTestCase`.
- Produces: `RegisterCommand(string $firstName, string $lastName, string $username, string $plainPassword)`
  implements `Command<User>`; `POST /api/auth/register` (`register`) → `201 UserView`,
  logged in via `Security::login($user, 'json_login', 'main')`;
  `ApiTestCase::registerAndLogin()`.

- [ ] **Step 1: Failing tests**

```php
test_register_creates_account_and_logs_in()          // 201 {username:'anette', firstName:'Anette', lastName:'Black'}; GET me → 200
test_register_lowercases_username()                  // 'Anette' → 'anette'
test_register_rejects_taken_username_in_any_casing() // 'anette' then 'ANETTE' → 409 '/problems/username-taken'
test_register_validates_fields()                     // username 'ab', password 'short', firstName '   ' → 422, violation fields username, password, firstName
test_register_requires_csrf_token()                  // → 403
// RegisterHandlerTest
test_unique_violation_on_flush_becomes_username_taken()
test_handler_publishes_released_events()             // EventBus spy receives UserRegistered after the flush
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** — `RegisterInput` constraints (`NotBlank(normalizer: 'trim')`,
      `Length`, `Regex('/^[A-Za-z0-9._-]{3,32}$/')`); handler: `findByUsername` check →
      hash → `User::register` → `add` → `flush()` inside try/catch translating
      `UniqueConstraintViolationException` to `UsernameTaken` → `EventBus::publish(...$user->releaseEvents())`
      → return user. Controller: 201. The flush **before** publishing is required: reactions
      insert rows referencing the user by scalar id (ADR 0016), so Doctrine cannot order the
      inserts itself. `EventBus` is not `final` so the test can spy on it.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(auth): registration`

---

### Task 3: Login, logout, throttling

**Files:**

- Create: `backend/src/Auth/Login/{LoginController,LoginInput,LoginSuccessHandler,LoginFailureHandler,InvalidCredentials,TooManyLoginAttempts}.php`,
  `backend/src/Auth/Logout/{LogoutController,LogoutResponseListener}.php`
- Modify: `backend/config/packages/security.yaml`
- Test: `backend/tests/Api/Auth/LoginLogoutApiTest.php`

**Interfaces:**

- Produces: `POST /api/auth/login` (`login`; `LoginInput` documents the body; the
  controller runs only for non-JSON requests and throws `415 unsupported-media-type`);
  `POST /api/auth/logout` (`logout`; route `api_auth_logout`, `methods: ['POST']`; body
  never executed — the firewall handles it) → `204`.

- [ ] **Step 1: Failing tests**

```php
test_login_with_any_username_casing()                 // register 'anette'; login 'ANETTE' → 200 UserView
test_wrong_password_and_unknown_user_look_identical() // both 401, identical bodies, '/problems/invalid-credentials'
test_login_without_password_is_400()                  // {username} only → 400 '/problems/malformed-request'
test_form_encoded_login_is_415()                      // application/x-www-form-urlencoded → 415
test_sixth_attempt_within_a_minute_is_throttled()     // 5× wrong → 401; 6th → 429 '/problems/too-many-login-attempts'
test_old_csrf_token_is_rejected_after_login()         // token before login; POST with it after login → 403
test_logout_destroys_session()                        // 204; GET me → 401
test_logout_without_session_returns_204()
test_logout_via_get_is_405_and_keeps_session()        // GET /api/auth/logout → 405; GET me → 200
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** — `json_login` (`check_path: api_auth_login`,
      `username_path: username`, `password_path: password`, success/failure handlers),
      `login_throttling: {max_attempts: 5, interval: '1 minute'}`,
      `logout: {path: api_auth_logout}`; `LogoutResponseListener` on `LogoutEvent` sets
      `204`; failure handler maps `TooManyLoginAttemptsAuthenticationException` → 429,
      anything else → 401.
- [ ] **Step 4: Run** `make be-test` — Expected: PASS. `make openapi`.
- [ ] **Step 5: Commit** — `feat(auth): login, logout and login throttling`

---

### Task 4: Login & register screens

**Files:**

- Create: `frontend/src/routes/login.tsx`, `frontend/src/routes/register.tsx`,
  `frontend/src/routes/-components/{AuthLayout,AuthForm}.tsx`,
  `frontend/src/components/PasswordInput.tsx`, `frontend/src/routes/-lib/safe-redirect.ts`,
  `frontend/src/lib/violations.ts`
- Modify: `frontend/src/i18n/en.json`
- Test: `frontend/src/routes/-lib/safe-redirect.test.ts`, `frontend/src/lib/violations.test.ts`,
  `frontend/src/components/PasswordInput.test.tsx`,
  `frontend/src/routes/-components/AuthForm.test.tsx`

**Interfaces:**

- Consumes: generated `register`, `login`, `getGetMeQueryKey`; `meQueryOptions` (Task 5 —
  create `frontend/src/lib/me-query.ts` here already);
  `refreshCsrfToken`; `FormField`.
- Produces: `safeRedirect(value: unknown): string` — returns the value only if it is a
  string starting with `/`, not matching `/^\/[\/\\]/`, without control characters; else
  `'/'`. `toFieldErrors(error: unknown): Record<string, string>` (first message per
  field). `AuthForm({mode: 'login' | 'register', onSubmit, pending, error})`. `/login`
  search schema `{redirect?: string}`.

- [ ] **Step 1: Failing tests**

```ts
expect(safeRedirect("/todos/new")).toBe("/todos/new");
expect(safeRedirect("//evil.com")).toBe("/");
expect(safeRedirect("/\\evil.com")).toBe("/");
expect(safeRedirect("https://evil.com")).toBe("/");
expect(safeRedirect(undefined)).toBe("/");
expect(
  toFieldErrors(apiError(422, [{ field: "username", message: "Too short" }])),
).toEqual({
  username: "Too short",
});
expect(toFieldErrors(new Error("x"))).toEqual({});
// PasswordInput: toggle switches type and aria-label "Show password" ↔ "Hide password"
// AuthForm(register): empty submit → four "The field is mandatory", onSubmit not called
// AuthForm(register): error ApiError 409 username-taken → form-level alert with its message
// AuthForm(login): error ApiError 401 → form-level alert
// AuthForm: pending → submit button disabled (double submit impossible)
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — screens per spec (prototype `creds()` markup and copy;
      register adds First name / Last name above Username; no prototype banner). On
      success: `await refreshCsrfToken()`, `queryClient.setQueryData(getGetMeQueryKey(), user)`,
      `navigate({to: safeRedirect(search.redirect)})`. Guest `beforeLoad`:
      `fetchQuery(meQueryOptions())` resolves → `redirect({to: '/'})`; `ApiError`
      401 → stay. The placeholder `routes/index.tsx` stays until Task 5.
- [ ] **Step 4: Run** `make fe-check` — Expected: green.
- [ ] **Step 5: Commit** — `feat(frontend): login and register screens`

---

### Task 5: Authenticated layout, topbar, logout, session expiry

**Files:**

- Create: `frontend/src/routes/_authenticated.tsx`, `frontend/src/routes/_authenticated/index.tsx`
  (temporary: "Hello {firstName}!" + date; the list arrives in plan 03/04),
  `frontend/src/routes/_authenticated/-components/Topbar.tsx`,
  `frontend/src/routes/_authenticated/-lib/initials.ts`, `frontend/e2e/auth.spec.ts`
- Delete: `frontend/src/routes/index.tsx` (placeholder)
- Modify: `frontend/src/lib/query-client.ts`, `frontend/src/main.tsx`,
  `frontend/e2e/smoke.spec.ts` (`/` now redirects to `/login`)
- Test: `frontend/src/routes/_authenticated/-lib/initials.test.ts`,
  `frontend/src/routes/_authenticated/-components/Topbar.test.tsx`,
  `frontend/src/lib/query-client.test.ts` (extend)

**Interfaces:**

- Produces: `initials(firstName: string, lastName: string): string`;
  `createQueryClient({onUnauthorized})` — query and mutation caches call it for an
  `ApiError` 401 **unless** the query's `meta.skipUnauthorizedRedirect` is true.
  `frontend/src/lib/me-query.ts` `meQueryOptions()` wraps
  `getGetMeQueryOptions({query: {meta: {skipUnauthorizedRedirect: true}}})` and is the
  only way the app reads `me` (the guards handle 401 themselves). `main.tsx` wires
  `onUnauthorized` to `queryClient.clear()` + navigate to
  `/login?redirect=<location.href path+search>`. `_authenticated` `beforeLoad`: ensure
  `me`; 401 → `redirect({to: '/login', search: {redirect: location.href}})`.

- [ ] **Step 1: Failing tests**

```ts
expect(initials("Anette", "Black")).toBe("AB");
expect(initials("élise", "ørsted")).toBe("ÉØ");
// Topbar: shows "Anette Black" and "AB"; "Log out" → logout() then queryClient.clear() then navigate to /login
// query-client: query rejecting with ApiError(401) → onUnauthorized once; with meta.skipUnauthorizedRedirect → not called; ApiError(404) → not called
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** — layout per spec; logout: `await logout()`,
      `queryClient.clear()`, `resetCsrfToken()`, navigate to `/login`.
- [ ] **Step 4: E2E** `auth.spec.ts` — register a random user → "Hello {firstName}!" →
      open `/login` → lands on `/` (AC 6) → log out → `/login`; back button shows no
      greeting → log in with the uppercased username → greeting; visiting `/login` while
      logged out issues exactly one `/api/auth/me` request (`page.on('request')`).
- [ ] **Step 5: Run** `make fe-check && make e2e` — Expected: green.
- [ ] **Step 6: Commit** — `feat(frontend): authenticated layout, topbar and logout`
