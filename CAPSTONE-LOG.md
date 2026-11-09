# North - Capstone Work Log

The running record of the capstone completion work.
Read this first to see what is done, what is next, and how to pick up where we left off.
Newest entries go at the bottom of the Log section; the Status table is always current.

---

## The goal

North is a capstone project.
The pitch and template are done; the work now is completing the product for final submission.

North is a **learning OS for college students**.
It is one hub for every source a student learns from, with a collective dashboard that tracks both:

- **academics**: subjects, grades and CGPA, timetable, exams and assignments;
- **learning outside the course**: external courses, skills, coding practice, community.

Students come first.
The teacher and college side comes later, or as a small read-only view.

## Working agreement

- Branch: `capstone-finish`, one commit per finished item.
- Commits carry no agent co-author trailer (project `CLAUDE.md` rule).
- Every item is verified before it is ticked: typecheck, lint, the full test suite, and an end-to-end run in a real browser for anything user-facing.
- Schema changes are idempotent migrations with RLS, never `db push`.

---

## Status

| # | Item | Status | Commit |
|---|---|---|---|
| 1 | Grader sandbox escape (RCE, secrets leak) | Done | `89d3f52` |
| 2 | Open redirect after login, login rate limit | Done | `89d3f52` |
| 3 | CI migrating the live DB, seed pruning admin content | Done | `89d3f52` |
| 4 | Onboarding test nav shipped, onboarding draft leaking across accounts | Done | `89d3f52` |
| 5 | Academics hub (Chart) backed by the database | Done | `74d2691` |
| 8 | Collective dashboard: academics next to outside learning, Nor academics context | Done | `a2e4165` |
| - | Fix: `/prove/code` returned 500 (found in regression sweep) | Done | `506214d` |
| - | Skill map redesign: real tree view with detail panel (requested by Arpit) | Done | `146dd44` |
| - | Verified sources per skill, AI engineering branch, instant clicks | Done | `d74fdb3` |
| T1 | Proof-based XP: auto-verified quests, evidence review queue, audit trail | Done | `54ffe88`, `e10a56d` |
| T2 | Challenges: build-in-public (reviewed check-ins) and graded DSA | **Next** | |
| T3 | Reddit-style communities: search, create `r/name`, community pages, Hot/New/Top | Pending | |
| T4 | Leaderboard filters (friends via follow, batch, college) and bonus XP for open source, GSSoC, hackathon wins | Pending | |
| 6 | One skill-tree source in the database (four datasets today) | Pending (after T1 to T4) | |
| 7 | Quests (Spark) and quizzes (Prove) in the database, not localStorage | Pending | |
| 9 | Drift, Flare, Ping, Field still static: make real or label honestly | Pending | |
| 10 | Public profile, profile completion, avatar upload | Pending | |
| 11 | Teacher view (scope to be decided) | Pending | |
| 12 | Polish: fonts, contrast, labels, focus, reduced motion | Pending | |
| 13 | Performance: hero canvas, unused images, GIF, Monaco | Pending | |
| 14 | Responsive: admin mobile nav, touch targets, Nor button overlap | Pending | |
| 15 | Data races (XP, votes), Nor chat limits, shared rate-limit store | Pending | |
| 16 | Dead code and dependencies, split large files, refresh docs | Pending | |
| 17 | Tests: progress service, guard, huddle routes, E2E smoke | Pending | |

Item 8 was moved ahead of 6 and 7 because it is the core of the learning-OS promise.

---

## Log

### 2026-11-09 - Full audit

Four parallel read-only audits (backend security, frontend UI, architecture and debt, Impeccable design audit) plus a typecheck, lint, test and production build.

Baseline: typecheck clean, lint 3 warnings, 230 of 230 tests passing, production build green.

Headline findings:

