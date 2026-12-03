# North - Project Knowledge

Written 2026-12-01 from a full read of the repository at commit `2242798` (33 commits, last change 2026-08-22).
Everything here was checked against the code, not copied from the older docs.
Where something was inferred rather than verified, it says so.

Companion documents: `GOALS.md` (roadmap), `audit/2026-08-22-audit-and-fix-plan.md` (the August audit), `demo/demo-script.md` (demo walkthrough), `brand/lexicon.md` (vocabulary).

---

## 1. What North is

North is a skill-development platform for college students, built as a capstone project.
The idea is to replace syllabus-driven learning with a guided path: pick a goal, follow a skill tree, learn from curated courses, prove each skill with a real assessment, and build a verifiable profile that a recruiter can trust.
An AI guide called **Nor** accompanies the student throughout.

The original vision (`PROJECT-OVERVIEW.md`) lists 30 features for four audiences: students, teachers, colleges and recruiters.
`STRATEGIC-ANALYSIS.md` rates that plan 6.5 out of 10 and says the main risk is scope, recommending an MVP of four things: auth and profile, one skill tree, coding assessments, and a dashboard.
The codebase has gone wider than that recommendation: it has a surface for almost every planned feature, but only some of them are backed by real data.

### Vocabulary

The product uses its own polar-themed words.
Every zone also carries a plain-English name in the UI.

| Word | Meaning |
|---|---|
| north | the student's goal |
| nor | the AI guide |
| nest | home dashboard (`/dashboard`) |
| trace | skill path: roadmaps, course library, skill map |
| dive | code playground |
| prove | assessments |
| spark | quests |
| drift | news feed |
| huddle | community and chat |
| flock | group chats (a huddle tab) |
| flare | events |
| perch | leaderboard |
| halo | your profile |
| field | careers and job market |
| ping | inbox |
| chart | semester planning: subjects, timetable, past papers, mock exams |
| gleam | a badge |
| crest | public skill passport (not built) |

---

## 2. Stack and layout

One Next.js 16 application (App Router, React 19, TypeScript strict).
There is no separate backend service; the API is Next.js route handlers under `src/app/api`.

- **Database**: PostgreSQL on Supabase, through Prisma 7 with the `pg` driver adapter.
- **Auth**: Auth.js v5 (NextAuth), credentials plus optional Google, JWT sessions.
- **Client state**: Zustand stores, TanStack Query for huddle and activity.
- **Styling**: Tailwind CSS 4 with CSS variables; shadcn components for the admin panel.
- **AI**: the OpenAI SDK.
- **Editor**: Monaco.
- **Tests**: Vitest. CI runs lint, type-check, tests and a build on GitHub Actions.
- **Hosting target**: Vercel.

```
prisma/            schema, 5 migrations, seed scripts
src/app/           pages and API handlers
src/components/    UI by feature; app/ is the shell and shared kit
src/lib/           server logic and client helpers
src/store/         Zustand stores
src/data/          authored static content and the catalog seed
src/proxy.ts       route gate (Next 16's name for middleware)
docs/              all documentation
.claude/skills/    two design-workflow skills (moodforge, design-stack-coordinator)
```

---

## 3. History

| Period | What happened |
|---|---|
| Feb 2026 | Initial commit; landing page. |
| May 2026 | Landing redesign (pixel grid, video hero, gold palette); onboarding, diagnostic, dashboard, skill detail, exercise runner, admin AI page. All mock data. |
| Jun 2026 | Nest redesign; all 12 zones built; content CMS; live database, schema and seed; real auth with roles; content and progress persisted; tests and CI added. |
| Jul 2026 | UI overhaul to the cream app shell. |
| 22 Aug 2026 | A full audit found the app largely unauthenticated and its numbers fabricated. One day of fixes followed: route gate, per-handler guards, server-owned XP, encrypted secrets, migrations, real admin APIs, real course catalog, one design system, server-side code grading, the Nor assistant on every page. |

