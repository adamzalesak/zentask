# 0010 — Design tokens live in CSS; `tokens.ts` removed

- Status: Accepted
- Date: 2026-12-11

## Context

The scaffold ships tokens in `src/theme/tokens.ts`. Tailwind v4 and shadcn read the
theme from CSS custom properties (`@theme { … }`). The only consumers of `tokens.ts`
are scaffold placeholders that will be deleted: `src/GlobalStyles.tsx` (CSS reset —
replaced by Tailwind preflight) and `src/pages/Welcome.tsx`.

## Considered options

1. Generate CSS from `tokens.ts` (Vite plugin / script)
2. Keep both, hand-copy into CSS, Jest test guards equality
3. **Move the source of truth into CSS, delete `tokens.ts`**

## Decision

**Option 3.** `src/styles/theme.css` holds:

- Tailwind `@theme` tokens copied 1:1 from `tokens.ts` (colors, font family, font
  sizes, font weights, `radius-button: 100px`), named e.g. `--color-text-primary`,
  `--color-fill-brand`, `--color-border-danger`, `--text-h1`, `--font-weight-h1`.
- shadcn semantic variables mapped onto them (`--primary: var(--color-fill-brand)`,
  `--destructive: var(--color-text-danger)`, `--border: var(--color-border-gray)`, …).
- Base `body` styles (background `fill.gray`, color `text.primary`, font family).

`tokens.ts`, `GlobalStyles.tsx` and `pages/Welcome.tsx` (+ its test) are deleted.
`fill.grayLightest` duplicates `fill.gray` and is not carried over.

The README says tokens "live in `src/theme/tokens.ts` — wire them into any styling
solution you like". Moving them into the chosen solution's native format _is_ wiring
them in; keeping a TypeScript copy with no consumer would be duplication. The README
notes this.

## Consequences

- If JS ever needs token values (canvas, charts), read CSS variables via
  `getComputedStyle`, or reintroduce `tokens.ts` as a generated artifact. YAGNI now.
