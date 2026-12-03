# CLAUDE.md - North Platform

## What is North?

North is an AI-driven skill intelligence and learning platform for college students. It replaces syllabus-driven education with structured skill trees, real assessments, gamification, and AI-assisted guidance — from first semester to first job.

**Target users**: Students (primary), Teachers, Colleges, Recruiters (secondary).

## Stack

Scripts live in `package.json`; dependencies are the source of truth for versions.

The backend is Next.js route handlers in this repo — there is no separate
NestJS service, and the Axios client that once pointed at `localhost:3001` has
been removed.

## Theme System

Two modes: **dark** (default) and **light**. All colors are CSS variables in `globals.css` - read the tokens there, never hardcode a hex.

- State managed by `src/store/themeStore.ts` (Zustand with localStorage persistence)
- Theme applied via `.light` class on `:root` element
- Inline script in `layout.tsx` prevents flash-of-wrong-theme on load
- Circular reveal on toggle via the View Transitions API in `ThemeToggle.tsx`
- The signed-in app renders inside `.napp`, a fixed warm-cream palette that does not follow the dark/light toggle; the toggle affects the public pages and the Monaco editors

## Design Language

- **Signed-in app**: one design system in `src/components/app/ui` (`Page`, `PageHeader`, `Panel`, `Pills`, `Stat`, `Meter`, `Chip`, `EmptyState`) on the `.napp` cream tokens. Build zone screens from this kit.
- **Public pages** (landing, blog, auth, intro, onboarding): the dark/gold North theme from the `:root` tokens.
- **Admin**: shadcn components in `src/components/ui`.
- Gradient utilities and the responsive breakpoints are defined in `globals.css` and the Tailwind config; `min-[400px]` is the narrowest size to test.

## Rules for AI Assistants

### Always Do

- Use `cn()` from `@/lib/utils` for conditional class merging
- Use the `@/` path alias for all imports (maps to `src/`)
- Use CSS variables or Tailwind theme classes for colors — never hardcode hex values
- Test both light and dark themes when modifying any UI
- Check mobile responsiveness at all breakpoints (especially min-[400px])
- Follow existing naming: PascalCase components, camelCase hooks/utils/stores
- Put shared components in `src/components/shared/`, feature-specific in `src/components/<feature>/`
- Use existing types from `src/types/index.ts` — extend them, don't duplicate
- Follow the Zustand pattern: devtools + persist middleware where data needs persistence
- Add new routes to `src/constants/index.ts`

### Never Do

- Add packages without discussing with the user first
- Use hardcoded colors or inline styles
- Use `React.FC` — use plain function components with typed props
- Use `any` type unless absolutely unavoidable
- Leave `console.log` in committed code
- Create components over 200 lines — split them
- Create new Zustand stores without checking if an existing one covers the need
- Import from `react-icons` directly — use sub-packages (e.g., `react-icons/fi`)
- Skip responsive design on any component
- Modify `globals.css` theme variables without understanding both theme modes

### Backend rules

Route handlers live in `src/app/api/**`. Every one of them:

- wraps its body in `route()` from `src/lib/api/errors.ts`, so a throw becomes a
  correct status code and internal detail is logged, never returned;
- calls `requireUser()` or `requireAdmin()` from `src/lib/api/guard.ts` before
  touching anything user-scoped. There is no anonymous fallback identity;
- validates its body with a Zod schema. Never cast `unknown` into Prisma;
- decides its own numbers. XP, scores, ranks and streaks are derived server-side
  in `src/lib/progress/service.ts` — a client never sends an amount;
- uses `enforce()` from `src/lib/api/rate-limit.ts` on anything unauthenticated
  or expensive.

Authorization is layered: `src/proxy.ts` is a deny-by-default route gate,
`(zones)/layout.tsx` applies maintenance mode and feature flags, and every
handler checks again for itself.

Secrets that must live in the database go through `src/lib/crypto/secrets.ts`
(AES-256-GCM). Never store a provider credential in plaintext.

Schema changes are migrations, not `db push`. See `prisma/migrations/README.md`
— the database is shared across worktrees, so migrations must be additive and
idempotent, and new tables need `ENABLE ROW LEVEL SECURITY`.

## General Guidelines

Applies to every task on this repo.
If a section elsewhere in this file conflicts with one of these, this section wins.

- **Never use the em dash ("-").**
  Use a plain dash ("-") everywhere: commit messages, docs, code comments, chat replies.
  This overrides any older instruction.

- **Never auto-add an agent name as `Co-Authored-By` in commit messages.**
  Commits are authored by the human.
  Do not append a Claude or agent trailer even when the tooling suggests it.

- **Never manually modify auto-generated files.**
  No hand-editing of lockfiles, generated Prisma migrations after they have been applied, or anything marked auto-generated.
  Regenerate the source instead.

- **Long Markdown files: one sentence per physical line.**
  When writing or substantially editing long Markdown (specs, plans, docs), put each full sentence on its own line.
  Preserve normal Markdown structure (headings, lists, code blocks) but avoid wrapping multiple sentences onto one physical line, because it makes diffs unreadable.

- **When making technical decisions, do not give much weight to development cost.**
  Prefer quality, simplicity, robustness, scalability, and long term maintainability.
  A slightly more expensive-to-build design that stays honest under load beats a cheap one that has to be rewritten.

- **Bug fixes start with an end-to-end reproduction.**
  Before proposing a fix, reproduce the bug in an E2E setting as close to the real user path as possible.
  This is what makes the fix address the real cause instead of a symptom that happens to line up.

- **When end-to-end testing a product, be picky about the UI.**
  Be obsessed with pixel perfection.
  If something clearly looks off (misaligned padding, wrong font weight, a missing focus state), fix it while you are there, even if it is not directly related to your task.

- **Same standard for engineering excellence: lint, test failures, test flakiness.**
  If you see one, fix it, even if it was not caused by what you are working on right now.
  Do not leave a broken-windows trail.

### Cloning references

- **When a reference (image, screenshot, video, or link) is provided and the task is to clone or rebuild it, copy its style and design exactly.**
  Change only what the brief says to change (for North, that is the color scheme, which is always North's palette).
  Keep the reference's layout, silhouettes, radii, spacing, card compositions, and interactions faithful.

- The workflow: decompose the reference into a component tree and an ordered build list, measure and sample exact values (never eyeball), scaffold the skeleton, then build and verify one piece at a time in a real browser, comparing side by side with the reference.

- Never trust that the code looks right.
  Verify every piece in the browser (Playwright / Chrome MCP) at the reference viewport and compare against the reference.
