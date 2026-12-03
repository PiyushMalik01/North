# GOALS.md - North Development Roadmap

> Focus: Functionality first. Make it work, then make it beautiful.
> Approach: Little by little. One milestone at a time.

**Last audited**: 2026-08-22, after merging the design-system branch into main.
Every box below was checked by reading the code, not from memory.
A box is ticked only when the feature actually runs; partial work is left unticked with a note saying what exists and what is missing.

Audit and remaining work: `docs/audit/2026-08-22-audit-and-fix-plan.md` (this file lives in `docs/` too).

---

## Current State (August 2026, skill model updated 2026-12-03)

The foundation is no longer missing.
North runs on a real Postgres database behind Prisma with a versioned migration history, Auth.js sessions, a deny-by-default route gate, 30+ API route handlers, and a signed-in product of 30+ pages across 12 zones on one design system.

- [x] Landing page, blog, intro story, dark/light theme system
- [x] PostgreSQL (Supabase) via Prisma 7, with a versioned migration history
- [x] Auth.js: credentials + Google, JWT sessions, role and suspension enforced
- [x] Deny-by-default route gate (`src/proxy.ts`) plus per-handler authorization
- [x] Backend API: content, progress, onboarding, profile, activity, dashboard,
      leaderboard, huddle (rooms, chat, votes, reports), AI, and `/api/admin/*`
- [x] Shared design system - `src/components/app/ui` drives every zone
- [x] Real data flow for progress, XP, streaks, the activity log, and the
      admin panel, all server-owned
- [x] Server-side code grading in an isolated sandbox, with hidden test cases
- [x] Test suite - 249 unit tests across 23 files, 73 database tests (`npm run test:db`) and 10 Playwright browser tests (`npm run test:e2e`, local database only); CI runs `Verify` and `Browser tests`. Line coverage was about 9% on 2026-12-01 and has not been re-measured
- [ ] Assessments, quests, the drift feed, events, notifications and the job
      market still read from static modules in `src/data/platform/`