All 33 commits are by Piyush Malik.
The repository has a single branch, `main`.
There has been no commit since 22 August 2026.

---

## 4. Data model

About 40 Prisma models.
Grouped by domain:

- **Auth**: `User` (role, status, bio, college, year), `Account`, `Session`, `VerificationToken`.
- **Profile**: `UserProfile` holds onboarding output, four learning-style axes, five attributes (depth, execution, consistency, collaboration, clarity), `xp`, `rank`, `dayStreak`, `lastActiveDate`, `onboardingCompleted`, `leaderboardOptIn`.
- **Catalog**: `Topic` to `Course` to `Material`; `Roadmap` to `RoadmapStep`; `Provider`, `CourseModule`, `SkillTag`, `CourseSkill`, `CoursePrerequisite`.
- **Progress**: `UserMaterialProgress`, `UserCourseProgress`, `ActivityLog` (also the admin audit trail).
- **Assessments**: `Assessment`, `AssessmentResult`. Written only by the code grader.
- **Community**: `Community`, `Membership`, `Post`, `Comment`, `PostVote`, `CommentVote`, `Report`, `Thread`, `ThreadParticipant`, `Message`.
- **Platform**: `AIConfig` (a single row), `FeatureFlag`.
- **Seeded but unused at runtime**: `SkillTree`, `SkillNode`, `SkillPrerequisite`, `UserSkillProgress`, `Quest`, `UserQuest`, `LearningContent`.

Migrations are versioned and written to be additive and idempotent, because the database is shared across working copies.
The last two add integrity checks (vote values, XP not negative, axes 0 to 100, URLs must be http or https) and the catalog tables.
Row level security is enabled on every table with no policies: the app connects as the owner and bypasses it, so its only job is to block Supabase's public roles.
All authorization is in application code.

### Seeding

`npm run db:seed` creates five student accounts (`piyush`, `aanya`, `rohan`, `meera`, `kabir` at `north.dev`), an admin if `SEED_ADMIN_EMAIL` is set, the 10-course catalog, one 17-node skill tree, five quests, three communities and the default feature flags.
With `SEED_DEMO_CONTENT=true` it adds posts, chats and per-account progress.
It refuses to run in production unless `ALLOW_SEED=true`.

---

## 5. Auth and access control

Three layers, each of which checks independently:

1. **`src/proxy.ts`** is deny-by-default.
   Public: `/`, `/login`, `/signup`, `/intro`, `/blog`, `/skills/*`, robots and sitemap.
   Everything else redirects to `/login?callbackUrl=...`.
   `/admin` requires the `ADMIN` role.
   It does not cover `/api`; handlers guard themselves.
2. **`(zones)/layout.tsx`** applies maintenance mode and per-zone feature flags for non-admins.
3. **Every handler** calls `requireUser()` or `requireAdmin()` from `src/lib/api/guard.ts`.

Role and suspension are re-read from the database at most every 60 seconds, so a suspended or demoted account stops working without waiting for the token to expire.
After login, `/after-login` sends admins to `/admin` and everyone else to `/dashboard`, honouring a safe `callbackUrl`.

Handler conventions: wrap in `route()` for one error envelope, validate with Zod, rate-limit with `enforce()`, and never accept an XP amount from the client.

---

## 6. API surface

| Area | Endpoints | Notes |
|---|---|---|
| Auth | `auth/[...nextauth]`, `auth/register` | Register is limited to 5 per hour per IP. |
| Learner | `progress`, `activity`, `profile`, `onboarding`, `content` (GET), `grade` | `content` GET is public. |
| Community | `huddle/me`, `communities`, `posts`, `posts/[id]`, `comments`, `vote`, `report`, `threads`, `threads/[id]/messages`, `threads/[id]/read` | All need a session. |
| AI | `ai/chat` (any user), `ai/status`, `ai/connect`, `ai/poll`, `ai/disconnect` (admin) | Chat streams server-sent events. |
| Admin | `admin/stats`, `health`, `users`, `moderation`, `flags`, and `content` (POST) | All need `ADMIN`. |
| Unused | `dashboard`, `leaderboard` | Built and working, but no page calls them. |

