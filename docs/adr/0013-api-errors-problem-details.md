# 0013 — API errors: RFC 9457 Problem Details

- Status: Accepted
- Date: 2026-12-11

## Context

The frontend must surface failures meaningfully and map validation errors to form
fields. Error shape should be uniform and documented in OpenAPI.

## Decision

All error responses are `application/problem+json` (RFC 9457, successor of RFC 7807):

```json
{
  "type": "/problems/validation-failed",
  "title": "Validation failed",
  "status": 422,
  "detail": "…",
  "violations": [{"field": "title", "message": "This value should not be blank."}]
}
```

- One `Shared` exception listener produces them (unwrapping Messenger's
  `HandlerFailedException`, ADR 0007).
- Problem types are stable relative URIs `/problems/<slug>`, defined once in the PHP enum
  `App\Shared\Problem\ProblemType`, which also carries each type's status and title
  (exceptions only name their type). It is exported to OpenAPI as an enum, so the
  frontend's type list is generated (ADR 0006) and its message map must cover every type
  to typecheck: `malformed-request` (400), `unauthenticated` (401),
  `invalid-credentials` (401), `forbidden` (403), `csrf-token-invalid` (403),
  `not-found` (404), `method-not-allowed` (405), `username-taken` (409),
  `unsupported-media-type` (415), `validation-failed` (422), `idempotency-key-reused`
  (422, ADR 0018), `too-many-login-attempts`
  (429, login throttling), `too-many-requests` (429, any other rate limit),
  `http-error` (any other HTTP status, kept as-is with its standard reason as `title`),
  `internal-error` (500).
- Request bodies are JSON only (`#[MapRequestPayload(acceptFormat: 'json')]`).
- 500 responses never leak exception messages or traces outside `APP_ENV=dev`.
- Every endpoint documents its possible problem responses in OpenAPI as
  `application/problem+json` (the `ProblemResponse` attribute), including 400/415 on
  endpoints with a JSON body.

## Consequences

- The frontend fetch mutator converts any non-2xx into a typed `ApiError` carrying the
  problem document; a tested utility maps it to user-facing messages (ADR 0014).
