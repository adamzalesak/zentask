# 0007 — Backend structure: vertical slices, aggregates, Messenger buses

- Status: Accepted
- Date: 2026-12-11

## Context

We want high cohesion / low coupling (same principle as the frontend, ADR 0011), domain
invariants protected in one place, and a structure where a feature change touches one
folder — easy to review, including AI-written changes. Symfony's default is
layer-based folders (`Controller/`, `Entity/`, `Repository/`).

## Considered options

1. Default Symfony layer folders
2. **Feature modules with vertical slices per use case**
3. Hexagonal / full DDD layering (Domain / Application / Infrastructure)

## Decision

**Option 2**, with a shared domain model per module:

```
backend/src/
  Todo/
    Domain/              Todo (aggregate root), TodoKey (VO), TodoKeySequence (aggregate),
                         TodoRepository, TodoNotFound, KeyFormat (config)
    Features/            the use cases (slices), one folder each:
      CreateTodo/        CreateTodoController, CreateTodoCommand, CreateTodoHandler
      ListTodos/         ListTodosController, ListTodosQuery, ListTodosHandler
      GetTodo/  UpdateTodo/  DeleteTodo/  RestoreTodo/  SetTodoCompletion/
      PurgeDeletedTodos/ console command for cron (ADR 0019)
      OnUserRegistered/  StartKeySequence (event handler, ADR 0016)
    TodoInput.php        shared request body (CreateTodo, UpdateTodo)
    TodoView.php  TodoListView.php   shared response DTOs
  User/
    Domain/              User, UserRepository, UserRegistered (domain event)
    Features/Register/   RegisterController, RegisterInput, RegisterCommand, RegisterHandler
  Auth/
    Features/            Me/, Csrf/, Login/, Logout/
    UnauthenticatedEntryPoint.php  UserView.php
  Shared/                Messenger buses, domain-event trait, Problem Details, exception listener
```

- **Module layout**: `Domain/` (the model), `Features/` (the slices), and in the module
  root only what several slices share (input and view DTOs, the entry point).
- **Slices**: one folder per use case under `Features/` — invokable single-action controller (idiomatic
  Symfony), HTTP input DTO, command/query, handler. Symfony autowires anything under
  `src/`; Doctrine attribute mapping is pointed at `src/`.
- **Aggregates (rich domain model)**: no public setters; state changes only through
  intention-revealing methods (`rename`, `describe`, `complete`, `reopen`) that enforce
  invariants and throw domain exceptions. Doctrine hydrates private state via reflection.
  Invariants are specified in the design documents (`docs/specs/`).
- **Ownership** is enforced by querying through the owner
  (`TodoRepository::getByOwnerAndKey`) — another user's todo is indistinguishable
  from a non-existent one (`404`, never `403`), and is never loaded.
- **Symfony Messenger** as synchronous CQRS buses (MediatR-like):
  - `command.bus` — middleware `doctrine_transaction` (every command is atomic; key
    generation relies on it, ADR 0005).
  - `query.bus` — no transaction middleware.
  - `event.bus` — domain events, synchronous, handled inside the command's transaction
    (ADR 0016).
  - Thin typed wrappers `CommandBus::dispatch()` / `QueryBus::ask()` using
    `HandleTrait`, with PHPStan `@template` generics so return types are known
    statically.
  - The exception listener **unwraps `HandlerFailedException`** (recursively — events
    dispatched from a command handler nest it) to map domain
    exceptions to HTTP (otherwise everything becomes 500).
  - No `validation` middleware: HTTP input is validated by `#[MapRequestPayload]`
    (→ 422 and documented in OpenAPI), domain invariants by aggregates. A third layer
    would be redundant.
- Controller responsibilities only: map `Input` + authenticated user → command/query,
  dispatch, return the result with the status code. Todo handlers return read models
  (`TodoView`); `RegisterHandler` returns the `User`, because the controller needs the
  entity for `Security::login()` before mapping it to `UserView`.

### Messenger trade-offs (accepted)

| Pro                                                            | Con (mitigation)                                                         |
| -------------------------------------------------------------- | ------------------------------------------------------------------------ |
| Middleware pipeline: transactions, later logging/audit/metrics | Indirection: no "go to definition" (slice colocation, `debug:messenger`) |
| Explicit command/query separation                              | `mixed` results (typed wrappers + PHPStan generics)                      |
| Handlers independent of HTTP (CLI reuse, testability)          | Wrapped exceptions (unwrap in listener)                                  |
| Path to async/events (`event.bus`, transports) by config       | Small runtime overhead (negligible)                                      |

## Rejected

- **Layer folders** — every feature spread across 5 folders; low cohesion.
- **Hexagonal** — ports/adapters ceremony with no payoff for a CRUD domain; slows live
  extension.
- **Direct handler calls** — simpler, but loses the middleware pipeline.

## Consequences

- Deviates from Symfony's folder convention; mitigated by keeping Symfony's naming
  inside each slice, so a Symfony developer recognises every file type.
- `maker` bundle output must be moved into slices manually (or not used).