Unknown `/api/*` paths return a JSON 404.

---

## 7. Core rules

### XP, levels, ranks, streaks

All decided on the server in `src/lib/progress`.

- Ticking a lesson: +10 XP. Un-ticking: -10.
- Completing a course: the course's own `xp` value, once, and only when every lesson is ticked.
- Finishing onboarding: +50, once.
- Passing a coding challenge: 100 to 120, on the first pass only.
- Level = `floor(xp / 500) + 1`.
- Ranks by XP: Newcomer 0, Explorer 500, Navigator 1,500, Pathfinder 3,000, Cartographer 6,000, Northbound 10,000.
- Streak: counted in UTC days; a gap of more than one day resets it to 1.

### Code grader

`src/lib/grader` holds three JavaScript challenges (`sum-array`, `reverse-string`, `count-vowels`), each with two visible and three hidden tests.
A submission runs in a fresh worker thread inside a Node `vm` context with a 2 second per-test timeout and a memory cap.
Hidden tests and their expected values never reach the browser.
See section 11 for a serious weakness in this sandbox.

### AI and Nor

- An admin connects a provider at `/admin/ai`: either an OpenAI API key, or an optional ChatGPT sign-in that is off by default.
- Keys are stored encrypted (AES-256-GCM) in `AIConfig` and need `SECRETS_ENCRYPTION_KEY`.
  An `OPENAI_API_KEY` environment variable is the fallback.
- The server always picks the system prompt; the client only names one of three: `nor` (legacy onboarding), `nor-onboarding`, `nor-assistant`.
- For `nor-assistant` the server builds context from the learner's real progress and the whole catalog, and instructs the model to answer only from it.
- Nor cannot take actions; it only answers.
- Chat history is not stored.

### Community

Posting and commenting need membership of the room; reading, voting and reporting do not.
Scores are cached counters kept in step inside a transaction.
Removed content is soft-deleted and filtered from feeds.
Chat is polling (threads every 8 seconds, the open conversation every 6).

### Feature flags

Rows in the database, cached for 15 seconds.
One `maintenance` flag plus one per main zone except nest.

---

## 8. Frontend

### User journey

1. **Landing** `/`: marketing sections; the primary buttons go to `/dashboard`, which bounces an anonymous visitor to login.
2. **Signup**: registers, signs in, goes to `/onboarding`.
3. **Onboarding**: five steps (name, college and year, swipe six interest cards, four dilemmas, a short streamed chat with Nor).
   The server derives the profile from the raw answers.
4. **Dashboard** (nest): a "next move" card, stat tiles, course shelf, profile rail.
5. **Admin**: admins land on `/admin`.

### Three visual languages

- **Public pages** (landing, blog, auth, intro, onboarding, `/skills/*`): dark by default with a gold accent, light mode available.
- **Signed-in app**: everything inside `.napp`, a fixed warm-cream palette built from the kit in `src/components/app/ui`.
  It does not respond to the dark/light toggle.
- **Admin**: shadcn components on the global tokens.

### App shell

`AppShell` provides a left icon rail that expands on hover, a top bar with search (Ctrl/Cmd-K) and XP and streak pills, page transitions, and the floating Nor button.
Zones are defined once in `src/components/nest/zones.ts`; grouping and plain names are in `src/components/app/nav.ts`.

### State

| Store | Holds | Persistence |
|---|---|---|
| `progressStore` | Server snapshot (XP, level, streak, completed lessons and courses) plus local-only state (passed quizzes, quest steps and claims, saved feed items, event registrations, completed map nodes) | The local part is saved in the browser, scoped to the account |
| `contentStore` | A mirror of `/api/content` | None |
| `onboardingStore` | Wizard answers and step | Browser |
| `themeStore` | Dark or light | Browser |

`useSnapshot()` in `src/lib/dashboard/metrics.ts` merges the stores, the activity query and the static modules into the figures that nest, trace, prove, spark and halo display.