- **Critical:** the code grader's `vm` sandbox could be escaped through a host-realm function (`console.log.constructor('return process')()`), giving remote code execution and every server secret.
- **High:** open redirect via `/\t/evil.com` in `callbackUrl`; no rate limit on password login; in-memory rate limiter is per instance on serverless; seed scripts could delete admin-created content.
- CI ran `prisma migrate deploy` against the shared live database on every PR.
- Impeccable audit score **8/20**: secondary text fails AA contrast app-wide, the theme toggle does nothing inside the cream `.napp` world, admin has no mobile navigation, the documented brutalist design language does not exist in code, Geist is loaded, the dialog base caps width at `sm:max-w-sm`.
- Still static: quests, drift, events, notifications, job market, quizzes, and every Chart figure.
- Four incompatible skill-tree datasets; six Prisma models with no reader or writer.
- Most of the 2026-08-22 audit was confirmed fixed; vote-score race (B-2) and parts of B-4, B-9 and S-7 remain open.

Full prior audit: `docs/audit/2026-08-22-audit-and-fix-plan.md`.

### 2026-11-10 - Decisions with Arpit

- Students first.
- The academics hub tracks subjects with grades and CGPA, the timetable, and exams and assignments (no attendance).
- Past papers and mock papers are admin-managed and matched to students by course code.
- Commit per finished item on `capstone-finish`.

### 2026-11-10 - Items 1 to 4: security (commit `89d3f52`)

**Grader sandbox** (`src/lib/grader/sandbox.ts`).
The context is now a null-prototype object, `console` and the call helpers are created inside the sandbox realm by a bootstrap script, and only JSON strings cross back to the host.
Promise jobs drain inside the per-run timeout (`microtaskMode: 'afterEvaluate'`).
The worker runs with `env: {}`, so even a full escape finds no secrets.
At most four graders run at once; the rest queue.
Verified: three escapes reproduced before the change and blocked after it, with six new tests.

**Login** (`src/lib/auth/landing.ts`, `src/lib/auth.ts`).
`safeInternalPath` rejects control characters and backslashes and requires the resolved URL to stay on our origin.
Credentials sign-in is limited to 10 tries per email and 30 per client per 15 minutes, with a clear message on the login page.

**CI and seeds.**
CI builds with `build:no-migrate`.
Catalog pruning only runs with `SEED_PRUNE=true`, and `seed-catalog.ts` uses the shared safety guard.

**Onboarding.**
`OnboardingTestNav` renders only outside production.
The onboarding draft carries an `ownerId`: a different account starts fresh and sign-out clears it.

Also fixed the three lint warnings and deleted the unused `useTextReveal` hook.

Result: lint clean, 238 of 238 tests.

### 2026-11-10 - Item 5: academics hub (commit `74d2691`)

**Database** (`prisma/migrations/20261110000000_academics`).
New tables `Semester`, `AcademicSubject`, `ClassSlot`, `AcademicTask` and `AcademicResource`.
The migration is idempotent, enables RLS, adds CHECK constraints (credits, progress, weekday, class times) and a partial unique index allowing one current semester per student.

**Domain library** (`src/lib/academics/`).
`grades.ts` holds the SGPA and CGPA arithmetic on the 10-point CBCS scale (O, A+, A, B+, B, C, P, F); ungraded subjects are left out of the average.
`time.ts` holds timetable and due-date helpers.
`schemas.ts` validates every request; course codes are normalised (no spaces, capitals) so papers match.
`service.ts` scopes every query by the caller's id, so another student's row id returns 404.
`hooks.ts` holds the React Query hooks; every write returns the full snapshot and replaces the cache.

**API.**
`GET /api/academics` returns the snapshot.
`/api/academics/{semesters,subjects,slots,tasks}` and their `[id]` routes handle create, update and delete, each wrapped in `route()`, guarded by `requireUser()`, rate-limited and Zod-validated.
`/api/admin/academic-resources` manages papers behind `requireAdmin()`.

**Chart UI** (`src/components/chart/`).
Semester switcher with "make current"; the subjects tab as a marksheet with SGPA and CGPA in the footer; the week view with today highlighted; a new deadlines tab (overdue, coming up, done, one-tap tick); papers and mocks grouped by subject; a rail with today's classes and the next three deadlines; a first-run state for students with no semester.
Forms use labelled fields in large cream dialogs, and delete needs two presses.

**Admin.**
A "Past papers" tab in the content studio (`PapersManager`, `PaperFormDialog`).

**Shared changes.**
The shadcn dialog base no longer caps width at `sm:max-w-sm`, and the admin form dialogs are now large.
Fetch helpers moved to `src/lib/api/client.ts`.
Nor now lists `/chart` as a live zone.
The static `src/data/platform/chart.ts` was deleted.

