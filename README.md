# Zentask

A full-stack todo app: **Symfony 7.4 API** (PHP 8.4, PostgreSQL 18, FrankenPHP) and a
**React 19 SPA** (TanStack Router/Query, shadcn/ui on Base UI, Tailwind v4). Every
decision is recorded in [`docs/`](docs/README.md) (ADRs, specs, implementation plans).

## Quick start

Prerequisites: **Docker** (with Compose) and **Node ≥ 22.18** (`.nvmrc`; `nvm use`).

```bash
docker compose up        # API + database; migrations run automatically
npm install && npm start # frontend on http://localhost:5173 (proxies /api to :8000)
```

No PHP or Composer is needed on the host.

| What                | URL                                 |
| ------------------- | ----------------------------------- |
| App                 | http://localhost:5173               |
| API (e.g.)          | http://localhost:8000/api/auth/csrf |
| Swagger UI          | http://localhost:8000/api/doc       |
| OpenAPI JSON (live) | http://localhost:8000/api/doc.json  |

## OpenAPI schema

The contract is generated from the code (ADR 0006) and **committed at
[`openapi.json`](openapi.json)** in the repository root. `make openapi` regenerates it
and the typed frontend client (`frontend/src/api/generated/`, via orval);
`make openapi-check` / `make client-check` fail when either drifts from the code.

## Quality gates

| Command                | What                                                                          |
| ---------------------- | ----------------------------------------------------------------------------- |
| `npm test`             | Jest unit + component tests                                                   |
| `npm run lint`         | ESLint                                                                        |
| `npm run format:check` | Prettier                                                                      |
| `npm run typecheck`    | TypeScript (app + tooling configs)                                            |
| `make be-check`        | PHP-CS-Fixer, PHPStan (max), PHPUnit against PostgreSQL, OpenAPI drift        |
| `make fe-check`        | the four npm gates above + generated-client drift                             |
| `make e2e`             | Playwright against the prod stack (+ session cookie flag check)               |
| `make check`           | all of the above; CI (`.github/workflows/ci.yml`) runs the same on every push |

Screenshots of every screen are in [`docs/screenshots/`](docs/screenshots/)
(`make screenshots` regenerates them).

`make help` lists every target (`make up`, `make dev` for live backend editing,
`make sh`, `make down`, …). All PHP tooling runs inside the `php` container.
If `npx playwright install` cannot download browsers on your machine, point Playwright
at an installed Chrome: `CHROME_PATH=/path/to/chrome make e2e`.

## Layout

```
compose.yaml, compose.dev.yaml, Makefile, openapi.json
backend/    Symfony app — vertical slices per use case (src/Todo/Features/CreateTodo/…, ADR 0007)
frontend/   React app — npm workspace; file-based routes in src/routes (ADR 0011)
docs/       ADRs, specs, implementation plans
```

## Deliberate deviations from the brief / scaffold

- **npm workspace layout**: the scaffold moved to `frontend/`; the root `package.json`
  proxies every brief command (`npm start`, `npm test`, …), so they work from the root.
- **shadcn/ui (Base UI) + Tailwind instead of Chakra UI**: the prototype's hand-off note
  recommending Chakra UI v3 was read and taken seriously. We diverge because shadcn
  copies the components into our code (`frontend/src/components/ui/`) — they are
  customised directly instead of through a theme/recipe API, with no CSS-in-JS
  runtime — while Base UI still provides accessible behaviour. See ADR 0009.
- **Design tokens moved to CSS**: `src/theme/tokens.ts` became
  `frontend/src/styles/theme.css` (Tailwind `@theme`), the native format of the chosen
  styling solution (ADR 0010).
- **First and last name at registration**: needed for the greeting and the avatar
  initials shown in the prototype.
- **Edit in quick actions**: the brief lists delete and complete; the prototype's menu
  also has Edit, so it stays.
- **Log out button** in the top bar (not in the prototype; required by the brief).
- `tsconfig.json` is unchanged except for the `@/*` path alias and dropping the
  scaffold's `@types/svg.d.ts` (it typed SVG imports as `any`; Vite's own types apply);
  tooling configs are type-checked by an extra `tsconfig.node.json`.