---

## 9. What is real and what is not

This is the most important table in the document.

| Surface | Status | Detail |
|---|---|---|
| Auth, roles, suspension | Real | |
| Course catalog, roadmaps (`/trace`, `/trace/courses`, `/trace/course/[id]`) | Real | 10 courses, 7 providers, from the database. |
| Lesson and course progress, XP, level, rank, streak | Real | Server-owned. |
| Activity history, dashboard chart, time studied | Real | A 35-day window. |
| Coding challenges (`/prove/code`) | Real | Three challenges, graded on the server. |
| Huddle rooms, posts, comments, votes, reports, chat | Real | But there is no way to start a new chat; only seeded threads exist. |
| Nor assistant, onboarding chat | Real | Needs an AI provider connected. |
| Settings, profile edit | Real | |
| Admin: users, moderation, content, flags, AI, stats, health | Real | |
| Halo profile, gleams (badges), ping personal items | Derived | Computed from real progress and activity. |
| Skill map (`/trace/map`) | Static + browser | 11 authored nodes; "proven" state lives in the browser only. |
| Prove quizzes (`/prove`) | Static + browser | Eight quizzes with the answers shipped to the client. Passing says XP was added; none is. |
| Spark quests | Static + browser | Steps are unchecked checkboxes; claiming says XP was banked; none is. |
| Perch leaderboard | Mock | Shows eight hardcoded people. The real `/api/leaderboard` and the opt-in setting are not connected to it. |
| Drift feed, flare events, field jobs, chart, ping broadcasts | Static | Flare events are dated June. Chart shows every student the same grades. |
| Dive playground | Real, browser only | Runs code on the page with no timeout; nothing is saved. |
| `/skills/[slug]` (25 pages) and their exercises | Static, mock submit | Submit always succeeds after 850 ms and claims "+120 XP"; nothing is sent. |
| `/codespaces` | Fake | A hardcoded "Two Sum" with canned "all tests passed" output. |
| `/diagnostic` | Static, not saved | Results are lost on navigation; only 3 of 25 skills have a check. |
| Teacher, college and recruiter features, public profiles, resume, crest | Not built | |

### The skill-tree problem

Before this cleanup there were three unrelated skill datasets; one was dead and has been deleted.
Two remain, plus the catalog and an unused set of tables:

1. `src/data/platform/trace.ts`: 11 nodes, 3 branches. The scored tree used by the map, dashboard, quizzes and badges.
2. `src/data/curriculum.ts`: 25 skills, 6 branches, with lessons and exercises. Used only by `/skills/*` and the diagnostic, and not connected to progress.
3. The database course catalog. Finishing a course does not prove a node; only 3 of 10 courses even name a quiz.
4. The Prisma `SkillTree` and `SkillNode` tables: seeded with a 17-node tree that no page reads.

Deciding which of these is the real skill model is the largest open product question.

---

## 10. Tests and coverage

Measured on 2026-12-01 after the cleanup.

- 19 test files, 218 tests, all passing.
- Lint: 0 errors, 2 warnings (`exhaustive-deps` in two GSAP hooks).
- Type-check: clean.
- Production build: succeeds.
- **Line coverage across `src`: 9.0%** (460 of 5,083 lines).

Every test is a pure-function or data-integrity test.
Nothing exercises a route handler, the database, the route gate or a component.

| Area | Line coverage |
|---|---|
| `lib/crypto`, `lib/auth/landing`, `lib/site-url`, `lib/progress/shared`, `lib/onboarding/derive` | 100% |
| `lib/media` | 95% |
| `lib/grader` | 80% |
| `lib/api` (errors, rate limit) | 77% |
| `lib/dashboard` | 67% |
| `lib/huddle` | 14% |
| `app/api` (all 31 handlers) | 0% |
| `proxy.ts`, `lib/auth.ts`, `lib/api/guard.ts` | 0% |
| `lib/progress/service.ts` (the XP writer) | 8% |
| `components` (about 160 files) | under 1% |
| `store` | 9% |