**Demo seed** (`prisma/seeds/academics.ts`, behind `SEED_DEMO_CONTENT=true`).
`piyush@north.dev` gets semester 4 (graded) and semester 5 (current), a 14-class timetable, six deadlines placed relative to the seed date, and four starter papers.

**Verified end to end** against a local Postgres:

- all six migrations apply, the academics migration re-runs cleanly, and the seed is stable across two runs;
- as the student: data renders, CGPA 8.57 matches the hand calculation, a new deadline persists with the right subject and UTC time;
- a foreign id returns 404, bad input returns 400 with field messages, no session returns 401, a student calling the admin API gets 403;
- as the admin: papers list, and a new paper with code `cs 403` is stored as `CS403`;
- desktop at 1440 px and mobile at 400 px, no horizontal overflow, console clean.

Result: lint clean, 251 of 251 tests, Impeccable detector clean on the new UI.

Found while testing and added to item 12 and 14:

- login and admin pages render in a serif fallback font;
- the login page shows a GitHub button with no GitHub provider configured;
- the floating Nor button covers the last row of lists on mobile;
- auth inputs are announced by their placeholders because labels are not linked.

### 2026-11-10 - Item 8: collective dashboard (commit `a2e4165`)

Brief from Arpit: preserve the current UI and do not break anything that already works.

**Dashboard** (`src/components/nest/dash/AcademicsBand.tsx`).
One new band sits under "Your next move"; every existing card, its order and its copy are unchanged.
It shows today's classes with a "now" marker on the live one, the next two deadlines with countdowns and an overdue count, and CGPA with this semester's SGPA.
A student with no semester sees one slim "Bring your coursework in" prompt linking to Chart.
The loading state is a fixed-height skeleton, so nothing below it jumps, and a failed load hides the band instead of the dashboard.

**Nor** (`src/lib/ai/nor-context.ts`).
The system prompt gains an ACADEMICS section from the same snapshot Chart uses: semester, CGPA and SGPA, subjects, today's classes and upcoming deadlines.
Times render in `APP_TIMEZONE` (default `Asia/Kolkata`, added to `.env.example`), because class times are college-local and the server runs in UTC.
Without a semester, Nor suggests setting one up in `/chart`.
A failure to load coursework does not stop Nor answering.

**Verified.**

- Before and after screenshots of `/dashboard` at 1440 px: the existing cards are identical, shifted down by the band.
- 400 px mobile: the band stacks into three blocks, no horizontal overflow.
- A freshly registered student sees the setup prompt and the unchanged newcomer flow.
- The real Nor prompt for the demo student, built from the local database, matches the UI: CGPA 8.57, Tuesday's two classes, deadlines in college time.
- Regression sweep as a signed-in student: every zone page and data API returns 200.
- The live `/api/grade` path still grades correctly after the sandbox rewrite: a correct solution passes 5 of 5 with console output, a wrong one scores 3 of 5, an escape attempt gets `process is not defined`, and hidden tests reveal no expected values.

Result: lint clean, 254 of 254 tests.

### 2026-11-10 - Fix found by the regression sweep (commit `506214d`)

`/prove/code` returned 500 for every student; it was broken before this branch.
The page is a server component passing lucide icons to `Chip` and `EmptyState`, which were marked `'use client'` without using any client feature, so React could not serialise the icon props.
Dropping the directive makes both shared components; client callers are unaffected, and the page now returns 200.

Also observed, not yet fixed: a brand new account shows "1030 XP in quests" and "1 skill open" in the profile rail, because quests still come from static data (item 7).

### 2026-11-10 - Skill map redesign (commit `146dd44`, tidy-up in the next commit)

Requested by Arpit: a better skill tree UI than the existing one.

The old `/trace/map` was three branch columns of lists.
The data underneath is a real graph with prerequisites that cross branches (React Basics needs JavaScript Core and CSS; App Router needs Hooks and Async; Auth Flow needs Server Actions and TypeScript), but the UI only showed that as small "Needs" text.

