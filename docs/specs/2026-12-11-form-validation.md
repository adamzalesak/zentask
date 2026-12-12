# Form validation from the API contract — design

- Date: 2026-12-11
- Follows: [`2026-12-11-mvp`](2026-12-11-mvp/README.md)
- Decision: [ADR 0017](../adr/0017-form-validation-generated-zod.md)
- Plan: [`plans/2026-12-11-form-validation`](../plans/2026-12-11-form-validation.md)
- How it was made: ADR 0017 and the plan were written before the implementation; this
  document was written afterwards, when every iteration got its own folder, and
  summarises what the ADR and the plan specified.

## Intent

The MVP forms validated by hand: `useState` per field, limits copied from the backend as
constants (`TITLE_MAX`, `DESCRIPTION_MAX`), the username rule re-implemented. Every copy
can drift from the server, and the form state code was repeated in each form. The limits
already exist once — as backend constraints exported to `openapi.json` — so the forms
should take them from there.

## Scope

- **Validation rules from the contract.** orval generates Zod schemas from `openapi.json`
  (`frontend/src/api/generated/zentask.zod.ts`). `frontend/src/lib/form-schemas.ts` adds
  only what OpenAPI cannot express: trimming exactly like PHP `trim()` where the server
  trims, "not blank after trim", lengths in code points, i18n messages. No limit is
  written by hand in the frontend.
- **Form state on TanStack Form** (`@tanstack/react-form`): validation on submit, then on
  every change (`revalidateLogic`), focus on the first invalid field, server `422`
  violations under their fields.
- **`/login` search params validated with Zod**: `?redirect` is reduced to a safe
  in-app path (`safeRedirect`), junk never crashes the route.
- **Backend:** exported patterns are anchored (`^…$`); the username pattern has one
  source (`User::USERNAME_PATTERN`) and rejects a trailing newline.
- Mutations built on the generated TanStack Query hooks; the deprecated
  `ensureQueryData` replaced.

**Non-goals:** changing what the user sees — copy, messages and behaviour stay as in the
MVP specs 02, 03 and 05.

## Acceptance criteria

1. The client is never stricter than the server (it may be equal): a title of 200
   characters plus surrounding spaces, or of 200 emoji, is valid on both.
2. Every form limit equals the generated schema's limit; a guard test fails when the
   contract gains a body constraint the forms do not use.
3. `"ab!cd"` is an invalid username on the client and the server (anchored pattern).
4. `/login?redirect[]=x` and `/login?redirect=//evil.com` neither crash nor redirect off
   site.
5. All MVP form tests (mandatory message, server violations under fields, disabled submit
   while pending) pass unchanged.
