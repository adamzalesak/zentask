# Zentask MVP — implementation plans

One plan per feature of [`docs/specs/2026-12-11-mvp/`](../../specs/2026-12-11-mvp/README.md),
executed strictly in order. Each plan ends with a working, submittable app.

| Plan                                                                                       | Spec                                                           |
| ------------------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| [01-foundation](01-foundation.md)                                                          | [01](../../specs/2026-12-11-mvp/01-foundation.md)              |
| [02-accounts-and-sessions](02-accounts-and-sessions.md)                                    | [02](../../specs/2026-12-11-mvp/02-accounts-and-sessions.md)   |
| [03-todo-creation-and-keys](03-todo-creation-and-keys.md)                                  | [03](../../specs/2026-12-11-mvp/03-todo-creation-and-keys.md)  |
| [04-todo-list](04-todo-list.md)                                                            | [04](../../specs/2026-12-11-mvp/04-todo-list.md)               |
| [05-todo-detail-and-editing](05-todo-detail-and-editing.md)                                | [05](../../specs/2026-12-11-mvp/05-todo-detail-and-editing.md) |
| [06-form-validation](06-form-validation.md) (after the MVP, branch `feat/form-validation`) | [ADR 0017](../../adr/0017-form-validation-generated-zod.md)    |

## Workflow

- **One branch `feat/mvp`** from `main` for all five plans. No pull requests.
- **One commit per task** (the commit step of each task), pushed after every task, so
  progress is visible remotely. Never squash, rebase published commits or force-push.
- After plan 05: run `make screenshots` and commit the images (see below), push, and stop.
  The author reviews the branch and the screenshots, then merges `feat/mvp` into `main`
  with a merge commit (no squash). The agent never merges.
- If the `superpowers` skills named in the plan headers are not available, execute the
  plan task by task directly: write the failing test, run it, implement, run the gates,
  commit.
- If a step cannot be completed (environment limits, an ADR conflict), commit what is
  done, write the blocker into `docs/plans/2026-12-11-mvp/BLOCKERS.md`, push, and stop.

### Screenshots

`frontend/e2e/screenshots.spec.ts` (tagged `@screenshots`, excluded from `make e2e`;
`make screenshots` runs only it against the prod stack) registers a user "Anette Black",
creates three todos (one with a long description, one completed) and saves full-page PNGs
at 1280×800 to `docs/screenshots/`: `01-login.png`, `02-register.png`, `03-list.png`,
`04-list-empty.png` (separate fresh user), `05-quick-actions.png` (menu open),
`06-detail.png`, `07-new.png`, `08-edit.png`, `09-not-found.png`,
`10-form-errors.png` (empty submit). Add it in plan 05 Task 4.

## Global constraints (apply to every task of every plan)

- ADRs in `docs/adr/` are binding. A task that would contradict one stops and raises it.
  ADRs are never edited during implementation; a needed change becomes a new ADR.
- Before using a library API you have not used in this repo yet, check its current docs
  (Context7). Versions: Symfony **7.4 LTS**, PHP **8.4**, PostgreSQL **18**
  (`postgres:18-alpine`), Node **≥ 22.18** (`.nvmrc` `22`), React 19, TanStack
  Router/Query latest, Tailwind v4, shadcn CLI latest with `--base base` (Base UI,
  package `@base-ui/react`), orval latest, Jest (existing), Playwright.
- **Layout**: npm workspaces. Root `package.json` = workspace manifest + proxy scripts;
  the React app lives in `frontend/` with its own configs. All frontend paths below are
  written from the repo root (`frontend/src/...`). `openapi.json` stays at the root.
- All PHP tooling runs in containers. `make` targets wrap
  `DC_DEV = docker compose -f compose.yaml -f compose.dev.yaml`; never assume local
  PHP/Composer.
- Backend namespace root `App\`, modules `Shared`, `Auth`, `User`, `Todo`; one folder per
  use case; invokable single-action controllers (ADR 0007). Query handlers on
  `query.bus`, commands on `command.bus`, domain events on synchronous `event.bus`
  (ADR 0016).
- **operationIds**: every controller declares its OpenAPI operation with an explicit
  `operationId` (e.g. `#[OA\Post(operationId: 'createTodo')]`). `openapi.json` must
  contain exactly the operationIds listed in the specs — orval derives all frontend names
  from them.
- Every error under `/api` is `application/problem+json` with
  `type: "/problems/<slug>"` (ADR 0013).
- After any backend task that changes the API: `make openapi` (dumps `openapi.json`,
  regenerates `frontend/src/api/generated/`) and commit both.
- Frontend copy goes through i18next (`frontend/src/i18n/en.json`) with **flat dotted
  keys** (`"errors.network": "…"`; the config sets `keySeparator: false`), English,
  verbatim from the prototype where the prototype has it.
- Frontend file placement: deepest common ancestor route, `-components/`, `-hooks/`,
  `-lib/` folders (ADR 0011). `frontend/src/components/` only for app-wide components.
- Frontend tests that need `fetch`/`Response` use `/** @jest-environment node */`;
  component tests use Testing Library + `@testing-library/user-event`.
- Definition of done per task: its tests pass; `make be-check` (backend tasks) or
  `make fe-check` (frontend tasks) green; committed with a conventional-commit message
  ending with the repository's co-author trailer.

## Shared names (used across plans — do not rename)

**Backend**