- **ESLint config extended, not replaced**: the scaffold's `.eslintrc.json` keeps its rules
  and gains the TanStack Query/Router, jsx-a11y, Testing Library, jest-dom and
  Playwright recommended sets.
- **`react-helmet-async` replaced** by TanStack Router's `head()` + `<HeadContent />`: it
  only supports React ≤ 18 and needed `overrides` to install.
- **English only**: the scaffold's browser-language detector set `<html lang>` to the
  visitor's language on English content, so it was removed.
- **Task not found** has its own screen (unknown or someone else's key — the API answers
  `404` for both, never `403`), and failed optimistic changes surface as toasts.
- **Safe retries of a create** (beyond the brief): if the answer to "Create task" is lost
  and the user submits again, the same `Idempotency-Key` makes the server return the todo
  it already created instead of a duplicate that would burn a key forever (ADR 0018).
- **Undo for deletes** (beyond the brief): a deleted todo goes to the trash and a toast
  offers Undo, which restores it with its key; `app:todo:purge-deleted` empties the trash
  after 30 days (ADR 0019).

---

> Quick Overview
> **The repository**
> A React scaffold built on Vite with TypeScript. There is no backend
> prepared — that's up to you.
>
> **The app**<br>
> This is what you will build: open `prototype/index.html` in your browser — a
> clickable preview with mocked data, handed over the same way our product team
> hands work to us.
>
> **Use of AI**
> We advise you to use AI tools (Claude, Copilot, Cursor, …) — we do, daily.
> But submit only code you own: in the interview you will extend this exact
> project live.

![Zentask](./frontend/src/assets/readme/banner.png)

## Backend

Build your own REST API. From scratch.

- **PHP is strongly advised** — it is our stack (Symfony welcome). If you
  really don't work with PHP, use your preferred technology.
- **Auth is cookie-based**: register, login, logout. No tokens in
  `localStorage`, CSRF protection is a bonus.
- **Todos belong to users**: full CRUD + complete/incomplete, and a user can
  only ever see or touch their own todos.
- **Each todo gets a Jira-like key** (e.g. `ZEN00001`): prefix and digit count
  are set in backend config. Keys are per user, sequential, unique and never
  reused. Generate them in application code: no DB auto-increment, sequences,
  triggers or stored procedures.
- **OpenAPI schema is a required deliverable**: document your API
  and tell us in the README where to find it.
- **Persistence is your choice** — pick something you can defend.
- **`docker compose up` must start your backend (and database)**. If we can't
  run it in 5 minutes, we can't review it.

## Frontend

Build it against your own API, matching the prototype in `prototype/index.html`.

1. Login and register pages
2. A todo list with all todos of the logged-in user
3. Each todo has a quick actions button revealing delete and complete
4. Clicking a todo opens the todo detail page
5. The detail shows the todo in full length, with edit, delete, and
   mark-as-completed actions

#### Technical requirements

- **Stateful fetching**: loading, error, and success states are handled.
- **Error handling**: failed requests surface to the user.
- **Component system**: basic building blocks (Button, Checkbox, Card…).
- **A tested utility function**: at least one utility covered with Jest.

#### Tooling

- Design tokens (colors, typography) live in `src/theme/tokens.ts` — wire them into any styling solution you like
- For unit testing, [Jest](https://jestjs.io/) is already installed
- Use our prettier, eslint, and typescript config for static testing
  `npm run lint`, `npm run format:check`, `npm run typecheck`

## Before you submit

Make sure every box ticks — on a clean machine, not just yours:

- [ ] `docker compose up` starts your backend — PHP or Node — together with its database
- [ ] `npm install`, then `npm start` runs the frontend (on `http://localhost:5173`) against it
- [ ] All tests pass: `npm test`
- [ ] Lint, formatting and types are clean: `npm run lint && npm run format:check && npm run typecheck`
- [ ] Your README explains the setup and where the OpenAPI schema lives

Feel free to update the README with any notes, feedback or comments.

**That's it! Good luck!**
