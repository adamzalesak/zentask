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
  "violations": [
    { "field": "title", "message": "This value should not be blank." }
  ]
}
```

- One `Shared` exception listener produces them (unwrapping Messenger's
  `HandlerFailedException`, ADR 0007).
- Problem types are stable relative URIs `/problems/<slug>` (the frontend switches on
  them): `malformed-request` (400), `method-not-allowed` (405),
  `unsupported-media-type` (415), `validation-failed` (422), `unauthenticated` (401), `invalid-credentials` (401),
  `csrf-token-invalid` (403), `not-found` (404), `username-taken` (409),
  `too-many-login-attempts` (429), `internal-error` (500).
- 500 responses never leak exception messages or traces outside `APP_ENV=dev`.
- Every endpoint documents its possible problem responses in OpenAPI.

## Consequences

- The frontend fetch mutator converts any non-2xx into a typed `ApiError` carrying the
  problem document; a tested utility maps it to user-facing messages (ADR 0014).
