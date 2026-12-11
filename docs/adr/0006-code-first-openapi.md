# 0006 — API contract: code-first OpenAPI → committed schema → orval

- Status: Accepted
- Date: 2026-12-11

## Context

An OpenAPI schema is a required deliverable. Development is agile and done by one
team (one person + agents): API and frontend evolve together, there is no separate
FE/BE team needing an up-front contract.

## Considered options

1. **Code-first**: schema generated from controllers/DTOs (NelmioApiDocBundle)
2. Schema-first: hand-written `openapi.yaml`, implementation follows
3. Code-first + committed export + generated frontend client

## Decision

**Option 3.** Single source of truth is the **backend implementation**:

```
Symfony controllers + DTOs (attributes)
  → NelmioApiDocBundle
  → openapi.json (committed at repo root)
  → orval
  → src/api/generated/ (TS types + TanStack Query hooks/query options, committed)
```

- Swagger UI served at `http://localhost:8000/api/doc`, raw JSON at `/api/doc.json`.
- `openapi.json` is committed so reviewers can read the contract and the frontend can
  be generated without a running backend.
- orval generates types, `queryOptions` and hooks for TanStack Query, using a single
  custom fetch mutator (`src/api/http.ts`) that owns: same-origin `fetch`, CSRF header,
  JSON handling, mapping errors to a typed `ApiError` (ADR 0013).
- **Drift checks** (ADR 0014): regenerating the schema must produce no diff against
  the committed file; regenerating the client must produce no diff against
  `src/api/generated/`. A changed API that breaks the frontend fails `typecheck`.

## Rejected

- **Schema-first** — valuable when separate teams agree a contract in advance; here
  it would be a second source of truth prone to drift.
- **Code-first without committed export** — reviewers would need to run the backend to
  see the contract; frontend generation would depend on a running server.

## Consequences

- Schema quality depends on precise attributes (response models, status codes, error
  responses). Every endpoint documents its success schema and every problem status.
- The session cookie and the `X-CSRF-Token` header are declared as OpenAPI
  **security schemes**, not operation parameters, so generated functions do not take
  them as arguments — the mutator attaches the header.
- Generated code is excluded from eslint/prettier.
