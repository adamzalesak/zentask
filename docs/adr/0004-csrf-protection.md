# 0004 — CSRF: same-origin proxy + SameSite=Lax + synchronizer token

- Status: Accepted
- Date: 2026-12-11

## Context

Cookie sessions (ADR 0003) mean a malicious page can make the victim's browser send
an authenticated request (CSRF). The assignment lists CSRF protection as a bonus.
The frontend runs on Vite (`:5173`), the API on another port.

The attacker can make the browser **send** a request, but the same-origin policy
prevents them from **reading** cross-origin responses and from adding **custom
headers** without a CORS preflight (which our API does not allow).

## Decision

Three layers:

1. **Same origin via proxy.** Vite dev server proxies `/api/*` to the backend, so for
   the browser the SPA and API share one origin. No CORS configuration at all, no
   `credentials: 'include'` across origins. In production the same role is played by
   a reverse proxy (Caddy/nginx) serving SPA and API under one origin.
2. **`SameSite=Lax` session cookie.** Browser does not attach the cookie on
   cross-site POST/PUT/PATCH/DELETE, fetch, iframe or image requests; it does on
   top-level GET navigation. `Lax` over `Strict`: `Strict` would also work for this
   SPA (the HTML needs no auth), but `Lax` is the Symfony/browser default with no
   surprises (e.g. future OAuth redirects), and the token below does the real work.
   `SameSite` alone is insufficient: it is _same-site_, not _same-origin_ (a sibling
   subdomain is same-site), and not every client honours it.
3. **Synchronizer token in a header.**
   - Server generates a random token bound to the session (Symfony `CsrfTokenManager`,
     token id `api`).
   - `GET /api/auth/csrf` returns it; the frontend keeps it in memory only.
   - Every unsafe method (`POST`, `PUT`, `PATCH`, `DELETE`) — **including login,
     register and logout** (login CSRF) — must send `X-CSRF-Token: <token>`.
   - A kernel request listener validates it for all `/api/*` unsafe requests; mismatch
     or absence → `403` Problem Details with `type` `…/csrf-token-invalid`.
   - Tokens are cleared on login/logout by Symfony; the client handles this by
     re-fetching the token after any auth state change and, on a `csrf-token-invalid`
     403, re-fetching once and retrying the request once.

`HttpOnly` is _not_ a CSRF defence (it prevents JS from reading the cookie — XSS);
it is still set (ADR 0003).

## Rejected

- **Double-submit cookie** — suited to stateless auth; we already have a session, so
  the synchronizer pattern is simpler and does not expose the token in a cookie.
- **SameSite only** — see above.
- **Origin/`Sec-Fetch-Site` header check only** — a valid complementary layer, but the
  assignment's "bonus" is best demonstrated with an explicit token.

## Consequences

- One extra request (`GET /api/auth/csrf`), made lazily before the first unsafe
  request; concurrent first requests share one in-flight fetch.
- All CSRF handling on the frontend lives in one place: the orval fetch mutator
  (ADR 0006).