**Tree view** (`SkillTreeGraph.tsx`, `TreeNode.tsx`), the default on screens `md` and up.
Branches are vertical lanes and rows follow dependency depth, so it reads top to bottom and fits the page with no horizontal scroll.
Every prerequisite is drawn as a curve, including across branches.
Proven skills are ink, open ones gold, locked ones muted; lines into open skills are highlighted.
Hovering or focusing a skill lights its whole prerequisite chain and everything it unlocks and dims the rest.

**Detail panel** (`SkillDetail.tsx`).
Selecting a skill shows its state, branch, xp and summary, what it needs (with each prerequisite's state, clickable), what it unlocks, and a "Prove" button when it is open.
The nearest open skill is selected on arrival, so the panel answers "what now?" straight away.

**Layout fix.**
Rows come from dependency depth (`depthOf` in `skillGraph.ts`), not the authored `tier`.
The data had Auth Flow on the same tier as Server Actions, which it depends on, so the line looped backwards; depth layering always puts a skill below everything it needs.

**Kept as it was.**
The original column layout is now the List view (`SkillList.tsx`), selectable with a Tree/List toggle, and the only view on small screens.
A folder-wide Prettier run had reformatted four unrelated trace files; a follow-up commit restored them exactly.

**Verified.**
Screenshots at 1440 px before and after; hover chain highlighting; the detail panel for a locked skill; the List toggle shows the original layout unchanged; 400 px shows the list with no overflow; console clean.
The proven-state styling is not yet seen in the browser, because the demo account has no proven skills.

Result: lint clean, 264 of 264 tests (10 new for the layout).

### 2026-11-10 - Verified sources, AI branch, instant clicks (commit `d74fdb3`)

Feedback from Arpit after testing: liked the tree; asked for verified sources under each skill (freeCodeCamp and similar), research papers for topics like transformers, and noticed a delay after clicking a skill.

**Sources.**
`src/data/platform/skill-resources.ts` lists three to five sources per skill from official docs (MDN, react.dev, nextjs.org, typescriptlang.org, docs.python.org), freeCodeCamp, universities (Harvard CS50, Stanford CS231n), OWASP, and original papers on arXiv.
Each shows its provider, its kind (docs, course, interactive, book, guide, video, paper) and whether a certificate is paid.
All 64 links were fetched and answered HTTP 200 on 2026-11-10; two 404s found during the check were replaced before shipping.
`skill-resources.test.ts` enforces https, a trusted-host allowlist, at least three sources per skill, and no duplicates.

**AI engineering branch.**
Python, ML Foundations, Deep Learning, Transformers ("Attention Is All You Need", BERT, the Illustrated and Annotated Transformer) and LLM Apps (which also needs Async).
These are learn-only until assessments exist, so the dashboard's next suggestion now prefers a skill the learner can prove today; a test caught the regression before it shipped.

**The click delay** was not intentional.
Measured with a MutationObserver, a click now commits in about 20 ms in dev mode.
The felt delay came from the details panel opening below the fold, a 200 ms fade on the selection ring, and every click re-rendering the hidden list view and re-running the line animations.
Fixes: memoised nodes with id-based callbacks, CSS-only edge dimming, no ring fade, scroll the panel into view only when it is off-screen.
Dimming now follows hover and focus only.

A folder-wide Prettier run reflowed all of `trace.ts`; it was restored and only the eight added lines were committed.

Result: lint clean, 269 of 269 tests.

### 2026-11-10 - Decisions: trust, challenges, communities, leaderboard

Arpit's questions: how can XP be trusted, and how would this work in production?
Finding: quest steps are self-ticked checkboxes and "Claim" only writes to the browser; the server checks nothing.
Server XP is not inflated by it, but the screen shows it as banked, which is misleading.
Prove quizzes are browser-only in the same way.

Agreed design, **proof-based XP**:

- self-ticked checkboxes never grant XP;
- auto-verified tasks grant XP from events the server itself records (lesson completed, grader pass, server-graded quiz, a logged visit);
- evidence-reviewed tasks (projects, build-in-public check-ins, open-source contributions, GSSoC, hackathon wins) go to a review queue; **admins and teachers** approve or reject with a reason, and only approval grants XP;
- guards: no self-approval, one submission per task per period, duplicate-link detection, rate limits;
- an append-only XP ledger records the source and proof of every grant, so the leaderboard is auditable.

Also agreed:

- challenges: both build-in-public (daily reviewed check-ins) and graded DSA (through the code grader);
- Reddit-style communities: search, create `r/name`, community pages, Hot/New/Top;
- leaderboard filters: friends (follow), batch (college and year), college; bonus XP for open source, GSSoC and hackathon wins, through the review queue;
- order: trust first (T1), then challenges (T2), communities (T3), leaderboard (T4).

### 2026-11-10 - T1: proof-based XP (commits `54ffe88`, `e10a56d`)

**Server** (`src/lib/quests/`, migration `20261110010000_proof_xp`).
Quests carry a verification type (AUTO or EVIDENCE) and a period (DAILY, WEEKLY, ONCE).
AUTO quests count events the server records itself (`material.completed`, `course.completed`, `assessment.passed`), as distinct targets, inside the college day or ISO week in `APP_TIMEZONE`.
`POST /api/quests/[id]/claim` re-counts inside the granting transaction; the `(user, quest, period)` unique key makes a second claim impossible.
EVIDENCE quests and bonus achievements are `Submission` rows; `POST /api/review/submissions/[id]` (ADMIN or TEACHER) approves with a fixed amount or rejects with a required reason, as a conditional update on a PENDING row.
Database rules: one live submission per quest per period, the same normalised link counts once across everyone, no self-review, decisions record who and when, rejections need a reason.
Every grant goes through `applyActivity` with the quest or submission id, so `ActivityLog` is the audit trail.
Bonus XP: shipped project 200, open-source contribution 150, GSSoC 300, hackathon win 400.

**UI.**
Spark shows server-measured progress with a Claim button only when verified, a proof dialog for evidence quests, and a Bonus XP section with the student's submission history.
`/review` is the queue for teachers and admins; teachers land there after sign-in.
Dashboard quest figures now come from the server; the browser-only quest state, the static quest list and its search entries are gone.

**Verified against the running app.**
Early claim 400; re-ticking one lesson three times did not move the weekly count; two simultaneous claims gave 200 and 409; evidence quests cannot be claimed directly; a second submission for the same quest and a reused link (with `www.`, a trailing slash and a query) both 409; a client-sent `xp: 999999` was ignored; plain `http` links 400; students get 403 on the queue and are redirected from `/review`.
As the teacher: approved and rejected through the UI; a concurrent double approval gave 200 and 409; the database shows exactly one grant per approval carrying its submission id, the reason on the rejection, and the weekly quest claimed for `w:2026-W46`.

Result: lint clean, 280 of 280 tests.

Found, not yet fixed: the Streak card said "Nothing logged today" just after midnight IST although a lesson had been finished; activity days appear to be grouped in UTC.

---

## How to resume

### Verify the branch

```bash
git checkout capstone-finish
npm ci
npx tsc --noEmit && npm run lint && npm test
```

### Local end-to-end environment

A throwaway Postgres in Docker keeps the shared Supabase database untouched.

```bash
docker run -d --name north-e2e-pg -e POSTGRES_PASSWORD=e2e -e POSTGRES_DB=north -p 54329:5432 postgres:16-alpine

export DATABASE_URL="postgresql://postgres:e2e@localhost:54329/north"
export DIRECT_URL="$DATABASE_URL"
npx prisma migrate deploy
SEED_DEMO_CONTENT=true SEED_ADMIN_EMAIL=admin@north.dev SEED_PASSWORD=north1234 npm run db:seed
```

Create a gitignored `.env.local` with `DATABASE_URL`, `DIRECT_URL`, a random `AUTH_SECRET`, a random 32-byte base64 `SECRETS_ENCRYPTION_KEY`, and `AUTH_URL=http://localhost:3123`, then run `npx next dev -p 3123`.

Demo logins: `piyush@north.dev` (student), `admin@north.dev` (admin) and `teacher@north.dev` (reviewer), password `north1234`.
Seed the teacher with `SEED_TEACHER_EMAIL=teacher@north.dev`.

Clean up with `docker rm -f north-e2e-pg` and delete `.env.local`.

### Deploying the academics migration to Supabase

Run `npm run db:deploy` against the shared project once the branch is merged.
The migration is additive and idempotent, so it is safe on a database other worktrees use.

### Next step

T2, challenges: build-in-public on top of the review queue, and graded DSA through the code grader.
