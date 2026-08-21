# CLAUDE.md - North Platform

## What is North?

North is an AI-driven skill intelligence and learning platform for college students. It replaces syllabus-driven education with structured skill trees, real assessments, gamification, and AI-assisted guidance — from first semester to first job.

**Target users**: Students (primary), Teachers, Colleges, Recruiters (secondary).

## Quick Start

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # Production build
npm run lint         # ESLint
npm run format       # Prettier
npm run format:check # Check formatting
```

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16+ (App Router, TypeScript) |
| React | 19 |
| Styling | Tailwind CSS 4 (via @tailwindcss/postcss) |
| State | Zustand 5 (persist + devtools middleware) |
| Server state | TanStack Query (huddle), plain fetch elsewhere |
| Database | PostgreSQL (Supabase) via Prisma 7 + driver adapter |
| Auth | Auth.js / NextAuth v5, JWT sessions, credentials + Google |
| Validation | Zod, on every route handler body |
| AI | OpenAI (key stored encrypted in `AIConfig`) |
| Animations | Framer Motion, GSAP |
| Code Editor | Monaco Editor (@monaco-editor/react) |
| Icons | lucide-react (app), react-icons (marketing) |
| Utils | clsx, tailwind-merge |
| Fonts | Roboto Condensed (body), Oswald (logo/headings) |

The backend is Next.js route handlers in this repo — there is no separate
NestJS service, and the Axios client that once pointed at `localhost:3001` has
been removed.

## Project Structure

```
North/
├── src/
│   ├── app/                     # Next.js App Router
│   │   ├── layout.tsx           # Root layout (fonts, theme hydration, metadata)
│   │   ├── page.tsx             # Landing page
│   │   ├── globals.css          # CSS variables, theme tokens, utility classes
│   │   └── codespaces/
│   │       └── page.tsx         # CodeSpaces IDE page
│   ├── components/
│   │   ├── shared/              # Navbar, Footer, ThemeToggle, ThemeProvider, etc.
│   │   ├── landing/             # Hero, Features, HowItWorks, CTA
│   │   └── codespaces/          # CodeEditor, ProblemPanel
│   ├── store/                   # Zustand stores (themeStore, authStore, skillStore)
│   ├── lib/
│   │   ├── api/client.ts        # Axios API client with auth interceptors
│   │   └── utils/index.ts       # cn(), formatDate(), debounce(), etc.
│   ├── hooks/                   # useMediaQuery, useLogoAnimation
│   ├── types/index.ts           # All TypeScript interfaces (User, Skill, Assessment, etc.)
│   ├── constants/index.ts       # Routes, enums, config values
│   ├── data/menuData.ts         # Navigation menu structure
│   └── config/                  # theme.config.ts, animation.config.ts
├── public/                      # Static assets (images, logos)
├── CLAUDE.md                    # This file
├── AGENTS.md                    # Multi-agent coordination rules
├── README.md                    # Public-facing readme
├── PROJECT-OVERVIEW.md          # Complete feature spec and timeline
└── CONVENTIONS.md               # Coding standards and rules
```

## Theme System

Two modes: **dark** (default) and **light**. All colors are CSS variables in `globals.css`.

| Token | Dark | Light |
|-------|------|-------|
| --background-primary | #0D1117 | #FFFFFF |
| --background-secondary | #161B22 | #F6F8FA |
| --text-primary | #FFFFFF | #24292F |
| --text-secondary | #C9D1D9 | #57606A |
| --brand-blue | #08398C | #0969DA |
| --brand-purple | #9A6DE3 | #8250DF |
| --border-color | #30363D | #D0D7DE |

- State managed by `src/store/themeStore.ts` (Zustand with localStorage persistence)
- Theme applied via `.light` class on `:root` element
- Inline script in `layout.tsx` prevents flash-of-wrong-theme on load
- Ripple animation on toggle via `ThemeTransition.tsx`

## Design Language

- **Aesthetic**: Brutalist-modern — thick 3px borders, colored offset shadows, bold type
- **Gradients**: `gradient-hero`, `gradient-brand`, `gradient-glow`, `gradient-brand-text` (defined in globals.css)
- **Cards**: `.brutalist-card` class — 3px border, offset box-shadow, hover/active states
- **Responsive breakpoints**: `min-[400px]` → `sm` (640) → `md` (768) → `lg` (1024) → `xl` (1280) → `2xl` (1536)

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

### State Management Pattern

```typescript
import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';

interface ExampleState {
  data: DataType | null;
  setData: (data: DataType) => void;
}

export const useExampleStore = create<ExampleState>()(
  devtools(
    persist(
      (set) => ({
        data: null,
        setData: (data) => set({ data }),
      }),
      { name: 'example-storage' }
    )
  )
);
```

### Component Pattern

```typescript
'use client';

import { cn } from '@/lib/utils';

interface ComponentNameProps {
  className?: string;
}

export default function ComponentName({ className }: ComponentNameProps) {
  return (
    <div className={cn('base-classes', className)}>
      {/* content */}
    </div>
  );
}
```

## Current Status

**Real, end to end**: auth (credentials + Google, JWT, role and suspension
enforced), the CMS content chain (topics → courses → materials → roadmaps),
per-user progress and XP, streaks and the activity log, huddle (rooms, posts,
comments, votes, DMs, reports), moderation, the admin panel (users, stats,
health, feature flags, AI configuration), onboarding persisted to `UserProfile`,
the leaderboard (opt-in), and the nest dashboard.

**Static content, not yet in the database**: the `prove` assessments, `spark`
quests, `drift` feed, `flare` events, `ping` notifications, `chart` academics and
`field` job market all still read from `src/data/platform/*`. The Prisma models
for assessments and quests exist but nothing writes to them.

**Known gaps**: three separate skill-tree datasets describe the same subject
(`src/data/curriculum.ts`, `src/data/skill-trees/`, and the DB `Course` chain);
thirteen zone sub-routes render `ZoneStub`. Both are catalogued in
`docs/audit/2026-08-22-audit-and-fix-plan.md`.

## Environment Variables

See `.env.example`. The ones with no safe default:

- `DATABASE_URL` / `DIRECT_URL` — pooled and direct Postgres connections.
- `AUTH_SECRET` — `npx auth secret`.
- `SECRETS_ENCRYPTION_KEY` — 32 bytes; required before any provider credential
  can be stored.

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
