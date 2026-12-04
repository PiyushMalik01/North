# North

**AI-driven skill intelligence and learning platform for college students.**

North replaces syllabus-driven learning with structured skill paths, real assessments, gamified progress and an AI guide called Nor.
It is one Next.js application: the pages, the API and the database access all live in this repository.

For the full picture of what is built, what is mocked and what is next, read [`docs/NORTH-KNOWLEDGE.md`](docs/NORTH-KNOWLEDGE.md).

## What works today

- **Accounts**: email/password and Google sign-in, roles (student, teacher, admin, recruiter), suspension.
- **Course catalog and roadmaps** (the `trace` zone): 10 real external courses stored in Postgres, with per-lesson progress.
- **Progress**: XP, levels, ranks and streaks, all computed on the server.
- **Coding challenges** (`/prove/code`): submissions are run against hidden tests on the server.
- **Community** (the `huddle` zone): rooms, posts, comments, votes, reports, direct and group chat.
- **Nor**: a streaming AI assistant available on every signed-in page, plus an AI-led onboarding step.
- **Admin panel** (`/admin`): users, content, moderation, feature flags, maintenance mode, AI provider settings, health.

Several zones (`spark`, `drift`, `flare`, `field`, `chart`, `ping`, the `prove` quizzes and the `perch` leaderboard) still render authored static content and keep their state in the browser only.
See the knowledge document for the exact list.

## Tech stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 16 (App Router), React 19 |
| Language | TypeScript (strict) |
| Database | PostgreSQL (Supabase) through Prisma 7 |
| Auth | Auth.js (NextAuth v5), JWT sessions |
| Styling | Tailwind CSS 4, shadcn (admin only) |
| Client state | Zustand 5, TanStack Query 5 |
| AI | OpenAI SDK |
| Code editor | Monaco |
| Motion | Framer Motion, GSAP |
| Tests | Vitest |

## Getting started

Requires Node.js 20 or newer and Docker (for the local database).

```bash
git clone https://github.com/PiyushMalik01/North.git
cd North
npm install
cp .env.example .env    # then fill in the values
npm run db:up           # local Postgres in Docker, on port 5433
npm run db:deploy       # apply migrations
npm run db:seed         # demo accounts and the course catalog
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`.env.example` documents every variable.
The minimum to run is `DATABASE_URL`, `DIRECT_URL` and `AUTH_SECRET`.
For local work set both database variables to `postgresql://north:north@localhost:5433/north_dev`.
Develop against this local database, not the shared one: migrations you are still writing must never reach it.
The demo walkthrough, including the seeded accounts, is in [`docs/demo/demo-script.md`](docs/demo/demo-script.md).

### Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client, apply migrations, build |
| `npm run build:no-migrate` | Build without touching the database |
| `npm run lint` | Run ESLint |
| `npm test` | Run the unit tests |
| `npm run test:db` | Run the tests that need a database (handlers, guards, XP); uses the local Docker Postgres |
| `npm run test:e2e` | Run the browser tests (Playwright) against a production build and the seeded database. Run `npm run build:no-migrate` and `npm run db:seed` first, and `npx playwright install chromium` once |
| `npm run db:up` / `db:down` | Start or stop the local Postgres container |
| `npm run db:migrate` | Create and apply a migration in development |
| `npm run db:deploy` | Apply pending migrations |
| `npm run db:seed` | Seed users, catalog, skills, communities and flags |
| `npm run db:studio` | Open Prisma Studio |

`npm run build` applies migrations to whatever database `DIRECT_URL` points at.
Use `build:no-migrate` when you only want to check that the code compiles.
On Vercel only the production deployment applies migrations; preview deployments build with `build:no-migrate` (see `vercel.json`).

## Project structure

```
North/
├── prisma/               # schema, migrations, seed scripts
├── src/
│   ├── app/              # pages, layouts and API route handlers
│   │   ├── (auth)/       # login, signup
│   │   ├── (platform)/   # the signed-in app; (zones)/ holds each zone
│   │   ├── admin/        # admin panel
│   │   └── api/          # backend route handlers
│   ├── components/       # React components by feature
│   │   ├── app/          # app shell and the shared design kit (app/ui)
│   │   └── ui/           # shadcn components (admin)
│   ├── lib/              # server logic: auth, api helpers, progress, grader, ai, huddle
│   ├── store/            # Zustand stores
│   ├── data/             # authored static content and the catalog seed
│   └── proxy.ts          # deny-by-default route gate
├── docs/                 # all project documentation
├── CLAUDE.md             # context and rules for AI assistants
└── AGENTS.md             # multi-agent coordination rules
```

## Documentation

| Document | What it covers |
|----------|----------------|
| [`docs/NORTH-KNOWLEDGE.md`](docs/NORTH-KNOWLEDGE.md) | Complete map of the project: architecture, features, real vs mock, known issues |
| [`docs/GOALS.md`](docs/GOALS.md) | Roadmap and milestone checklist |
| [`docs/CONVENTIONS.md`](docs/CONVENTIONS.md) | Coding standards |
| [`docs/PROJECT-OVERVIEW.md`](docs/PROJECT-OVERVIEW.md) | Original vision and the 30-feature list |
| [`docs/STRATEGIC-ANALYSIS.md`](docs/STRATEGIC-ANALYSIS.md) | Market and execution review |
| [`docs/audit/`](docs/audit) | The August 2026 full-stack audit and fix plan |
| [`docs/demo/demo-script.md`](docs/demo/demo-script.md) | Demo walkthrough |
| [`docs/brand/lexicon.md`](docs/brand/lexicon.md) | Zone names and product vocabulary |
| [`docs/superpowers/specs/`](docs/superpowers/specs) | Design specs for onboarding, dashboard, curriculum and nest |

## Contributing

1. Read `CLAUDE.md` for project context and rules.
2. Read `docs/CONVENTIONS.md` for coding standards.
3. Read `AGENTS.md` for coordination guidelines.
4. Work in a feature branch.
5. `npm run lint`, `npx tsc --noEmit`, `npm test` and `npm run test:db` must pass before you push.

## License

All rights reserved. 2026 North.