- [x] One skill-tree dataset - the database tree is the single source of truth (merged 2026-12-03, pull requests #14 to #19); `trace.ts` is deleted and `curriculum.ts` is seed data only
- [x] Rate limits stored in Postgres (`RateLimitWindow`)
- [ ] Not live yet: Vercel deployments fail because the build cannot reach the production database, and the shared database has neither new migration applied nor the tree seeded
- [ ] Nothing can mark a skill done: every learner reads "0 of 25 proven" until the assessment engine exists
- [ ] The exercise runner submits nowhere and diagnostic results are not saved

**Biggest remaining gap**: quests, the drift feed, events and the job market still read
from static modules rather than the database. See Milestone 9 and 10.

---

## Milestone 0: Foundation (Week 1-2)
> Without this, nothing else works.

### 0.1 - Database Setup
- [x] Choose database provider (PostgreSQL on Supabase)
- [x] Set up database connection and environment variables
- [x] Install ORM (Prisma 7)
- [x] Create initial schema: `User`, `Account`, `Session` tables
- [x] Run first migration - five migrations, including RLS and integrity constraints
- [x] Seed script for development data

### 0.2 - Authentication
- [x] Install and configure Auth.js (NextAuth v5) with App Router
- [x] Email/password credentials provider
- [x] Google OAuth provider
- [x] Sign up page (`/signup`)
- [x] Login page (`/login`)
- [x] Protected route middleware - `src/proxy.ts`, deny-by-default
- [x] Session management (JWT strategy)
- [x] Connect auth store to real session data
- [x] Logout functionality
- [ ] Update Navbar to show auth state - the landing `Navbar` does not read the session; the app shell does

**Done when**: A user can sign up, log in, see their session, and log out. Protected pages redirect to login.
**Status**: met.
Anything not explicitly listed as public now requires a session, and role plus suspension are re-read from the database on a short TTL, so a revoked role stops working without waiting for the token to expire.

### 0.3 - API Layer
- [x] Set up Next.js API routes structure (`src/app/api/`)
- [x] Auth API routes (handled by Auth.js)
- [x] Response helpers - `src/lib/api/errors.ts` wraps every handler in one error envelope
- [x] Rate limiting middleware - `src/lib/api/rate-limit.ts`
- [x] Error handling middleware - the `route()` wrapper

---

## Milestone 1: User Profile (Week 3)
> Users need identity before they can learn.

### 1.1 - Profile Schema & API
- [x] Extend User model: `UserProfile` holds the extended fields
- [x] `GET /api/profile` - the signed-in user's profile
- [x] `PATCH /api/profile` - update it (PATCH rather than PUT; the writes are partial)
- [ ] `GET /api/profile/[id]` - no public profile endpoint yet
- [ ] Profile completion percentage calculation

### 1.2 - Profile Pages
- [ ] Profile setup page - `/onboarding` covers first run, but there is no `/profile/setup`
- [x] Profile view page (`/profile`, which points at the halo zone)
- [x] Profile edit page - `/settings` edits name, bio, college, year and north star
- [ ] Avatar upload

**Done when**: Users have profiles with real data persisted in the database.
**Status**: met for the signed-in user. Public profiles are Milestone 10.

---

## Milestone 2: Skill Tree Data Model (Week 4-5)
> The core of what makes North different.

### 2.1 - Skill Schema
- [x] `SkillTree` and `SkillNode` tables
- [x] `SkillPrerequisite` table (DAG edges)
- [x] `SkillBranch` table, and tree `kind` (SKILL or SUBJECT), `ownerType` (PLATFORM or COLLEGE), `collegeId` and `published`
- [x] Node fields: `branchId`, `whyNow`, `xp`, `passPercent` (default 70), `exercise`, `retiredAt`; `SkillNodeCourse` links nodes to courses
- [x] `LearningContent` gained `key`, `source`, `minutes`, `sortOrder`; `UserContentProgress` records finished lessons
- [x] `UserSkillProgress` table with a `SkillStatus` enum
- [x] Seed data: `npm run db:seed` writes the `web-development` tree - 6 branches, 25 skills, 73 lessons, 40 prerequisite edges
- [x] Migration `20261203000100_skill_tree_model` (additive); an earlier 17-node tree is renamed in place and 3 nodes are retired, never deleted

### 2.2 - Skill Tree API
- [x] `GET /api/skills/trees`
- [x] `GET /api/skills/[id]` (id or slug)
- [x] `POST /api/skills/[id]/start`
- [x] `POST /api/skills/[id]/lessons` - sets one lesson done or not done; fixed 10 XP per lesson, taken back on un-tick, paid at most once
- [x] `GET` and `POST /api/admin/skills` behind `requireAdmin()`
- [x] Prerequisite validation on the server (no loops, same tree only)
- [x] Node state computed on the server only (`src/lib/skills/state.ts`, `service.ts`): done needs a passed assessment; cleared as a prerequisite when done or every lesson is finished; locked until every prerequisite is cleared; in progress once started or one lesson is finished; otherwise open; retired nodes are hidden and gate nothing
- [ ] `POST /api/skills/[id]/complete` - deliberately absent; a skill is done only by passing an assessment (Milestone 4)

### 2.3 - Skill Tree Page
- [x] Skill tree visualization (`/trace/map`), reading `src/store/skillStore.ts`
- [x] Render the DAG as an interactive node graph
- [x] Node states visually distinct, from server state
- [x] Click node goes to the skill detail page (`/skills/[slug]`)
- [x] `/skills/[slug]` is public, rendered from the database and cached for five minutes; a signed-in learner's state is overlaid and lessons can be ticked there
- [x] Progress indicator; dashboard snapshot, header search and badge rules read the same store
- [x] Admin "Skill tree" tab in `/admin/content`: publish or hide a tree, add and rename branches, add and edit skills, set prerequisites, edit lessons, retire and restore skills; material links must be http or https
- [x] Sitemap built from published platform skills

**Status**: met in code and merged to `main` on 2026-12-03, but not live.
The shared database does not yet have the migration or the seeded tree, and Vercel builds are failing.
Remaining work:
- Every learner reads "0 of 25 proven" until the assessment engine (Milestone 4) can mark a skill done.
- Links between skills use the slug alone; they must carry the tree once subject trees exist.
- Un-ticking a lesson still counts as activity for the day streak.
- The eight practice quizzes in prove no longer mark skills, and skip-challenge questions sit in `src/data/skip-challenges.ts` until the assessment engine grades them on the server.

---

## Milestone 3: Dashboard (Week 6)
> Users need a home after login.

### 3.1 - Dashboard Page
- [x] Dashboard page (`/dashboard`) - the post-login landing
- [x] Current skills in progress, with progress bars
- [x] Recommended next skills (`NextStep.tsx`)
- [x] Recent activity feed (the trail, from the server's activity log)
- [x] Quick stats: skills completed, streak, time spent, XP

### 3.2 - Dashboard API
- [x] `GET /api/dashboard` - the aggregated snapshot
- [x] `GET /api/activity` - per-day XP, minutes, materials, proves and quests
- [x] Recommendations engine (unlocked skills, ordered)

**Done when**: After login, users land on a dashboard showing their skill progress and next steps.
**Status**: met.
Every figure is server-owned: XP, streak, rank and level come from `/api/progress`, and the per-day chart and "time studied" from `/api/activity`, which joins `Material.minutes`.
A new account reads 0 rather than a flattering constant, and local-only state is scoped to the account that produced it so progress cannot leak between users on a shared browser.

---

## Milestone 4: Assessments (Week 7-9)
> Skills mean nothing without proof.

### 4.1 - Assessment Schema
- [x] `Assessment` table with an `AssessmentType` enum
- [x] `AssessmentResult` table
- [x] Coding challenges with hidden test cases (`src/lib/grader/testbank.ts`, server-only)
- [ ] `QuizQuestion` table
- [ ] Seed data: assessments per skill node

### 4.2 - Assessment API
- [x] `POST /api/grade` - grades a submission and returns the verdict
- [x] Grading logic - the submission runs against the test cases in a sandbox
- [x] Pass/fail determination - every test must pass
- [x] XP awarded on first pass, through the same `applyActivity` path as everything else
- [ ] `GET /api/assessments/[skillId]` and `[id]`
- [ ] Auto-complete a skill node on pass

### 4.3 - Assessment Pages
- [x] Challenge list (`/prove/code`) and challenge page (`/prove/code/[id]`)
- [x] Coding exercise page with Monaco (`/skills/[slug]/exercise`)
- [x] Results: per-test verdict, captured console output, runtime errors
- [ ] Quiz assessment page

### 4.4 - Code Execution
- [x] Server-side execution in an isolated sandbox, and a test case runner
- [x] Compare output vs expected, with deep equality
- [ ] Harden the sandbox to OS-level isolation (isolated-vm, container or micro-VM)

**Done when**: Users can take coding and quiz assessments, get graded, and have skills auto-complete on pass.
**Status**: coding challenges are graded for real; quizzes are not built.
A submission runs in a Node worker on a fresh `vm` context with no Node globals, capped memory and a hard wall-clock kill, so an infinite loop cannot hang the request.
Hidden test cases and their expected values never leave the server, so answers cannot be hard-coded to the visible checks.
The `Grader` interface exists so the backend can be swapped for stronger isolation without touching callers; that hardening is the remaining work here.

---

## Milestone 5: Learning Content (Week 10-11)
> Content that teaches, not just tests.

### 5.1 - Content Schema
- [x] `LearningContent` table with a `ContentType` enum
- [x] `Material`, `Course`, `Roadmap` and `RoadmapStep` tables
- [x] `UserMaterialProgress` and `UserCourseProgress` tables
- [x] Catalog metadata: providers, modules, workload, certificates, thumbnails

### 5.2 - Content API & Pages
- [x] `GET /api/content` - fetches the catalog
- [x] Content viewer within the skill detail page
- [x] External link cards, provider logos and course thumbnails
- [x] The provider's official module curriculum on the course page
- [x] Mark as read/completed tracking, with the server recording the time
- [ ] Markdown rendering for notes
- [x] Video embed support (`trace/VideoEmbed.tsx`, click-to-play YouTube)

**Status**: largely met.
A failed content fetch keeps what is already on screen rather than blanking the library.

---

## Milestone 6: AI Chatbot (Week 12-13)
> The intelligent assistant that makes North unique.

### 6.1 - Chat Infrastructure
- [x] Provider configuration through `AIConfig` and the `/admin/ai` panel
- [x] Chat API route with streaming (`POST /api/ai/chat`, `text/event-stream`)
- [x] Connection lifecycle routes (`ai/connect`, `ai/disconnect`, `ai/status`, `ai/poll`)
- [ ] `ChatMessage` table - AI turns are not persisted
- [ ] System prompt carrying full student context

### 6.2 - Chat UI
- [x] Chat panel component - `NorDock` and `NorPanel` on every signed-in page, plus `NorStep.tsx` in onboarding
- [ ] Message bubbles with markdown rendering
- [x] Streaming response display
- [ ] Context indicator
- [ ] Two modes: Assist and Assessment

**Status**: Nor is available on every signed-in page and in onboarding; turns are not persisted and there is no markdown rendering.

---

## Milestone 7: Streaks & Basic Gamification (Week 14-15)
> Engagement mechanics that keep users coming back.

- [x] Activity log - the `ActivityLog` table, aggregated per day by `/api/activity`
- [x] Daily streak tracking, computed server-side on a UTC frame
- [x] Streak display on the dashboard and in halo (`StreakGrid.tsx`)
- [x] XP for completing content, awarded by the server
- [x] User stats: XP, streaks, skills completed, time studied
- [x] Level and rank system (`src/lib/progress/shared.ts`)
- [x] Achievement badges - gleams, derived from real progress in `gleam-rules.ts`
- [ ] XP for passing assessments - blocked on Milestone 4

**Status**: met, minus the assessment half.
The client no longer invents XP: it sends the intent, the server decides the reward and returns the new snapshot.

---

## Milestone 8: Community (Week 16-18)
> Learning is better together.

- [x] `Community` and `Membership` tables
- [x] `Post`, `Comment` and `Vote` tables
- [x] `Thread`, `ThreadParticipant` and `Message` tables for direct chat
- [x] Community listing and feed (the huddle zone)
- [x] Post detail page (`/huddle/post/[id]`)
- [x] Create post, upvote/downvote, comments
- [x] Direct messaging (`/huddle/chat`) and the flock (`/huddle/flock`)
- [x] Reporting and a moderation queue
- [ ] Rich text editor for posts
- [ ] Nested comment replies

**Status**: met.

---

## Milestone 9: Teacher & College Features (Week 19-21)

- [x] Roles exist in the schema (`STUDENT`, `TEACHER`, `ADMIN`, `RECRUITER`)
- [x] Admin panel: `/admin` with users, content, moderation, system and AI sections
- [x] Admin surface gated behind the `ADMIN` role, plus per-handler checks
- [x] Account suspension enforced at the gate
- [ ] Teacher registration flow and a teacher dashboard
- [ ] Broadcast system
- [ ] College admin panel
- [ ] Event creation - the flare zone lists events and remembers who is attending, but nothing creates them

---

## Milestone 10: Career & Recruiter Features (Week 22-24)

- [x] Career surface: the field zone with roles, firms and market demand
- [ ] Public skill profile page (`/u/[username]`)
- [ ] Skill graph visualization on a public profile
- [ ] Resume auto-generation from skill data
- [ ] Recruiter search/filter API
- [ ] Company dashboard

---

## Decision Log

Track major technical decisions here so we remember why.

| Date | Decision | Reasoning |
|------|----------|-----------|
| 2026-05-15 | Start with Next.js API routes, not separate NestJS | Faster MVP. One codebase. Can extract later. |
| 2026-08-22 | Serve skill trees and the course catalog from typed data modules, not skill endpoints | The tree is authored content, not user data. Static data prerenders, stays type safe and needs no round trip. Progress, which is per user, still goes through the API. |
| 2026-12-03 | Skill trees live in the database, and node state is computed on the server; this replaces the 2026-08-22 decision to serve trees from static modules | Three unrelated skill sets existed. A database tree can be edited by admins, owned by a college later, and joined to per-user progress. State is never stored or accepted from a client. |
| 2026-08-22 | One design system in `components/app/ui` for every zone | Three visual languages and six page widths were running at once. |
| 2026-08-22 | Derive badges from progress rather than granting them through a store call | The granting call was never invoked, so badges stayed locked. Deriving is correct retroactively. |
| 2026-08-22 | The server owns XP, streak, level and rank; the client only sends intent | The client used to award its own XP from localStorage, so the figures were only as honest as the browser. Local-only state is scoped to an account so it cannot leak between users. |
| 2026-08-22 | `/api/activity` aggregates per day and joins `Material.minutes` rather than storing minutes on the log row | Keeps history correct for rows written before the aggregate existed, and stays correct if a material's length is later edited. |

---

## Rules for This Roadmap

1. **Complete one milestone before starting the next.** No skipping ahead.
2. **Each checkbox is a work session.** Do not try to do everything in one day.
3. **Test each feature before moving on.** It must work, not just compile.
4. **Functionality over aesthetics.** Use basic UI that works. Polish comes after Milestone 8.
5. **Seed real data.** Every feature needs test data to verify it works.
6. **Commit after each completed sub-milestone** (0.1, 0.2, etc.).
7. **Update this file** as you complete items. Check the boxes.
8. **Only tick a box you have verified in the running product.** A roadmap that overstates progress is worse than no roadmap.

---

## Next Three Sessions

1. **Get the skill model live**: fix the Vercel build, apply the two new migrations to the shared database and seed the tree.
2. **Build the assessment engine (Milestone 4)**: quiz assessments, and let passing an assessment complete the skill node it belongs to rather than only awarding XP.
3. **Move quests, events and the job market off static modules** onto the database, the way courses and progress already are.
