# GOALS.md - North Development Roadmap

> Focus: Functionality first. Make it work, then make it beautiful.
> Approach: Little by little. One milestone at a time.

**Last audited**: 2026-08-22, against commit `f47b913`.
Every box below was checked by reading the code, not from memory.
A box is ticked only when the feature actually runs; partial work is left unticked with a note saying what exists and what is missing.

---

## Current State (August 2026)

The foundation is no longer missing.
North runs on a real Postgres database behind Prisma, with Auth.js sessions, 18 API route handlers and a signed-in product of 30+ pages across 12 zones.

- [x] Landing page (Hero, Features, HowItWorks, CTA, Navbar, Footer)
- [x] Dark/light theme system
- [x] CodeSpaces IDE prototype (Monaco editor, problem panel)
- [x] TypeScript type definitions for all core entities
- [x] Zustand stores (auth, skill, theme, content, progress)
- [x] Utility functions, hooks, constants, routes
- [x] Database - PostgreSQL via Prisma 7 (`@prisma/adapter-pg`), 30+ models
- [x] Authentication - Auth.js v5, credentials + Google, JWT sessions
- [x] Backend API - 18 route handlers under `src/app/api`
- [x] Real data flow - dashboard figures derive from a per-day activity log
- [x] Shared design system - `src/components/app/ui` drives every zone
- [x] Test suite - 103 tests across 7 files, lint clean, production build green

**Biggest remaining gap**: the signed-in product is not access controlled.
Only `/admin` checks a session; see Milestone 0.2.

---

## Milestone 0: Foundation (Week 1-2)
> Without this, nothing else works.

### 0.1 - Database Setup
- [x] Choose database provider (PostgreSQL)
- [x] Set up database connection and environment variables
- [x] Install ORM (Prisma 7)
- [x] Create initial schema: `User`, `Account`, `Session` tables
- [ ] Run first migration - the project uses `prisma db push`; there is no `prisma/migrations` directory, so schema history is not versioned
- [x] Seed script for development data (`seed.ts`, `seed-huddle.ts`, `seed-platform.ts`)

### 0.2 - Authentication
- [x] Install and configure Auth.js (NextAuth v5) with App Router
- [x] Email/password credentials provider
- [x] Google OAuth provider
- [x] Sign up page (`/signup`)
- [x] Login page (`/login`)
- [ ] Protected route middleware - **not done**, and this is the top priority
- [x] Session management (JWT strategy)
- [x] Connect auth store to real session data
- [x] Logout functionality
- [x] Update Navbar to show auth state (logged in / logged out)

On protected routes: there is no `src/middleware.ts`, and `src/app/(platform)/layout.tsx` renders `PlatformShell` with no session check.
The only guard in the codebase is `src/app/admin/layout.tsx`, which redirects non-`ADMIN` users to `/dashboard`.
Every zone under `(platform)` is therefore reachable signed out.

### 0.3 - API Layer
- [x] Set up Next.js API routes structure (`src/app/api/`)
- [x] Auth API routes (handled by Auth.js)
- [ ] Response helpers (success/error formatting matching `ApiResponse<T>` type) - each route hand-rolls its own `NextResponse.json`
- [ ] Rate limiting middleware (basic)
- [ ] Error handling middleware

**Done when**: A user can sign up, log in, see their session, and log out. Protected pages redirect to login.
**Status**: sign up, log in, session and log out all work. The redirect half is still open.

---

## Milestone 1: User Profile (Week 3)
> Users need identity before they can learn.

### 1.1 - Profile Schema & API
- [x] Extend User model: `UserProfile` holds the extended fields
- [ ] `GET /api/profile` - no such route; profile data is read through the session and stores
- [ ] `PUT /api/profile` - no such route
- [ ] `GET /api/profile/[id]` - no public profile endpoint
- [ ] Profile completion percentage calculation

### 1.2 - Profile Pages
- [ ] Profile setup page - `/onboarding` covers first run, but there is no `/profile/setup`
- [x] Profile view page (`/profile`, which points at the halo zone)
- [ ] Profile edit page - `/settings` exists but does not edit profile fields
- [ ] Avatar upload

**Done when**: Users have profiles with real data persisted in the database.
**Status**: the schema is there, the read/write API is not.

---

## Milestone 2: Skill Tree Data Model (Week 4-5)
> The core of what makes North different.

### 2.1 - Skill Schema
- [x] `SkillTree` and `SkillNode` tables
- [x] `SkillPrerequisite` table (DAG edges)
- [x] Skill categories, via `SkillTree` plus `Topic`
- [x] `UserSkillProgress` table with a `SkillStatus` enum
- [x] Seed data: a complete skill tree (26 skill routes prerender at build)

### 2.2 - Skill Tree API
- [ ] `GET /api/skills/tree/[category]` - trees are served from `src/data/platform/trace.ts`, not an endpoint
- [ ] `GET /api/skills/[id]` - same
- [ ] `POST /api/skills/[id]/start`
- [ ] `POST /api/skills/[id]/complete`
- [x] Fetch the user's skill progress - `GET /api/progress` covers this
- [x] Prerequisite validation - `SkillMap.tsx` derives `locked` from unmet `deps`

### 2.3 - Skill Tree Page
- [x] Skill tree visualization page (`/skills`, plus `/trace/map`)
- [x] Render the DAG as an interactive node graph
- [x] Node states visually distinct (`done` / `open` / `locked`)
- [x] Click node goes to the skill detail page (`/skills/[slug]`)
- [x] Progress indicator

**Done when**: Users can view a skill tree, see their progress, and start/complete skills.
**Status**: met through the UI and the progress API. Dedicated skill endpoints were not needed.

