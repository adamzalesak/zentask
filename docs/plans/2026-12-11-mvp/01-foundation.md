# 01 — Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A running stack (Symfony API + PostgreSQL via `docker compose up`, React shell
via `npm start` from the root) with Problem Details, CSRF, OpenAPI, buses incl. domain
events, a generated API client, the design system, and every quality gate wired into
`make check` and CI.

**Architecture:** `backend/` Symfony 7.4 on FrankenPHP, root `compose.yaml`; the scaffold
moves to `frontend/` as an npm workspace (Vite + TanStack Router/Query + shadcn/Base UI +
Tailwind v4), proxying `/api` to `:8000`. See ADRs 0001–0016.

**Tech Stack:** PHP 8.4, Symfony 7.4, Doctrine, Messenger, NelmioApiDoc, PostgreSQL 18,
PHPUnit, PHPStan, PHP-CS-Fixer; React 19, TanStack Router/Query, orval, Tailwind v4,
shadcn (Base UI), Jest, Playwright.

**Spec:** `docs/specs/2026-12-11-mvp/01-foundation.md` (+ `README.md` there)

## Global Constraints

See [README.md](README.md#global-constraints-apply-to-every-task-of-every-plan). In addition:

- API published on `http://localhost:8000`; Swagger UI `/api/doc`, JSON `/api/doc.json`.
- Session cookie `ZENTASK_SESSID`, `HttpOnly`, `SameSite=Lax`, `Secure` from
  `SESSION_COOKIE_SECURE` (default `false`), `gc_maxlifetime` 604800.
- CSRF token id `api`; header `X-CSRF-Token`; listener on `kernel.request` priority
  **64** (after the session listener at 128, before the router at 32 and the firewall
  at 8).
- Query client: `staleTime` 30 000 ms; retry once only for `status 0` or ≥ 500.
- Router: `defaultPreload: 'intent'`, `defaultPreloadStaleTime: 0`, `defaultPendingMs: 300`,
  `defaultPendingMinMs: 300`.
- `tsconfig.json`: keep the scaffold's options; add only `baseUrl`/`paths` (`@/*`).
  Change `module`/`moduleResolution` only if `npm run typecheck` fails without it, and
  record the failing import in the README.

## Review Focus

1. **Clean clone, no PHP on host:** `docker compose up` alone must work — no bind mount,
   no host `vendor/`, no Flex-generated compose files in `backend/`. → Task 1 step 8.
2. **CSRF before routing and auth:** a POST to a non-existent `/api/...` path without a
   token gets `403`, not `404`. → Task 3 test.
3. **Prod error leakage:** `500` in prod has no exception message. → Task 2 test.
4. **Sessions table vs. migrations diff:** `doctrine:migrations:diff` proposes nothing. →
   Task 3 step 7.
5. **The brief's commands from the root after the move:** `npm install`, `npm start`,
   `npm test`, `npm run lint`, `npm run format:check`, `npm run typecheck`. → Task 4
   step 3 and Task 7.

---

### Task 1: Backend skeleton, Docker runtime, test database

**Files:**

- Create: `backend/` (Symfony skeleton), `backend/Dockerfile`,
  `backend/docker/entrypoint.sh`, `backend/.env` (dev defaults), `backend/.env.test`,
  `compose.yaml`, `compose.dev.yaml`, `Makefile`, `backend/tests/SmokeTest.php`
- Modify: `.gitignore` (`backend/vendor/`, `backend/var/`)

**Interfaces:**

- Produces: `make up` (`docker compose up -d --build --wait`), `make dev`
  (`$(DC_DEV) up -d --build --wait`), `make down`, `make sh`, `make be-test` (depends on
  `dev`).

- [ ] **Step 1: Create the skeleton without local PHP**

```bash
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/app -w /app composer:2 \
  create-project symfony/skeleton:"7.4.*" backend
cd backend
C='docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/app -w /app composer:2 composer'
eval $C config extra.symfony.docker false     # no Flex compose files in backend/
eval $C config platform.php 8.4.0             # resolve for the runtime PHP
eval $C require symfony/orm-pack symfony/security-bundle symfony/validator \
  symfony/serializer-pack symfony/messenger symfony/uid symfony/rate-limiter \
  symfony/clock nelmio/api-doc-bundle symfony/twig-bundle symfony/asset
eval $C require --dev symfony/test-pack dama/doctrine-test-bundle symfony/process
```

Expected: `backend/composer.lock`, `backend/bin/console`; no `backend/compose*.yaml`.

- [ ] **Step 2: Dockerfile (multi-stage) and entrypoint** — base
      `dunglas/frankenphp:1-php8.4`; `install-php-extensions pdo_pgsql opcache zip` (add
      `intl` only if something requires it); Composer from `composer:2`; `SERVER_NAME=:80`.
      Target `dev`: code via bind mount. Target `prod`: copy `backend/`,
      `composer install --no-dev --optimize-autoloader`, `APP_ENV=prod`,
      `bin/console cache:warmup`, `bin/console assets:install public`. Entrypoint:
      `composer install` if `vendor/` is missing; wait for DB (`bin/console dbal:run-sql -q
"SELECT 1"` loop, max 60 s); `doctrine:migrations:migrate --no-interaction
--allow-no-migration`; `exec` the image's default command.
- [ ] **Step 3: Compose files** — `compose.yaml`: `database` (`postgres:18-alpine`,
      `POSTGRES_DB/USER/PASSWORD=app`, volume `db_data:/var/lib/postgresql`, healthcheck
      `pg_isready -U app -d app`); `php` (build `backend/` target `prod`, ports `8000:80`,
      `DATABASE_URL=postgresql://app:app@database:5432/app?serverVersion=18&charset=utf8`,
      `APP_ENV=prod`, `depends_on: database: condition: service_healthy`, healthcheck
      `curl -s -o /dev/null http://localhost/` — any HTTP answer counts; Task 3 switches
      it to `curl -fsS http://localhost/api/doc.json`). `compose.dev.yaml`: `php` target
      `dev`, volume `./backend:/app`, `APP_ENV=dev`.
- [ ] **Step 4: Doctrine config** — attribute mapping `dir: '%kernel.project_dir%/src'`,
      `prefix: 'App'`; `schema_filter: '~^(?!sessions$)~'`; keep the recipe's
      `when@test.dbal.dbname_suffix`. Enable the DAMA extension in `phpunit.dist.xml`.
- [ ] **Step 5: Smoke test**

```php
public function test_database_is_reachable(): void
{
    self::bootKernel();
    self::assertSame(1, (int) self::getContainer()->get(Connection::class)->fetchOne('SELECT 1'));
}
```

- [ ] **Step 6: `make be-test`** — depends on `dev`; creates the test DB
      (`doctrine:database:create --if-not-exists --env=test`), migrates it, runs
      `bin/phpunit`. Run it — Expected: `OK (1 test`.
- [ ] **Step 7: Commit** — `feat(backend): symfony skeleton with frankenphp + postgres compose stack`
- [ ] **Step 8: Clean-clone check (after the commit)** — `make down`;
      `docker builder prune -af`; `git clone . /tmp/zt-clean && cd /tmp/zt-clean && time docker compose up -d --build --wait`
      — Expected: healthy in < 5 min; `curl -s -o /dev/null -w '%{http_code}' localhost:8000/`
      prints a status. `docker compose down -v`; remove the clone.

---

### Task 2: Problem Details, buses, domain events

**Files:**

- Create: `backend/src/Shared/Problem/{ProblemException,ProblemResponseFactory,ApiExceptionListener}.php`,
  `backend/src/Shared/Bus/{Command,Query,CommandBus,QueryBus,EventBus}.php`,
  `backend/src/Shared/Domain/RecordsDomainEvents.php`,
  `backend/config/packages/messenger.yaml`
- Test: `backend/tests/Unit/Shared/ApiExceptionListenerTest.php`,
  `backend/tests/Unit/Shared/RecordsDomainEventsTest.php`

**Interfaces:**

- Produces: README "Shared names" rows marked 01. Handlers use
  `#[AsMessageHandler(bus: 'command.bus' | 'query.bus' | 'event.bus')]`.

- [ ] **Step 1: Failing tests** (listener: build an `ExceptionEvent` for `/api/x`, invoke,
      inspect the response)

```php
test_problem_exception_maps_to_its_status_and_type()          // 409 '/problems/test-conflict', content-type application/problem+json
test_handler_failed_exception_is_unwrapped_recursively()      // HandlerFailedException(… HandlerFailedException(… TestConflict)) → 409
test_not_found_http_exception_maps_to_not_found()             // 404 '/problems/not-found'
test_method_not_allowed_maps_to_405()                         // '/problems/method-not-allowed'
test_unsupported_media_type_maps_to_415()                     // '/problems/unsupported-media-type'
test_bad_request_maps_to_malformed_request()                  // BadRequestHttpException → 400 '/problems/malformed-request'
test_validation_failure_maps_to_422_with_violations()         // HttpException(422, previous: ValidationFailedException) → violations [{field:'title', message:'…'}]
test_unknown_exception_in_prod_hides_details()                // debug=false → 500 '/problems/internal-error', no 'detail'
test_non_api_path_is_ignored()                                // '/' → no response set
// RecordsDomainEventsTest
test_release_returns_recorded_events_once()                   // record A, B → release [A, B]; release again → []
```

(`TestConflict` is a fixture `ProblemException` in `tests/`.)

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Implement** the problem classes and listener
      (`#[AsEventListener(event: 'kernel.exception')]`, only paths starting `/api`, `detail`
      only when `kernel.debug`), the trait, and the buses: `messenger.yaml` with
      `default_bus: command.bus`; `command.bus` middleware `doctrine_transaction`;
      `query.bus`; `event.bus` with `default_middleware: {enabled: true, allow_no_handlers: true}`.
      Wrappers use `HandleTrait` with `#[Target(...)]`; `EventBus::publish` dispatches each
      event (no result).
- [ ] **Step 4: Run** `make be-test` — Expected: PASS.
- [ ] **Step 5: Commit** — `feat(backend): problem details, command/query/event buses`

---

### Task 3: Sessions in PostgreSQL, CSRF, OpenAPI

**Files:**

- Create: `backend/migrations/Version*_sessions.php`,
  `backend/src/Auth/Csrf/{GetCsrfTokenController,CsrfTokenListener,CsrfTokenInvalid,CsrfTokenView}.php`,
  `backend/src/Shared/OpenApi/ProblemView.php`, `backend/config/packages/nelmio_api_doc.yaml`,
  `backend/config/routes/nelmio_api_doc.yaml`
- Modify: `backend/config/packages/framework.yaml`, `backend/.env`, `compose.yaml`
  (healthcheck)
- Test: `backend/tests/Api/ApiTestCase.php`, `backend/tests/Api/Foundation/FoundationApiTest.php`

**Interfaces:**

- Produces: `GET /api/auth/csrf` (operationId `getCsrfToken`) → `CsrfTokenView {token}`;
  `ApiTestCase` (README); OpenAPI security schemes `session` (apiKey, cookie
  `ZENTASK_SESSID`) and `csrf` (apiKey, header `X-CSRF-Token`); schema `Problem`.

- [ ] **Step 1: Failing API tests**

```php
test_csrf_endpoint_returns_token_and_starts_session()  // 200, token non-empty; a session cookie is set with httponly and samesite=lax
                                                       // (name is MOCKSESSID under the test env's mock storage — assert flags, not the name)
test_unsafe_request_without_token_is_rejected()        // POST /api/does-not-exist, no header → 403 '/problems/csrf-token-invalid' (not 404)
test_unsafe_request_with_wrong_token_is_rejected()     // header 'nope' → 403
test_get_does_not_require_token()                      // GET /api/auth/csrf without header → 200
test_unknown_api_route_returns_problem()               // GET /api/nope → 404 '/problems/not-found'
test_openapi_document_declares_security_schemes()      // GET /api/doc.json → components.securitySchemes has 'session','csrf'; info.title 'Zentask API'
```

- [ ] **Step 2: Run** `make be-test` — Expected: FAIL.
- [ ] **Step 3: Session storage** — `PdoSessionHandler` service with `%env(DATABASE_URL)%`
      (it accepts `postgresql://` URLs); migration creates `sessions (sess_id VARCHAR(128)
PRIMARY KEY, sess_data BYTEA NOT NULL, sess_lifetime INTEGER NOT NULL, sess_time
INTEGER NOT NULL)` + index on `sess_lifetime`; cookie settings from Global Constraints.
      Keep the test env's mock session storage.
- [ ] **Step 4: CSRF** — token via `CsrfTokenManagerInterface::getToken('api')` (ensure `api`
      is **not** in `framework.csrf_protection.stateless_token_ids`); `CsrfTokenListener`
      `#[AsEventListener(event: 'kernel.request', priority: 64)]` for `/api/*` with POST,
      PUT, PATCH, DELETE; throws `CsrfTokenInvalid` (403, `csrf-token-invalid`).
- [ ] **Step 5: Nelmio** — area `default` path pattern `^/api(?!/doc)`, info title
      "Zentask API", security schemes as above, `ProblemView`; Swagger UI and JSON routes
      in all environments. `compose.yaml` healthcheck → `curl -fsS http://localhost/api/doc.json`.
- [ ] **Step 6: Run** `make be-test` — Expected: PASS.
- [ ] **Step 7:** `make sh` → `bin/console doctrine:migrations:diff` — Expected: "No
      changes detected".
- [ ] **Step 8: `make openapi`** — `$(DC_DEV) exec -T php bin/console nelmio:apidoc:dump --format=json > openapi.json`
      (client generation is appended in Task 5). Commit `openapi.json`.
- [ ] **Step 9: Commit** — `feat(backend): db sessions, csrf protection and openapi docs`

---

### Task 4: npm workspace and frontend shell

**Files:**

- Move (`git mv`): `src/`, `public/`, `index.html`, `vite.config.ts`, `tsconfig.json`,
  `@types/`, `jest.config.js`, `babel.config.js`, `.eslintrc.json`, `.eslintignore`,
  `.prettierrc`, `.prettierignore`, `package.json` → `frontend/`
- Create: root `package.json`, `.nvmrc`, `frontend/src/styles/theme.css`,
  `frontend/src/components/ui/*` (shadcn CLI),
  `frontend/src/components/{Logo,FormField,PendingState,QueryErrorState}.tsx`,
  `frontend/src/lib/{utils,format-today}.ts`, `frontend/src/assets/logo.svg` (from the
  prototype)
- Delete: `frontend/src/theme/tokens.ts`, `frontend/src/GlobalStyles.tsx`,
  `frontend/src/pages/`
- Modify: `frontend/package.json`, `frontend/vite.config.ts`, `frontend/tsconfig.json`,
  `frontend/jest.config.js`, `frontend/src/setupTests.ts`, `frontend/src/i18n/en.json`
- Test: `frontend/src/lib/format-today.test.ts`, `frontend/src/components/FormField.test.tsx`,
  `frontend/src/components/QueryErrorState.test.tsx`

**Interfaces:**

- Produces: root `package.json`:
  `{"private": true, "workspaces": ["frontend"], "engines": {"node": ">=22.18.0"}, "overrides": {"typescript": "^5.9.3", "react": "^19.2.0", "react-dom": "^19.2.0"}}`
  (npm reads `overrides` only from the root — `react-helmet-async` peers on React ≤ 18) with
  scripts `start`, `test`, `lint`, `format:check`, `typecheck`, `eslint`, `prettify`,
  `generate:api`, `test:e2e`, each `npm run <name> -w frontend`. `frontend/package.json`
  named `zentask-frontend`, `engines.node >=22.18.0`, without `overrides`.
  Components: `formatToday(date: Date): string`; `FormField({label, htmlFor, required?, error?, children})`
  (renders `*` when required, error text with `id`, passes `aria-invalid` /
  `aria-describedby` to the control); `PendingState()`; `QueryErrorState({error, onRetry})`;
  `Logo()` (`<img alt="Zentask">`); primitives Button (`variant: 'primary' | 'ghost' |
'danger'`, pill radius), Checkbox (round), Card, Input, Textarea, Label, DropdownMenu,
  Alert, Toaster (sonner).

- [ ] **Step 1: Workspace move** — `git mv` the files above; write root `package.json` and
      `.nvmrc` (`22`); remove the root `package-lock.json` and run `npm install` at the root
      (one lockfile at the root).
- [ ] **Step 2: Run from the root** — delete every `node_modules`, `npm install` (must succeed
      without `--legacy-peer-deps`), then `npm run lint && npm run format:check && npm run typecheck && npm test`
      — Expected: green, unchanged behaviour (existing Welcome test passes).
- [ ] **Step 3:** `npm start` from the root serves `http://localhost:5173`. Commit —
      `chore: move frontend into an npm workspace`.
- [ ] **Step 4: Tooling** (in `frontend/`) — install `tailwindcss @tailwindcss/vite` and
      dev `@testing-library/user-event`; `npx shadcn@latest init --base base`; Vite:
      tailwind plugin, `@` alias, `server.proxy['/api'] = 'http://localhost:8000'`;
      tsconfig per Global Constraints; Jest: `moduleNameMapper` for `^@/(.*)$`, `\.svg$`,
      `\.css$`, `testPathIgnorePatterns: ['/node_modules/', '/e2e/']`.
- [ ] **Step 5: Failing tests**

```ts
expect(formatToday(new Date("2026-12-11T10:00:00Z"))).toBe("11 December 2026");
// FormField: required → '*' visible; error → text visible and the input has aria-invalid="true"
// QueryErrorState: shows getErrorMessage(error); user-event click "Try again" → onRetry called once
```

- [ ] **Step 6: Run** `npm test` — Expected: FAIL.
- [ ] **Step 7: Implement** `theme.css` (ADR 0010: `@theme` tokens 1:1 from `tokens.ts`,
      shadcn variables mapped, body base styles, 760 px container); shadcn components
      `button checkbox card input textarea label dropdown-menu alert sonner`, restyled to
      the prototype CSS; app components; delete the scaffold files and the Welcome test;
      i18n keys (`common.mandatory` = "The field is mandatory", `common.tryAgain` = "Try
      again", …).
- [ ] **Step 8: Run** `npm run lint && npm run format:check && npm run typecheck && npm test`
      from the root — Expected: green.
- [ ] **Step 9: Commit** — `feat(frontend): tailwind + shadcn design system, remove scaffold placeholders`

---

### Task 5: API client, router and query client

**Files:**

- Create: `frontend/orval.config.ts`, `frontend/src/api/{api-error,csrf,http}.ts`,
  `frontend/src/api/generated/` (generated), `frontend/src/lib/{get-error-message,query-client}.ts`,
  `frontend/src/router.tsx`, `frontend/src/main.tsx`, `frontend/src/routes/__root.tsx`,
  `frontend/src/routes/index.tsx` (temporary placeholder: logo; replaced in plan 02)
- Delete: `frontend/src/index.tsx`, `frontend/src/App.tsx`
- Modify: `frontend/package.json` (`generate:api`), `frontend/vite.config.ts` (router
  plugin before react), `frontend/index.html`, `Makefile` (`openapi` also runs
  `npm run generate:api`), `frontend/.eslintignore`/`.prettierignore`
  (`src/api/generated`, `src/routeTree.gen.ts`)
- Test: `frontend/src/api/http.test.ts`, `frontend/src/api/csrf.test.ts`,
  `frontend/src/lib/get-error-message.test.ts`, `frontend/src/lib/query-client.test.ts`

**Interfaces:**

- Consumes: `openapi.json` (Task 3).
- Produces: README rows marked 01. orval: `input: '../openapi.json'`, output
  `src/api/generated/zentask.ts`, client `react-query`, `httpClient: 'fetch'`, mutator
  `customFetch`, `override.fetch.includeHttpResponseReturnType: false` (functions resolve
  to the body type). Router context `{queryClient: QueryClient}`.

- [ ] **Step 1: Failing tests**

```ts
// http.test.ts and csrf.test.ts start with /** @jest-environment node */ and mock global.fetch with real Response objects
test("adds X-CSRF-Token to POST/PUT/DELETE, not to GET");
test("fetches the token first when none is cached");
test(
  "two parallel first unsafe requests trigger exactly one /api/auth/csrf fetch",
);
test(
  "on 403 /problems/csrf-token-invalid refreshes the token and retries exactly once",
);
test("second csrf failure is thrown as ApiError(403)");
test("problem JSON becomes ApiError with status, type, title, violations");
test(
  'non-JSON error body becomes ApiError with that status and type "about:blank"',
);
test("network failure becomes ApiError with status 0");
test("204 resolves to undefined");
// get-error-message: one case per ProblemType + status 0 + plain Error + unknown value
expect(
  getErrorMessage(new ApiError({ status: 0, type: "network", title: "" })),
).toBe("Cannot reach the server. Check your connection.");
// query-client
expect(shouldRetry(0, apiError(500))).toBe(true);
expect(shouldRetry(1, apiError(500))).toBe(false);
expect(shouldRetry(0, apiError(0))).toBe(true);
expect(shouldRetry(0, apiError(404))).toBe(false);
```

- [ ] **Step 2: Run** `npm test` — Expected: FAIL.
- [ ] **Step 3: Implement** api-error, csrf (module-memory cache, memoised in-flight
      promise, raw `fetch('/api/auth/csrf', {credentials: 'same-origin'})`), http mutator,
      get-error-message (`errors.*` flat keys), query-client.
- [ ] **Step 4: Router** — install `@tanstack/react-router @tanstack/router-plugin
@tanstack/react-query` (+ devtools as dev deps); `router.tsx` with Global Constraints
      options, `defaultPendingComponent: PendingState`, `defaultErrorComponent` that renders
      `QueryErrorState` and on retry calls `useQueryErrorResetBoundary().reset()` then
      `router.invalidate()`; `main.tsx` mounts `QueryClientProvider`, `RouterProvider`,
      `Toaster`, `HelmetProvider`, i18n; root `notFoundComponent` redirects to `/`.
- [ ] **Step 5: Generate** — `make openapi` — Expected: `frontend/src/api/generated/zentask.ts`
      exports `getCsrfToken`.
- [ ] **Step 6: Run** `make fe-check` (defined in Task 6; until then the four npm scripts);
      `npm start` → the placeholder renders; `fetch('/api/auth/csrf')` in devtools returns
      `{token}` through the proxy.
- [ ] **Step 7: Commit** — `feat(frontend): orval api client, router and query client`

---

### Task 6: Backend static gates and drift checks

**Files:**

- Create: `backend/phpstan.dist.neon`, `backend/.php-cs-fixer.dist.php`
- Modify: `Makefile`, backend sources as required by findings

**Interfaces:**

- Produces: `make be-cs`, `make be-stan`, `make be-check` (= `dev` + cs + stan + test +
  `openapi-check`), `make openapi-check` (schema only), `make client-check` (orval
  output only), `make fe-check`.

- [ ] **Step 1:** require-dev `phpstan/phpstan phpstan/phpstan-strict-rules
phpstan/phpstan-doctrine phpstan/phpstan-symfony phpstan/extension-installer
friendsofphp/php-cs-fixer`; PHPStan `level: max`, paths `src tests`, Symfony container
      XML and Doctrine object-manager loader configured; CS-Fixer `@Symfony` over
      `src tests migrations`.
- [ ] **Step 2: Run** `make be-stan be-cs` — fix every finding (no baseline).
- [ ] **Step 3: Drift targets** — `openapi-check`: dump to a temp file, `diff -u openapi.json <tmp>`.
      `client-check` (compares with the working tree, so it passes before a commit):
      `tmp=$(mktemp -d); cp -R frontend/src/api/generated "$tmp/"; npm run generate:api; diff -r "$tmp/generated" frontend/src/api/generated`.
      Prove `openapi-check` bites: change a route summary → non-zero exit; revert.
- [ ] **Step 4: `make fe-check`** = `npm run lint && npm run format:check && npm run typecheck && npm test && make client-check`.
- [ ] **Step 5: Run** `make be-check fe-check` — Expected: green.
- [ ] **Step 6: Commit** — `chore: phpstan max, php-cs-fixer and drift checks`

---

### Task 7: Playwright, CI, README, AGENTS.md

**Files:**

- Create: `frontend/playwright.config.ts`, `frontend/e2e/smoke.spec.ts`,
  `frontend/tsconfig.node.json`, `.github/workflows/ci.yml`
- Modify: `frontend/package.json` (`test:e2e`; `typecheck` also checks
  `tsconfig.node.json`), `Makefile` (`e2e`, `check`), `README.md`, `AGENTS.md`,
  `.gitignore`, `frontend/.eslintignore`/`.prettierignore` (`playwright-report/`,
  `test-results/`)

**Interfaces:**

- Produces: `make e2e` (depends on `up` — the prod stack — plus a cookie check:
  `curl -si localhost:8000/api/auth/csrf | grep -iE 'set-cookie: ZENTASK_SESSID=.*httponly.*samesite=lax'`),
  `make check` = `be-check`, `fe-check`, `e2e` run sequentially.
  `tsconfig.node.json` covers `vite.config.ts`, `orval.config.ts`, `playwright.config.ts`,
  `e2e/` with `"module": "esnext", "moduleResolution": "bundler", "types": ["node"]` (new file;
  the scaffold `tsconfig.json` is unaffected).

- [ ] **Step 1: Failing E2E** — `smoke.spec.ts`: visit `/`, expect
      `getByRole('img', {name: 'Zentask'})` visible. Config: chromium only, `baseURL`
      `http://localhost:5173`, `webServer: {command: 'npm start', url: 'http://localhost:5173', reuseExistingServer: true}`.
- [ ] **Step 2: Run** `npx playwright install chromium && make e2e` — Expected: PASS.
- [ ] **Step 3: Verify** `npm test` runs no `e2e/` file, `npm run typecheck` covers
      `tsconfig.node.json`.
- [ ] **Step 4: CI** — jobs `backend` (`make be-check`), `frontend` (`npm ci`,
      `make fe-check`), `e2e` (`npm ci`, `npx playwright install --with-deps chromium`,
      `make e2e`, upload `frontend/playwright-report/` on failure); Node from `.nvmrc`;
      on push and PR.
- [ ] **Step 5: README** — update the banner image path to
      `./frontend/src/assets/readme/banner.png`; top section: prerequisites (Docker, Node ≥ 22.18 / `.nvmrc`),
      quick start (`docker compose up`, `npm install && npm start`), URLs (app, API,
      Swagger UI), `openapi.json` location and `make openapi`, all gates, layout and link
      to `docs/`, deliberate deviations (npm workspace layout; shadcn instead of the
      Chakra recommendation — say explicitly that the prototype's hand-off note was read
      and why we diverge; tokens moved to CSS; first/last name at registration; Edit in
      quick actions; any tsconfig change with its reason). Keep the original brief below
      a separator.
- [ ] **Step 6: AGENTS.md** — layout (`backend/`, `frontend/`, `docs/`), tokens in
      `frontend/src/styles/theme.css`, `make` commands, "read `docs/README.md` first",
      definition of done.
- [ ] **Step 7: Run** `make check` — Expected: green.
- [ ] **Step 8: Commit** — `chore: playwright, ci workflow, readme and agents guide`; push;
      CI green.