The security-critical paths (the gate, the guards, the XP writer, every handler) have no tests.
There are no component or end-to-end tests.

---

## 11. Known problems

Ordered by severity.
Items marked *verified* were reproduced or read directly; others are noted as inferred.

### Security

1. **The code grader sandbox can be escaped (verified by running it).**
   A submission can call `console.log.constructor("return process")()` and get the server's real `process` object.
   A probe through the actual `gradeSubmission` function read a planted environment variable and had it returned in the response logs.
   Any signed-in user can therefore read `DATABASE_URL`, `AUTH_SECRET`, `SECRETS_ENCRYPTION_KEY` and `OPENAI_API_KEY` through `POST /api/grade`.
   Until this is fixed, `/api/grade` should not be exposed on a deployment that holds real secrets.
   The fix is real isolation (isolated-vm, a container or a hosted runner), which `GOALS.md` already lists as open work.
2. **Login timing leaks which emails exist (verified in code).**
   The dummy hash used for unknown emails is 66 characters, and bcryptjs rejects any hash that is not 60 instantly.
   Registration also answers 409 for an existing email.
3. **No rate limit on sign-in attempts.**
4. **The rate limiter is in-memory per process**, so on serverless hosting limits are per instance and reset on cold start (inferred).
5. **`npm run build` applies migrations**, and CI runs it on every pull request with the real `DIRECT_URL`.
   A pull request that contains a migration changes the shared database before it is merged.
6. **`/api/leaderboard` needs no session** and returns names, or email prefixes when a name is missing.
7. **Maintenance mode and zone flags do not cover the API** or pages outside the zone layout (`/settings`, `/codespaces`, `/diagnostic`, `/onboarding`).
8. **The proxy skips any path ending in a file extension**; whether that can be abused depends on the layouts' own checks (not audited).

### Misleading to users

9. **Toasts never appear in the student app.**
   The toast container is mounted only in the admin layout, so "Saved" in settings and "Could not save your progress" on a failed lesson tick are never shown (inferred from how the library works; not run in a browser).
10. Quiz passes, quest claims and the exercise runner all tell the student XP was added when none was.
11. The leaderboard is hardcoded and the opt-in switch has no visible effect.
12. A debug "Test nav" bar ships on the onboarding screen; its own comment says to remove it.
13. Onboarding is not enforced: a new user can go straight to `/dashboard`.
14. The Google button always shows even when Google sign-in is not configured; the GitHub and "Forgot?" buttons do nothing.
15. The landing navbar always shows "Log in / Sign up", even when signed in.
16. `/intro` (the story) is not linked from anywhere.
17. Flare, drift, ping and chart present stale or generic static content as live.

### Bugs

18. Leaderboard API: the "me" row ignores the weekly range; opted-in users can be dropped from the weekly list.
19. Time zones: the server counts days in UTC and the browser in local time, so for users in India "today" is wrong between midnight and 05:30.
20. Un-ticking a lesson and failed attempts still extend the streak.
21. If skills are not seeded, a passed coding challenge reports success but records nothing.
22. A course with no lessons can be completed immediately for full XP.
23. The admin "system prompt" field is saved but never used by the chat endpoint.
24. The ChatGPT sign-in token is never refreshed.
25. After a coding challenge awards XP, the top bar does not update until the next page load (inferred).
26. Re-running the catalog seed deletes any course an admin created through the CMS, along with learner progress on it.
27. "Lifetime minutes" and "best streak" on the dashboard are limited to the last 35 days.

### Structural

28. Two skill datasets plus the catalog plus unused tables (section 9).
29. Four code editor implementations and two chat UIs with separate stream parsers.
30. 32 components exceed the repo's own 200-line limit; the largest are `CoursesManager` (541) and `CourseDetail` (538).
31. `src/constants/index.ts` `ROUTES` is maintained by rule but read by nothing.
32. `/api/dashboard` and its hook `useDashboard` duplicate what the client computes and are unused.

---