---

## Milestone 3: Dashboard (Week 6)
> Users need a home after login.

### 3.1 - Dashboard Page
- [x] Dashboard page (`/dashboard`) - the post-login landing
- [x] Current skills in progress, with progress bars
- [x] Recommended next skills (`NextStep.tsx`)
- [x] Recent activity feed (the trail, from the event log)
- [x] Quick stats: skills completed, streak, time spent, XP

### 3.2 - Dashboard API
- [ ] `GET /api/dashboard` - not a route; `src/lib/dashboard/metrics.ts` computes one snapshot every screen reads
- [x] Recommendations engine (unlocked skills, ordered)

**Done when**: After login, users land on a dashboard showing their skill progress and next steps.
**Status**: met.
Every figure derives from `src/lib/platform/activity.ts`, so a new account reads 0 rather than a flattering constant.

---

## Milestone 4: Assessments (Week 7-9)
> Skills mean nothing without proof.

### 4.1 - Assessment Schema
- [x] `Assessment` table with an `AssessmentType` enum
- [x] `AssessmentResult` table
- [ ] `CodingChallenge` table
- [ ] `QuizQuestion` table
- [ ] Seed data: assessments per skill

### 4.2 - Assessment API
- [ ] `GET /api/assessments/[skillId]`
- [ ] `GET /api/assessments/[id]`
- [ ] `POST /api/assessments/[id]/submit`
- [ ] Grading logic
- [ ] Pass/fail determination
- [ ] Auto-complete skill node on pass

### 4.3 - Assessment Pages
- [ ] Assessment list per skill
- [x] Coding exercise page with Monaco (`/skills/[slug]/exercise`)
- [ ] Quiz assessment page
- [ ] Results page

### 4.4 - Code Execution
- [ ] Client-side execution and a test case runner
- [ ] Compare output vs expected

**Done when**: Users can take coding and quiz assessments, get graded, and have skills auto-complete on pass.
**Status**: the weakest milestone.
Exercises ship starter code through `src/data/curriculum.ts` and render in Monaco, but nothing grades a submission, so no skill can be earned by proof yet.
This is the next milestone to work on.

---

## Milestone 5: Learning Content (Week 10-11)
> Content that teaches, not just tests.

### 5.1 - Content Schema
- [x] `LearningContent` table with a `ContentType` enum
- [x] `Material`, `Course`, `Roadmap` and `RoadmapStep` tables
- [x] `UserMaterialProgress` and `UserCourseProgress` tables

### 5.2 - Content API & Pages
- [x] `GET /api/content` - fetches the catalog
- [x] Content viewer within the skill detail page
- [x] External link cards and provider logos
- [x] Mark as read/completed tracking, which now records lesson length
- [ ] Markdown rendering for notes
- [ ] Video embed support

**Done when**: Each skill node has learning material users can consume before taking assessments.
**Status**: largely met.
A failed content fetch no longer replaces good data with empty arrays.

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
- [ ] Chat panel component - the only caller today is `NorStep.tsx` in onboarding
- [ ] Message bubbles with markdown rendering
- [x] Streaming response display
- [ ] Context indicator
- [ ] Two modes: Assist and Assessment

**Done when**: Users can chat with an AI that knows their current skill context.
**Status**: the pipe works end to end, but it is only wired into onboarding.

---

## Milestone 7: Streaks & Basic Gamification (Week 14-15)
> Engagement mechanics that keep users coming back.

- [x] Activity log - `ActivityLog` plus `src/lib/platform/activity.ts`
- [x] Daily streak tracking, current and best
- [x] Streak display on the dashboard and in halo (`StreakGrid.tsx`)
- [x] XP for completing content
- [x] User stats: XP, streaks, skills completed, time studied
- [x] Level system (`levelFromXp`, `xpIntoLevel`, `xpToNextLevel`)
- [x] Achievement badges - gleams, derived from real progress in `gleam-rules.ts`
- [ ] XP for passing assessments - blocked on Milestone 4

**Done when**: Users earn XP, maintain streaks, and see their level on the dashboard.
**Status**: met, minus the assessment half.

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
- [x] APIs: `huddle/posts`, `huddle/comments`, `huddle/vote`, `huddle/communities`, `huddle/threads`, `huddle/me`
- [ ] Rich text editor for posts
- [ ] Nested comment replies

**Done when**: Users can join communities, post, comment, and vote.
**Status**: met.

---

## Milestone 9: Teacher & College Features (Week 19-21)

- [x] Roles exist in the schema (`STUDENT`, `TEACHER`, `ADMIN`, `RECRUITER`)
- [x] Admin panel: `/admin` with users, content, moderation, system and AI sections
- [x] Admin surface gated behind the `ADMIN` role
- [ ] Teacher registration flow and a teacher dashboard
- [ ] Broadcast system
- [ ] College admin panel
- [ ] Event creation - the flare zone lists events and persists registrations, but nothing creates them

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
| 2026-08-22 | Compute dashboard figures in one shared snapshot (`lib/dashboard/metrics`) | Two screens cannot disagree if they read the same snapshot. Replaced hardcoded constants. |
| 2026-08-22 | Derive badges from progress rather than granting them through a store call | The granting call was never invoked, so badges stayed locked. Deriving is correct retroactively. |
| 2026-08-22 | One design system in `components/app/ui` for every zone | Three visual languages and six page widths were running at once. |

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

1. **Close Milestone 0.2**: add a session guard for `(platform)` so the signed-in product is actually signed in only.
2. **Milestone 4**: give exercises real test cases and a grader, then let a pass complete a skill node and award XP.
3. **Milestone 1.1**: add the profile read/write API so `/settings` can edit real fields.
