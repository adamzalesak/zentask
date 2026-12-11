# 0003 — Authentication: stateful server sessions stored in PostgreSQL

- Status: Accepted
- Date: 2026-12-11

## Context

"Auth is cookie-based: register, login, logout. No tokens in `localStorage`."
Single API instance, single frontend, no third-party API consumers, no need for
horizontal scaling.

## Considered options

1. **Stateful session (Symfony Security `json_login` + session cookie), sessions in DB**
2. JWT stored in an `HttpOnly` cookie (stateless)

## Decision

**Option 1.**

- Session cookie flags: `HttpOnly` (JS cannot read it — XSS mitigation),
  `SameSite=Lax` (ADR 0004), `Secure` controlled by env (`false` on plain-HTTP
  localhost, `true` anywhere else), path `/`.
- Sessions are stored in PostgreSQL via Symfony's `PdoSessionHandler`, table created
  by a Doctrine migration — sessions survive container restarts and there is no extra
  infrastructure (no Redis).
- Logout invalidates the session server-side (real revocation).
- On login the session ID is regenerated (Symfony `session_fixation_strategy: migrate`)
  — prevents session fixation.
- Registration logs the user in immediately (programmatic login via `Security::login()`).
- Passwords hashed with Symfony's `auto` hasher.
- Login throttling via Symfony's built-in `login_throttling` (cheap brute-force
  protection).
- Unauthenticated access to protected endpoints returns `401` Problem Details
  (ADR 0013), never a redirect.

## Rejected

- **JWT in cookie** — logout cannot truly revoke a token without a denylist (which is
  server state again) or short expiry + refresh-token rotation. Adds complexity for a
  benefit (statelessness) we do not need. Revisit only if a non-browser client or
  multiple independent services appear.

## Consequences

- Each authenticated request reads the session row; negligible at this scale.
- Requires CSRF protection, since browsers attach cookies automatically (ADR 0004).
- Accepted risk — username enumeration: registration answers `409 username-taken`,
  which is inherent to choosing a username. Login returns the same error for unknown
  user and wrong password, and login throttling limits guessing.
