# GOALS.md - North Development Roadmap

> Focus: Functionality first. Make it work, then make it beautiful.
> Approach: Little by little. One milestone at a time.

**Last audited**: 2026-08-22, after merging the design-system branch into main.
Every box below was checked by reading the code, not from memory.
The state sections were brought up to date on 2026-12-03 after "Section 2 - Assessment engine" (pull requests #21 to #30).
They were updated again on 2026-12-03 after "Section 3 - code runner and coding section" (pull requests #32 to #35, #40, #41, #45, #46 and #52).
A box is ticked only when the feature actually runs; partial work is left unticked with a note saying what exists and what is missing.

Audit and remaining work: `docs/audit/2026-08-22-audit-and-fix-plan.md` (this file lives in `docs/` too).

---

## Current State (August 2026, updated 2026-12-04 after the code runner, the coding section, Sections 4, 5, 8, 10, 11 and 14)

The foundation is no longer missing.
North runs on a real Postgres database behind Prisma with a versioned migration history, Auth.js sessions, a deny-by-default route gate, 66 API route handler files, and a signed-in product of 30+ pages across 13 zones on one design system.

- [x] Landing page, blog, intro story, dark/light theme system
- [x] PostgreSQL (Supabase) via Prisma 7, with a versioned migration history
- [x] Auth.js: credentials + Google, JWT sessions, role and suspension enforced
- [x] Deny-by-default route gate (`src/proxy.ts`) plus per-handler authorization
- [x] Backend API: content, progress, onboarding, profile, activity,
      leaderboard, assessments, quests, huddle (communities, chat, hubs, votes, awards, reports), AI, and `/api/admin/*`
- [x] Shared design system - `src/components/app/ui` drives every zone
- [x] Real data flow for progress, XP, streaks, the activity log, and the
      admin panel, all server-owned
- [x] Server-side code grading in the Piston runner, a separate container (JavaScript, Python, Java, C, C++), with hidden test cases; `POST /api/grade` answers 503 unless `PISTON_URL` is set.
  Production has no runner configured yet
- [x] Test suite - 753 unit tests across 49 files, 352 database tests across 39 files, 28 runner tests and 64 Playwright browser tests in 17 files, each run at desktop and phone width (counted on 2026-12-04).
The browser tests are `npm run test:e2e`, local database only).
CI runs `Verify`, `Browser tests` and `Runner tests` (the last needs a real Piston, started in the job)
- [ ] Line coverage was about 9% on 2026-12-01 and has not been re-measured
- [x] Assessment engine: server-graded skill tests, a passing score completes the skill node, XP scaled by score; written answers marked by the AI or by an admin at `/admin/reviews`
- [x] Quests counted and paid on the server (`src/lib/quests/`, `/api/quests`)
- [x] Self-hosted fonts (`src/app/fonts`)
- [ ] The drift feed, notifications, the job market and the leaderboard page
      still read from static modules in `src/data/platform/`
- [x] Section 10 - colleges, teachers, events, challenges (2026-12-04): verified college membership (Google sign-in on an approved domain, else a college admin), college roles, teacher applications, events and sponsored challenges in the database with proof of work, doubts with mentor points, college broadcasts, and the verified college board; see chapter 25 of `docs/NORTH-KNOWLEDGE.md`
- [ ] Not built in Section 10: College SSO (designed only), emailed membership codes, edit and delete screens for events and challenges, and the cron entry in `vercel.json` that broadcast reminders need
- [x] One skill-tree dataset - the database tree is the single source of truth (merged 2026-12-03, pull requests #14 to #19); `trace.ts` is deleted and `curriculum.ts` is seed data only
- [x] Rate limits stored in Postgres (`RateLimitWindow`)
- [x] Section 4, feature 2a - optional personal details (location, gender, pronouns, field of study, weekly hours) saved from Settings (merged 2026-12-03, #36)
- [x] Section 4, feature 2b - avatar builder, shown in Settings and the app rail (merged 2026-12-03, #37)
- [x] Section 4, feature 3 - recommender, saved track and the "Your plan" roadmap (merged 2026-12-03, #38 and #47); weights are first guesses and interest matching uses a small hand-written map
- [x] Section 4, feature 2c - known skills and the five-question placement check (merged 2026-12-03, #39); a pass skips prerequisites and pays no XP
- [x] Section 4, feature 2d - optional personality steps in onboarding and the onboarding gate (merged 2026-12-03, #48); the public cached skill pages are not gated
- [x] Section 8 - community completion (merged 2026-12-03, #42 to #44, #49, #51, #53, #54, #56 to #58 and #60): create, search, join and leave communities; start direct and group chats, block people; nested replies to 4 levels, awards and social points; an automatic first pass for moderation; hubs with a shared progress board
- [x] Section 5 - notes and videos (2026-12-04): lesson page with Markdown notes and embedded videos, checkpoints, Say it straight, helpful feedback, AI-drafted notes with an admin review queue at `/admin/lessons`, and seeded notes, videos and checkpoints
- [x] Section 14 - play layer, wave 1 (2026-12-04): a daily Stack of up to 12 practice cards, an arcade of eight card kinds, the Daily One-Shot with a share text, spaced recall (echoes) of passed nodes, calm mode, a practice XP cap of 150 a day, a first win in onboarding, and ghost runs on coding practice
- [x] Section 11 - subjects, past papers, mock exams and play wave 3 (2026-12-04): six platform subject trees, follow up to 12 subjects, timed mock exams, past papers with timed online attempts and self-marking, six North practice papers, the Branch boss, the Kal exam hai sprint, AI practice drafts behind an admin review, Duet, Stitch Nor, Roast my code and Voice explain; chapter 26 of `docs/NORTH-KNOWLEDGE.md`
- [x] College content (Section 11, 2026-12-04): a teacher or college admin keeps up to 40 subject trees and 200 past papers of their own college at `/huddle/college/content`, visible to that college's verified members only; staff set no XP or pass mark; chapter 26 of `docs/NORTH-KNOWLEDGE.md`
- [ ] Not built in Section 11: real college exam papers (only North practice papers are seeded), a topic page for subject nodes (a topic links to its test only), and a second boss (only the `core` branch of `web-development` has one)
- [ ] Not built in the community: editing or deleting a community, private or college-gated communities, reporting chat messages, real-time push in chat, and a cap on social points from votes
- [ ] Not built in the play layer: team and hub mechanics (challenges, streak rules and rewards for a hub), the wave 2 card kinds, authored cards for skills other than `js-modern` and in languages other than JavaScript, and a board of play results
- [ ] The play layer needs `npm run db:seed` where it is deployed, for the practice question pool
- [ ] The shared database needs `npm run db:seed` (skills, questions, quests) from the owner's side, or skill tests have no questions
- [x] Skill tests have a coding section (relative weight 40), dealt only where a runner is configured and the skill has a challenge; so far only `js-modern` has one
- [x] One shared code editor, one paste policy, and `/codespaces` redirects to `/prove/code`
- [x] Every graded code submission is kept (latest 30 per learner and challenge), with a History panel, Load and Download on the challenge screen
- [x] The exercise page is a practice space with a sandboxed live preview; it grades nothing and awards nothing
- [ ] Production has no code runner.
  Where to host one is undecided and it must be free; until then grading and the coding section are off there
- [ ] Coding challenges for skills other than `js-modern`
- [ ] A browser test for the coding section of a skill test (the browser CI job has no runner)

**Biggest remaining gap**: the drift feed, the job market and the leaderboard page still
read from static modules rather than the database, and production has no code runner.
See Milestone 4, 9 and 10.

---

## Milestone 0: Foundation (Week 1-2)
> Without this, nothing else works.

### 0.1 - Database Setup
- [x] Choose database provider (PostgreSQL on Supabase)
- [x] Set up database connection and environment variables
- [x] Install ORM (Prisma 7)
- [x] Create initial schema: `User`, `Account`, `Session` tables
- [x] Run first migration - eleven migrations, including RLS, integrity constraints, the skill, rate limit and assessment tables, and the code submission history columns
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

**Status**: met in code and merged to `main`.
A skill is now marked done by passing its test (Milestone 4).
Remaining work:
- Links between skills use the slug alone; they must carry the tree once subject trees exist.
- Finishing a course does not clear a skill node.
- The old practice quizzes and the skip checks are deleted; `/diagnostic` redirects to `/prove`.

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
- [x] Coding challenges with hidden test cases (`src/lib/grader/testbank.ts`, server-only); each names its skill
- [x] `Question`, `AssessmentSection`, `AssessmentAttempt`, `AttemptSection` and `CodeSubmission` tables, and `AssessmentType.SKILL` (migration `20261204000000_assessment_engine`)
- [x] `CodeSubmission` keeps every graded submission with its language and counts (migration `20261205000100_code_submission_history`)
- [x] Seed data: 350 questions for the 25 skills (6 quiz, 6 rapid-fire, 2 reasoning each) in `prisma/seeds/data/questions/`, loaded by `prisma/seeds/questions.ts`

### 4.2 - Assessment API
- [x] `POST /api/grade` - grades a submission in one of five languages and returns the verdict; 503 and nothing written if the runner is off or down
- [x] `GET /api/grade/history?challengeId=` and `GET /api/grade/history/[id]` - the caller's own submissions, newest first, at most 30, with the source on the second
- [x] Grading logic - the submission runs against the test cases in a sandbox
- [x] Pass/fail determination - every test must pass
- [x] XP awarded on first pass, through the same `applyActivity` path as everything else
- [x] `GET` and `POST /api/assessments`, `GET /api/assessments/attempts/[id]` and `POST /api/assessments/attempts/[id]/sections` (open, run or submit a section); answers are never sent before grading
- [x] Server grading in `src/lib/assessments/`: weighted average over the sections the attempt has, rounded down, pass at `SkillNode.passPercent` (70 by default), attempts expire after two hours
- [x] Auto-complete a skill node on pass, with XP scaled by the best passing score
- [x] AI rubric for written answers (`rubric.ts`); below 0.7 confidence, or with no AI connected, the answer waits for an admin at `/admin/reviews` (`/api/admin/assessments/reviews`)
- [x] Coding section in a skill test: open, run (sample tests only, 20 a minute) and submit (final); not submittable while the runner is down
- [x] Code similarity signal: a fingerprint of each passing code submission, written by `/api/grade` and by the coding section; no screen shows it

### 4.3 - Assessment Pages
- [x] Challenge list (`/prove/code`) and challenge page (`/prove/code/[id]`)
- [x] Practice page with Monaco and a sandboxed live preview (`/skills/[slug]/exercise`); it grades nothing
- [x] History, Load and Download on the challenge page
- [x] Coding section in the test runner and on the result page
- [x] Results: per-test verdict, captured console output, runtime errors
- [x] Skill test list in the prove zone, the test runner at `/prove/test/[skill]`, the result page, and "Take the test" on the skill page
- [x] Review queue for written answers (`/admin/reviews`)

### 4.4 - Code Execution
- [x] Server-side execution in the Piston runner (its own container), and a test case runner
- [x] `npm run runner:up` for a local runner, `npm run test:runner` against it, and a `Runner tests` job in CI
- [x] Compare standard output with the expected output, ignoring only `
`, trailing spaces and trailing blank lines
- [ ] Production runner host, behind a proxy that checks `PISTON_TOKEN`; the host is undecided and must be free

**Done when**: Users can take coding and quiz assessments, get graded, and have skills auto-complete on pass.
**Status**: met in code.
In production the coding parts are off until a runner is hosted.
A skill test has quiz 25, rapid-fire 25 and reasoning 50, plus coding 40 when a runner is configured and the skill has a challenge; the weights are relative, so a test scores the sections it was dealt.
Only `js-modern` has a challenge today.
Coding challenges are graded for real and pay XP, but passing one outside a test does not complete a skill node.
Reviewers are admins only.
A submission runs in the Piston runner, a separate container, in JavaScript, Python, Java, C or C++, with limits on time, memory, processes and output and no network inside a job, so an infinite loop cannot hang the request.
The paste block in a test is a deterrent, not a guarantee.
Hidden test cases and their expected values never leave the server, so answers cannot be hard-coded to the visible checks.
The `Grader` interface keeps the runner swappable; the remaining work is a production runner host and challenges for more skills.

### 4.5 - Subjects, past papers and mock exams (Section 11, 2026-12-04)
Built in three layers and described in chapter 26 of `docs/NORTH-KNOWLEDGE.md`.
- [x] Subject trees (kind `SUBJECT`) read through one rule (`readableTrees`): platform trees for everyone, a college's trees for its active members only
- [x] Six platform subjects: data structures and algorithms, DBMS, operating systems, computer networks, engineering mathematics and web technologies, each with 6 topics and its own question bank
- [x] Follow subjects at `/chart`, at most 12 (`PUT /api/subjects`)
- [x] Timed mock exams (`/api/mocks`): a topic mock of 12 questions in 30 minutes and a subject mock of 30 in 60, drawn from practice questions only, with a server deadline, a 10 second grace and a lazy idempotent close; they prove nothing and pay no XP
- [x] Past papers: six North practice papers (60 minutes, 40 marks), a read rule, timed online attempts, solutions closed during a running attempt, self-marking of written answers, and print
- [x] Admin paper editor and AI practice drafts (`/admin/papers`): a draft reaches learners only after an admin approves it
- [x] Branch boss: 12 quiz and 8 rapid fire questions plus a coding task in 30 minutes, open once every topic of the branch is cleared, pass at 70 percent, 150 XP on the first win only, 48 hour cooldown; one boss exists
- [x] Kal exam hai: a 25 minute sprint of 20 practice questions over the 3 likeliest topics of a subject, with a sheet of misses and recall cards scheduled for the topics missed, never dimming a topic the learner has not proven
- [x] College-owned subject trees and papers, with an editor scoped to college staff (`/huddle/college/content`, routes under `/api/colleges/[slug]/content`)
- [ ] Real college exam papers: the `COLLEGE_EXAM` source exists and an admin can add one, but none is seeded
- [ ] A topic page for the nodes of a subject
- [ ] More bosses than one
- [x] Browser tests for the subject, paper, sprint, admin paper and play wave 3 screens (`e2e/chart-*.spec.ts`, `e2e/admin-papers.spec.ts`, `e2e/play-wave3.spec.ts`)
- [ ] A browser test for a Branch boss sitting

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
- [x] Markdown rendering for notes (the lesson page, `src/components/shared/Markdown`)
- [x] Video embed support (`trace/VideoEmbed.tsx`, click-to-play YouTube)

**Status**: largely met.
A failed content fetch keeps what is already on screen rather than blanking the library.

### 5.3 - Notes and videos (Section 5, 2026-12-04)
- [x] Lesson page `/skills/[slug]/lessons/[key]`: Markdown note or a `youtube-nocookie.com` video, an origin label, previous and next links
- [x] Checkpoint: one multiple-choice question per lesson, graded on the server, 2 XP for a correct first answer
- [x] Say it straight: the learner explains in their own words (paste blocked), sees the model answer, and 2 XP once for "I got it"
- [x] Helpful or not helpful feedback per learner and lesson
- [x] AI-drafted notes (`POST /api/admin/lessons/drafts`) stay drafts until an admin publishes them
- [x] Review queue at `/admin/lessons`: drafts, and published lessons with 2 or more "not helpful" marks since the last review
- [x] Seeded content: 25 North notes, 21 YouTube videos and 119 checkpoints
- [ ] Timers on the lesson page (calm mode now exists, so they are unblocked, but they are not built)
- [x] AI marking of Say it straight (Section 6, 2026-12-04): scored against a rubric per lesson, a pass pays 5 XP in place of the 2 XP self-check
- [x] Duet and Stitch Nor cards (Section 11, 2026-12-04): free-play cards worth 3 XP each, with 12 and 10 authored items; a typed Stitch correction is AI-marked when an AI is connected
- [x] Roast my code (Section 11, 2026-12-04): ten static readability rules over a passing JavaScript submission, at most 5 roasts, no XP; other languages are not roasted
- [x] Voice explain (Section 11, 2026-12-04): Say it straight takes a spoken answer by hold to talk in the browser, up to 400 characters of transcript against 200 typed, marked the same way
- [ ] The other wave 2 mechanics

---

## Milestone 6: AI Chatbot (Week 12-13)
> The intelligent assistant that makes North unique.

### 6.1 - Chat Infrastructure
- [x] Provider configuration through `AIConfig` and the `/admin/ai` panel
- [x] Chat API route with streaming (`POST /api/ai/chat`, `text/event-stream`)
- [x] Connection lifecycle routes (`ai/connect`, `ai/disconnect`, `ai/status`, `ai/poll`)
- [x] Stored history - `NorMessage` (latest 100 per learner, cleared on request)
- [x] System prompt carrying student context, the skill tree, the page and the editor code

### 6.2 - Chat UI
- [x] Chat panel component - `NorDock` and `NorPanel` on every signed-in page, plus `NorStep.tsx` in onboarding
- [x] Message bubbles with markdown rendering
- [x] Streaming response display
- [x] Context indicator - "Include my code" switch and the test chip
- [x] Two modes: Assist and Assessment (hints only while a skill test is open)

**Status**: Nor is available on every signed-in page and in onboarding; turns are stored, replies are Markdown, and hints only apply while a test is open (Section 6, 2026-12-04).

---

## Milestone 7: Streaks & Basic Gamification (Week 14-15)
> Engagement mechanics that keep users coming back.

- [x] Activity log - the `ActivityLog` table, aggregated per day by `/api/activity`
- [x] Daily streak tracking, computed server-side on an IST day (the one day rule, `playDay`; Section 7, 2026-12-04), with streak freezes
- [x] Streak display on the dashboard and in halo (`StreakGrid.tsx`)
- [x] XP for completing content, awarded by the server
- [x] User stats: XP, streaks, skills completed, time studied
- [x] Level and rank system (`src/lib/progress/shared.ts`)
- [x] Achievement badges - gleams, derived from real progress in `gleam-rules.ts`
- [x] XP for passing assessments - scaled by the best passing score, once per test
- [x] Quests with rewards, counted on the server
- [x] Practice cards that pay XP on the server, once per item per day, under a daily cap (Section 14)
- [x] Echoes: spaced recall of passed nodes at 1, 3, 7, 21 and 60 days

**Status**: met.
The client no longer invents XP: it sends the intent, the server decides the reward and returns the new snapshot.

### 7.1 - Streaks, friends, boards and play wave 2 (Section 7, 2026-12-04)
Layers 1 and 2 (engine and server) are built and described in chapter 21 of `docs/NORTH-KNOWLEDGE.md`.
The screens (layer 3) are built too: perch, halo, relight, the daily bug, Ranked Set, the speed board and the run panel.
- [x] One day rule: every day boundary is IST (`playDay`, `periodBounds`), for the streak, quests, the hub board week and the award daily limit
- [x] Streak freeze: one is earned at every 7th streak day, up to 2 held, and a missed day spends one
- [x] Longest streak kept on the profile, and the shown streak (`displayStreak`) used by every reader
- [x] Friends: requests, accept, remove, with caps, a pair lock, and a block that ends the friendship
- [x] Duo streaks: two friends play on the same day, computed on read, one repair a week, at most 3 duos each
- [x] Dim nodes and relight rounds on Sundays, with Aura and titles on `GET /api/play/today` (tree nodes carry only `dimmed` and `lastRecalledAt`)
- [x] Profile attributes blended from real signals, refreshed once a play day
- [x] Boards (`GET /api/leaderboard`): friends, college and all, by mastery, consistency or contribution, for the week or all time
- [x] Ranked Sets and Call your shot: a weekly set of 10 practice questions, a rating and tiers, no XP
- [x] The daily bug (5 XP once) with a discussion thread that opens after the try
- [x] The friend speed board for the Daily One-Shot, and 36 bug hunt items
- [x] The run (3 of 4 steps a day, no XP of its own) and the weekly quests Run, Echoes and One-Shot
- [x] Screens for all of this (layer 3), recorded in the Screens part of chapter 21
- [ ] Share cards, deferred to a follow-up: they wait for the public profile of Section 12
- [ ] Wrapped, deferred to a follow-up: it waits for real data
- [ ] Reminders: they wait for Section 9's notification function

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
- [x] Create, search, join and leave communities
- [x] Start a direct or group chat from a people search, leave a chat, block a person
- [x] Nested comment replies, 4 levels deep
- [x] Awards and social points (votes move them, an upheld report takes 10 away)
- [x] Automatic first pass for moderation: files a report for a human, never removes anything
- [x] Hubs: a group chat with an owner, at most 12 people and an opt-in shared progress board
- [ ] Rich text editor for posts
- [ ] Edit or delete a community; private or college-gated communities
- [ ] Report a chat message; real-time push in chat (it polls)
- [ ] A cap on social points from votes
- [ ] The play layer mechanics that build on hubs (see Section 14 in Current State)

**Status**: met.

---

## Milestone 9: Teacher & College Features (Week 19-21)

- [x] Roles exist in the schema (`STUDENT`, `TEACHER`, `ADMIN`, `RECRUITER`)
- [x] Admin panel: `/admin` with users, content, moderation, system and AI sections
- [x] Admin surface gated behind the `ADMIN` role, plus per-handler checks
- [x] Account suspension enforced at the gate
- [x] Teacher registration flow: apply, then a college admin or a platform admin decides (see 9.1)
- [x] Broadcast system (see 9.1)
- [x] College admin panel (see 9.1)
- [x] Event creation, in the database (see 9.1)
- [ ] A teacher dashboard beyond the doubts and broadcasts screens

### 9.1 - Colleges, teachers, events, challenges (Section 10, 2026-12-04)
Described in chapter 25 of `docs/NORTH-KNOWLEDGE.md`.
- [x] Colleges: anyone signed in requests one with its domains, a platform admin approves, and a platform admin can add one directly
- [x] Verified membership: a Google sign-in with a verified email on an approved domain or subdomain, else a college admin approves
- [x] College roles on `CollegeMember` (student, teacher, college admin, club owner) and `requireCollegeRole`
- [x] Teacher applications, decided by a college admin or, with no college, a platform admin
- [x] Events in the database with public, college and community audiences, capacity, registration and no XP; the old events seed only with `SEED_DEMO_CONTENT=true`
- [x] Sponsored challenges: link entries, voting during judging, the poster judges, dated proof-of-work badges on halo and the public profile (platform challenges only there)
- [x] Doubts within a college, with 5 mentor points once per helpful answer and a mentor board
- [x] College broadcasts (announcements and research help) with inbox notifications and reminders
- [x] The college board ranks verified members
- [x] Screens: `/huddle/college`, `/huddle/doubts`, `/flare`, `/flare/challenges`, `/admin/colleges`, `/admin/teachers`, with browser tests
- [ ] Add the broadcast cron to `vercel.json` and set `CRON_SECRET` (recommended every 10 minutes; Hobby allows only daily); until then reminders do nothing
- [ ] Emailed membership codes, waiting for an email provider
- [ ] College SSO, designed only; it needs a college that offers an OIDC or SAML provider
- [ ] Edit and delete screens for events and challenges (the routes exist)
- [ ] A real Google sign-in tried against a college address
- [ ] Member and application lists are capped at 500 and 200 with no paging
- [ ] Play wave 3: the college league, squads and the Duel Hour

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
| 2026-12-03 | A skill is done only by passing its test: quiz 25, rapid-fire 25, reasoning 50, pass at `SkillNode.passPercent` | The explanation in the learner's own words carries the most weight. Weights live in `AssessmentSection` rows so later sections (mock exams) can compose their own. |
| 2026-12-03 | Written answers are marked by the AI with a 0.7 confidence threshold, else by an admin | The AI cannot be the only judge. A low-confidence suggestion is kept and never shown to the learner before a reviewer acts. |
| 2026-12-03 | A placement check clears a skill as a prerequisite but pays no XP and does not complete it | Saying "I know this" must not be a way to earn XP or skip the test. Only the full skill test completes a node. |
| 2026-12-03 | Onboarding is enforced by a gate, and the personality steps are skippable | A learner with no profile reached the dashboard with an empty one. Skipping a part writes nothing, so a retake never overwrites earlier answers. |
| 2026-12-03 | Code similarity is a signal only | It never changes a verdict, XP or a response; it is stored for a reviewer. |
| 2026-12-03 | Submitted code runs in Piston, a separate container, with standard input and output as the one contract for five languages | The earlier in-process sandbox was not a security boundary. The server compares the output, so the runner never sees an expected value. |
| 2026-12-03 | The coding section weighs 40, relative to quiz 25, rapid-fire 25 and reasoning 50 | A test scores the sections it was dealt, so a skill with no challenge, or a deployment with no runner, is unchanged and the written explanation stays the largest part. |
| 2026-12-03 | Keep the latest 30 graded submissions per learner and challenge | A learner can get their own work back without the table growing without bound. |
| 2026-12-03 | No Vercel preview builds for `feat/`, `fix/`, `chore/` and `docs/` branches | Previews reached the Hobby limit of 100 deployments a day, which is shared with production. GitHub Actions still builds and tests every pull request. |
| 2026-08-22 | One design system in `components/app/ui` for every zone | Three visual languages and six page widths were running at once. |
| 2026-08-22 | Derive badges from progress rather than granting them through a store call | The granting call was never invoked, so badges stayed locked. Deriving is correct retroactively. |
| 2026-08-22 | The server owns XP, streak, level and rank; the client only sends intent | The client used to award its own XP from localStorage, so the figures were only as honest as the browser. Local-only state is scoped to an account so it cannot leak between users. |
| 2026-08-22 | `/api/activity` aggregates per day and joins `Material.minutes` rather than storing minutes on the log row | Keeps history correct for rows written before the aggregate existed, and stays correct if a material's length is later edited. |
| 2026-12-04 | Share cards and Wrapped are deferred to a follow-up | Share cards need the public profile of Section 12, and Wrapped needs real data to be worth showing. |
| 2026-12-04 | The Ranked Set is per learner | One set per learner per IST week with a personal rating, and friends see only each other's tier. |
| 2026-12-04 | Friendship is the consent for the friends board | A friend is a person the learner chose to share with, so the friends board needs no extra switch, while the college and all boards do. |
| 2026-12-04 | The all-learner board stays, opt-in only | Only learners who turned the switch on appear, and only the top 25 with a value above zero are listed. |
| 2026-12-04 | College roles live on `CollegeMember`, one college per person | A teacher in one college has no site-wide power, and nobody sits on two college boards. |
| 2026-12-04 | A Google sign-in on an approved domain verifies; otherwise a college admin approves | Google is the only provider that proves an email today; emailed codes wait for an email provider. |
| 2026-12-04 | Only a platform admin grants `COLLEGE_ADMIN`; nobody becomes a teacher alone | A college cannot capture itself, and teachers earn points, so each is approved. |
| 2026-12-04 | Events and challenges pay no XP; entries are links and the poster judges | No upload cost, no XP to farm, and the poster is accountable. Votes are only a signal. |
| 2026-12-04 | Mentor points are 5, once per doubt, with no unmark | Points cannot be swung by marking and unmarking. |
| 2026-12-04 | College SSO is designed only | No college has offered a provider, and Google already covers Workspace colleges. |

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

1. **Seed the shared database**: run `npm run db:seed` so skills, questions and quests exist where the app is deployed.
2. **Host the code runner**: pick a free host for Piston, put a proxy that checks `PISTON_TOKEN` in front of it, set `PISTON_URL` in production, and write challenges for more skills.
3. **Move events, the drift feed, the leaderboard page and the job market off static modules** onto the database, the way courses, progress and quests already are.
