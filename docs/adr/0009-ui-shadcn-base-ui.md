# 0009 — UI components: shadcn/ui on Base UI + Tailwind CSS v4

- Status: Accepted
- Date: 2026-12-11

## Context

The assignment requires a component system (Button, Checkbox, Card…) and lets us wire
the design tokens "into any styling solution you like". The prototype's hidden
hand-off notes recommend **Chakra UI v3** ("it is what our product team uses").

Experience: components almost always need app-specific customisation. Component
libraries support this to varying degrees and customisation often fights the library
(MUI being a notorious example: deep theme overrides, `sx`/styled escape hatches,
specificity battles).

## Considered options

1. Chakra UI v3 + thin wrappers (recommended in the prototype notes)
2. **shadcn/ui on Base UI primitives + Tailwind CSS v4**
3. Hand-written components from scratch (CSS Modules)

## Decision

**shadcn/ui with Base UI primitives, Tailwind CSS v4.**

- **Ownership**: shadcn is a code distribution tool, not a dependency. Components are
  copied into `src/components/ui/` and become our code — customised directly to the
  design, no theming API to fight.
- **Only behaviour is a dependency**: Base UI provides unstyled, accessible primitives
  (menu, checkbox, focus management, keyboard navigation, ARIA). Base UI is the default
  base for new shadcn projects (shadcn changelog, July 2026: "New projects default to
  Base UI"; package `@base-ui/react`) and is maintained by the MUI team.
- **Scales to a company design system**: the same model lifts into an internal npm
  package or a private **shadcn registry**, giving consistency across apps without
  locking apps into a heavy library.
- **AI-friendly**: shadcn + Tailwind is the most common stack in agent training data;
  generated code is consistent and reviewable.

### Why not Chakra (despite the recommendation)

We take the recommendation seriously; we diverge deliberately:
customisation lives in a theme/recipe API rather than in our code; the app depends on
a large runtime (Emotion CSS-in-JS) for styling; and the assignment asks _us_ to build
a component system — with shadcn the components are ours by construction. Accessibility,
Chakra's strongest argument, is equally covered by Base UI.

## Consequences

- Tailwind CSS v4 is the styling solution (via `@tailwindcss/vite`), tokens in CSS
  (ADR 0010).
- `@/` path alias (tsconfig + Vite + Jest) required by shadcn conventions.
- Two-level component system: `src/components/ui/` (primitives: Button, Checkbox, Card,
  Input, Textarea, Label, DropdownMenu, Alert, Sonner toaster) and app components
  colocated with routes (ADR 0011).
- Icons: the SVGs provided in `src/assets/icons/` are used (matching the design), not
  an icon library.