| Name                                        | Kind / signature                                                                                                                                                                                                                                                                                              | Plan  |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- |
| `App\Shared\Bus\Command`                    | interface, `@template TResult`                                                                                                                                                                                                                                                                                | 01    |
| `App\Shared\Bus\Query`                      | interface, `@template TResult`                                                                                                                                                                                                                                                                                | 01    |
| `App\Shared\Bus\CommandBus::dispatch`       | `@template T` `(Command<T> $command): T`                                                                                                                                                                                                                                                                      | 01    |
| `App\Shared\Bus\QueryBus::ask`              | `@template T` `(Query<T> $query): T`                                                                                                                                                                                                                                                                          | 01    |
| `App\Shared\Bus\EventBus::publish`          | `(object ...$events): void` — dispatches to `event.bus`                                                                                                                                                                                                                                                       | 01    |
| `App\Shared\Domain\RecordsDomainEvents`     | trait: `protected recordThat(object $event): void`, `releaseEvents(): list<object>`                                                                                                                                                                                                                           | 01    |
| `App\Shared\Problem\ProblemException`       | abstract, extends `\RuntimeException`; `slug(): string`, `status(): int`, `title(): string`, `violations(): list<array{field: string, message: string}>`                                                                                                                                                      | 01    |
| `App\Shared\Problem\ProblemResponseFactory` | `create(string $slug, int $status, string $title, ?string $detail = null, list<array{field: string, message: string}> $violations = []): JsonResponse`                                                                                                                                                        | 01    |
| `App\Shared\OpenApi\ProblemView`            | OpenAPI schema class for the problem document                                                                                                                                                                                                                                                                 | 01    |
| `App\Auth\UserView`                         | `{username, firstName, lastName}`, `static fromUser(User): self`                                                                                                                                                                                                                                              | 02    |
| `App\User\Domain\User`                      | entity; `getId(): Uuid`; records `UserRegistered`                                                                                                                                                                                                                                                             | 02    |
| `App\User\Domain\UserRegistered`            | `final readonly class UserRegistered { public function __construct(public Uuid $userId) {} }`                                                                                                                                                                                                                 | 02    |
| `App\User\Domain\UserRepository`            | `get(Uuid): User`, `findByUsername(string): ?User`, `add(User): void`, `flush(): void`                                                                                                                                                                                                                        | 02    |
| `App\Todo\Domain\Todo`                      | aggregate root                                                                                                                                                                                                                                                                                                | 03    |
| `App\Todo\Domain\TodoRepository`            | `getByOwnerAndKey(Uuid $ownerId, string $key): Todo` (throws `TodoNotFound`), `listByOwner(Uuid $ownerId): list<Todo>`, `add(Todo): void`, `remove(Todo): void`                                                                                                                                               | 03    |
| `App\Todo\Domain\TodoKeySequenceRepository` | `getForUpdate(Uuid $ownerId): TodoKeySequence`, `add(TodoKeySequence): void`                                                                                                                                                                                                                                  | 03    |
| `App\Todo\TodoView`                         | `{key, title, description, completed, completedAt, createdAt, updatedAt}`, `static fromTodo(Todo): self`                                                                                                                                                                                                      | 03    |
| `App\Tests\Api\ApiTestCase`                 | base `WebTestCase`: `csrfToken(): string`, `json(string $method, string $uri, ?array $body = null, bool $csrf = true): array{status: int, body: array<mixed>}`, `registerAndLogin(?string $username = null): string` (random username when null; returns it). `setUp()` clears the `cache.rate_limiter` pool. | 01/02 |

**Frontend** (paths under `frontend/src/`)

| Name                                                   | Signature                                                                                                                                                                        | Plan     |
| ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| `api/api-error.ts` `ApiError`                          | `class ApiError extends Error {status: number; type: string; title: string; detail?: string; violations: Violation[]}` (`status 0` = network)                                    | 01       |
| `api/api-error.ts` `ProblemType`                       | `as const` map slug → `/problems/<slug>`                                                                                                                                         | 01       |
| `api/csrf.ts`                                          | `ensureCsrfToken(): Promise<string>` (memoises the in-flight request), `refreshCsrfToken(): Promise<string>`, `resetCsrfToken(): void` — raw `fetch`, never the generated client | 01       |
| `api/http.ts` `customFetch`                            | `<T>(url: string, init?: RequestInit) => Promise<T>` (orval mutator)                                                                                                             | 01       |
| `api/generated/zentask.ts`                             | orval output; names derive from the specs' `operationId`s                                                                                                                        | 01+      |
| `lib/get-error-message.ts` `getErrorMessage`           | `(error: unknown) => string`                                                                                                                                                     | 01       |
| `lib/format-today.ts` `formatToday`                    | `(date: Date) => string`                                                                                                                                                         | 01       |
| `lib/query-client.ts`                                  | `createQueryClient(options?: {onUnauthorized?: () => void}): QueryClient`, `shouldRetry(failureCount: number, error: unknown): boolean`                                          | 01/02    |
| `lib/me-query.ts` `meQueryOptions`                     | `() => QueryOptions<UserView>` — the only way to read `me`                                                                                                                       | 02       |
| `lib/violations.ts` `toFieldErrors`                    | `(error: unknown) => Record<string, string>`                                                                                                                                     | 02       |
| `routes/-lib/safe-redirect.ts` `safeRedirect`          | `(value: unknown) => string`                                                                                                                                                     | 02       |
| `routes/_authenticated/-hooks/use-todo-mutations.ts`   | `useCreateTodoMutation()`, `useSetCompletionMutation(key)`, `useDeleteTodoMutation(key)`, `useUpdateTodoMutation(key)` — per-todo hooks, `scope: {id: 'todo:' + key}`            | 03/04/05 |
| `routes/_authenticated/todos/-components/TodoForm.tsx` | `TodoForm({initial?, submitLabel, cancelLabel, onSubmit, pending, error?})`                                                                                                      | 03       |