## 12. Cleanup done on 2026-12-01

Submitted as four small pull requests in December 2026: dead code, unused assets, unused packages, and the docs move.

**Docs.**
Moved `CONVENTIONS.md`, `GOALS.md`, `PROJECT-OVERVIEW.md`, `STRATEGIC-ANALYSIS.md` and `North_Project_Documentation.docx` from the root into `docs/`.
`README.md`, `CLAUDE.md` and `AGENTS.md` stay at the root because GitHub and the AI tools look for them there.
Rewrote the README, which still described a frontend-only project with a planned NestJS backend.
Corrected stale instructions in `CLAUDE.md`, `AGENTS.md` and `CONVENTIONS.md` (a `.brutalist-card` class, an Axios client and stores that no longer exist).

**Deleted, all confirmed to have no importers:**

- The old skill-tree canvas: `components/skill-tree/*`, `lib/skills/layout.ts`, `data/skill-trees/web-development.ts`.
- An unused card kit: `components/nest/cards/*`, `components/nest/ui/*` (including a 12-test file that only tested the deleted helper), `components/nest/dash/palette.ts`.
- Unused barrels: `components/index.ts`, `store/index.ts`, `data/platform/index.ts`, `components/app/ui/index.ts`.
- `components/app/ui/Avatars.tsx`, and shadcn `avatar`, `progress`, `skeleton`, `tooltip`.
- `config/theme.config.ts`, `hooks/useMediaQuery.ts`, `hooks/useTextReveal.ts`.
- `components/shared/ThemeTransition.tsx`, a component that rendered nothing.
- `.eslintrc.json`, ignored by ESLint 9 in favour of `eslint.config.mjs`.
- 14 unreferenced files in `public/`: four starter SVGs and the ten original story images (about 15.5 MB), superseded by the WebP versions in `public/images/story`.

**Unused exports removed:** nine helpers in `lib/utils` (only `cn` is used), 19 legacy interfaces in `types/index.ts`, the mock admin data in `data/platform/admin.ts` (kept the people perch still shows), and a handful of single constants and functions.

**Packages removed:** `axios`, `@gsap/react`, `@types/bcryptjs`, `eslint-config-prettier`.

Net: about 2,270 lines of source and 15.5 MB of assets removed.
Lint, type-check, tests and the production build all pass afterwards.

**Deliberately left alone:**

- `/api/dashboard`, `/api/leaderboard` and `useDashboard`: unused but working, and the leaderboard endpoint is what perch should be wired to.
- `src/constants/index.ts`: unread, but `CLAUDE.md` tells contributors to maintain it.
- `/codespaces`, the exercise runner, the diagnostic and `OnboardingTestNav`: fake or debug, but they are visible product surfaces, so removing them is a product decision.
- `.claude/skills/moodforge`: a design-workflow skill with content from another project (a fintech example); not North code, but part of the team's tooling.
- Unused shadcn sub-exports and the seeded-but-unused database tables.

---

## 13. Where the project stands

The foundation is solid and honest: auth, authorization, a migrated schema, server-owned progress, a real catalog, a working community, an admin panel and an AI assistant.
That covers Milestones 0 to 3 and most of 5, 6, 7 and 8 in `GOALS.md`.

The core promise, "prove a skill and it counts", is not yet delivered.
Courses, the skill map, quizzes and coding challenges are four separate things that do not update each other.
Roughly half of the zones are still static showcases.
Teacher, college and recruiter features (Milestones 9 and 10) have not started beyond roles in the schema.

Suggested order of work:

1. Fix the grader sandbox, or disable `/api/grade` on any deployment with real secrets.
2. Mount the toast container in the student app, and remove the false "XP added" messages.
3. Choose one skill model and connect course completion, quizzes and coding challenges to it.
4. Wire perch to `/api/leaderboard`.
5. Move quiz passes and quest claims to the server so they earn XP and count toward streaks.
6. Add handler-level tests for the gate, the guards and the progress writer.
7. Stop CI builds from migrating the shared database.
