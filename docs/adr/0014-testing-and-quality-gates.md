# 0014 — Testing & quality gates as deterministic fitness functions

- Status: Accepted
- Date: 2026-12-11

## Context

Code is largely produced by AI agents. Review alone does not scale; we want
**deterministic, automated checks** that fail loudly when code is wrong, runnable by
agents after every change and by CI on a clean machine (which is also the assignment's
"works on a clean machine" check).

## Decision

### Backend (run in the `php` container)

| Gate                  | Tool                                                                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Static analysis       | PHPStan, level `max`, + strict-rules, Doctrine & Symfony extensions                                                                             |
| Code style            | PHP-CS-Fixer (`@Symfony` ruleset)                                                                                                               |
| Domain unit tests     | PHPUnit — `Todo`, `TodoKey`, `TodoKeySequence` invariants, no DB                                                                                |
| API/integration tests | PHPUnit `WebTestCase` against real PostgreSQL (`*_test` DB): every endpoint — happy path, 422, 401, 403 (CSRF), 404 (foreign/missing todo), 409 |
| Concurrency test      | Parallel creates for one user in separate processes/connections → all keys unique and gap-free (ADR 0005)                                       |
| OpenAPI drift         | Regenerate schema, diff against committed `openapi.json`                                                                                        |

### Frontend (host)

| Gate                  | Tool                                                                                      |
| --------------------- | ----------------------------------------------------------------------------------------- |
| Lint / format / types | existing `npm run lint`, `format:check`, `typecheck` (typed routes + generated API types) |
| Unit tests            | Jest — utilities (e.g. `getErrorMessage(ApiError)`, `formatToday`)                        |
| Component tests       | Jest + Testing Library — quick-actions menu, form validation, optimistic toggle rollback  |
| Client drift          | Regenerate orval output, diff against `src/api/generated/`                                |

### End-to-end

**Playwright** (`e2e/`) against the real stack (compose + Vite): register → create →
toggle → edit → delete → logout → login; and data isolation between two users.

### Running

- `make check` at the repo root runs every gate; individual targets per gate.
- GitHub Actions runs the same targets on every push: backend job, frontend job, e2e job.

## Consequences

- PHPUnit runs with Symfony's mock session storage (test env), so the PostgreSQL
  session handler and the real cookie name are covered by E2E and a `curl` check
  against the prod stack, not by PHPUnit.

- **Definition of done** for every agent task: tests for the change written and passing;
  the relevant `make` gates green (`openapi-check` when the API changed); no ADR
  contradicted (a needed change is proposed as a new ADR); README updated when setup or
  reviewer-visible behaviour changed.
- Concurrency is tested with parallel **processes** (console command), not HTTP:
  one user's HTTP requests are serialised by the session lock and would not exercise the
  row lock.
- The orval drift check runs in the frontend CI job (needs Node); the backend job checks
  only the schema. Jest ignores `e2e/`.
- E2E adds ~a minute to CI; acceptable for the confidence it gives on the full flow.
