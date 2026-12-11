# 01 — Foundation

Everything the user-facing features stand on. Not a user feature itself; first
increment, after which the stack runs, errors and CSRF work end to end, the frontend
shell renders, and every quality gate runs.

ADRs: [0001](../../adr/0001-backend-framework-symfony.md),
[0002](../../adr/0002-persistence-postgresql.md),
[0004](../../adr/0004-csrf-protection.md),
[0006](../../adr/0006-code-first-openapi.md),
[0007](../../adr/0007-backend-vertical-slices.md),
[0008](../../adr/0008-runtime-frankenphp-compose.md),
[0009](../../adr/0009-ui-shadcn-base-ui.md),
[0010](../../adr/0010-design-tokens-in-css.md),
[0011](../../adr/0011-frontend-routing-and-structure.md),
[0012](../../adr/0012-data-loading-and-mutations.md),
[0013](../../adr/0013-api-errors-problem-details.md),
[0014](../../adr/0014-testing-and-quality-gates.md)

## Scope

**Runtime**

- `compose.yaml` (root): `database` + `php` services; API on `http://localhost:8000`.
  Migrations run on start.
- `compose.dev.yaml`: bind mount + `APP_ENV=dev`, used for live editing and all backend
  gates.
- Env config with dev defaults committed in `backend/.env`: `DATABASE_URL`,
  `APP_SECRET`, `SESSION_COOKIE_SECURE=false` (todo key variables arrive in feature 03).

**Backend shared infrastructure**

- `command.bus` / `query.bus` and their typed wrappers; synchronous `event.bus` and the
  `RecordsDomainEvents` trait (ADR 0016).
- Problem Details for every error under `/api`, including unknown routes
  (`404 not-found`), wrong method (`405 method-not-allowed`), wrong content type
  (`415 unsupported-media-type`), malformed JSON (`400 malformed-request`) and
  unhandled exceptions (`500 internal-error`, no details outside dev).
- Sessions stored in PostgreSQL (`sessions` table via migration; excluded from Doctrine
  schema diff). Session cookie `ZENTASK_SESSID`, `HttpOnly`, `SameSite=Lax`, `Secure`
  from env.
- CSRF: token endpoint + request listener for all unsafe `/api` methods.
- OpenAPI: Swagger UI at `/api/doc`, JSON at `/api/doc.json` (available in prod), info
  title "Zentask API"; session cookie and `X-CSRF-Token` declared as security schemes.
  Export committed as `openapi.json` at the repo root.

**Frontend shell** (all paths relative to `frontend/`; the scaffold moves there as an npm
workspace, see the MVP README)

- Tailwind v4 + `src/styles/theme.css` (tokens from `tokens.ts` 1:1, shadcn semantic
  variables mapped onto them); `tokens.ts`, `GlobalStyles.tsx`, `src/pages/` removed.
- shadcn primitives in `src/components/ui/`, styled to the prototype: Button (variants
  primary, ghost, danger; pill radius), Checkbox (round), Card, Input, Textarea, Label,
  DropdownMenu, Alert, Toaster. Icons from `src/assets/icons/`.
- App components used everywhere: `Logo`, `FormField` (label, mandatory marker,
  error text), `PendingState`, `QueryErrorState`.
- TanStack Router with root route, `notFound` → redirect to `/`, router context
  `{queryClient}`, `defaultPreload: 'intent'`, `defaultPreloadStaleTime: 0`, default
  pending component (`pendingMs` 300, `pendingMinMs` 300) and default error component
  ("Try again" → `router.invalidate()`).
- TanStack Query client: `staleTime` 30 s, `refetchOnWindowFocus`, retry once only for
  `status 0` or ≥ 500.
- API client: orval generates types + query options + hooks from `openapi.json`
  into `src/api/generated/`; one fetch mutator attaches the CSRF header to unsafe
  methods (fetching the token first if absent), converts any non-2xx or network failure
  into `ApiError {status, type, title, detail?, violations?}`, retries once after
  refreshing the token on `403 /problems/csrf-token-invalid`, returns `undefined` for
  `204`.
- Vite proxy `/api` → `http://localhost:8000`.
- Tested utilities: `getErrorMessage(error: unknown): string` (maps each problem type
  and network/unknown errors to a user-facing message) and `formatToday(date: Date): string` (`"11 December 2026"`).

**Quality gates & delivery**

- Backend: PHPStan max (+ strict, Doctrine, Symfony extensions), PHP-CS-Fixer
  (`@Symfony`), PHPUnit with a `*_test` PostgreSQL database.
- Frontend: existing lint/format/typecheck/Jest scripts keep passing; Jest ignores
  `e2e/`; generated files excluded from lint/format.
- Drift checks: regenerated `openapi.json` and regenerated `frontend/src/api/generated/`
  must equal the committed ones.
- Playwright configured (`e2e/`, chromium, `webServer` = `npm start`); first spec: the
  app shell renders (logo visible).
- `Makefile` targets per gate + `make check`; GitHub Actions jobs backend / frontend /
  e2e.
- `AGENTS.md` and `README.md` updated (setup, URLs, OpenAPI location, gates,
  deliberate deviations).

## Acceptance criteria

1. On a clean machine, `docker compose up` brings up the API and database within
   5 minutes with no manual steps; `npm install && npm start` **from the repo root**
   serves the app on `:5173`, which reaches the API through the proxy; `npm test`,
   `npm run lint`, `npm run format:check`, `npm run typecheck` work from the root.
2. `GET /api/auth/csrf` → `200 {token}` and starts a session (cookie with the flags
   above).
3. Any unsafe request to `/api/*` without a valid `X-CSRF-Token` → `403`
   `/problems/csrf-token-invalid`.
4. Unknown API route → `404` Problem Details; malformed JSON body → `400`; an unhandled
   exception → `500` without internal details (prod).
5. A domain exception thrown inside a Messenger handler reaches the client with its own
   status and type (not `500`).
6. `getErrorMessage` and `formatToday` are covered by Jest.
7. The fetch mutator attaches the CSRF header to unsafe methods only, retries exactly
   once on a stale token, and maps problem JSON, non-JSON errors and network failures
   to `ApiError`.
8. A slow route shows the pending state; a failed route load shows the error state with
   a working "Try again".
9. `make check` runs every gate green; CI runs the same on push.

## API (introduced here)

| Method | Path                        | operationId    | Success                   |
| ------ | --------------------------- | -------------- | ------------------------- |
| GET    | `/api/auth/csrf`            | `getCsrfToken` | 200 `{token: string}`     |
| GET    | `/api/doc`, `/api/doc.json` | —              | Swagger UI / OpenAPI JSON |

Problem document: `{type, title, status, detail?, violations?: {field, message}[]}`.
