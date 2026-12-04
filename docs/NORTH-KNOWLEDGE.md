# North - Project Knowledge

Written 2026-12-01 from a full read of the repository at commit `2242798` (33 commits, last change 2026-08-22).
Everything here was checked against the code, not copied from the older docs.
Where something was inferred rather than verified, it says so.
Updated 2026-12-03 for "Section 1 - one skill model" (pull requests #14 to #19).
Sections 4, 6, 7, 8, 9, 10, 11 and 13 reflect that work; section 14 summarises it.
Sections 3 and 12 are history and are left as written.
Updated 2026-12-03 for "Section 2 - Assessment engine" (pull requests #21 to #30).
Sections 2, 4, 6, 7, 8, 9, 10, 11 and 13 reflect that work; section 15 summarises it.
Section 14 is a snapshot of the end of section 1 and still describes the state at that time.
Updated 2026-12-03 for "Section 3 - code runner and coding section" (pull requests #32 to #35, #40, #41, #45, #46 and #52).
Sections 2, 4, 6, 7, 9, 10, 11 and 13 reflect that work; section 16 summarises it.
Section 15 is a snapshot of the end of section 2 and still describes the state at that time.
Updated 2026-12-03 for "Section 4 - profile, onboarding, recommender" (pull requests #36 to #39, #47, #48 and #50).
Sections 4, 6, 7, 8, 10 and 11 reflect that work, and items 45 to 52 of section 11 are its known gaps.
Updated 2026-12-03 for "Section 8 - community completion" (pull requests #42 to #44, #49, #51, #53, #54, #56, #57, #58 and #60).
Sections 4, 6, 7, 9, 10, 11 and 13 reflect that work.
Section 17 summarises it.
Updated 2026-12-04 for "Section 5 - notes and videos" (the lesson page #63 and the branch `feat/s05-lessons`).
Section 18 summarises it.
Updated 2026-12-04 for "Section 14 - play layer, wave 1" (the server, the screens, the first win and the ghost runs).
Sections 4, 6, 7, 8, 9 and 11 reflect that work; section 19 summarises it.
Updated 2026-12-04 for "Section 11 - subjects, past papers, mock exams and play wave 3" (the migrations `20261215000000_subjects_timed` and `20261215000100_papers_wave3`).
Section 26 summarises it.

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
| spark | quests and practice cards (stack, arcade, Daily One-Shot) |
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
- **Editor**: Monaco, through one shared component (`src/components/shared/CodeEditor.tsx`).
- **Code runner**: Piston, a separate container that runs submitted code (section 7).
- **Fonts**: self-hosted through `next/font/local` from `src/app/fonts`; the font variables are set on `<html>`.
- **Tests**: Vitest for unit and database tests, Playwright for browser tests.
  CI runs three jobs, `Verify`, `Browser tests` and `Runner tests`, on GitHub Actions.
- **Hosting target**: Vercel.

```
prisma/            schema, 14 migrations, seed scripts, seed data (including the question bank)
src/app/           pages and API handlers
src/components/    UI by feature; app/ is the shell and shared kit
src/lib/           server logic and client helpers
src/store/         Zustand stores
src/data/          authored static content and the catalog seed
e2e/               Playwright browser tests
src/proxy.ts       route gate (Next 16's name for middleware)
docs/              all documentation
scripts/           dev tooling (the runner language installer)
docker-compose.yml dev database and the Piston runner
.claude/skills/    two design-workflow skills (moodforge, design-stack-coordinator)
```

---

## 3. History

| Period | What happened |
|---|---|
| Feb 2026 | Initial commit; landing page. |
| May 2026 | Landing redesign (pixel grid, video hero, gold palette); onboarding, diagnostic, dashboard, skill detail, exercise runner, admin AI page. All mock data. |
| Jun 2026 | Nest redesign; all 13 zones built; content CMS; live database, schema and seed; real auth with roles; content and progress persisted; tests and CI added. |
| Jul 2026 | UI overhaul to the cream app shell. |
| 22 Aug 2026 | A full audit found the app largely unauthenticated and its numbers fabricated. One day of fixes followed: route gate, per-handler guards, server-owned XP, encrypted secrets, migrations, real admin APIs, real course catalog, one design system, server-side code grading, the Nor assistant on every page. |

All 33 commits are by Piyush Malik.
The repository has a single branch, `main`.
There has been no commit since 22 August 2026.

---

## 4. Data model

60 Prisma models.
Grouped by domain:

- **Auth**: `User` (role, status, bio, college, year), `Account`, `Session`, `VerificationToken`.
- **Profile**: `UserProfile` holds onboarding output, four learning-style axes, five attributes (depth, execution, consistency, collaboration, clarity), `xp`, `rank`, `dayStreak`, `lastActiveDate`, `onboardingCompleted`, `leaderboardOptIn`.
  Added 2026-12-05 by migration `20261205000000_profile_details`: optional `location`, `gender`, `pronouns`, `branch`, `weeklyHours` (a CHECK keeps it between 1 and 80), `avatar` (JSON: a description of parts, never an image) and `track` (the learner's saved skill node ids, in order).
- **Catalog**: `Topic` to `Course` to `Material`; `Roadmap` to `RoadmapStep`; `Provider`, `CourseModule`, `SkillTag`, `CourseSkill`, `CoursePrerequisite`.
- **Progress**: `UserMaterialProgress`, `UserCourseProgress`, `ActivityLog` (also the admin audit trail).
- **Assessments**: `Assessment` (type `CODING`, `REASONING`, `QUIZ` or `SKILL`) and `AssessmentResult`.
  Added 2026-12-04 by migration `20261204000000_assessment_engine`: `Question` (the bank), `AssessmentSection` (kind, weight, question count, time limit), `AssessmentAttempt`, `AttemptSection` and `CodeSubmission`.
  Since migration `20261205000100_code_submission_history`, `CodeSubmission` holds every graded code submission, passed or not: the source, `language`, `passed`, `passedCount` and `total`.
  Only a pass carries a token fingerprint and the similarity score.
  The latest 30 per learner and challenge are kept; older rows are deleted in the same transaction as the new write.
  Rows from before history was kept have no language and are all passes.
  A skill's test is the `Assessment` with id `skill:<nodeId>`; coding challenges use `code:<challengeId>`.
- **Community**: `Community`, `Membership`, `Post`, `Comment`, `PostVote`, `CommentVote`, `Report`, `Thread`, `ThreadParticipant`, `Message`, `Award` and `UserBlock`.
  Added by migration `20261208000000_community_completion`: `Community.ownerId` and `college` (a label), `User.socialPoints`, `Thread.ownerId` (set for a group chat, the hub owner), `ThreadParticipant.sharesProgress` (default false), and `Report.reporterId` now nullable (an automatic report has no reporter).
  `Award` has the giver, the receiver, a post or a comment and a `kind` (enum `AwardKind`: `HELPFUL`, `CLEAR`, `KIND`); `UserBlock` is one person blocking another.
  Checks in the database: an award has exactly one target and cannot be to oneself, a giver gives one award per target, a block cannot be to oneself, there is one automatic report per post or comment, and a message is unique per thread, sender and `clientId` when the client id is set.
- **Platform**: `AIConfig` (a single row), `FeatureFlag`, `RateLimitWindow` (rate limit counters).
- **Skills** (added 2026-12-03): `SkillTree`, `SkillBranch`, `SkillNode`, `SkillPrerequisite`, `SkillNodeCourse`, `LearningContent`, `UserSkillProgress`, `UserContentProgress`.
  `SkillTree` has `kind` (SKILL or SUBJECT), `ownerType` (PLATFORM or COLLEGE), `collegeId` and `published`.
  `SkillNode` has `branchId`, `whyNow`, `xp`, `passPercent` (default 70), `exercise` and `retiredAt`.
  `LearningContent` has `key`, `source`, `minutes` and `sortOrder`.
  `UserSkillProgress` gained `claimedLevel` (what the learner says they know), `placementScore` and `placedAt` (set only by a passed placement check), by the same migration.
- **Quests**: `Quest` (keyed by `key`) and `UserQuest`; progress is computed on the server from real activity (section 7).
- **Play** (added by migration `20261209000000_play_layer`): `PlayPrompt` (one card shown to one learner, with the server-only answer key), `StackDeal`, `DailyPuzzle`, `DailyPuzzleAttempt` and `NodeMemory` (spaced recall), the enum `PlayKind`, and the columns `UserProfile.calmMode`, `Question.practice` and `CodeSubmission.elapsedMs`.
  Row level security is on the five new tables.
  Section 19 has the rules.
- **Lessons** (added by migration `20261210000000_lesson_content`): `LessonCheckpoint`, `CheckpointAnswer`, `LessonFeedback` and `LessonExplanation` (section 18).

Migrations are versioned and written to be additive and idempotent, because the database is shared across working copies.
Two add integrity checks (vote values, XP not negative, axes 0 to 100, URLs must be http or https) and the catalog tables.
Three of the later ones are `20261203000000_rate_limit_window` (the `RateLimitWindow` table), `20261203000100_skill_tree_model` (the skill columns and tables above) and `20261204000000_assessment_engine` (the assessment tables above, with row level security on the five new tables).
`20261205000100_code_submission_history` adds the `CodeSubmission` columns and index described above and no new table.
`20261205000000_profile_details` is columns only: the profile details and the placement columns above.
`20261209000000_play_layer` is additive and idempotent: the enum, the five play tables with row level security, and the three columns listed above.
`20261208000000_community_completion` is additive and idempotent: the columns, the enum and the `Award` and `UserBlock` tables above, plus the indexes and checks, with row level security on the two new tables.
Before it adds the `Message` unique index it clears the `clientId` of every later duplicate, so an existing duplicate cannot block the migration.
Vercel deployments work again since 2026-12-03, so a merged migration is applied to the shared database when it deploys (taken from the maintainers' notes, not checked from the code).
Row level security is enabled on every table with no policies: the app connects as the owner and bypasses it, so its only job is to block Supabase's public roles.
All authorization is in application code.

### Seeding

`npm run db:seed` creates five student accounts (`piyush`, `aanya`, `rohan`, `meera`, `kabir` at `north.dev`), an admin if `SEED_ADMIN_EMAIL` is set, the 10-course catalog, the `web-development` skill tree (6 branches, 25 skills, 73 lessons, 40 prerequisite edges), the question bank, seven quests, three communities and the default feature flags.
The question bank is in `prisma/seeds/data/questions/` (one file per skill) and is loaded by `prisma/seeds/questions.ts`: for each of the 25 skills, 6 quiz, 6 rapid-fire and 2 reasoning questions, 350 in all.
The practice pool is 150 more multiple-choice questions, 6 per skill, in `prisma/seeds/data/questions/practice/` and flagged `practice` (section 19); production needs `npm run db:seed` for them as well.
The seeder is idempotent.
A shared database that has not been seeded has no questions, so no skill test can start.
With `SEED_DEMO_CONTENT=true` it adds posts, chats and per-account progress.
It refuses to run in production unless `ALLOW_SEED=true`.
On a database that still holds the earlier 17-node tree, the rows are renamed in place and 3 are retired, never deleted.

---

## 5. Auth and access control

Three layers, each of which checks independently:

1. **`src/proxy.ts`** is deny-by-default.
   Public: `/`, `/login`, `/signup`, `/forgot-password`, `/reset-password`, `/intro`, `/blog`, `/skills/*`, `/u/*`, robots and sitemap.
   Everything else redirects to `/login?callbackUrl=...`.
   `/admin` requires the `ADMIN` role.
   It does not cover `/api`; handlers guard themselves.
2. **`(zones)/layout.tsx`** applies maintenance mode and per-zone feature flags for non-admins.
3. **Every handler** calls `requireUser()` or `requireAdmin()` from `src/lib/api/guard.ts`.

Role and suspension are re-read from the database at most every 60 seconds, so a suspended or demoted account stops working without waiting for the token to expire.
After login, `/after-login` sends admins to `/admin`, recruiters to `/recruit` and everyone else to `/dashboard`, honouring a safe `callbackUrl`.
A recruiter who opens a zone page without a student profile is sent to `/recruit`, never to student onboarding.

Forgot password (2026-12-04):
- "Forgot?" on the login form opens `/forgot-password`, which posts to `POST /api/auth/forgot`.
- The answer is the same whether or not the email has an account, and the email is sent after the response with `after()`, so neither the body nor the timing shows which emails are registered.
- Limits: 5 requests an hour per caller (429), and 3 emails an hour per address, dropped silently.
- `PasswordReset` stores only a SHA-256 of the token; a link works once, for 30 minutes, and asking again replaces the earlier link.
- The link is built from `siteUrl()`, never from the request's Host header, so a forged Host cannot point a reset email at another site.
- `/reset-password?token=` posts to `POST /api/auth/reset` (10 tries per 15 minutes per caller), which claims the link and sets the password in one transaction, so a link raced from two tabs works once.
- Setting the password records `User.passwordChangedAt`; the jwt callback drops any session issued before it within 60 seconds, so a reset signs out whoever else had the account.
- A Google-only account can use the same flow to add a password, since opening the link proves the inbox.
- Email goes through `src/lib/email/transport.ts`: with no provider set it is only logged, and on a developer's machine the log prints the body so the link can be followed.

Handler conventions: wrap in `route()` for one error envelope, validate with Zod, rate-limit with `enforce()`, and never accept an XP amount from the client.

---

## 6. API surface

| Area | Endpoints | Notes |
|---|---|---|
| Auth | `auth/[...nextauth]`, `auth/register`, `auth/forgot`, `auth/reset` (POST) | Register is limited to 5 per hour per IP. Forgot and reset are public; see section 5. |
| Learner | `progress`, `activity`, `profile` (GET, PATCH), `onboarding`, `content` (GET), `grade`, `grade/history` (GET), `grade/history/[id]` (GET) | `content` GET is public. `grade` takes a language, answers 503 unless `PISTON_URL` is set, and is limited to 20 a minute per learner. The two history routes return the caller's own rows only and work while the runner is off. `PATCH profile` takes the optional details, the avatar and the weekly hours, each validated; writes are limited to 20 a minute. |
| Recommender | `recommendations` (GET), `recommendations/track` (PUT), `recommendations/plan` (GET) | All need a session. The track is the learner's own ordered list of skill ids; the server refuses a skill that is retired or not in a published tree. |
| Known skills | `skills/known` (GET, PUT), `skills/[id]/placement` (POST) | All need a session. `PUT` replaces the whole set of claims. `placement` starts a check, or submits one with the signed token the start returned. |
| Assessments | `assessments` (GET summary for a skill, POST start), `assessments/attempts/[id]` (GET), `assessments/attempts/[id]/sections` (POST open, run or submit) | All need a session. Starting an attempt is limited to 10 per hour. |
| Quests | `quests` (GET), `quests/[key]/claim` (POST) | Need a session. A claim carries no body. |
| Skills | `skills/trees`, `skills/[id]` (id or slug), `skills/[id]/start`, `skills/[id]/lessons` | All need a session. `lessons` sets one lesson done or not done. |
| Community | `huddle/me`, `communities` (GET with `?q=`, POST), `communities/[slug]/membership` (POST join, DELETE leave), `posts`, `posts/[id]`, `comments`, `vote`, `report`, `award` (POST) | All need a session. Rules and limits in section 7 ("Community rules"). |
| Chat and hubs | `huddle/users` (GET, people search), `blocks` (GET, POST, DELETE), `threads` (GET, POST), `threads/[id]/messages`, `threads/[id]/read`, `threads/[id]/leave` (POST), `threads/[id]/members` (POST add, DELETE remove), `threads/[id]/sharing` (PATCH), `threads/[id]/progress` (GET) | All need a session. `members`, `sharing` and `progress` are for group chats only (hubs); `members` is the owner's. |
| Play | `play/today` (GET), `play/stack` (POST), `play/prompts` (POST), `play/prompts/[id]` (POST open or answer), `play/oneshot` (GET, POST) | All need a session. Cards are graded on the server with its clock. Issuing a card is limited to 30 per 10 minutes and One-Shot guesses to 20 per 10 minutes, per learner. Section 19. |
| AI | `ai/chat` (any user), `ai/status`, `ai/connect`, `ai/poll`, `ai/disconnect` (admin) | Chat streams server-sent events. |
| Admin | `admin/stats`, `health`, `users`, `moderation`, `flags`, `skills` (GET, POST) and `assessments/reviews` (GET, POST) | All need `ADMIN`. Catalog writes go through `POST /api/content`, which checks for an admin itself. |
| Unused | `leaderboard` | Built and working, but no page calls it. |

There are 66 route handler files under `src/app/api`.

Unknown `/api/*` paths return a JSON 404.

---

## 7. Core rules

### XP, levels, ranks, streaks

All decided on the server in `src/lib/progress`.

- Ticking a lesson: +10 XP. Un-ticking: -10, and an un-tick does not extend the day streak.
- Ticking a skill lesson (`POST /api/skills/[id]/lessons`): a fixed 10 XP per lesson, taken back on un-tick, paid at most once.
- Completing a course: the course's own `xp` value, once, and only when every lesson is ticked. A course with no lessons cannot be completed.
- Passing a skill test: the skill's `xp` scaled by the best passing score, less what earlier attempts at the same test already paid (see "Skill tests").
- Claiming a quest: the quest's own `reward`, once per period (see "Quests").
- Finishing onboarding: +50, once.
- Passing a coding challenge: 100 to 120, on the first pass only.
- Practice cards (`src/lib/play`): 2 to 5 XP an answer, paid once per item per IST day and capped at 150 a day (see section 19).
- Level = `floor(xp / 500) + 1`.
- Ranks by XP: Newcomer 0, Explorer 500, Navigator 1,500, Pathfinder 3,000, Cartographer 6,000, Northbound 10,000.
- Streak: counted in UTC days; a gap of more than one day resets it to 1.
  Every answered practice card is logged, paid or not, so it counts as activity for the streak.
- XP writes are serialised per learner: `applyActivity` and `ensureProfile` in `src/lib/progress/service.ts` take the lock `lockUser` first and write second.

### Skill node state

Computed only on the server, in `src/lib/skills/state.ts` (pure) and `src/lib/skills/service.ts`.
State is never stored and never accepted from a client.

- A node is **done** only when its skill test has been passed (`UserSkillProgress.completedAt`, set by the first pass).
- A node is **cleared** as a prerequisite when it is done, when it has lessons and every one of them is finished, or when it is **placed** (the learner passed its placement check).
  A node with no lessons can only be cleared by being done or placed.
- A node is **locked** until every prerequisite is cleared, unless it is placed: a placed node is never locked by its own prerequisites, because the learner has shown they know it.
  A placed node is still not done: only the full skill test completes it and pays the XP.
- An unlocked node is **in progress** once it is started or one lesson is finished.
  The checks run in this order: done, then locked, then in progress, otherwise open.
- Otherwise it is **open**.
- Retired nodes are hidden and gate nothing.

### Recommender, plan and placement

All in `src/lib/recommend/` (pure, no database or clock) and `src/lib/skills/known.ts`; the handlers only load the facts.

- **Order of a recommendation** (`rank.ts`): only open or in-progress nodes are candidates; then nodes on the learner's saved track, in track order; then in-progress before open; then a score; then fewer estimated hours; then the id.
  The score is interest match (weight 3), plus how many skills this one leads to, directly or further down (weight 1, capped at 6), minus 4 for each level the learner says they already know the skill at (intermediate 4, advanced 8), minus a penalty for a skill harder than their progress warrants.
  Each result carries a plain reason: "On your track", "You started this", "Matches your interest in ...", "Leads to N more skills" or "Ready for you now".
- **Interest matching** reads `UserProfile.interests` (the onboarding domains) through a small hand-written map in `interests.ts`: a skill matches by its branch or by a word at the start of a word in its name, slug or description.
- **Saved track**: `PUT /api/recommendations/track` replaces the list.
  The dashboard "Your next move" card shows the top recommendation, so a skill on the track comes first.
- **The plan** (`plan.ts`): the order is simulated by taking the ranker's top pick, treating it as done, seeing what that opens, and repeating.
  Each skill costs its remaining hours (its estimate scaled by lessons left, at least one hour; a placed skill costs one hour), counted in tenths of an hour.
  Skills are cut into buckets by cumulative hours at the learner's weekly hours: 1 month (4 weeks), 3 months (13), 6 months (26) and later.
  With no weekly hours set the plan assumes 6 and says so.
  Skills that can never open (behind a prerequisite cycle) are kept in the last bucket.
- **Claims** (`PUT /api/skills/known`): up to 50 skills, each at a level (beginner, intermediate or advanced).
  A claim is only a statement: it changes no status, completion or XP.
- **Placement check** (`known.ts`, `placementToken.ts`): for a skill the learner claims, five questions drawn from the skill's quiz bank.
  The start returns the questions and a signed token that binds the learner, the skill and the exact questions, valid for 15 minutes and usable once.
  Starts and submits are each limited to 3 a day per learner and skill, using the rate-limit table rather than a stored attempt.
  The score is rounded down and passes at the skill's `passPercent`; a miss returns no score.
  A pass sets `placedAt`, which clears the skill as a prerequisite (section 7, "Skill node state").
  It pays no XP and does not complete the skill.

### Code grader

`src/lib/grader` holds three challenges (`sum-array`, `reverse-string`, `count-vowels`), each with two visible and three hidden tests and a starter program in JavaScript, Python, Java, C and C++ (`languages.ts` is the one language table).
All three belong to one skill, `js-modern`; no other skill has a challenge.
Every test is standard input in, standard output out; the server compares the output, and the runner never sees the expected value.
The comparison ignores carriage returns, trailing spaces on a line and trailing blank lines, and nothing else.
A submission runs in Piston (`piston.ts`).
Piston is a separate container that runs each program as a job with no network connection and with limits on time (3 seconds a test, 10 for compiling), memory (256 MB to run, 512 MB to compile), processes and output.
Submitted code never runs in the Next.js process.
The first test runs alone, so a compile error or a dead runner stops after one call; the rest run concurrently.
Hidden tests and their expected values never reach the browser, and a hidden test reports only pass or fail with a generic reason.
A source is at most 20,000 characters.
The test bank is in `testbank.ts` and each challenge is worth 100 to 120 XP on the first pass.

`POST /api/grade` answers 503 unless `PISTON_URL` points at a Piston runner (`src/lib/grader/enabled.ts`).
`PISTON_TOKEN` is optional and is sent as a bearer token to a runner behind a proxy that checks it; Piston does not check it itself.
`GRADER_ENABLED` no longer exists.
`npm run runner:up` starts the runner from `docker-compose.yml` on `127.0.0.1:2000` and installs the languages.
Each challenge names its skill; the route refuses with 503 if that skill is missing from the database.
If the runner is down, unreachable or times out, the route answers 503 and writes nothing.
That is not a verdict: no result, no activity and no XP.

Every graded submission, passed or not, is stored by `recordSubmission` in `src/lib/grader/submission.ts` and shared with the assessment engine's coding section.
The latest 30 per learner and challenge are kept.
`GET /api/grade/history?challengeId=` lists them and `GET /api/grade/history/[id]` returns one with its source; both are the caller's own rows only.
On the challenge screen (`/prove/code/[id]`) a History panel lists them, Load puts one back in the editor for its language, and Download saves the editor's code as `<challenge-id>.<ext>` (built in the browser, no endpoint).
The history is not offered inside a skill test.

A passing submission also gets a token fingerprint, compared with the latest 200 earlier passes by other learners for the same challenge (`src/lib/assessments/similarity.ts`).
The overlap score is stored in `CodeSubmission`.
It is a signal for a reviewer only: it never changes the verdict, the XP or the response, and no screen shows it yet.

### Skill tests

The engine is in `src/lib/assessments/`; the routes are under `src/app/api/assessments/`.

- A test has up to four sections (`defaults.ts`, stored as `AssessmentSection` rows): quiz 25 (4 questions), rapid-fire 25 (4 questions, 60 seconds), reasoning 50 (1 written question) and coding 40 (1 challenge).
  Weights are relative: a test counts the sections it was dealt.
  The coding section is dealt only when `PISTON_URL` is set and the skill has a challenge, which today is `js-modern` alone.
  Without it a test is 25, 25 and 50; with it 25, 25, 50 and 40 out of 140, so the written explanation stays the largest part.
  A test that already has three section rows gains the coding row on its next start; rows an admin changed are left alone.
- `POST /api/assessments` starts an attempt for a skill and is refused while the node is locked.
  Questions are drawn at random per section and fixed for that attempt.
  An attempt started in the last two hours is resumed; after two hours it can no longer be opened or submitted.
- Opening a section stamps its start once and returns prompts and options only.
  Answers, explanations and rubrics are never sent before the attempt is graded.
  For the coding section it returns the challenge's prompt, starters and sample tests.
  `run` grades the sample tests only, stores nothing and is limited to 20 a minute per learner.
  `submit` grades every test, stores the code and the score, and is final.
  A learner cannot submit the coding section while the runner is down: the route answers 503, writes nothing and the section stays open.
  In the test screen the editor refuses paste and drop (`src/components/shared/pastePolicy.ts`); this is a deterrent, not a guarantee.
- A timed section handed in more than 10 seconds after its limit scores zero.
- The score is the weighted average over the sections the attempt has, rounded down, so 69.75 is not a pass at 70.
  A pass is a score at or above `SkillNode.passPercent` (70 by default).
  The first pass completes the node.
  A recorded pass stays a pass if the pass mark is raised later.
- XP is the skill's `xp` scaled by the best passing score, less what earlier attempts at the same test already paid.
- A written answer is first marked by the AI with a rubric (`rubric.ts`).
  If the AI is not connected, errors, times out (20 seconds) or reports confidence under 0.7, the attempt waits as `PENDING_REVIEW` and an admin marks it at `/admin/reviews`.
  The answer is passed to the model as data inside a per-call fence.
  A low-confidence suggestion is kept but the learner never sees it before a reviewer acts.
  Only admins can review; teachers are not wired in.
- The learner screens are described in section 8.

### Quests

Progress is counted on the server from real activity, in `src/lib/quests/`; `rules.ts` is the registry keyed by `Quest.key`.
There are ten quests: `daily-lessons`, `daily-test`, `weekly-lessons`, `weekly-active-days`, `weekly-pass-test`, `weekly-runs`, `weekly-echoes`, `weekly-one-shots`, `prove-first-skill` and `prove-five-skills`.
The three play quests count the IST days of the week on which three of the four run steps were done (`runDays`), echoes answered right (not Sunday relight cards) and solved Daily One-Shots.
Days and weeks follow the streak's UTC day, and weeks start on Monday.
`GET /api/quests` lists them with progress; `POST /api/quests/[key]/claim` pays the quest's own reward through the normal XP path.
The lessons metric counts ticks still standing in the period, so un-ticking an old lesson cannot cancel a new one.
Older placeholder quest rows without a rule stay in existing databases and the API ignores them.

### AI and Nor

- An admin connects a provider at `/admin/ai`: either an OpenAI API key, or an optional ChatGPT sign-in that is off by default.
- Keys are stored encrypted (AES-256-GCM) in `AIConfig` and need `SECRETS_ENCRYPTION_KEY`.
  An `OPENAI_API_KEY` environment variable is the fallback.
- The server always picks the system prompt; the client only names one of three: `nor` (legacy onboarding), `nor-onboarding`, `nor-assistant`.
- For `nor-assistant` the server builds context from the learner's real progress and the whole catalog, and instructs the model to answer only from it.
- Nor cannot take actions; it only answers.
- Chat history is stored per learner (`NorMessage`, latest 100 until the learner clears it); see section 20.

### Community

Posting and commenting need membership of the community; in an open community, reading, voting, awarding and reporting do not.
A private or college community is readable only by its members (see "Who can see a community" below).
Scores are cached counters kept in step inside a transaction.
Removed content is soft-deleted and filtered from feeds.
The open conversation is live: `threads/[id]/stream` is a server-sent events stream that checks the database every 1.5 seconds for 25 seconds and then ends, and the browser reconnects from the last message it saw (`Last-Event-ID`).
It is server-side polling, not a push channel, so it needs no extra service; a new message reaches the other person in about 1.5 seconds.
While the stream is up the conversation refetches every 30 seconds as a backstop, and every 6 without it; the thread list polls every 8 (`src/lib/huddle/hooks.ts`, `src/lib/huddle/useThreadStream.ts`).
A group chat is a hub: it has an owner, a member list and an optional shared progress board.

### Community rules

Each rule is stated as the code has it, with the file that holds it.
The numbers live in constants or schemas and are the source of truth; this part only restates them.

- **Creating a community** (`src/app/api/huddle/communities/route.ts`, `src/lib/huddle/schemas.ts`): any signed-in learner.
  Name 3 to 50 characters, description 1 to 300.
  A name that matches an existing one ignoring case and spacing is refused with 409.
  The limit is 3 creations a day per learner (a 24-hour window), counted only once the request is valid and the name is free.
  The creator owns the community and is its first member.
  "Label it with my college" (open communities only) copies the profile's college onto the community as a label and is refused with 400 when the profile has none.
  The label gates nothing: any learner can still see, join and post.
- **Who can see a community** (`Community.visibility`, `src/lib/huddle/access.ts`): `OPEN` (the default), `PRIVATE` or `COLLEGE`.
  An open community is listed, read and joined by anyone.
  A private community is read only by its members and is listed only to them; anyone else joins with its invite code, compared in constant time, and a wrong or missing code gets the same neutral 403.
  The code is 16 URL-safe characters, exists only while the community is private (a CHECK says so), and the owner shares it as a link `/huddle?community=<slug>&code=<code>`, which opens the community with the code filled in.
  A college community is tied to a `College` row; it is listed to, read by and joined by verified (`ACTIVE`) members of that college only, and only a verified member can create one (400 "Verify your college membership first").
  Every post, comment, vote, award and report route checks readability with the same `readableCommunity` / `readablePost` filter, so a non-member gets 404, never the content.
- **Editing and archiving** (`communities/[slug]/route.ts`): the owner or an admin edits the name, the description and the visibility, and can replace the invite code so the old link stops working.
  A rename keeps the slug, and a new name that matches another community is refused with 409.
  Making a community private or college-only keeps its current members; everyone else stops seeing it.
  Deleting archives: `archivedAt` is set, the community leaves every list and feed and takes no new posts or comments, and nothing is erased.
  Only an admin can restore an archived community.
  Every edit, archive and restore is written to the activity log.
  Admins can manage any community but read a private one only after joining it.
- **Joining and leaving** (`communities/[slug]/membership/route.ts`): any signed-in learner, no approval, 30 joins a minute.
  Leaving keeps the posts and comments already written.
- **Search and order** (`src/lib/huddle/communities.ts`): the term is at most 50 characters and matches the name or the description, ignoring case, with `%` and `_` taken literally.
  Order is communities the caller has joined first, then member count (most first), then name, then id.
  At most 50 rows come back and there is no paging.
- **People search** (`src/app/api/huddle/users/route.ts`): the term is 3 to 50 characters, matched against the name; active accounts only, never the caller, never someone who has blocked the caller.
  Results are by name, 10 rows at most, and 15 searches a minute are allowed.
  A row has the id, the name and the college only.
- **Starting a chat** (`threads/route.ts`, `src/lib/huddle/blocks.ts`): everyone picked must be an active account with no block in either direction, or the answer is the one neutral 403 "You cannot do that." that never says why.
  One person gives a direct chat, and asking again reopens the same one for free.
  A group (more than one person, or `group: true` for one) needs a name of 1 to 60 characters and takes up to 11 other people, so 12 with the creator (`startThreadSchema` in `src/lib/huddle/schemas.ts` caps this at creation; `HUB_MAX_MEMBERS` in `src/lib/huddle/hubs.ts` is enforced when the owner adds people).
  A new thread costs one of 10 an hour.
- **Blocks** (`blocks/route.ts`, `threads/[id]/messages/route.ts`): a block stops a new chat in both directions.
  A thread with exactly two people, a direct chat or a group down to two, refuses sends when either has blocked the other; a larger group carries on.
  The thread list hides a two-person thread with someone the caller blocked.
  Blocking and unblocking are 30 a minute together with the list.
- **Sending** (`messages/route.ts`): body 1 to 4000 characters, 60 a minute.
  A retry with the same `clientId` from the same sender returns the stored message instead of a second one.
- **Reply depth** (`src/lib/huddle/depth.ts`): `MAX_REPLY_DEPTH` is 4; a top-level comment is level 1 and a level-4 comment cannot be replied to (400).
  The server checks that the parent is on the same post and that the direct parent is not removed (400).
  Ancestors are not checked.
- **Awards** (`src/lib/huddle/points.ts`, `src/app/api/huddle/award/route.ts`): kinds `HELPFUL`, `CLEAR` and `KIND`.
  A learner gives at most `AWARDS_PER_DAY` = 3 a UTC day, one per post or comment, never on their own content or removed content.
  Every award pays the receiver `AWARD_POINTS` = 5 social points whatever its kind, in the same transaction.
  Awards cannot be taken back.
  The call is also limited to 20 a minute.
- **Votes and social points** (`vote/route.ts`): a vote changes the author's `socialPoints` by the change in that voter's vote (up +1, down -1, a switch from up to down -2, clearing takes it back), in the same transaction as the score.
  A vote on your own content moves no points.
  Votes pay at most `VOTE_GAIN_PER_DAY` = 50 points and take at most `VOTE_LOSS_PER_DAY` = 25 from one author per IST day (`src/lib/huddle/votePoints.ts`, table `SocialPointDay`, its row locked for the update).
  Each vote row stores the points it actually moved (`PostVote.points`, `CommentVote.points`), so taking a vote back returns exactly what it gave, and a vote past the cap moves the score but no points.
  Taking a vote back does not refund the day's allowance, so voting, clearing and voting again cannot farm points.
- **Reports** (`report/route.ts`): reasons `SPAM`, `HARASSMENT`, `HATE`, `SELF_PROMO`, `OFF_TOPIC`, `OTHER`, a note up to 500 characters, never on your own content, one report per person per target, 20 a minute.
  A report targets exactly one post, comment or chat message (a CHECK says so).
  A chat message can be reported only by someone in that conversation; the report shows that one message to the admins and nothing else from the thread.
  When an admin removes a message, its text is kept for audit but every reader sees "Removed by a moderator" in its place, and the thread preview says "Message removed".
- **Upheld-report penalty** (`src/app/api/admin/moderation/route.ts`): when an admin removes reported content, its author loses `REPORT_UPHELD` = 10 social points, once.
  Restoring it gives them back.
  Approving a report moves no points.
  The admin queue pages by target, 50 at a time, so a target's report count and automatic flag are always whole.
- **Automatic first pass** (`src/lib/huddle/moderation.ts`, started with `after()` from the post and comment routes): it runs only when an AI provider is connected.
  The model judges the new text and may file a report with no reporter (the queue marks it automatic and shows its note) only when it flags the text with a confidence of at least `MIN_CONFIDENCE` = 0.8.
  There is one automatic report per target.
  It never removes or hides anything, never touches points, never reads chat messages, and cannot fail a post: it waits at most 20 seconds and a failure is logged by name and dropped.
  A human decides every report.
- **Hubs** (`src/lib/huddle/hubs.ts`, `threads/[id]/{members,sharing,progress}`): a hub is a group chat, at most 12 people (`HUB_MAX_MEMBERS`, enforced when the owner adds people).
  Only the owner adds (up to 11 at once, each active and with no block against the owner, 20 requests a minute) and removes people.
  The owner cannot remove themselves and uses leave.
  When the owner leaves, ownership passes to the longest-standing member.
  When the last person leaves the thread is deleted.
  Sharing is each member's own switch, off by default.
  The creator can turn theirs on at creation.
  Nobody can turn on another person's.
  The board, visible to every member, shows for each sharing member this UTC week (Monday start): XP earned (net), lessons ticked, tests passed, the stored streak and whether they were active today, plus a team total of XP and tests passed and how many of the members share.
  A member who does not share is listed with id, name and owner flag and no figures, and their numbers are never read.
- **Other limits**: 10 posts a minute (title up to 200 characters, body up to 5000) and 30 comments a minute (up to 2000 characters).
  Votes are 120 a minute.

### Feature flags

Rows in the database, cached for 15 seconds.
One `maintenance` flag plus one per main zone except nest.

---

## 8. Frontend

### User journey

1. **Landing** `/`: marketing sections; the primary buttons go to `/dashboard`, which bounces an anonymous visitor to login.
2. **Signup**: registers, signs in, goes to `/onboarding`.
3. **Onboarding**: six steps (name, college and year, skills you already know, swipe six interest cards, four dilemmas, a short streamed chat with Nor).
   The three personality steps (interests, dilemmas, chat) each have "Skip for now".
   The name is prefilled when the account already has one, and `/onboarding?step=<key>` opens a given step, which Settings uses to retake the personality questions.
   The server derives the profile from the raw answers, and `POST /api/onboarding` writes only the parts that were answered, so a skipped part never overwrites an earlier one.
   A learner who has not finished onboarding is first offered one short Swipe sort round, the first win, which Skip leaves at once (section 19).
   Finishing pays +50 XP, once.
   The gate: a signed-in learner who has not finished onboarding is sent to `/onboarding` from every zone and from `/settings` and `/profile` (the `(gated)` group, `src/lib/onboarding/gate.ts`).
   Admins are exempt, and a failed database read lets the request through rather than taking every page down.
4. **Dashboard** (nest): a "next move" card (the recommender's top pick), stat tiles, course shelf, profile rail.
   The "next move" for a newcomer with nothing to start points at `/prove`.
5. **Admin**: admins land on `/admin`.

### Three visual languages

- **Public pages** (landing, blog, auth, intro, onboarding, `/skills/*`): dark by default with a gold accent, light mode available.
- **Signed-in app**: everything inside `.napp`, a fixed warm-cream palette built from the kit in `src/components/app/ui`.
  It does not respond to the dark/light toggle.
- **Admin**: shadcn components on the global tokens.

### App shell

`AppShell` provides a left icon rail that expands on hover, a top bar with search (Ctrl/Cmd-K) and XP and streak pills, page transitions, and the floating Nor button.
Zones are defined once in `src/constants/zones.ts`; grouping and plain names are in `src/components/app/nav.ts`.

### State

| Store | Holds | Persistence |
|---|---|---|
| `progressStore` | Server snapshot (XP, level, streak, completed lessons and courses) plus local-only state (saved feed items, earned gleam ids, event registrations) | The local part is saved in the browser, scoped to the account |
| `contentStore` | A mirror of `/api/content` | None |
| `questStore` | A mirror of `/api/quests`, with claim | None |
| `skillStore` | A mirror of the server skill tree, per account | None |
| `onboardingStore` | Wizard answers and step | Browser |
| `themeStore` | Dark or light | Browser |

`completedNodeIds` was removed from `progressStore`; skill state now comes from `skillStore`.
`useSnapshot()` in `src/lib/dashboard/metrics.ts` merges the stores, the activity query and the static modules into the figures that nest, trace, prove, spark and halo display.

---

## 9. What is real and what is not

This is the most important table in the document.

| Surface | Status | Detail |
|---|---|---|
| Auth, roles, suspension | Real | |
| Course catalog, roadmaps (`/trace`, `/trace/courses`, `/trace/course/[id]`) | Real | 47 courses from 30 providers, from the database; 37 free courses carry North's own study notes and links to free videos and texts (chapter 27). |
| Lesson and course progress, XP, level, rank, streak | Real | Server-owned. |
| Activity history, dashboard chart, time studied | Real | A 35-day window. |
| Coding challenges (`/prove/code`) | Real where a runner is configured | 19 challenges across 12 skills in two trees, graded in the Piston runner (three challenges skip Java, chapter 27). Without `PISTON_URL` grading answers 503. A History panel with Load and Download is on each challenge screen. |
| Huddle: communities (create, search, join), posts, nested comments, votes, awards, reports, direct and group chat, blocks, hubs | Real | Polling, not push. Social points come from votes and awards. Hubs show a shared progress board for members who opt in. An automatic first pass files reports when an AI provider is connected. |
| Nor assistant (with stored history, test-aware hints, page and code context), onboarding chat | Real | Needs an AI provider connected. |
| Settings: personal details, avatar builder, skills you know, retake personality | Real | Saved through `PATCH /api/profile` and `PUT /api/skills/known`. The avatar shows in the settings preview and the app rail only. |
| Recommendations, saved track, "Your plan" (`/trace`, dashboard card) | Real | Computed on the server from the learner's real state. Weights are first guesses. |
| Placement check (skill page) | Real | Five questions, signed single-use token; a pass clears the skill as a prerequisite, with no XP. |
| Onboarding gate | Real | Zones, settings and profile need finished onboarding; public skill and exercise pages do not. |
| Admin: users, moderation, content, flags, AI, stats, health | Real | |
| Halo profile, gleams (badges), ping personal items | Derived | Computed from real progress and activity. |
| Skill tree, skill map (`/trace/map`), `/skills/[slug]` | Real | Three skill tracks (web development, Python and data science, cloud and DevOps), 45 skills from the database; state computed on the server. A skill is done when its test is passed. |
| Skill tests (`/prove`, `/prove/test/[skill]`, `/prove/test/[skill]/result`) | Real | One test per skill, graded on the server; needs the question bank seeded. The skill page has a "Take the test" button. Quiz, rapid-fire and written sections, plus a coding section when a runner is configured and the skill has a challenge. |
| Spark quests (`/spark`) | Real | Seven quests counted and paid on the server. |
| Practice cards: Stack, arcade, Daily One-Shot (`/spark/stack`, `/spark/arcade`, `/spark/daily`) | Real | Graded on the server, paid once per item per day under a 150 XP daily cap. Authored cards exist for `js-modern` only. Needs the practice pool seeded for quiz cards. |
| Echoes (spaced recall of passed nodes), calm mode, the first win | Real | Echoes come due 1, 3, 7, 21 and 60 days apart; calm mode triples the windows; the first win is one short round in onboarding. |
| Ghost runs on coding practice | Real, private | The learner's own best earlier sitting, from stored submissions; the times are measured in the browser. |
| Perch leaderboard | Real | Reads `/api/leaderboard` with friends, college and opt-in all-learner boards (chapter 21). |
| Ping inbox (`/ping`) | Real | Stored notifications sent by `notify()`, admin announcements from `/admin/announcements`, and the learner's own activity log. Read state is stored on the server. |
| Study timetable (`/chart/timetable`), life planner (`/chart/planner`) | Real | Built from the learner's own plan and weekday hours; missed days repair themselves on read. |
| Field zone (`/field`, `/field/market`, `/field/firms`) | Real | Curated roles, skill demand and companies from the database, edited at `/admin/market`; each role shows the learner's match from passed tests. Figures are labelled estimates with a source and date. |
| Drift feed (`/drift`) | Real | Built on each visit from events, open challenges, peer pass counts (shown from 3 up), market and placement figures, new courses and college announcements (chapter 27). |
| Flare events, chart subjects, past papers, mocks | Real | Chapters 25 and 26. |
| College library (`/huddle/college/library`) | Real, members only | Thapar's subjects for years 1 to 3 with links to notes, past papers, books and videos (chapter 27). |
| College analytics (`/huddle/college/analytics`) | Real | Cohort progress for staff, the college's published placement aggregates for members, CSV export (chapter 27). |
| Signed credentials, profile QR code | Real | Ed25519 credentials checkable at a public URL; a QR code on `/u/[username]` (chapter 27). |
| Dive playground | Real where a runner is configured | Runs any of five languages in the Piston runner with standard input, ungraded and never stored; drafts stay in the browser (chapter 27). |
| Skill exercises (`/skills/[slug]/exercise`) | Practice only | A practice space: editor tabs, paste allowed, and a live preview in a sandboxed frame for HTML, CSS, JavaScript and TypeScript files, rebuilt when the learner presses Run (Ctrl+Enter). Nothing is graded, awarded or sent to the server; a draft is kept in the browser tab. It links to the skill test and, when the skill has one, a graded challenge. |
| `/codespaces` | Redirect | Sends the old address to the real practice list at `/prove/code`. |
| Teacher, college and recruiter features, public profiles, resume | Real | Chapters 23 and 25. |
| Play wave 3 social mechanics (duels, squads, college league, study raid) | Not built | Deferred; see chapter 27. |

### The skill-tree problem (resolved 2026-12-03)

There used to be three unrelated skill sets: 11 nodes in `src/data/platform/trace.ts`, 25 in `src/data/curriculum.ts`, and 17 seeded database rows that nothing read.
The database tree is now the single source of truth.
`trace.ts` is deleted.
`curriculum.ts` moved to `prisma/seeds/data/curriculum.ts` and is seed data only.
No screen imports a static skill list.
The map, dashboard snapshot, header search, badge rules and `/skills/[slug]` all read the server tree.
Skills can now be proved by a skill test (sections 7 and 15).
What remains open is that course completion is still not connected to nodes.
Coding challenges now name their skill, but a coding challenge does not complete the node.

---

## 10. Tests and coverage

The coverage and per-area figures below were measured on 2026-12-01 and have not been re-measured.
Test counts were measured again on 2026-12-04, after section 14 wave 1.

- Unit tests: 49 files, 753 tests, all passing (`npm test`).
- Database tests (`npm run test:db`): 39 files, 352 tests, all passing, run against a throwaway database.
  Several runs at once deadlock on the shared test database, so give each run its own `TEST_DATABASE_URL`.
- Browser tests (`npm run test:e2e`, folder `e2e/`, Playwright): 73 tests in 18 spec files, each run at a desktop width and at 400 px, so 146 runs, plus a sign-in setup step that `npx playwright test --list` counts as 2 more (148 listed in 19 files).
  They only run against a local database.
  The Section 8 files are `e2e/communities.spec.ts` (create and find a community, join and leave it, a duplicate name) and `e2e/chat.spec.ts` (a direct chat between two learners, reopening it, blocking, a group and leaving it), `e2e/awards.spec.ts` (replies, awards and social points), `e2e/hubs.spec.ts` (the shared progress board and removing a member) and `e2e/moderation.spec.ts` (an automatic report in the admin queue).
  The Section 6 file is `e2e/nor.spec.ts` (the Nor panel with the chat endpoint faked, and the three Say it straight outcomes with the explain route faked).
  The Section 4 file is `e2e/profile-recommender.spec.ts` (details and avatar, a claimed skill, the recommender and the plan); the onboarding gate has `e2e/onboarding-gate.spec.ts`.
- Runner tests (`npm run test:runner`): 28 tests against a real Piston, 6 in `src/lib/play/items/items.runner.test.ts` (every stored output of the play items is run again) and 22 in `src/lib/grader/piston.runner.test.ts`: each of the 3 challenges solved in all 5 languages, and 7 more (wrong answer, infinite loop, compile error, Java compile error, runtime error, no network, huge output).
  They are skipped when `PISTON_URL` is not set.
- CI has three jobs, `Verify`, `Browser tests` and `Runner tests`.
  The browser job has no runner, so nothing there exercises the coding section of a skill test.
- Lint: 0 errors, 2 warnings (`exhaustive-deps` in two GSAP hooks).
- Type-check: clean.
- Production build: succeeds.
- **Line coverage across `src`: 9.0%** (460 of 5,083 lines).

The 2026-12-01 figures describe a suite of pure-function and data-integrity tests.
Since then the skill service and skill handlers, the assessment engine and routes, the quests, the admin review route, the leaderboard, the progress route and `/api/grade` have database tests, and the skill path and admin tree editor have browser tests.
Since section 8 the huddle handlers have database tests (communities, chat, awards, hubs and the database constraints) and the moderation first pass has unit and database tests.
The route gate, the other guards and handlers (ai, onboarding, profile, content) are still largely untested.
The coverage table has not been re-measured, so its handler rows (and the `lib/huddle` row) describe 2026-12-01.

| Area | Line coverage |
|---|---|
| `lib/crypto`, `lib/auth/landing`, `lib/site-url`, `lib/progress/shared`, `lib/onboarding/derive` | 100% |
| `lib/media` | 95% |
| `lib/grader` | 80% |
| `lib/api` (errors, rate limit) | 77% |
| `lib/dashboard` | 67% |
| `lib/huddle` | 14% |
| `app/api` (31 handlers on 2026-12-01) | 0% |
| `proxy.ts`, `lib/auth.ts`, `lib/api/guard.ts` | 0% |
| `lib/progress/service.ts` (the XP writer) | 8% |
| `components` (about 160 files) | under 1% |
| `store` | 9% |

The security-critical paths other than the skill, assessment and progress code (the gate, the guards, the other handlers) still have no tests.
Component tests do not exist; browser tests cover only the skill path and the admin tree editor.

---

## 11. Known problems

Ordered by severity.
Items marked *verified* were reproduced or read directly; others are noted as inferred.
Fixed items keep their number and are marked "(Fixed)" so the numbering stays stable.
Items 13 to 17, 19, 25 to 27, 30 and 31 were not re-checked on 2026-12-03.

### Security

1. (Fixed) Submitted code no longer runs in the Next.js process; it runs in the Piston runner, a separate container.
   Production has no runner configured, so grading and the coding section of a skill test are off there.
   Where a runner would be hosted is undecided and it must cost nothing.
   A hosted runner needs a proxy in front of it that checks `PISTON_TOKEN`, because Piston does not.
2. **Login timing leaks which emails exist (verified in code).**
   The dummy hash used for unknown emails is 66 characters, and bcryptjs rejects any hash that is not 60 instantly.
   Registration also answers 409 for an existing email.
3. (Fixed) Sign-in attempts are rate limited per email and per caller in `src/lib/auth.ts`; over the limit the attempt fails like a wrong password.
4. **The rate limiter** was in-memory per process.
   Since migration `20261203000000_rate_limit_window` it stores counters in Postgres (`RateLimitWindow`), so limits are shared across instances.
5. **`npm run build` applies migrations**, and CI runs it on every pull request with the real `DIRECT_URL`.
   A pull request that contains a migration changes the shared database before it is merged.
6. **`/api/leaderboard` needs no session** and returns names, or email prefixes when a name is missing.
7. **Maintenance mode and zone flags do not cover the API** or pages outside the zone layout (`/settings`, `/onboarding`).
8. **The proxy skips any path ending in a file extension**; whether that can be abused depends on the layouts' own checks (not audited).

### Misleading to users

9. (Fixed) The toast container is mounted in the app shell and on `/skills/*`, so toasts show in the student app.
10. (Fixed) No screen claims XP it did not award: the exercise page is a practice space with no submit, the old practice quizzes are gone and a quest claim pays real XP.
11. The leaderboard page is hardcoded and the opt-in switch has no visible effect.
12. (Fixed) The debug "Test nav" bar on the onboarding screen is gone (no reference to it remains in `src`).
13. (Fixed) Onboarding is enforced for the zones, settings and profile; the public cached skill and exercise pages are not behind the gate (item 46).
14. The Google button always shows even when Google sign-in is not configured; the GitHub and "Forgot?" buttons do nothing.
15. The landing navbar always shows "Log in / Sign up", even when signed in.
16. `/intro` (the story) is not linked from anywhere.
17. Flare, drift and chart present stale or generic static content as live (ping is real since Section 9).

### Bugs

18. Leaderboard API: the "me" row ignores the weekly range and shows all-time XP and rank. (Fixed) Opted-in users are no longer dropped from the weekly list, and suspended accounts are skipped.
19. Time zones: the server counts days in UTC and the browser in local time, so for users in India "today" is wrong between midnight and 05:30.
20. (Fixed) Un-ticking a lesson, including a skill lesson, no longer extends the streak.
21. (Fixed) A coding challenge names its skill, and `/api/grade` refuses with 503 when that skill is missing instead of reporting a success that records nothing.
22. (Fixed) A course with no lessons cannot be completed.
23. (Fixed) The admin "system prompt" field was removed.
24. The ChatGPT device sign-in is unreachable from the UI (it sits behind `CHATGPT_OAUTH_ENABLED`) and its stored refresh token is never used.
25. After a coding challenge awards XP, the top bar does not update until the next page load (inferred).
26. Re-running the catalog seed deletes any course an admin created through the CMS, along with learner progress on it.
27. "Lifetime minutes" and "best streak" on the dashboard are limited to the last 35 days.

### Structural

28. Skills and the course catalog are separate models. Finishing a course does not clear a skill node; a node can link to courses (`SkillNodeCourse`) as material only.
    Links between skills use the slug alone, which is fine with one tree but must carry the tree once subject trees exist.
29. (Fixed for the editor) One shared Monaco component, `src/components/shared/CodeEditor.tsx`, is the only component that mounts the editor; the exercise page's tab strip wraps it.
    Two chat UIs remain; they share one stream reader.
30. 31 components exceed the repo's own 200-line limit; the largest are `CoursesManager` (541) and `CourseDetail` (538).
31. `src/constants/index.ts` `ROUTES` is maintained by rule but read by nothing.
32. (Fixed) the unused `/api/dashboard` and `useDashboard` were deleted.
33. The hardcoded hex colours on the public pages (landing components such as `PixelDivider`, `PixelTransition` and `Problem`) have not been moved to tokens.
34. Skill test reviewers are admins only; teachers are not wired in.
35. No screen shows the code similarity signal; it is stored in `CodeSubmission` only.
36. (Fixed) Skill tests have a coding section, with the limits in items 39 to 44.
37. The bank has 6 quiz and 6 rapid-fire questions per skill with 4 of each drawn, and 2 written prompts with 1 drawn, so a retake repeats questions.
    A learner can see the correct answers after the attempt is graded.
38. The admin area has no navigation below the `md` breakpoint.
39. Coding challenges exist for one skill only (`js-modern`), so every other skill's test has three sections.
40. The paste block in a test (written answer and coding section) is a deterrent: it refuses paste and drop in the editor, and does not stop a determined learner.
41. A learner's own endless loop in the exercise preview can freeze their browser tab.
    The frame is sandboxed and cannot reach the page's cookies or storage, but it has no time limit.
42. The browser CI job has no runner, so the coding section of a skill test has no browser test.
    Its logic is covered by the database tests with the grader stubbed, and by the runner tests against a real Piston.
43. Submission history keeps the latest 30 per learner and challenge.
    Older submissions are deleted when a new one is stored.
44. The coding section cannot be submitted while the runner is down.
    The learner keeps the typed code and the section stays open.
45. The recommender's weights (interest 3, unlock value 1 capped at 6, claimed level 4, stretch 1.5) are first guesses, not tuned against real learners.
46. The public cached skill and exercise pages (`/skills/*`) are not behind the onboarding gate; only the signed-in zones, settings and profile are.
47. A placed skill can be tested without its prerequisites.
    This is intended: the learner proved they know it.
48. Interest matching uses a small hand-written map (`src/lib/recommend/interests.ts`), so a new domain needs a new row.
49. Recommendations and the plan mix every published tree.
    That is harmless with one tree and will matter once subject trees exist (Section 11 of the work plan).
50. Placement limits use a rate-limit window, not a stored attempt, so there is no per-attempt history of placement checks.
51. Other learners' avatars are not shown in the community; the avatar appears only in settings and the app rail.
52. The quiz bank has 6 questions per skill and a placement check draws 5 of them, so a second check at the same skill repeats nearly everything.
53. Fixed: the owner or an admin edits and archives a community (see Community rules).
54. Fixed: a community can be private (invite code) or limited to verified members of a college.
55. Chat messages can now be reported and removed by an admin; the automatic first pass still reads only posts and comments.
56. The open conversation is live through a server-sent events stream that polls the database every 1.5 seconds; there is no push service, and the thread list still polls every 8 seconds.
57. Social points from votes are capped per author per IST day; an award still cannot be taken back.
58. Lists are cut, not paged: communities at 50, people search at 10, the chat list at 100 (the last filters blocked pairs after the cut, so a page can come back short).
59. The play mechanics that build on hubs (challenges, streak rules and rewards for a team) are not built; a hub today is a group chat with a progress board.
    The solo play layer is built (section 19), so what is missing is the team side, the wave 2 card kinds, and authored items for any skill but `js-modern` and any language but JavaScript.
60. The report route (`src/app/api/huddle/report/route.ts`) is tested only for chat messages (`community-gaps.db.test.ts`); the post and comment branches have no database test.
61. The limits of the play layer are listed at the end of section 19.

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

- `/api/leaderboard`: unused but working, and it is what perch should be wired to.
- `src/constants/index.ts`: unread, but `CLAUDE.md` tells contributors to maintain it.
- The exercise runner and `OnboardingTestNav`: fake or debug, but they are visible product surfaces, so removing them is a product decision.
- `.claude/skills/moodforge`: a design-workflow skill with content from another project (a fintech example); not North code, but part of the team's tooling.
- Unused shadcn sub-exports and the seeded-but-unused database tables.

---

## 13. Where the project stands

Every section of the plan, 0 to 14, is built, and the final push (chapter 27) closed the promises the report makes.
Auth, authorization, a migrated schema, server-owned progress, three skill tracks, skill tests with a coding section, a community with live chat, colleges, careers, recruiters and the play layer are all backed by the database.
No zone reads a hard-coded fixture any more.

What is left is mostly setup that only the owner can do:

1. Production environment: `AUTH_SECRET`, Google OAuth, an AI provider key, `SECRETS_ENCRYPTION_KEY` (credentials and stored provider keys), and `PISTON_URL` with a hosted runner.
2. Email through Resend (`RESEND_API_KEY`, `EMAIL_FROM` on a verified domain) for password resets, reminders and the newsletter.
3. `CRON_SECRET` and the cron entries in `vercel.json` for reminders, the newsletter and broadcast reminders.
4. Seeding production once with `npm run db:seed`.
5. One real Google sign-in with a college address.

Deferred by choice: the social play mechanics of wave 3 (duels, squads, the college league, study raid), share cards and Wrapped, and college SSO.

---

## 14. Section 1: one skill model (2026-12-03)

Merged to `main` on 2026-12-03 as pull requests #14 to #19.

**What changed.**
The skill tree in the database is the single source of truth (see section 9).
Node state rules are in section 7.
The schema additions are in section 4.
The endpoints are in section 6.

**Frontend.**
`src/store/skillStore.ts` mirrors the server tree per account and is not persisted.
`/trace/map`, the dashboard snapshot, header search and badge rules read it.
`/skills/[slug]` is public, rendered from the database on first request and cached for five minutes.
A signed-in learner's state is overlaid on the client, and lessons can be ticked there.
The sitemap is built from published platform skills.

**Admin.**
A "Skill tree" tab in `/admin/content` (components in `src/components/admin/skills/`) can publish or hide a tree, add and rename branches, add and edit skills, set prerequisites, edit lessons, and retire and restore skills.
Prerequisites cannot form loops and must stay inside one tree; the server enforces both.
Lesson and course material links must be http or https.

**Known gaps.**

- Every learner reads "0 of 25 proven" until the assessment engine exists.
- The exercise runner submits nowhere.
- Links between skills use the slug alone.
- Un-ticking a lesson still counts as activity for the day streak.
- Vercel deployments are failing because the build cannot reach the production database, so none of this is live.
  The shared database has neither new migration applied nor the tree seeded.

---

## 15. Section 2: assessment engine (2026-12-03)

Merged to `main` on 2026-12-03 as pull requests #21 to #30 (the last, the learner screens, merged after this document was written).

**Fonts.**
Fonts are self-hosted from `src/app/fonts` through `next/font/local`, and the font variables sit on `<html>` so root tokens resolve on public pages.

**Question bank.**
350 questions for the 25 skills, in `prisma/seeds/data/questions/`, loaded by `prisma/seeds/questions.ts`.
A test in that folder fails if the correct option can be guessed from its length or code formatting.

**Engine.**
Schema in section 4, rules in section 7 ("Skill tests"), endpoints in section 6.
Written answers go through an AI rubric first and an admin review queue (`/admin/reviews`, `src/components/admin/ReviewQueue.tsx`) when the AI is unsure.

**Quests.**
Moved to the server (section 7).
`src/store/questStore.ts` mirrors them for the spark zone and the dashboard, and `src/data/platform/spark.ts` is deleted.

**Code similarity.**
`/api/grade` records a fingerprint and an overlap score for each passing submission (section 7).
Coding challenges name their skill.

**Learner screens.**
The prove zone lists one test per skill on the learner's tree, with filters for to do, in review and passed.
`/prove/test/[skill]` runs the test section by section (`src/components/prove/`), and `/prove/test/[skill]/result` reopens the last result.
The skill page has a "Take the test" button (`src/components/skill-detail/SkillTestCta.tsx`).
`src/data/platform/prove.ts` and `src/data/skip-challenges.ts` are deleted, and so is the `/diagnostic` page.

**Audit fixes.**
A per-learner lock around XP writes; the onboarding bonus is paid once; un-ticking does not extend the streak; an empty course cannot be completed; the leaderboard filters before taking the top rows and skips suspended accounts; the last-admin guard runs under a lock; admin stats are grouped in SQL; the toaster is on `/skills/*`; the admin system-prompt field, `/api/dashboard` and `useDashboard` are deleted.
The packages `react-icons` and `next-themes` were removed.

**Known gaps.**
See section 11, items 33 to 38, and the unfixed items before them.
Spoken answers to the written question were not built; answers are typed.
Question bank facts about caching and rendering in Next 16 and about Vercel deployment were checked from knowledge, not against installed docs.

**Not covered here.**
The ChatGPT device sign-in and the legacy plaintext branch in `src/lib/crypto/secrets.ts` were left alone.

---

## 16. Section 3: code runner and coding section (2026-12-03)

Merged to `main` on 2026-12-03 as pull requests #32 to #35, #40, #41, #45 and #46, with #52 (the history screen) documented here as part of the same work.
#33 was a cleanup and added no feature.

**Runner.**
Code runs in Piston, a separate container, in JavaScript, Python, Java, C and C++ (section 7).
`PISTON_URL` replaces `GRADER_ENABLED`; `PISTON_TOKEN` is optional.
`npm run runner:up` starts it locally and `npm run test:runner` tests it.
CI has a third job, `Runner tests`, that starts the same pinned image.

**Coding section.**
The assessment engine can deal, run and grade a coding section (pull request #34), and #46 switched it on with a relative weight of 40 (section 7).
The test screen has a `CodingSection` with a language picker, "Run samples" and a final submit; the result screen shows the per-test results and the learner's own code.

**Editors.**
One shared Monaco component serves challenges, dive, the exercise tabs and the test.
One paste policy: practice screens allow paste, the test refuses it.
`/codespaces` redirects to `/prove/code`; the mock editor behind it is deleted.

**Exercise page.**
A practice space with a sandboxed live preview and no fake submit (section 9).

**History.**
Every graded submission is kept, 30 per learner and challenge, with a History panel, Load and Download on the challenge screen (section 7).

**Deployment.**
`vercel.json` turns off Vercel builds for branches starting `feat/`, `fix/`, `chore/` and `docs/`, because preview builds reached the Hobby limit of 100 deployments a day, which is shared with production.
`main` still deploys.
A pull request on one of those branches has no Vercel check; CI on GitHub Actions is what gates it.

**Known gaps.**
See section 11, items 1 and 39 to 44.

---

## 17. Section 8: community completion (2026-12-03)

Merged to `main` on 2026-12-03 as pull requests #42 to #44, #49, #51, #53, #54, #56, #57, #58 and #60.

**Schema.**
Migration `20261208000000_community_completion` (#43, section 4): ownership, the college label, social points, `Award`, `UserBlock`, the hub sharing switch and the nullable report author.

**Communities (#49).**
`POST /api/huddle/communities` creates, `GET ?q=` searches, `/communities/[slug]/membership` joins and leaves.
Code in `src/app/api/huddle/communities`, `src/lib/huddle/communities.ts` and `src/components/huddle/rooms`.

**Chat (#51).**
People search, start a direct or group chat, leave, blocks, and retried sends deduplicated by `clientId`.
Code in `src/app/api/huddle/threads`, `src/lib/huddle/{threads,blocks}.ts` and `src/components/huddle/chat`.

**Replies, awards and social points (#54).**
Replies nest to 4 levels, `POST /api/huddle/award` gives an award, and `src/lib/huddle/points.ts` holds the numbers.

**Moderation (#53).**
The automatic first pass (`src/lib/huddle/moderation.ts`), the admin queue paged by target and the upheld-report penalty.

**Hubs (#56).**
A group thread with an owner, with member, sharing and progress board routes, `src/lib/huddle/hubs.ts` and `src/components/huddle/flock`.

**Audit fixes (#42, #44, #58).**
The server fixes reject control characters in the post sign-in path, report AI settings errors without echoing their text, run course completion (`completeCourse` in `src/app/api/progress/route.ts`) with the finished-material count and the already-done check inside the transaction, after the lock `ensureProfile` takes, answer 400 for an unknown feature flag, let a suspended admin be demoted even when no other admin is active (the last-admin guard now has tests), and aggregate the activity calendar in SQL.
The client fixes make admin screens report success only after the server answers, drop a signed-out account's late responses, and clear the query cache on sign-out.
The zone map moved to `src/constants/zones.ts` (from a component folder), and the two community searches share one `escapeLike` helper.

**Tests (#57, #60).**
Browser tests `e2e/communities.spec.ts` and `e2e/chat.spec.ts` (#57), then `e2e/awards.spec.ts`, `e2e/hubs.spec.ts` and `e2e/moderation.spec.ts` (#60); database tests for the huddle routes except `report` (`src/app/api/huddle/report/route.ts`, which has none).

**Known gaps.**
See section 11, items 53 to 60.

---

## 18. Section 5: notes and videos (2026-12-04)

The schema (migration `20261210000000_lesson_content`, #62) and the lesson page (#63) were on `main` first.
This section adds the learning mechanics on that page, the AI drafts and the review queue.

**Lesson page.**
`/skills/[slug]/lessons/[key]` (`src/app/(platform)/skills/[slug]/lessons/[key]/page.tsx`) is public and cached for five minutes.
It shows the Markdown note or a `youtube-nocookie.com` embed, an origin label ("Written by North", "AI-written, reviewed by North", "Curated from ..."), the checkpoint, "Say it straight", the "Was this helpful?" box and previous and next links.
The learner's own state loads in the browser, so a signed-out visitor sees the lesson and none of the practice boxes.

**Checkpoint.**
One multiple-choice question with four options per lesson (`LessonCheckpoint`).
`POST /api/lessons/[id]/checkpoint` grades a pick and `GET` returns the stored answer.
Only the first answer is stored (`CheckpointAnswer`, unique per learner and checkpoint), and only a correct first answer pays 2 XP (`CHECKPOINT_XP`).
The right answer reaches the browser only in the response, after the pick.
Code: `src/lib/lessons/practice.ts`, `src/components/lesson/LessonCheckpoint.tsx`.

**Say it straight.**
The learner types up to 200 characters in their own words, with paste and drop blocked in the box.
`POST /api/lessons/[id]/explain` stores the text (`LessonExplanation`) and returns the model answer, which is never in the page before that.
The first call is the reveal and pays nothing.
Pressing "I got it" afterwards pays 2 XP (`EXPLAIN_XP`) once per learner and lesson, ever.
Section 6 added an AI mark of the first sentence (section 20); without a connected AI the learner still judges themselves.
Code: `src/lib/lessons/practice.ts`, `src/components/lesson/LessonExplain.tsx`.

**Feedback.**
`GET` and `PUT /api/lessons/[id]/feedback` (`src/lib/lessons/feedback.ts`) keep one helpful or not helpful mark per learner and lesson, with an optional reason of up to 200 characters.
Learners never see anyone's totals.

**Admin.**
The lesson editor in `/admin/content` can set or remove a checkpoint (`checkpointSchema` in `src/lib/skills/admin-schemas.ts`); changing or removing the question drops the stored answers.
`/admin/lessons` (nav link "Lessons") is the review queue.

**AI drafts.**
`POST /api/admin/lessons/drafts` with `{ nodeId }` asks the connected AI for a 250 to 450 word note plus an explain prompt and model answer (`src/lib/lessons/drafts.ts`).
The skill details are fenced as data in the prompt, the call times out after 60 seconds, and an unusable reply is a 502.
The result is stored as a `DRAFT` lesson with origin `AI`, so learners never see it until an admin publishes it.
It is limited to 5 drafts per admin per minute, and answers 503 when no AI is connected.

**Review queue.**
`GET /api/admin/lessons/reviews` lists up to 50 items, oldest first: every draft, and every published lesson with 2 or more "not helpful" marks since its last review, with counts and reasons.
`POST` takes `{ id, action }` where action is `publish` (with optional edits to title, note, prompt and model answer), `keep` (stamps `reviewedAt`, so the count starts again) or `reject` (deletes a draft only).
A 409 means another admin already handled the item.
Code: `src/lib/lessons/reviews.ts`, `src/components/admin/LessonReviewQueue.tsx`.

**Seeded content.**
`prisma/seeds/data/lesson-extras.ts`, applied by `prisma/seeds/skills.ts`, adds 25 North notes (key `north-note`, origin `NORTH`), 21 YouTube videos and 119 checkpoints.
The seed can be run again without duplicating anything.
It resets the seeded notes and videos to the seed values, but it keeps checkpoints and their stored answers, so admin edits to a checkpoint survive.

**Tests.**
Database tests: `src/app/api/lessons/practice.db.test.ts`, `src/app/api/admin/lessons/lessons.db.test.ts`, `src/app/api/admin/skills/route.db.test.ts` and the seed test.
Browser tests: `e2e/lessons.spec.ts`.

**Deferred.**
Timers on the lesson page waited for calm mode, which now exists (section 19), and are not built.
AI marking of "Say it straight" was built in Section 6 (section 20).
The other wave 2 mechanics are not built.
Videos are links to YouTube and nothing checks that they stay up.


---

## 19. Section 14: play layer, wave 1 (2026-12-04)

Short practice cards on top of the skill tree.
The schema and server (migration `20261209000000_play_layer`, `src/lib/play`, `src/app/api/play`) were on `main` first.
The screens, the first win and the ghost runs came after, and this section describes all of them.
Nothing here is a test: a card never completes a node, and the practice pool is never used in a skill test or a placement check.

**What a learner sees.**
Under spark, `/spark` stays the quests page and three pages are new: `/spark/stack`, `/spark/arcade` and `/spark/daily` ("Daily One-Shot").
The Stack is today's set of up to 12 cards, one at a time, ending in a recap (cards right, best combo, and the skill with the most misses).
The arcade lists the eight authored kinds (Predict, Bug hunt, Put in order, Wait for it, Swipe sort, Event loop, Big O, Regex) and plays one card of the chosen kind.
A ninth entry, Echoes, appears only while some recall is due.
The dashboard has a "Today's practice" panel (the Stack, echoes due, practice XP so far, the One-Shot), and Settings has a Practice panel with the calm mode switch.
A learner in onboarding is offered one short Swipe sort round before the form, called the first win.
On a coding challenge's practice screen a ghost strip shows the marks of the learner's best earlier sitting.
The play pages sit in the spark zone, so the `spark` feature flag and the onboarding gate apply to them.
The `/api/play` routes only need a session.

**Card kinds and XP.**
Ten kinds exist in the `PlayKind` enum and each has a server definition in `CARDS` (`src/lib/play/cards.ts`).
All of them are graded on the server, against an answer key stored when the card is made.
The browser gets the `payload` only, and the key comes back in the answer response (`reveal`).

| Kind | XP | Window | Source of the card |
|---|---|---|---|
| `QUIZ` | 2 | 30 s | A multiple-choice question from the bank, options shuffled per card. |
| `ECHO` | 3 | 30 s | A bank question for a passed node that is due for recall. |
| `PREDICT` | 3 | 15 s | Authored: pick what the code prints. |
| `BUG_HUNT` | 4 | 45 s | Authored: pick the one buggy line. |
| `PARSONS` | 4 (retry 2) | 60 s, retry untimed | Authored: put shuffled lines in order, one line is a distractor. |
| `WAIT_FOR_IT` | 3 | none | Authored: the code stops typing, the learner says whether it breaks. |
| `SWIPE_SORT` | 3 | 20 s | Authored: a round of 8 lines (3 for the first win), valid or an error. |
| `EVENT_LOOP` | 3 | 4 s a call | Authored: put each call in sync, microtask or macrotask. |
| `BIG_O` | 3 | 12 s | Authored: pick how the work grows. |
| `REGEX` | 3 | 20 s | Authored: say which of 8 strings a pattern matches. |

A round kind (Swipe sort, Event loop, Regex) is correct at 75 percent or more of its lines, and a line left unanswered counts wrong (`passesRound` in `src/lib/play/authored.ts`).
The Daily One-Shot is a typed Predict puzzle and pays 5.

**Rules.**
All the numbers are in `src/lib/play/rules.ts`, `xp.ts` and the card files.

- **Play day.** A play day is an IST calendar day (UTC+5:30, no daylight saving), taken from the server clock.
  `playDay` gives the date a `@db.Date` column stores, and `playDayStart` the instant it began.
- **Windows and late answers.** A card's clock starts when the browser opens it (`action: "open"`), once.
  An answer arriving more than 3 seconds after the window (`GRACE_MS`) is late.
  A late answer is still marked and paid; it only breaks the combo.
  An untimed card is never late.
- **Combo.** The combo is the run of correct, on-time answers that ends at the card just answered.
  In a Stack it is counted inside that deal, in free play over the day's free answers (looking back 100).
  It pays nothing and is only shown.
- **Pay once.** An item pays once per play day, whichever kind or screen it was answered on (a ref is unique across kinds).
  A card dealt again after a miss pays nothing.
  A Parsons retry pays 2 once, judged by the missed card it points to.
  Answering the same card twice returns the stored result and pays nothing.
  Answering a card that was never opened is a 409.
- **The daily cap.** Practice XP stops at 150 a play day (`PRACTICE_XP_CAP`).
  Every payment goes through `awardPractice` (`src/lib/play/xp.ts`), which logs it as an activity whose action starts with `play.` and pays `min(xp, 150 minus what that prefix already paid today)`.
  An answer that earns nothing is still logged, so it still counts for the day streak.
  A client never sends an amount.
- **Parsons retry.** After a missed Parsons card the learner may ask for the same item once more, untimed, with the solution shown afterwards.
  Only the learner's own missed card from today's play day qualifies, once; anything else is a 409.
- **Calm mode.** `UserProfile.calmMode` (saved through `PATCH /api/profile`) multiplies every window by 3 and hides the clock, for the same XP.
  It is copied onto a card when the card is first opened, so changing it does not touch a card already open.

**The Stack deal.**
`POST /api/play/stack` deals today's `StackDeal` on the first call and returns the same deal after that (one per learner per play day, also under concurrent calls).
A deal is up to 12 cards (`planDeal` in `src/lib/play/service.ts`):

- due echoes first, at most 3, oldest due first;
- one `WAIT_FOR_IT` card at position 11, or at the end when the deal is shorter;
- the rest alternating a `QUIZ` card and an authored card, the authored kinds taking turns;
- no item twice, and a deal can be shorter when less is available.

Within a kind, items not dealt in the last 7 days come first, then a weighted random draw in which a skill missed more in the last 30 days weighs more.
An authored card is offered only for a skill node that is open, in progress or done for the learner.
When nothing can be dealt, nothing is stored, so the Stack appears as soon as there is something.
`GET /api/play/today` never deals a Stack, but it writes: it creates missing echo rows, counts lapses and creates today's One-Shot row.

**The practice pool.**
`Question.practice` marks 150 extra multiple-choice questions, 6 for each of the 25 skills (`prisma/seeds/data/questions/practice/`, loaded by `prisma/seeds/questions.ts`).
A `QUIZ` card draws a practice question for any skill, and a test question only for a skill the learner has passed.
The skill test (`src/lib/assessments/service.ts`) and the placement check (`src/lib/skills/known.ts`) filter on `practice: false`, so a learner can never meet a practice question there.
The seed writes the flag on every run, so a key that moves between the two sets is corrected.

**Echoes.**
`NodeMemory` holds one row per learner and passed node, with a `box`, a `dueAt` and a `lapses` count.
The intervals by box are 1, 3, 7, 21 and 60 days (`ECHO_INTERVALS_DAYS`).
The first echo is due a day after the pass; an old backlog is spread, three due now and three more each following day, so it never lands at once.
A correct recall moves up one box (the top box stays) and sets the next due date.
A miss goes back to box 0 and is due in 24 hours, or in 12 when the learner said "sure" (a confident miss is a misconception).
The learner gives a confidence (sure, think or guess) with every echo answer.
A lapse is counted on a miss, or once an echo is more than 48 hours overdue, and never twice for the same due date.
A node's schedule moves only if it is still due when the answer arrives.
The card shown is the node's question that was shown least recently.

**The Daily One-Shot.**
`GET /api/play/oneshot` returns today's puzzle and `POST` takes one typed guess (up to 80 characters).
Everyone gets the same puzzle number: number 1 is 2026-12-01 (IST), and each day is the next number.
The item comes from the Predict items marked `oneShot` (26 of 30), sorted by key: each is used once in a round, in a new seeded order each round (`itemRefFor` in `src/lib/play/oneshot.ts`).
Each learner gets one of the item's variants, fixed by a hash of the account and the puzzle, so a forwarded answer does not fit someone else.
A guess is compared trimmed, with spaces collapsed, one pair of surrounding quotes removed and in lower case.
A learner has 4 tries.
Each miss shows the next of 3 hints, and the output and explanation appear only when the puzzle ends.
A solve pays 5 once, whatever the number of tries, and counts toward the daily cap.
A guess for a puzzle that is no longer today's is refused with a 409.
A finished puzzle is a 409.
The share text is `North #<number> <tries or X>/4` and one square per guess, with no code and no answer in it (`dto.share` in `src/lib/play/oneshot.ts`, shown by `DailyResult.tsx`).
Reading the puzzle never writes an attempt.

**First win.**
`POST /api/play/prompts` with `{ kind: "SWIPE_SORT", firstWin: true }` makes a 3-line Swipe sort round for a learner who has not finished onboarding.
The round is offered once, before the form, and never blocks onboarding: Skip is always there and any failure is one line and a way on.
The browser remembers, per account, that the first win was used (played, skipped, or none left) in the onboarding store.
The server refuses with a 409 once onboarding is finished or the round was played.
It pays like any Swipe sort card (3 XP, subject to the pay-once and cap rules).
The component is `src/components/onboarding/FirstWin.tsx`, started from `OnboardingWizard.tsx`.

**Ghost runs.**
On a coding challenge's practice screen (`CodeChallenge.tsx`), `CodeGhost.tsx` shows the learner's best earlier sitting as marks: how many tests it had passed and at what time.
A sitting is one learner opening one challenge in one browser tab (`src/lib/grader/sitting.ts`, kept in session storage, restarted after 6 hours).
`POST /api/grade` accepts an optional `elapsedMs` (0 to 6 hours), stored on the `CodeSubmission` row.
`GET /api/grade/history` returns it with the server's `now`, so the browser places its own sitting on the server clock.
`ghostOf` (`src/lib/grader/ghost.ts`) groups rows into sittings by their derived start time (starts up to 2 minutes apart are one sitting) and picks the sitting that passed the most tests, then the one that reached that count soonest.
Nothing shows until a ghost exists.
It is private, never ranked, and never feeds XP, a score or a rank.

**Routes and endpoints.**

| Route | Purpose |
|---|---|
| `/spark/stack`, `/spark/arcade`, `/spark/daily` | The three screens (`src/app/(platform)/(zones)/spark/`). |
| `GET /api/play/today` | The play home: day, calm mode, practice XP, Stack progress, echoes due, One-Shot state. Never deals. |
| `POST /api/play/stack` | Today's Stack, dealt on the first call. No body. |
| `POST /api/play/prompts` | One free-play card: `kind`, optional `skill`, `retryOf` (Parsons only) or `firstWin` (Swipe sort only). Limited to 30 per 10 minutes per learner. |
| `POST /api/play/prompts/[id]` | `{ action: "open" }` starts the clock, `{ action: "answer", response }` grades. |
| `GET`, `POST /api/play/oneshot` | Today's puzzle, and one guess. Guesses are limited to 20 per 10 minutes per learner. |

Each handler uses `route()` and `requireUser()`, and a card is looked up by id and learner together, so another learner's id is a 404.
The shapes shared with the screens are in `src/lib/play/types.ts`, which has no Prisma import.

**Tables.**
Migration `20261209000000_play_layer`, additive and idempotent, with row level security on the five new tables:

- `PlayPrompt`: one card shown to one learner, with the client-visible `payload`, the server-only `answer`, the window, the calm flag, the response, `correct`, `late` and `xpAwarded`.
- `StackDeal`: one per learner and play day.
- `DailyPuzzle` (unique per kind and day) and `DailyPuzzleAttempt` (unique per puzzle and learner, with the guesses).
- `NodeMemory`: the echo schedule.
- Columns: `UserProfile.calmMode`, `Question.practice` and `CodeSubmission.elapsedMs`.

**Code and tests.**

- Server: `src/lib/play/` (`rules.ts` the pure maths, `cards.ts` and the card files, `service.ts`, `oneshot.ts`, `xp.ts`, `authored.ts`, and the authored items in `items/`), `src/app/api/play/`.
- Screens: `src/components/play/` (players, hooks and `cards/`), `src/components/nest/dash/TodayPanel.tsx`, `src/components/settings/CalmModePanel.tsx`, `src/components/onboarding/FirstWin.tsx`, `src/components/prove/CodeGhost.tsx`, and the spark entries in `src/constants/zones.ts`.
- Unit tests: `src/lib/play/rules.test.ts`, `cards-authored.test.ts`, `items/items.test.ts` (the items parse and name real skills), `src/lib/grader/ghost.test.ts` and `sitting.test.ts`.
- Runner tests: `src/lib/play/items/items.runner.test.ts` runs every authored snippet on a real Piston, so no stored output was written from memory.
- Database tests: `src/app/api/play/play.db.test.ts` (routes, the Stack, a prompt, the cap, the mix, echoes, and that the practice pool stays out of tests) and `authored.db.test.ts` (the authored kinds, the first win, the One-Shot).
- Browser tests: `e2e/play-stack.spec.ts`, `e2e/play-arcade.spec.ts` and `e2e/play-daily.spec.ts`.

**How to add a card kind.**

1. Add the value to `enum PlayKind` in `prisma/schema.prisma` with a migration (additive), and to `PLAY_KINDS` and the payload, response and reveal types in `src/lib/play/types.ts`.
2. Write a `CardDef` (`src/lib/play/cards.ts`): `xp`, a Zod `response` schema, `candidates(learner)`, `build(items)` returning `payload`, `answer` and `windowMs` (null for untimed), and `grade`.
   Keep anything that gives the answer away out of `payload`.
   Put it in a `cards-*.ts` file and add one line to `CARDS`.
   The Stack, the arcade routes, the pay-once rule, the cap and the late rule then apply to it with no other change.
3. For an authored kind, add the items to `src/lib/play/items/` (export from `index.ts`) with a `skill` that is a node slug, and use `openCandidates` and `finder` from `src/lib/play/authored.ts`.
   The tests in `items/items.test.ts` and `items.runner.test.ts` must cover it, and its output must be run, not written from memory.
4. Build the client component (`CardProps`, in `src/components/play/cards/types.ts`) and add it to `CARDS` in `src/components/play/cards/index.ts`.
   A kind with no component shows "This card is not available yet."
5. To list it in the arcade, add it to `ARCADE_KINDS` in `src/components/play/ArcadeList.tsx`.
6. Add database tests next to `authored.db.test.ts` and a keyboard path in a browser test.

**Seeding.**
The practice pool and the authored items need nothing special in development beyond `npm run db:seed`.
In production the practice questions exist only after `npm run db:seed` has run there (with `ALLOW_SEED=true`, see Seeding in section 4).
Without them a learner who has passed nothing gets no `QUIZ` card.

**Known limits.**

- Authored items exist for one skill only: all of them, and the Swipe sort pool, belong to `js-modern`, so a learner who has not opened that node gets no authored cards.
  The practice pool covers all 25 skills.
- The day streak counted UTC days until Section 7, while play days, the cap and the One-Shot counted IST days.
  Since Section 7 the streak counts the IST day too (see chapter 21).
- The grade history keeps 30 rows per learner and challenge (`HISTORY_LIMIT`), so the ghost is chosen from at most the last 30 submissions and cannot reach further back.
- The ghost's times are measured in the browser and sent as `elapsedMs`, and are not verified.
  They are only used for the learner's own replay.
- `GET /api/play/today` writes: it creates recall rows for every passed node that lacks one, counts overdue lapses, and creates today's `DailyPuzzle` row if it is not there yet.
- The server keeps the first-win round from the moment it is issued: asking again returns the same unanswered round, and a played round is refused; a skipped round is remembered only in the browser, so a learner who skips and changes device is offered it again.
- The One-Shot rotation depends on the sorted pool of `oneShot` Predict items.
  Adding or removing one changes which item the days not yet created get, and the item for a given number can differ from what the earlier order would have given.
  Days already created keep their stored item.
- A day's Stack is dealt once and never refreshed, so a node passed later the same day brings no new cards until tomorrow.
- A practice question is not tied to a node being open: a learner can meet one for a skill they have not reached.
- The Parsons retry is the only retry.
- Not built: team or hub mechanics (challenges, shared streak rules and rewards for a hub), the wave 2 kinds, authored items in languages other than JavaScript, and any ranking or board of play results.


---

## 20. Section 6: Nor upgrades (2026-12-04)

Nor now remembers the conversation, knows whether a test is open, reads the page and the code the learner is on, and answers in Markdown.
"Say it straight" is marked by the AI.
One migration, `20261211000600_nor_upgrades`, carries the schema.

**What a learner sees.**
Opening the dock shows the stored conversation, with a line saying it is kept until cleared.
A trash button asks "Delete this conversation?" before it deletes.
Replies render as Markdown (lists, links, code blocks) and a wide code block scrolls inside its bubble, not the page.
On a coding challenge with an editor, an "Include my code" switch is on by default and can be turned off.
While a skill test is open the header shows "Test open: hints only".
Every fault has its own sentence (offline, signed out, rate limited, too long, network, history or clear failed), in `src/components/nor/norFaults.ts`.

**History.**
`NorMessage` rows (user, role `USER` or `ASSISTANT`, content, mode, time) are the only copy.
`GET /api/ai/chat` returns the mode and the latest 100 messages, oldest first, and `DELETE` clears them.
After each reply older rows beyond 100 are deleted (`KEEP_MESSAGES`).
The model sees up to 20 turns (`MODEL_TURNS`) that fit a 24,000 character budget.
A question whose provider call fails is dropped again, so no unanswered turn is stored.
A reply that breaks off is stored as far as it got.
Code: `src/lib/ai/nor-history.ts`.

**Modes.**
The server decides the mode from the database, never from the browser: `ASSESSMENT` while the learner has an `IN_PROGRESS` skill test attempt younger than the resume window, else `ASSIST` (`src/lib/ai/nor-mode.ts`).
In `ASSESSMENT` the prompt asks for hints only, the reply is buffered, and any fenced code block longer than 3 lines is replaced by a placeholder before it is sent or stored (`cutLongCode`).
The stream starts with a `{ mode }` frame, which sets the chip.

**Context.**
The browser sends one message plus `context: { path, code? }`.
The path is only a hint: `parseNorPath` (`src/lib/ai/nor-page.ts`) recognises skill, lesson and challenge pages and looks them up for that learner.
It reads published rows only, and never model answers, answer keys or hidden tests.
An unknown path is echoed only if it is made of safe characters.
Code is capped at 8,000 characters (413 above) and, like every learner-supplied text, goes into the prompt inside a random per-request fence, as data.
The prompt also carries the skill tree and catalog (`src/lib/ai/nor-context.ts`).
The editor publishes its code to `src/store/editorCodeStore.ts` from `src/components/shared/CodeEditor.tsx`.
The provider call is bound to 90 seconds.

**One chat component.**
`src/components/nor/NorChat.tsx` (with `NorBubble`, `NorComposer`, `NorCodeSwitch`, `NorPanelHeader`) renders the dock panel and the onboarding Nor step (`NorStep.tsx`, plus its parts `NorIntro`, `NorChips`, `NorEnter`, `NorSkip`).
The dock uses `useNorChat` and the `nor-assistant` prompt; onboarding keeps its own prompt and does not store history.

**AI marking of Say it straight.**
On the first submission of a lesson's sentence, with no self-check yet, `markFirstSentence` (`src/lib/lessons/practice.ts`) scores it against the lesson's rubric with `scoreReasoning`.
A rubric is up to 4 short points per lesson (`LearningContent.explainRubric`, seeded in `prisma/seeds/data/lesson-extras.ts`, editable in the admin lesson form); a lesson without one is marked against its model answer.
A pass is a score of 70 or more with confidence 0.7 or more.
The mark, feedback and pass are stored once on `LessonExplanation` (`aiScore`, `aiFeedback`, `aiPassed`, `aiMarkedAt`); only the first sentence is ever marked.
A pass pays 5 XP (`EXPLAIN_AI_XP`), once, in place of the 2 XP self-check, and hides the self-check buttons.
A fail shows the mark, the feedback and the model answer, then the self-check as before.
With no AI connected, or when the call fails, the response has no `ai` and the flow is the old one.
The model call runs outside the database transaction; the XP claim inside it uses `xpAwarded` so the AI and the self-check can never both pay.
UI: `LessonExplain.tsx` and `LessonExplainResult.tsx`.

**Migration.**
`20261211000600_nor_upgrades` is additive and guarded: enums `NorRole` and `NorMode`, table `NorMessage` (row level security on), and the four `LessonExplanation` columns and `LearningContent.explainRubric`.

**Tests.**
Unit tests: `src/lib/ai/nor-mode.test.ts`, `nor-page.test.ts`, `nor-context.test.ts`.
Database test: `src/app/api/ai/chat/route.db.test.ts`.
Browser tests: `e2e/nor.spec.ts`, which fakes `/api/ai/chat` and `/api/lessons/*/explain` at the network edge because CI has no AI provider.
The server rules (history and its cap, modes, the marking and its XP) are covered by the database tests `src/app/api/ai/chat/route.db.test.ts` and `src/app/api/lessons/practice.db.test.ts`, not by the browser tests.

**Decisions.**
- The server owns history, mode and facts, so the browser cannot raise its own privileges or invent context.
- Test mode cuts code in the reply by code, not only by prompt, because a prompt is a request and the cut is a guarantee.
- A pass replaces the 2 XP self-check rather than adding to it, so the mark cannot be farmed.

**Known gaps.**
Mode is read once per message, so a test started mid-conversation applies from the next message.
Only the first sentence of an explanation is marked.
Long code is cut by line count, not by meaning; indented code and inline code are left alone.
The Markdown reply is trusted for formatting only; it never runs HTML.

---

## 21. Section 7: streaks, friends, boards and play wave 2 (2026-12-04)

This section adds the streak freeze, friends, duo streaks, dim nodes with Aura, profile attributes, boards, and the wave 2 server side of the play layer: Ranked Sets, the daily bug, the friend speed board and the run.
It was built in layers.
Layer 1 (the engine) and layer 2 (play wave 2, server side) are described here.
The screens are layer 3 and are described under Screens at the end.
Two migrations carry the schema: `20261212000000_streaks_friends` and `20261212000100_ranked_sets`.
Every route uses `route()` and `requireUser()`, so an error body is `{ ok: false, error }` with a status: 400 for bad input, 403, 404, 409 for a refused state, and 429 when a rate limit is hit.

### The one day rule

Every "day" in North is an IST calendar day (UTC+5:30, no daylight saving), taken from the server clock.
Three helpers in `src/lib/play/rules.ts` hold the rule:

- `playDay(now)` gives the date a `@db.Date` column stores.
- `playDayStart(now)` gives the instant that day began (IST midnight).
- `dayKey(day)` gives `YYYY-MM-DD`.

`periodBounds(period, now)` in `src/lib/quests/rules.ts` gives the start and end of a daily or weekly period as real instants.
A week starts on Monday, IST.
`dayIndex` in `src/lib/progress/shared.ts` counts IST days from the epoch and is built on `playDay`.

These places use the rule, so they cannot disagree about when a day ends:

- the streak (`advanceStreak` and `displayStreak` in `src/lib/progress/shared.ts`);
- quests (`src/lib/quests/rules.ts` and `service.ts`);
- the hub board week (`src/lib/huddle/hubs.ts`) and the award daily limit (`src/lib/huddle/awards.ts`);
- the activity calendar (`src/app/api/activity/route.ts`, `src/lib/platform/activity.ts` and the metrics in `src/lib/dashboard/metrics.ts`);
- the play layer, duo streaks, boards and the profile attributes.

**The dated grace.**
Streaks earned on UTC days would have broken at the switch.
`IST_SWITCH_GRACE_UNTIL` (2026-12-15T00:00:00Z, in `src/lib/progress/shared.ts`) makes `streakGap` count two IST days as one when the last activity was before that instant and the two days are consecutive UTC days.
After that date, delete the constant, the branch in `streakGap`, and the two grace tests in `src/lib/progress/shared.test.ts` ("keeps a streak earned on consecutive UTC days across the switch" and "resets for the same gap once the grace has ended").

### Streak and streak freeze

`advanceStreak` (`src/lib/progress/shared.ts`) is the one rule for moving the streak, and `applyActivity` (`src/lib/progress/service.ts`) calls it under the learner lock.

- Same IST day as the last activity: the streak is unchanged.
- The next day: the streak goes up by 1.
- A longer gap: each missed day spends one freeze, if the learner holds enough of them.
  The streak continues and the frozen days add nothing.
  With too few freezes the streak goes back to 1 and no freeze is spent.
- Reaching a multiple of 7 (`FREEZE_EVERY`) earns one freeze, while fewer than 2 are held (`MAX_FREEZES`).
  The column `UserProfile.streakFreezes` has a CHECK for 0 to 2.
- Taking XP back (a negative delta) is not activity and leaves the streak alone.

Each frozen day writes an `ActivityLog` row with action `streak.freeze`, no XP and `details: { day }`.
These rows mark a day a freeze covered and are never activity: `/api/activity` and `/api/admin/stats` leave them out of every count.
`UserProfile.longestStreak` keeps the best streak (the migration starts it from the current streak).
`GET /api/activity` returns `frozen`, the IST day keys inside the calendar window that a freeze covered.

**Every reader shows `displayStreak`.**
The stored `dayStreak` goes stale when the learner stops.
`displayStreak` returns the stored value while the learner was active today or yesterday, or while the held freezes still cover every missed day; otherwise 0.
`readProgress`, the hub board (`src/lib/huddle/hubs.ts`), the boards, the admin users list and the profile attributes all use it, and `advanceStreak` continues exactly the streaks it shows.
The progress snapshot has `streakDays` (the shown value), `longestStreak` and `streakFreezes`.

### Friends

Code: `src/lib/friends/service.ts`, `src/lib/friends/schemas.ts`, `src/app/api/friends/`.
A friendship is one `Friendship` row per pair, stored in id order (`lowId` below `highId`, enforced by a CHECK) with a `requesterId` and a status `PENDING` or `ACCEPTED`.
Only active people count: a row whose other side is not `ACTIVE` is hidden and cannot be accepted.

Limits (`service.ts`): 200 friends (`MAX_FRIENDS`), 30 pending outgoing requests (`MAX_PENDING_OUT`), and the newest 100 incoming requests are shown.

**The pair lock.**
`lockPair` takes one advisory lock per pair.
A request, an accept, a removal and a block of the same two people therefore run one after the other.
The block handler (`POST` in `src/app/api/huddle/blocks/route.ts`) takes the same lock, writes the block and deletes the friendship in one transaction, so a request cannot slip in beside a block.
A block ends the friendship and any duo on it, and unblocking restores nothing.

**What a blocker looks like.**
If a person blocked you, asking them to be a friend returns 404 "Person not found", the same as for someone who does not exist.
If you blocked them, you get 403 "Unblock this person first".

| Route | Purpose |
|---|---|
| `GET /api/friends` | `{ friends, incoming, outgoing }`, each a list of `{ id, name, avatar }`. |
| `POST /api/friends` | Body `{ userId }`, returns `{ state: "friends" \| "outgoing" }`, limited to 30 per day per learner. |
| `PATCH /api/friends/[userId]` | Body `{ action: "accept" }`, returns `{ ok: true }`, and only the person who was asked can accept. |
| `DELETE /api/friends/[userId]` | Decline, cancel or unfriend by deleting the row (which also ends a duo), returns `{ ok: true }`. |

Asking twice is not an error.
If the other person asked first, asking back accepts, and the state is `friends`.
Status codes: 400 for asking yourself, 403 when you blocked them, 404 for a person who is missing, inactive or blocked you, and for an accept with no request to accept, 409 for too many pending requests and for a full friend list.
The full-list message is the same for either side ("This request cannot be accepted right now"), so it never says whose list is full.
The `PATCH` and `DELETE` routes are limited to 60 per minute.

### Duo streaks

Code: `src/lib/friends/duo.ts`, `src/app/api/friends/duos/route.ts` and `src/app/api/friends/[userId]/duo/route.ts`.
A duo is two accepted friends who both play on the same IST day.
It is stored on the friendship row (`duoInvitedBy`, `duoSince`) and the streak itself is never stored.

**How the streak is computed.**
`listDuos` reads the days each person "played" and `duoState` counts back from today.
A person played on a day if they answered a play prompt, or guessed the Daily One-Shot, on that IST day (`playedDays`).
Only days from `duoSince` count.
Today is still open until both have played: it neither adds to the streak nor breaks it.
The look-back is 366 days (`LOOKBACK_DAYS`).

**The repair rule.**
`duoState` counts back from the newest day.
A day on which both did not play counts as repaired only when all of these hold:

- both friends played together on at least 5 of the 7 days before it (days before `duoSince` do not count);
- no repair was used yet in the same IST week (Monday to Sunday);
- it is after `duoSince`, and the day before it counted;
- the day after it counted, or the day after it is today (today is accepted even while it is still open).

A repaired day adds nothing to the streak and never covers two days in a row.
The view returns `repairedDay` (the most recent repaired day, or null; null when the streak is 0) and `repairAvailable` (this week's repair is unused and the 7 days before today qualify).

**The cap.**
Each person can have 3 active duos (`MAX_DUOS`).
`listDuos` reads at most `MAX_DUOS + MAX_DUO_INVITES` rows in total (33), active duos first.

| Route | Purpose |
|---|---|
| `GET /api/friends/duos` | Returns `{ duos }`, each with `friend`, `state` (`invited`, `incoming` or `active`), `since`, `streak`, `bothToday`, `meToday`, `friendToday`, `repairedDay` and `repairAvailable`. |
| `POST /api/friends/[userId]/duo` | Invite a friend, or accept their invite, and return `{ state: "invited" \| "active" }`. |
| `DELETE /api/friends/[userId]/duo` | Decline an invite, cancel mine, or end an active duo, and return `{ ok: true }` (the friendship stays). |

Errors: `POST` returns 404 when the friendship row is missing, is not accepted, or either person is not active, and `DELETE` returns 404 when there is no duo or invite to end.
A `POST` that would start a duo returns 409 "This streak cannot start right now" when either side already has 3 duos.
Both routes are limited to 60 per minute.
Starting a duo needs two locks, the pair lock and one per person (`lockPeople`), so two accepts for different friends cannot both pass the cap.

### Dimming, relight, Aura and titles

**Dim rule.**
A passed node goes dim after two lapses in a row with no right answer between them (`dimAfter` in `src/lib/play/rules.ts`).
Dimming never touches the node's status, XP or prerequisites: a dim node is still done and still clears what depends on it.
It is stored on `NodeMemory.dimmedAt`, with `rightInARow`.

**Relight.**
A dim node is lit again by 3 right answers in a row (`RELIGHT_RUN`).
Relight rounds are open on Sundays, IST (`isRelightDay`).
The learner asks with `POST /api/play/prompts` and `{ kind: "ECHO", skill, relight: true }` (the schema refuses `relight` for any other kind or without a skill).
`issueRelight` (`src/lib/play/service.ts`) then:

- refuses with 409 on a day that is not Sunday, or for a node that is not dim;
- hands back the normal scheduled echo when the node is due, so a relight can never skip a due echo;
- hands back the same card while one is unanswered, and allows 6 cards per node per play day (`RELIGHT_CARDS_PER_DAY`);
- stores a `relight` marker in the card's `answer`.

A relight answer pays no XP and counts no lapse: `recordEcho` (`src/lib/play/choice.ts`) moves only the run and the dim mark.
A wrong relight answer resets the run to 0.
Relight cards do not count for the echo quest, the run or the weekly mastery board.

**Aura.**
`auraOf` gives each passed node `round(best score / 10) + 2 * box`, halved (rounded down) while the node is dim, and sums them.
Only passed nodes count, and a passed node with no stored best score counts 0 for the score part.
`readDimAndAura` (`src/lib/play/state.ts`) reads dim nodes, Aura and titles in four queries.

**Titles.**
Titles are derived, never stored (`titlesOf`): "First proof" (one node passed), "<Branch> complete" for each branch whose nodes are all passed, and "Sharp memory" (at least 5 passed nodes, none dim, all in box 2 or higher).

**Where it shows up.**
`GET /api/play/today` now also returns `dim` (each `{ skillId, slug, name, dimmedAt, rightInARow }`), `relightOpen`, `aura` and `titles` (each `{ id, name, earned }`).
Each skill tree node (`src/lib/skills/types.ts`) has `dimmed` and `lastRecalledAt`.

### Profile attributes

Code: `src/lib/progress/attributes.ts`.
The five attributes (depth, execution, consistency, collaboration, clarity) move from a base towards a signal score as evidence grows.

- The base is recomputed from the onboarding answers kept on the profile, never read back from the attribute columns, so refreshing cannot drift.
- Each axis has a signal score from 0 to 100 and an amount of evidence.
  `blendAttributes` weights the signal by `min(1, evidence / FULL[axis])`, so an axis is fully on its signal after `FULL` pieces of evidence (depth 10, execution 8, consistency 28, collaboration 10, clarity 6).
- Signals: depth from passed skill tests and the last 30 echo answers; execution from graded coding sections and passed challenges; consistency from active IST days in the last 28, plus up to 10 points for the shown streak; collaboration from social points, awards received and hubs joined; clarity from reasoning sections, Say it straight "got it" marks and CLEAR awards.
- All numbers are in one block at the top of the file so they are easy to retune.

**When it refreshes.**
`refreshAttributes` runs at most once per IST play day, from `readProgress` and the profile read, and always (`force`) after a skill test is graded.
It reads `attributesAt`, and one conditional update decides the winner of two simultaneous calls.
It takes no learner lock, skips a learner who has not finished onboarding, and never throws: a failure is logged by name and message only.

### Boards

Code: `src/lib/progress/boards.ts` and `src/app/api/leaderboard/route.ts`.
`GET /api/leaderboard?scope=&metric=&range=` returns `{ scope, metric, range, rows, me, optedIn, college, verified: false }`.
Defaults are `friends`, `mastery` and `week`.
A repeated parameter is a 400, an unknown value is a 400, and the route is limited to 60 per minute.
Each row is `{ id, name, avatar, value, rank, you, streak }`, where `streak` is the shown streak.
Ties share a rank.

**Scopes.**

- `friends`: the viewer plus accepted, active friends.
  Everyone is listed, even with a value of 0.
- `college`: opted-in people whose college text matches the viewer's, compared trimmed and in lower case.
  A viewer with no college gets no rows.
  The college is free text, so `verified` is always false until a later section verifies it.
- `all`: every opted-in person.

On `college` and `all`, only the top 25 (`BOARD_TOP`) with a value above 0 are listed.
`me` holds the viewer's own row when they are in the pool but outside the list (and above 0 on a shared board).
Both pools hold active people only, and a block in either direction hides the pair.

**Consent.**
Friendship is the consent for the friends board: no switch is needed.
College and all need the opt-in switch, `UserProfile.leaderboardOptIn`, set with `PATCH /api/profile` and `{ leaderboardOptIn: true }`.
Someone who has not opted in is not in the pool of those two boards, and `optedIn: false` lets a screen offer the switch.

**Metrics and ranges.**

| Metric | Week (Monday to Sunday, IST) | All time |
|---|---|---|
| `mastery` | Proof XP from `assessment.passed` this week, plus 10 for each right scheduled echo answer and minus 10 for each wrong one, never below 0. | Aura, summed in SQL by the same rule as `auraOf`. |
| `consistency` | Count of distinct IST days with XP above 0 this week (0 to 7). | `UserProfile.longestStreak`. |
| `contribution` | 5 points (`AWARD_POINTS`) per award received this week, plus net votes from others on the person's own live posts and comments, never below 0. | `User.socialPoints`, never below 0. |

**Known limit.**
`college` and `all` rank the whole opted-in pool on each request (a `// shortcut:` in `boards.ts`).
That is fine into the low thousands of learners.
Beyond that, move to a cached weekly table or a materialized view.

### Ranked Sets and Call your shot

Code: `src/lib/play/ranked-rules.ts` (pure maths), `src/lib/play/ranked.ts` and `src/app/api/play/ranked/route.ts`.
A Ranked Set is per learner: 10 practice questions a week, with a rating that carries over.
Before it starts, the learner calls their shot: the score they expect, 0 to 100.

- **One per IST week.**
  `RankedEntry` is unique per learner and week.
  The 10 questions are practice questions (`Question.practice`) from skills the learner has started or passed, drawn with a seed from the week and the learner.
  Fewer than 10 eligible questions is a 409 "Ranked sets need ten practice questions. Start a few more skills first."
  Asking again returns the same set and ignores the new prediction.
- **Answering.**
  The 10 cards are normal `QUIZ` prompts, issued up front with no time window, so speed never changes a score.
  They are answered through `POST /api/play/prompts/[id]` like any card.
  The marker `ranked: <entry id>` and the question's difficulty rating (`level`) are stored in the prompt's `answer` (`rankedOf`, `levelOf`).
- **Score.**
  10 points per right answer (`scoreOf`), so 0 to 100.
  A question left unanswered counts wrong.
  The set closes when the tenth is answered (`afterRankedAnswer`), or when the next set is read after the week has passed (`finaliseStale`).
  A set that is finished, or from an earlier week, takes no more answers: 409 "This set is over.", which rolls the answer back.
- **Rating and tier.**
  An Elo rating starting at 1000 (`RANKED.startRating`), moved by `ratingAfter` with a K factor of 16.
  Difficulty comes from the skill node: 900, 1100 or 1300.
  Tiers (`TIERS`): Bronze below 1000, Silver from 1000, Gold from 1150, Platinum from 1300, Diamond from 1450.
  The names are placeholders.
  The rating resets halfway to 1000 at a new IST month (`openingRating`, `seasonOf`).
- **Called it.**
  A score within 5 points of the prediction (`calledWithin`) is "Called it".
  The title is held when the newest set that was called comes before any over-prediction; an under-prediction neither earns nor loses it.
- **No XP.**
  A ranked answer is rank, not XP.
  In `answerPrompt` (`src/lib/play/service.ts`) a prompt with the ranked marker gets `xp = 0`, skips `awardPractice` (so it writes no activity row, uses no cap and does not touch the streak), and is left out of the combo and the pay-once check (`notRanked`).

| Route | Purpose |
|---|---|
| `GET /api/play/ranked` | Returns `{ week, state ("open", "in_progress" or "done"), predicted, answered, promptIds, score, calledIt, tier, rating, ratingChange, title, canStart, friends }`, where `promptIds` is filled only while in progress, `canStart` is true once ten eligible practice questions exist (and always once a set has started), and `friends` lists the tier, not the rating, of friends who finished a set this season. |
| `POST /api/play/ranked` | Body `{ predicted }` (a whole number from 0 to 100, no other field) starts the set and returns the same shape, limited to 20 per 10 minutes. |

### The daily bug

Code: `src/lib/play/dailybug.ts`, `src/lib/play/bugday.ts` and `src/app/api/play/dailybug/route.ts`.
One bug hunt card a day, the same for everyone, one try, a line pick only.

- `GET /api/play/dailybug` (limited to 60 per 10 minutes) returns `{ number, state ("open" or "done"), promptId, solved, xp, share, discussion }`.
  The first read of the day creates the day's `DailyPuzzle` (kind `BUG_HUNT`), the learner's one `PlayPrompt` and an attempt row.
  The card is then opened and answered through the normal prompt routes.
- `bugRefFor(number)` picks the bug: every bug once, in a new seeded order each round, then again.
  Puzzle numbers use `puzzleNumber`, the same as the One-Shot.
- The first correct answer of the day pays 5 XP (`DAILY_BUG_XP`) under the action `play.dailybug`, so it counts toward the daily cap.
  A wrong pick ends the try and pays nothing.
  `finishDailyBug` runs in the answer's own transaction.
  A card whose day has passed is refused with 409 "A new bug has started." (`dailyBugPuzzle`).
- `share` and `discussion` appear only once done.
  The share text is `North bug #<number>: found it` or `missed it`, then the site URL, and it never contains the line or the code.
- **Kept out of the arcade and the Stack.**
  The answer of the day's bug is shown when the learner answers it, so the same item must not be dealt as a normal card that day.
  `bugHuntCard.candidates` in `src/lib/play/cards-code.ts` leaves out `todaysBugRef(now)`.
  A normal card issued on an earlier day and answered today is still accepted.
- **Discussion thread.**
  Once a learner has finished, the server writes one post per puzzle (id `daily-bug-<puzzle id>`, `DAILY_BUG_POST_PREFIX`) in the `daily-bug` community, authored by the oldest active admin.
  `ensurePost` skips membership and AI moderation, because they are for learners' text.
  `GET /api/huddle/posts/[id]` keeps that thread shut until the learner has a finished attempt for that puzzle: 403 "Try today's bug first".
  Admins always read it.
- Without the `daily-bug` community or an admin, `ensurePost` returns null and `discussion` is null; the bug itself still works.

### The friend speed board

Code: `src/lib/play/speedboard.ts` and `src/app/api/play/speedboard/route.ts`.
`GET /api/play/speedboard` (60 per 10 minutes) returns `{ rows }` for the viewer and their accepted friends (at most 201 people).
Each row is `{ id, name, avatar, solved, tries, seconds, calm, rank, you }` for the week's Daily One-Shot (Monday to Sunday, IST).

- A row is ranked by puzzles solved (more is better), then total tries (fewer is better), then total time (less is better).
  Ties share a rank.
- **The calm rule.**
  A learner in calm mode has `seconds: null`, and time is never compared when either person is calm, so calm mode cannot cost a rank.
  A person with nothing solved also has `seconds: null`.
- It is a board among friends only and is not part of any profile.

### The run and the weekly quests

Code: `src/lib/play/run.ts`, `src/app/api/play/run/route.ts`, `src/lib/quests/rules.ts`, `src/lib/quests/service.ts` and `prisma/seeds/data/quests.ts`.
The run is a long daily session of four steps, ticked from rows that already exist.
Reading it never writes.
`GET /api/play/run` (60 per minute) returns `{ day, steps, done, next, runsThisWeek }`.
Each step is `{ id, state ("todo", "done" or "skipped"), href }`.

| Step | Done when (that IST day) | Skipped when |
|---|---|---|
| `echoes` | An echo was answered (not a Sunday relight card). | Nothing is due. |
| `lesson` | A material was completed and a checkpoint answered. | There is no lesson to recommend. |
| `code` | A coding challenge was passed. | Never. |
| `explain` | Say it straight was submitted (`lesson.explain` or `lesson.explain.ai`). | Never. |

A run is done at 3 of the 4 steps (`RUN_STEPS_NEEDED`).
`skipped` is only a display state for today and never counts.
The run pays no XP of its own, because each step already pays through its own feature.
`runsThisWeek` counts the days of this IST week, up to today, that reached 3 steps, by one rule for every day (`daysDone`).

**Weekly quests.**
`QUEST_RULES` has three new weekly quests, with new metrics `runs`, `echoesRight` and `oneShotsSolved`:

| Key | Target | Reward (seed) | Counts |
|---|---|---|---|
| `weekly-runs` | 3 | 200 | Days with a finished run (`runDays`). |
| `weekly-echoes` | 10 | 150 | Right echo answers this week, not relight cards. |
| `weekly-one-shots` | 3 | 150 | Daily One-Shots solved this week. |

The server recomputes the number at claim time, a claim pays once per period, and a client never sends an amount.
The titles, descriptions and rewards live in `prisma/seeds/data/quests.ts`.

### Bug hunt pool

`src/lib/play/items/bughunt.ts` now has 36 items, all for the skill `js-modern`.
`src/lib/play/items/items.runner.test.ts` runs every bug hunt function on a real Piston with the bug and with the fix, so no stored output was written from memory.
The rotation of the daily bug depends on this pool (see Known limits).

### Migrations and what production needs after a deploy

Both migrations are additive and idempotent, and every new table has row level security on.

- `20261212000000_streaks_friends`: `UserProfile.longestStreak` (starts from the current streak), `streakFreezes` (CHECK 0 to 2) and `attributesAt`; `NodeMemory.dimmedAt` and `rightInARow`; the `FriendStatus` enum and the `Friendship` table (unique pair, a CHECK on id order, requester and duo inviter).
- `20261212000100_ranked_sets`: `RankedEntry` (unique per learner and week, CHECKs for the predicted and final score) and two indexes for reads of one learner's play history by time: `DailyPuzzleAttempt (userId, createdAt)` and `PlayPrompt (userId, answeredAt)`.

After a deploy, production needs `npm run db:seed` once (with `ALLOW_SEED=true`, see Seeding in section 4) for two things:

- the `daily-bug` community (`prisma/seeds/community.ts`);
- the quest rows for `weekly-runs`, `weekly-echoes` and `weekly-one-shots`.

What works without it:

- The daily bug works, but `discussion` stays null and the thread cannot be made.
- A quest rule with no `Quest` row is not listed and cannot be claimed (404 "Quest not found"), so the three weekly quests do not appear.
  The run, the speed board and the other routes do not depend on the seed.
- Everything else in this chapter needs no seed.

### Known limits

Every `// shortcut:` in the Section 7 files, in one line each:

- Friends: capped at 200; move to a paged list and a higher cap when someone nears it (`src/lib/friends/service.ts`).
- Pending outgoing requests: capped at 30; raise it when asking people stops being spam-prone.
- Incoming requests: only the newest 100 are shown; add paging when someone has more.
- Duos: 3 active duos each; raise it when people ask and the list query stays bounded (`src/lib/friends/duo.ts`).
- Duo invites: the list reads at most 33 rows in total, active duos first; add paging when someone has more.
- Duo streaks look back 366 days, and the played-days read starts at the oldest duo and is bounded by that look-back; store a running count when a streak can pass a year.
- Boards: `college` and `all` rank the whole opted-in pool on each request; use a cached table or materialized view beyond the low thousands (`src/lib/progress/boards.ts`).
- Ranked Set draw: loads every eligible question id; sample in SQL past thousands (`src/lib/play/ranked.ts`, and `choice.ts` for the same reason).
- "Called it" reads only the last 52 sets, so the title lapses after a year of only under-predictions (`src/lib/play/ranked.ts`).
- Daily bug rotation: it depends on the pool's size and key order, so adding or removing a bug reshuffles the days not yet played; played days keep their stored item (`src/lib/play/bugday.ts`).
- Run: a learner with no lessons left and nothing due cannot finish a run (`src/lib/play/run.ts`).
- Run: it does not sync echo rows, so a node passed but not yet seen by the play home is not counted as due there.
- Speed board: calm is the learner's mode now, not at each guess, because it is not stored per guess (`src/lib/play/speedboard.ts`).
- Also not built: share cards (they wait for the public profile of Section 12) and Wrapped (it waits for real data).

### How to add a board metric

1. Add the name to `METRICS` in `src/lib/progress/boards.ts`.
   The route reads the list from there, so the query check accepts it with no other change.
2. Add its two ranges to `aggregate(metric, range, now)`.
   Each branch is a SQL fragment that returns one row per learner with the columns `userId` and `value`, limited to `"userId" IN (SELECT id FROM pool)`.
   Use `periodBounds('weekly', now)` for the week, so the week is the IST week.
   Count days and times in IST (`interval '5 hours 30 minutes'`).
   A learner with no row gets 0, because the board joins with `COALESCE`.
3. Make sure the value is derived on the server from rows that a client cannot write freely.
   If it counts activity, use explicit action names and leave out `streak.freeze` and relight cards.
4. If the value must match a number shown elsewhere (as mastery all-time matches Aura), write the rule once in TypeScript and say in a comment that the SQL repeats it.
5. Add cases to `src/app/api/leaderboard/route.db.test.ts` for the new metric: a value, a tie, a zero, a blocked pair and a person who has not opted in.
6. Add the label and the unit to `BoardsPanel.tsx` in `src/components/perch/` (the `unit` function and the metric pills).

### Code and tests

- Server: `src/lib/friends/`, `src/lib/progress/` (`shared.ts`, `service.ts`, `attributes.ts`, `boards.ts`), `src/lib/play/` (`rules.ts`, `state.ts`, `ranked-rules.ts`, `ranked.ts`, `dailybug.ts`, `bugday.ts`, `speedboard.ts`, `run.ts`), `src/lib/quests/`, and the routes under `src/app/api/friends/`, `src/app/api/leaderboard/` and `src/app/api/play/`.
- Unit tests: `src/lib/progress/shared.test.ts`, `src/lib/progress/attributes.test.ts`, `src/lib/friends/duo.test.ts`, `src/lib/play/rules.test.ts`, `ranked-rules.test.ts`, `dailybug.test.ts`, `speedboard.test.ts`, `run.test.ts` and `src/lib/quests/rules.test.ts`.
- Database tests: `src/app/api/friends/route.db.test.ts` and `duo.db.test.ts`, `src/app/api/leaderboard/route.db.test.ts`, `src/app/api/activity/route.db.test.ts`, `src/app/api/play/dim.db.test.ts`, `ranked.db.test.ts`, `dailybug.db.test.ts` and `run.db.test.ts`, `src/app/api/quests/play-quests.db.test.ts`, and `src/lib/progress/attributes.db.test.ts`.

### Screens

Layer 3 added the screens, one zone page or panel for each feature above.
All of them read the server routes described in this chapter and decide no number themselves.
The app kit in `src/components/app/ui` is used throughout (`Page`, `PageHeader`, `Panel`, `Pills`, `Stat`, `Chip`).
The new routes are `SPARK_BUG: '/spark/bug'`, `SPARK_RELIGHT: '/spark/relight'` and `SPARK_RANKED: '/spark/ranked'` in `src/constants/index.ts`.
`src/constants/zones.ts` lists "Daily Bug" and "Relight" as spark sub-routes (Ranked Set is linked from `src/components/spark/SparkRail.tsx`).

**Perch (`/perch`, `src/components/perch/`).**
`PerchView.tsx` loads `GET /api/friends` and `GET /api/friends/duos`, and any friend or duo change reloads both lists and the board.

- `BoardsPanel.tsx`: three `Pills` groups choose the scope (Friends, College, Everyone), the metric (Mastery, Consistency, Contribution) and the range (This week, All time).
  The list shows rank, person, shown streak and value, with a line naming what the number counts, and a "Your place" row when the viewer is outside the list.
  A notice appears when a college board has no college on the profile, or when a shared board is opened without the opt-in.
  The opt-in switch is not in perch: it is "Show me on the leaderboard" in the Privacy panel of `src/components/settings/SettingsView.tsx`, and the notices link to settings.
- `FriendsPanel.tsx` and `AddFriend.tsx`: a name search (three letters or more, through `/api/huddle/users`) with an Add button, incoming requests with Accept and Decline, friends with "Duo streak" and Remove, and outgoing requests with Cancel.
- `DuosPanel.tsx`: active duos with the streak, today's state, a note when a repair was used or is available, and End duo; invites with Accept, Decline or Cancel.
- Remove and End duo ask first in `ConfirmDialog.tsx`, and a server refusal is shown as its message (`describe` in `api.ts`).

**Halo (`/halo`, `src/components/halo/`).**
`StreakPanel.tsx` shows the current streak, the longest streak, "Freezes held" as `n of 2`, a one-line note (for example when a freeze covered yesterday), and `StreakGrid.tsx`, the five-week calendar of real IST days with a snowflake on frozen days.
`AttributesPanel.tsx` shows the five attributes and what moves each one.
`AuraPanel.tsx` reads `GET /api/play/today` for Aura and titles, shows how to earn each title that is not earned, and a failed read there never touches the rest of halo.
Nothing shows a zero before its read has answered.
The streak pill in the top bar is `StreakPill` in `src/components/app/StatusPill.tsx`: it shows the shown streak, a dash while loading, and links to `/halo`.

**Dim nodes and relight.**
- Map node: `src/components/trace/SkillMapNode.tsx` draws a proven node with `dimmed` as a moon and a softer name, and labels it "proven, needs a recall" while it keeps its XP.
- Skill page: `DimNotice` (`src/components/skill-detail/DimNotice.tsx`) says the skill stays proven and counts half toward Aura, and shows a Relight link only when `relightOpen` is true.
- `/spark/relight`: `RelightPlayer.tsx` lists the dim nodes, read-only unless it is Sunday (IST), and `RelightRound.tsx` plays Echo cards with `relight: true` and shows the run as "n of 3 right in a row".
- Today panel: `DimLink` (`src/components/play/DimLink.tsx`, rendered by `src/components/nest/dash/TodayPanel.tsx`) links to `/spark/relight` when any proven skill is dim, and the panel also links to `/spark/bug`.

**The daily bug (`/spark/bug`).**
`BugPlayer.tsx` shows "Daily bug #n" with one card and its clock (no clock in calm mode), through `useDailyBug.ts` over `GET /api/play/dailybug`.
After the answer, `BugResult.tsx` shows the verdict, the XP paid, the share text and a "Talk about this bug" link when the thread exists.
After a 409 (the IST day changed) the page reads again and shows the new bug with a note.

**The speed board.**
`SpeedBoard.tsx` sits under the Daily One-Shot in `DailyPlayer.tsx` and reads `GET /api/play/speedboard` on its own, so a failure never touches the puzzle.
Each row shows solves, tries and time, or "Time hidden (calm mode)", and a board with only the viewer on it links to perch to find friends.

**Ranked Set (`/spark/ranked`, `src/components/play/ranked/`).**
`RankedPlayer.tsx` switches between `RankedOpen.tsx` (the "Call your shot" slider from 0 to 100 in steps of 10, then a confirm step), `RankedSet.tsx` (the ten stored prompts in order, untimed, resuming at the first unanswered one after a reload), and `RankedDone.tsx` (score, "Called it", rating change, the next Monday).
`RankedFriends.tsx` shows friends' tiers and nothing else.
`GET /api/play/ranked` also returns `canStart` (`src/lib/play/ranked.ts`): true once ten eligible practice questions exist, and always true once a set has started.
When it is false, or a start returns 409, the page shows the "Ranked sets need ten practice questions" empty state with a link to the skill map instead of the slider.

**The run.**
`src/components/nest/dash/RunPanel.tsx` is the "Today's run" panel in `NestDashboard.tsx`.
It reads `GET /api/play/run` on its own, lists the four steps as links with their state and a "Next" chip, shows "Runs this week", and a failed read leaves the rest of the dashboard working with a retry button.

**Browser tests.**
Each spec is listed with what its tests cover.

- `e2e/halo.spec.ts`: halo loads without errors and shows no zero streak before the data arrives, a frozen day and the longest streak, a new learner's first-day state, and Aura and a title after a proven skill.
- `e2e/perch.spec.ts`: the three boards and the pills, the alone and not-opted-in states, a friend request through accept, duo and remove, decline and cancel, and a college board with two opted-in learners.
- `e2e/dim-relight.spec.ts`: a dim node on the map and its page, the relight page read-only off Sunday, and a 409 shown as its message; Sunday is faked by editing the `GET /api/play/today` response.
- `e2e/play-dailybug.spec.ts`: one card with a clock, a right pick that pays and survives a reload, a wrong pick, calm mode, the midnight 409, and the speed board.
- `e2e/play-ranked.spec.ts`: call a shot, play ten questions, resume after a reload, too few questions, a set finished elsewhere, a friend's tier, and the run panel.

**Known screen limits.**
- People search results in perch show no avatar (the search route sends none).
- The kit's `Pills` are shorter than a 44 px touch target (`py-2` on 13 px text) and have no arrow-key handling.
- The browser spec makes the real relight call, but it gets a card only when run on a real Sunday; on other days it asserts the refusal, and the database tests (`src/app/api/play/dim.db.test.ts`) cover the Sunday flow.
- The Ranked confirm is an inline group (`role="group"`), not a dialog.
- Share cards, Wrapped and reminders are not built (reminders wait for Section 9's notification function).

## 22. Section 9: planner, reminders, newsletter (lane B, 2026-12-04)

Lane B builds Sections 9, 12 and 13 on the branch `feat/lane-b`.
This chapter grows with each layer.

### Inbox (layer a)

**Tables** (migration `20261214000000_notifications`).

- `Notification`: one message for one learner, with a `NotificationKind` (`SYSTEM`, `SOCIAL`, `STREAK`, `ACHIEVEMENT`, `EVENT`, `REMINDER`), title, body, an optional in-app `link`, an optional dedupe `key` and `readAt`.
  Unique on (`userId`, `key`), so a second message with the same key is a no-op; a null key never collides.
- `Announcement`: a message to every learner, stored once, with a `publishedAt` that may be in the future.
- `AnnouncementRead`: per-learner read state for announcements, created when a learner marks one read.

**The contract for other features.**
`notify(userId, { kind, title, body, link?, key? })` in `src/lib/notifications/service.ts` is the only way to put a message in an inbox.
It returns the new row, or null when the key was already used for that learner.
It refuses an empty title and any link that is not an in-app path (`isInternalLink` in `types.ts`: one leading slash, no scheme, no `//host`).
It never pays XP.
Each learner keeps at most 200 notifications; older ones are pruned now and then on write.

**Endpoints.**

| Route | Who | What |
|---|---|---|
| `GET /api/notifications` | learner | The newest 50 notifications and 50 published announcements, merged newest first, and the unread count across both. 120 a minute. |
| `POST /api/notifications/read` | learner | `{ ids: ["n:<id>" or "a:<id>"] }` (1 to 100) or `{ all: true }`; returns the new inbox. Only the caller's own rows change. 60 a minute. |
| `GET/POST /api/admin/announcements` | admin | List with read counts; publish (`kind`, `title`, `body`, `link`, optional `publishAt`). 20 posts a minute. |
| `DELETE /api/admin/announcements/[id]` | admin | Withdraw from every inbox. |

**Screens.**
`/ping` reads the server inbox through React Query (`src/lib/notifications/useInbox.ts`) and merges it with the activity log (`src/lib/platform/notifications.ts`).
Activity rows are tagged "you" and are always read; announcements are tagged "everyone".
Opening a stored message marks it read, and a message with a link goes there.
"Mark all read" marks every stored message read on the server.
The fixed list of broadcasts that used to live in `src/data/platform/ping.ts` is deleted.
Admins publish and withdraw announcements at `/admin/announcements`.

**Known limits.**

- Announcements go to every learner; there is no audience by college or role yet (Section 10's college broadcasts will call `notify()` per member instead).
- An unread dot in the sidebar is not built; the count shows on the ping page only.
- No email is sent for a notification yet (layer c).

### Timetable and life planner (layer b)

**Tables** (migration `20261214000100_study_planner`).

- `UserProfile.studyMinutes`: seven weekday budgets in minutes, Monday first, 0 to 600, or empty when not set.
  When empty the week is spread from `weeklyHours` (or the plan's default of 6 hours) by `spreadWeekly`, and the screen says so.
- `StudySession`: one block of study for one skill on one IST day (`playDay`), with a status of `PLANNED`, `DONE` or `MISSED`, a position in the day and a `lighter` flag.
  Unique on learner, day and skill.
- `LifeCheckpoint`: a checkpoint the learner wrote, with a horizon (`WEEK`, `MONTH`, `HALF_YEAR`, `YEAR`) and the first day of its period.

**The timetable rule** (`src/lib/planner/schedule.ts`, pure, and `timetable.ts`).

- The order comes from `loadPlan` (Section 4), so the timetable, the plan card and the next move card cannot disagree.
- Blocks are whole quarter hours, at most 90 minutes of one skill a day and at most three blocks a day; a skill appears once per day.
- Every read repairs first, under a per-learner advisory lock: `PLANNED` blocks before today become `MISSED`, then every `PLANNED` block from today on is deleted and the next 14 days are rebuilt.
  `DONE` and `MISSED` rows are history and are never rebuilt.
- The lighter day: when the last day before today that had blocks has a missed block and nothing done, today runs at 60 percent of its budget (`LIGHTER_SHARE`), its blocks are flagged, and the learner gets one `REMINDER` notification (key `planner:lighter:<day>`).
- Minutes already done today come out of today's budget, and a skill done today is not scheduled again today.
- Done minutes are taken off the skill's remaining hours (`shortcut:` comment: the plan's hours also shrink as lessons are ticked).
- Ticking a block pays nothing; skills still count only through lessons and tests.
  Today and the last six days can be ticked; the future cannot.

**The life planner** (`src/lib/planner/life.ts`, pure, and `lifeService.ts`).

- Periods: this week, this month, this half-year (January or July), then every academic year (July to June) from the current one to graduation.
- Graduation comes from `User.year` on a four-year degree; with no year set, year 1 is assumed and the screen says so.
- Checkpoints from the plan are computed on read and never stored: the week lists this week's timetable per skill (done when its minutes are done), the month lists the 1-month bucket, the half-year the 3 and 6 month buckets, and the year holding the plan's end says when the plan finishes.
- Each year carries two general suggestions for that year of study, labelled as suggestions.
- The learner's own checkpoints are stored and slotted into their period; at most 100 per learner.

**Endpoints.**

| Route | What |
|---|---|
| `GET /api/planner/timetable` | Repair, rebuild and return the last 7 days, today and 13 days ahead, with counts. 60 a minute. |
| `PUT /api/planner/timetable` | `{ minutes: [7 values, multiples of 15, 0 to 600] }`, or `[]` to go back to weekly hours. |
| `POST /api/planner/sessions` | `{ day, nodeId, done }`: tick or untick one block. 400 outside today and the last six days, 404 for a block that is not the caller's. |
| `GET /api/planner/life` | The life plan. |
| `POST /api/planner/checkpoints`, `PATCH`/`DELETE /api/planner/checkpoints/[id]` | The learner's own checkpoints; `day` is any day inside the period. Only the owner can change one. |

**Known limits.**

- No reminder is sent before a study day yet; that needs the cron jobs of layer (c).
- The class timetable that `/chart/timetable` used to show (static rooms and times) is gone from that page; `ChartView` still holds its unused `Timetable` function, which belongs to lane A's chart home.

### Email, newsletter, reminders and scheduled jobs (layer c)

**Email** (`src/lib/email/transport.ts`).
Every sender calls `sendEmail`; the transport comes from the environment.
With `RESEND_API_KEY` and `EMAIL_FROM` set it posts to Resend's HTTP API over `fetch` (free tier, no package).
Without them it runs in log mode: nothing is sent, one masked log line per message, and the last 50 kept in memory for tests.
Another provider is one more `EmailTransport` and one more branch in `transportFromEnv`.

**Newsletter** (migration `20261214000500_newsletter`, `src/lib/newsletter/`).
Learners follow skills at `/ping/newsletter` (the ping zone now has inbox and newsletter tabs).
An admin writes an issue at `/admin/newsletter`: a skill, a title, up to 20 curated links with notes, and a summary, which "Draft from the links with AI" can fill through the existing AI connection for the admin to edit.
Sending is final: the issue freezes, every follower gets one inbox notification (key `newsletter:<issueId>`), and the first email batch goes out at once.
`deliverPending` sends the rest in batches of 50 from the cron route.
Each email is claimed by inserting its `NewsletterDelivery` row before sending, so two overlapping runs never email anyone twice; a crash between claim and send is recorded as a failure, not repeated.
Every email carries a signed one-click unsubscribe link (HMAC over `AUTH_SECRET`, `/api/newsletter/unsubscribe`) and the `List-Unsubscribe` headers.

**Study reminders** (`src/lib/planner/reminders.ts`).
Once a day, every learner with study planned today and nothing ticked gets one inbox reminder (kind REMINDER, key `planner:remind:<day>`), never an email.

**Scheduled jobs.**

| Route | What | Suggested schedule |
|---|---|---|
| `GET /api/cron/newsletter` | The next batch of newsletter emails. | Every 15 minutes, or hourly on the Hobby plan's limits. |
| `GET /api/cron/reminders` | The day's study reminders. | Once a day, 02:30 UTC (08:00 IST). |

Both need `Authorization: Bearer $CRON_SECRET` (what Vercel cron sends) and answer 503 while `CRON_SECRET` is unset.
They are not in `vercel.json` yet: adding them needs the owner's go-ahead, and the Vercel plan's cron limits decide the newsletter schedule.

## 23. Section 12: careers and recruiters (lane B, 2026-12-04)

### Careers dataset and the field zone (layers a and b)

**Tables** (migration `20261214000200_careers_market`).

- `MarketRole`: a kind of job with a summary, `demand` (0 to 100, how often it appears in postings), a `MarketTrend`, a yearly pay band for a fresher in India in lakh rupees (either end may be null), `source`, optional `sourceUrl`, `asOf` (the day checked), `published` and `sortOrder`.
- `MarketRoleSkill`: the skills a role needs, weight 3 core, 2 useful, 1 a plus.
- `Firm` and `FirmRole`: companies that hire for the roles, with a sector, a website and a short stack list.
  There are no posting counts on purpose: they go stale in a day.

**Seeding.**
`prisma/seeds/market.ts` creates seven starter roles and six companies from `prisma/seeds/data/market.ts`, labelled "North starter estimate from public job postings. Check before relying on it."
It is create-only: a row that exists is never overwritten, so admin edits survive a re-seed.

**Rules** (`src/lib/careers/match.ts`, pure).

- A role's match is the weighted share of its skills the learner has proven (node state `done`, that is, a passed test), rounded down; claimed and placed skills do not count.
- A skill's demand is the sum over roles of the role's demand times weight over 3, scaled so the top skill is 100.

**Endpoints.**

| Route | Who | What |
|---|---|---|
| `GET /api/careers` | learner | Published roles with the caller's match and firms, skill demand, firms with the caller's match per role, and the latest `asOf`. 60 a minute. |
| `GET/POST /api/admin/market/roles` | admin | The whole dataset with unpublished rows and the skill nodes to map; create a role. |
| `PUT/DELETE /api/admin/market/roles/[id]` | admin | Replace a role whole, its skill list included; delete. |
| `POST /api/admin/market/firms`, `PUT/DELETE /api/admin/market/firms/[id]` | admin | The same for companies and the roles they hire for. |

Every write is a strict Zod schema: lower-case dashed slugs (409 on a clash), an ordered pay band, http or https links only, known skill nodes and roles only.

**Screens.**
`/field` lists roles closest match first, with core and useful skills as links that show whether each is proven.
`/field/market` ranks skills by demand and names the roles that ask for each.
`/field/firms` lists companies with the learner's match for each role they hire for.
Every field page carries a note saying the figures are curated estimates, with the source and the date checked.
The header search indexes roles and companies once the learner starts typing.
`src/data/platform/field.ts` (fixed job postings and company counts) and `FieldView` are deleted.
Admins edit the dataset at `/admin/market`.

### Public profile, resume and recruiter search (layer c)

**Consent** (migration `20261214000300_public_profile`).
`UserProfile.username` is the public handle: 3 to 24 lower case letters, digits or underscores, unique, with a reserved list in `src/lib/careers/username.ts`.
`publicProfile` and `recruiterVisible` both start off.
The rules live in `src/lib/careers/sharing.ts`: going public needs a handle, recruiter visibility needs the public profile, and going private (or clearing the handle) also leaves recruiter search.
A database CHECK backs up the last rule.

**One report.**
`src/lib/careers/report.ts` builds the student report from existing tables only: name, college, year, branch, bio, avatar, XP, level, rank, streak, skills proven (passed SKILL tests, best score in percent) and proof of work (first pass per coding challenge, with its title from the test bank).
It never carries email, and a suspended or banned account has no report.
The public profile, both resumes and recruiter search all read from it, so they agree.

| Route or page | Who | What |
|---|---|---|
| `GET/PUT /api/profile/sharing` | learner | Read or change the handle and the two switches; 400 on a broken rule, 409 on a taken handle. 20 writes a minute. |
| `/u/[username]` | anyone | The public profile; a 404 unless the learner switched it on. Listed in the proxy's public prefixes. `noindex`: sharing a link is not consent to search engines. |
| `/u/[username]/resume` | anyone | The same report as a printable one-page resume. |
| `/resume` | learner | Their own resume, public or not. Printing uses the browser's dialog; no package. |
| `GET /api/recruit` | RECRUITER, ADMIN | Learners with both switches on, newest XP first, 20 a page, filtered by a proven skill slug and a name or college search. 30 a minute. Unknown query keys are a 400. |
| `/recruit` | RECRUITER, ADMIN | The search screen. It sits outside the learner app so recruiters skip student onboarding; admins reach it from the admin sidebar. |

The switches are in Settings under "Public profile".
A recruiter who signs in lands on `/recruit` (section 5).

## 24. Section 13: theme customisation (lane B, 2026-12-04)

The signed-in app now has a dark theme and six accents, chosen in Settings under "Appearance" and stored on the profile (migration `20261214000400_app_theme`), so the choice follows the learner to another device.
Light and `ink` are the defaults, which is the cream look the app always had.

**How it applies.**
Two attributes on `<html>`, `data-app-theme` and `data-accent`, switch the `.napp` tokens in `globals.css`.
They sit on `<html>` rather than the shell so dialogs and menus in portals (which carry their own `.napp` class) follow too.
`AppAppearance` in the app shell reads `GET /api/profile/appearance` and sets them; it also caches the choice in `localStorage` (`north-app-appearance`), which the root layout's inline script reads before paint, so a reload never flashes the wrong theme.
`PUT /api/profile/appearance` takes `{ theme?: 'light' | 'dark', accent? }`, strict, 30 a minute.

**Tokens.**
The dark values override the surface, ink and line tokens inside `@media screen`, so a printed resume always uses the light tokens.
Each accent is a pair of tokens per theme, `--pick-<name>` and `--pick-<name>-fg`, and `[data-accent]` points `--active` and `--active-fg` at them.
The legacy bridge tokens (`--accent`, `--primary`, `--ring`) now follow `--active`.
`src/lib/theme/contrast.test.ts` reads `globals.css` and checks, for both themes, that body ink is at least 4.5:1 on the canvas and panels, that every accent's label colour is at least 4.5:1 on the accent, and that every accent is at least 3:1 against the canvas and panels.

**Pastel blocks.**
The `PASTEL` fills and washes keep their hues and dark ink in both themes.
Text that sits on a pastel block and reads `var(--ink)` gets the `on-pastel` class, which resets the ink tokens (and, in dark, the active token) inside it.
It is applied in the halo gleams, the skill map's open nodes, the chart timetable cells and the dive error output.
Any new screen that puts themed text on a pastel block needs the same class.

The public pages and the Monaco editors keep their own dark and light switch, saved on the device; it sits under the app theme in the same panel.

## 25. Section 10: colleges, teachers, events, challenges (2026-12-04)

This section adds verified colleges, college-scoped roles, teachers, events in the database, sponsored challenges with proof of work, doubts with mentor points, and college broadcasts.
It was built in four layers: the schema and engine, the logic and its routes, the screens, and broadcasts.
Two migrations carry the schema: `20261213000000_colleges` and `20261215000200_broadcast_reminded`.
Every route uses `route()` and `requireUser()` (or `requireCollegeRole()`), so an error body is `{ ok: false, error }` with a status: 400 for bad input, 401, 403, 404, 409 for a refused state, 429 for a rate limit.

### What each person can do

**A learner** (any signed-in account):

- Request a new college with its email domains, three requests a day (`POST /api/colleges`).
- Join an approved college, one college per person.
  The membership is verified at once when a linked Google account proves a college domain, otherwise it waits for a college admin.
- Once verified: see college events and challenges, enter challenges, vote during judging, ask doubts (10 a day), and read the broadcasts and the verified college board.
- Mark one answer to their own doubt as helpful.
- Register for events and see proof of work on their halo page and public profile.

**A teacher** is a verified member with the role `TEACHER`, or a person whose site-wide `Role` is `TEACHER`.
A college teacher answers doubts of their college, earns mentor points, and posts research-help broadcasts.
Nobody becomes a teacher on their own: they apply (`POST /api/teachers/applications`), and a college admin (for a college application) or a platform admin (for an application with no college) decides.

**A college admin** is a verified member with the role `COLLEGE_ADMIN`.
They approve pending members, set the roles `STUDENT`, `TEACHER` and `CLUB_OWNER`, remove members, decide teacher applications of their college, host college events, post college challenges and judge them, answer doubts, and post both kinds of broadcast.
A college admin cannot touch another college admin.

**A platform admin** (site-wide `ADMIN`) approves or rejects college requests, adds colleges directly, appoints and removes college admins, decides teacher applications that name no college, features events, and passes the college checks for managing members, applications, events, challenges and broadcasts without being a member.
Answering doubts still needs an `ACTIVE` teacher or college admin role in that college.
The pages are `/admin/colleges` and `/admin/teachers`.

### How verification works

A membership is `PENDING` or `ACTIVE`, and `verifiedBy` records how it was proven: `GOOGLE_DOMAIN`, `EMAIL_CODE`, `COLLEGE_ADMIN` or `PLATFORM_ADMIN`.
Only `ACTIVE` counts anywhere: every read and write checks `status` as well as the college.

- **Google sign-in.**
  `verifyCollegeOnSignIn` (`src/lib/colleges/membership.ts`) runs on the NextAuth `events.signIn` hook.
  It acts only for the `google` provider, and only when Google reports `email_verified` as true.
  `collegeForEmail` (`src/lib/colleges/domains.ts`) matches the email against the domain of an approved college or any parent of it, so `cs.college.edu` matches a college registered as `college.edu`, and the most specific domain wins.
  The result is an `ACTIVE` membership.
  An existing `ACTIVE` membership is left alone, a `PENDING` one is promoted or replaced, and the role is never touched.
  The handler never throws, so it can never block a sign-in.
- **Join.**
  `requestJoin` makes the membership `ACTIVE` at once only when the person has a linked Google account and their account email is on a domain of that college; otherwise it is `PENDING`.
- **A college admin approves.**
  A pending member is approved by hand (`verifiedBy` is `COLLEGE_ADMIN`, or `PLATFORM_ADMIN` when a platform admin does it) and gets a notification.
- **Emailed codes are not built.**
  The enum value `EMAIL_CODE` exists, but nothing sends or checks a code, because there is no email provider wired to this path yet.

A credentials account (email and password) is never treated as proof, because its email is unproven.
Public mail providers (`BLOCKED_DOMAINS` in `src/lib/colleges/catalog.ts`) and bare suffixes such as `ac.in` are refused as college domains, and a domain belongs to one college.
A rejected college request frees its domains.

### Roles and who grants them

The college role lives on `CollegeMember`, not on the site-wide `Role`.
One person belongs to one college (`CollegeMember.userId` is unique).

| Role | Granted by |
|---|---|
| `STUDENT` | The default when a person joins. |
| `TEACHER` | A college admin approving a teacher application, or setting the role by hand. A platform admin approving an application with no college sets the site-wide `Role` to `TEACHER` (never lowering an `ADMIN`). |
| `CLUB_OWNER` | A college admin. The role exists and can be assigned, but no rule gives it any extra right yet. |
| `COLLEGE_ADMIN` | A platform admin only. The first college admin of a college is appointed by a platform admin. |

`requireCollegeRole(collegeId, roles)` in `src/lib/api/guard.ts` is the guard: it needs an `ACTIVE` membership of that college with one of the roles, and a platform admin always passes.
The last college admin cannot leave a college; a platform admin hands over first.
Member lists show names only, never emails, except to platform admins on teacher applications.

### Events

Code: `src/lib/events/` (`read.ts`, `write.ts`, `registration.ts`, `helpers.ts`, `soon.ts`), routes under `src/app/api/events/`, screen `src/components/flare/` on `/flare`.
An event has a kind (`HACKATHON`, `CONTEST`, `WORKSHOP`, `MEETUP`), a start and optional end, a location or link, an optional capacity, a plain-text prize, and an audience.

- **Audiences.**
  `PUBLIC` is seen by everyone signed in.
  `COLLEGE` is seen by `ACTIVE` members of that college.
  `COMMUNITY` is seen by the owner and members of that community.
  A platform admin sees all.
  A CHECK in the migration requires `collegeId` for `COLLEGE` and `communityId` for `COMMUNITY`.
- **Who hosts.**
  A platform admin, a college admin of an approved college (for a college event), or the owner of a community (for a community event).
  Only a platform admin can feature an event.
- **Registration.**
  `POST` and `DELETE /api/events/[slug]/registration`.
  The write takes an advisory lock per event, so the capacity check cannot race.
  A full event answers 409 "This event is full", registering twice answers 409, and both registering and cancelling answer 409 once the event has started.
  A person who lost access can still cancel their registration.
- **No XP.**
  Events pay nothing: XP stays with proofs and practice.
  The prize is text and North pays none of it.
- **Demo-only seed.**
  `prisma/seeds/events.ts` creates the 7 old demo events only when `SEED_DEMO_CONTENT=true`, because they are invented.
  It never touches an existing row.
- **Reminders.**
  `sendEventsSoon` (`src/lib/events/soon.ts`) tells each registrant of an event that starts within 24 hours, once, with the key `event:soon:<eventId>`.

### Challenges

Code: `src/lib/challenges/` (`access.ts`, `manage.ts`, `entries.ts`, `judging.ts`, `read.ts`, `state.ts`), routes under `src/app/api/challenges/`, screens on `/flare/challenges`.
A platform admin posts a platform challenge; a college admin posts a challenge for their own college.
Platform challenges are public; a college challenge is seen and entered only by `ACTIVE` members of that college (and platform admins see all).

The phase is derived from the clock by `deriveState`, never stored:

| Phase | When | What is allowed |
|---|---|---|
| `upcoming` | before `opensAt` | Nothing but reading. |
| `open` | from `opensAt` until `closesAt` | Entering. |
| `judging` | after `closesAt`, before the poster closes it | Voting, and the poster reviewing entries. |
| `closed` | `judgedAt` is set | Nothing changes. |

- **Entry.**
  One submission per learner, a repository link, a demo link or both (a CHECK needs at least one), plus a note.
  No file uploads.
  A learner may edit it while the challenge is open, and an edit sets the status back to `SUBMITTED`.
  The poster cannot enter their own challenge.
  Entering is limited to 20 a day.
- **Voting.**
  A verified member (of the college, for a college challenge) votes once per submission, only during judging, never on their own entry and never as the poster.
  A vote is a signal for the poster and does not decide anything.
- **Judging.**
  The poster (or a platform admin) marks each submission `ACCEPTED` or `REJECTED` and may mark winners, after the deadline and before judging closes.
  Closing (`POST /api/challenges/[slug]/close`) needs every submission decided, sets `judgedAt`, and sends each entrant one result notification.
- **Proof of work.**
  An `ACCEPTED` submission with `reviewedAt` on a closed challenge is a dated proof-of-work badge.
  It is shown on the halo page (`ProofPanel`, fed by `GET /api/challenges/proofs`) with the college name when there is one, and on the public profile `/u/[username]`.
  Proofs carry the title, the date and whether it was a win, never the links or the note.
  The owner sees all of their own proofs; another signed-in viewer sees platform proofs and the college proofs they may see; the public profile shows platform challenges only, so a college challenge never leaks to a stranger.
- **Not deleted away.**
  A college that has challenges cannot be deleted (`onDelete: Restrict`), because the submissions are proof of work.

### Doubts and mentor points

Code: `src/lib/doubts/`, routes under `src/app/api/doubts/`, screens `src/components/doubts/` on `/huddle/doubts`.
A verified member asks a doubt in their own college, optionally tied to a skill node.
Only `ACTIVE` members of that college and platform admins can read it; anyone else gets the same 404 as a missing doubt.
Teachers and college admins of that college answer, never their own doubt and never once it is resolved.

The asker marks one answer helpful (`POST /api/doubts/answers/[id]/helpful`).
That sets `helpfulAt`, resolves the doubt, and adds 5 mentor points (`MENTOR_POINTS`) to the author's `UserProfile.mentorPoints`, once per doubt.
There is no unmark: it is irreversible by design, so points are never paid twice or taken back.
A partial unique index allows one helpful answer per doubt, behind an advisory lock.
If an admin deletes the helpful answer, the doubt reopens and the points already paid stay.
The college mentor board (`GET /api/colleges/[slug]/mentors`) lists the top 25 teachers and college admins of a college by mentor points.

### Broadcasts and notifications

Code: `src/lib/broadcasts/` (`service.ts`, `fanout.ts`, `schemas.ts`), routes under `src/app/api/colleges/[slug]/broadcasts/`, screens in `src/components/college/`.
A broadcast is an `ANNOUNCEMENT` or `RESEARCH_HELP`.
College admins (and platform admins) post either kind; teachers post research help only.
The title is 3 to 140 characters and the body 10 to 2000.
An optional `remindAt` must lie in the next 60 days.
Posting the same text twice within a minute answers 409.
Members and platform admins read the list; the author, a college admin or a platform admin deletes.

Posting sends an inbox message to every `ACTIVE` member except the author through `notify()` in batches of 100, and then sets `sentAt`.
`ANNOUNCEMENT` is delivered as kind `SYSTEM`, `RESEARCH_HELP` as `SOCIAL`, and a reminder as `REMINDER`.
Fan-out skips anyone who already holds the key, so a repeat or a racing run is harmless.

Notifications this section sends, with their dedupe keys (`notify()` returns null on a repeated key):

| Message | Kind | Key |
|---|---|---|
| A broadcast | `SYSTEM` or `SOCIAL` | `broadcast:<id>` |
| A broadcast reminder | `REMINDER` | `broadcast-remind:<id>` |
| Event starts within 24 hours | `EVENT` | `event:soon:<eventId>` |
| College request decided | `SYSTEM` | `college:decided:<collegeId>` |
| Membership approved by hand | `SYSTEM` | `member:approved:<collegeId>:<userId>` |
| Teacher application decided | `SYSTEM` | `teacher:decided:<applicationId>` |
| A doubt was answered | `SOCIAL` | `doubt:answered:<answerId>` |
| An answer was marked helpful | `ACHIEVEMENT` | `doubt:helpful:<doubtId>` |
| Challenge result | `ACHIEVEMENT` or `SYSTEM` | `challenge:result:<challengeId>` |

Every message except the broadcasts goes through `notifySafe` (`src/lib/notifications/safe.ts`), which logs and swallows a failure, because the action has already committed.

### The cron route

`GET /api/cron/broadcasts` (`src/app/api/cron/broadcasts/route.ts`) does three jobs:

- finishes broadcasts that were saved but never fully delivered (`sentAt` still null after 2 minutes), at most 5 a run;
- sends due broadcast reminders (`remindAt` passed, `remindedAt` still null), at most 5 a run, then sets `remindedAt`;
- sends the "starting soon" event reminders.

Each section is guarded, so one failure is logged and the next still runs, and a rerun is harmless.
It needs `Authorization: Bearer $CRON_SECRET` (`requireCron` in `src/lib/api/cron.ts`) and answers 503 while `CRON_SECRET` is unset, 401 for a wrong value.
It is inert until two things exist: the `CRON_SECRET` value in the environment, and a `crons` entry for `/api/cron/broadcasts` in `vercel.json`, which has none today.
The recommended schedule is every 10 minutes.
The Hobby plan allows only daily cron jobs, so there the reminders and the repair of stuck broadcasts run at most once a day; a broadcast that was delivered when it was posted is not affected.
Adding the entry needs the owner's go-ahead.

### The verified college board

`src/lib/progress/boards.ts` ranks the `college` scope by `CollegeMember` rows with status `ACTIVE` in the viewer's college.
A viewer with no verified membership falls back to the old behaviour: the profile's free-text college label, shown as unverified.
Both versions still need the learner's leaderboard opt-in switch, and blocks hide a pair either way.
The result carries `verified: true` only for the membership board.

### Where things live

| What | Where |
|---|---|
| Schema | `prisma/schema.prisma`, after `// ─── Colleges (Section 10)` |
| Colleges, domains, membership, teachers | `src/lib/colleges/` (`catalog.ts`, `domains.ts`, `membership.ts`, `membership-admin.ts`, `teachers.ts`) |
| Events, challenges, doubts, broadcasts | `src/lib/events/`, `src/lib/challenges/`, `src/lib/doubts/`, `src/lib/broadcasts/` |
| Routes | `src/app/api/{colleges,admin/colleges,teachers,events,challenges,doubts}` and `src/app/api/cron/broadcasts` |
| Learner screens | `/huddle/college` (`src/components/college/`), `/huddle/doubts` (`src/components/doubts/`), `/flare` and `/flare/challenges` (`src/components/flare/`) |
| Admin screens | `/admin/colleges` and `/admin/teachers` (`CollegesManager`, `CollegeCard`, `CollegeMembersDialog`, `AddCollegeDialog`, `TeacherApplications` in `src/components/admin/`) |
| Browser tests | `e2e/college.spec.ts`, `e2e/doubts.spec.ts`, `e2e/admin-colleges.spec.ts`, `e2e/flare.spec.ts`, `e2e/challenges.spec.ts` |
| Unit and database tests | `*.test.ts` and `*.db.test.ts` beside each lib folder |

The route paths are in `src/constants/index.ts` (`HUDDLE_COLLEGE`, `HUDDLE_DOUBTS`, `FLARE`, `FLARE_CHALLENGES`, `ADMIN_COLLEGES`, `ADMIN_TEACHERS`).
`readJson` (`src/lib/api/errors.ts`) now refuses a body with a NUL character, in a key or a value, with a 400, because Postgres text cannot hold one and it would otherwise fail later as a 500.
This was a shared fix found while building doubts and it covers every route.

### Migrations

- `20261213000000_colleges`: all the tables above, their enums and CHECKs (lowercase domains, one college per person, `ACTIVE` only when verified, the event audience, a challenge entry link, one helpful answer per doubt, non-negative `mentorPoints`), `UserProfile.mentorPoints`, and RLS on every new table.
- `20261215000200_broadcast_reminded`: `Broadcast.remindedAt` and a partial index on `remindAt` for broadcasts not yet reminded.

Both are additive and guarded.
`SkillTree.collegeId` stays a plain column with no foreign key.

### Decisions and reasons

- **A college request waits for a platform admin.**
  Anyone signed in can ask, but a college is a trust boundary, so nobody grants themselves one.
- **Membership is verified by a Google sign-in on an approved domain, else by a college admin.**
  Google is the one provider that proves an email today; emailed codes wait for an email provider.
- **Roles live on `CollegeMember`, not on the site-wide `Role`.**
  A person can be a teacher in one college without any site-wide power.
  The site-wide `TEACHER` stays for teachers who have no college.
- **One college per person.**
  A second membership would let one person appear on two college boards and vote in two colleges.
- **Nobody becomes a teacher on their own.**
  Teachers can earn points and answer students, so someone responsible approves each one.
- **Only a platform admin grants `COLLEGE_ADMIN`.**
  A college admin therefore cannot capture a college, and the last admin cannot be removed by the college itself.
- **Events pay no XP, and challenges pay nothing but proof.**
  XP stays with proofs and practice, so a hosted event cannot be farmed.
- **A challenge entry is a link, and the poster judges.**
  No uploads keeps the cost at zero; the poster is the person accountable for the result, and votes are only a signal.
- **The challenge phase is derived from the clock.**
  There is no job to run and no state that can drift; only `judgedAt` is stored.
- **Mentor points are 5, once per doubt, never taken back.**
  An asker cannot swing points by marking and unmarking.
- **The public profile shows platform challenges only.**
  A college challenge is meant for that college's members, so it is not shown to a visitor who is not signed in.
- **Every write that checks a clock, a cap or a count takes an advisory lock.**
  Events, challenges, doubts, members and broadcasts each lock on one key, so two quick requests cannot both pass a check.
- **Notifications use keys and `notifySafe`.**
  A rerun or a double click never sends twice, and a failing inbox never undoes the action.

### Known gaps

- College SSO is designed only (see below); it needs a college that offers a provider.
- Emailed membership codes are not built; they wait for an email provider.
- The member list is capped at 500 and the teacher application list at 200 (`shortcut:` comments in `membership-admin.ts` and `teachers.ts`); there is no paging.
- The challenge result notice reaches the first 5,000 entrants of a challenge only.
- There is no screen to edit or delete an event or a challenge; the `PATCH` and `DELETE` routes exist.
- A real Google sign-in has not been tried against a real college address; the handler is tested directly.
- The cron route is not in `vercel.json`, so reminders and the repair of stuck broadcasts do nothing until it is added with `CRON_SECRET`.
- The `CLUB_OWNER` role has no extra rights yet.
- Play wave 3 is not built: the college league, squads and the Duel Hour.
  The college league needs the verified membership this section adds.

### College SSO design

Nothing here is built.
The idea is to add one row per college that names an identity provider, over OIDC or SAML, and to verify membership on sign-in the same way the Google path does.

- **Where it plugs in.**
  A table such as `CollegeIdentityProvider` (college, protocol, issuer, client id, an encrypted secret through `src/lib/crypto/secrets.ts`, and the claim that carries the email or staff and student status) would sit beside `CollegeDomain`.
  The sign-in event would call a sibling of `verifyFromGoogle` that checks the provider's signed assertion, then creates or promotes an `ACTIVE` `CollegeMember` with a new `verifiedBy` value such as `COLLEGE_SSO`.
- **Same rules as Google.**
  The assertion must say the email is verified, the email must be on one of the college's domains, an existing `ACTIVE` membership is left alone, and the role is never lowered.
  A college could also map a claim to `TEACHER`, but only if its admin switches that on, since teachers are otherwise approved by hand.
- **What it needs from a college.**
  A college that runs an OIDC or SAML provider, an administrator on their side who registers North as a client with a callback address, the issuer and keys, and the name of the claim that carries the email.
- **Why not now.**
  No pilot college has offered a provider, and the Google path already verifies any college whose email runs on Google Workspace.

## 26. Section 11: subjects, past papers, mock exams and play wave 3 (2026-12-04)

This section adds subject trees, a mock exam on the assessment engine, past papers with timed online attempts, the branch boss, the Kal exam hai sprint, AI practice drafts that wait for an admin, and the wave 3 play mechanics: Duet, Stitch Nor, Roast my code and Voice explain.
It was built in four layers.
Layer 1 (schema and engine) carries the migration `20261215000000_subjects_timed`.
Layer 2 (logic and content) carries the migration `20261215000100_papers_wave3`.
Layer 3 is the screens.
Layer 4 is college content and carries the migration `20261215000300_college_trees`.
Every route uses `route()` and `requireUser()` or `requireAdmin()`, so an error body is `{ ok: false, error }` with a status: 400 for bad input, 404 for something the caller may not read, 409 for a refused state, 429 when a rate limit is hit.

### What a learner and an admin can do now

A learner can:

- follow up to 12 subjects at `/chart` and see how many topics of each they have cleared;
- sit a timed mock exam for a subject (30 questions, 60 minutes) or for one topic (12 questions, 30 minutes), none of which proves anything or pays XP;
- read a past paper, print it, and attempt it online under a clock, then see the solutions, and mark their own written answers against a rubric;
- fight the boss of a branch once every topic in it is cleared, for 150 XP on the first win;
- run Kal exam hai, a 25 minute sprint over the likeliest topics of a subject, and read the sheet of what they missed;
- play the Duet and Stitch Nor cards in free play, ask for a roast of their own passing JavaScript, and answer Say it straight by voice.

An admin can write and publish past papers with questions at `/admin/papers`, and review AI-written practice questions at `/admin/papers/drafts`.

### Data model

**Enums.**

- `AssessmentType` gained `MOCK`, `BOSS` and `SPRINT`.
- `PlayKind` gained `DUET` and `STITCH`.
- New: `PaperSource` (`NORTH_PRACTICE`, `COLLEGE_EXAM`), `PaperQuestionKind` (`CHOICE`, `WRITTEN`) and `DraftStatus` (`PENDING`, `APPROVED`, `REJECTED`).
- `TreeKind` (`SKILL`, `SUBJECT`) and `TreeOwner` (`PLATFORM`, `COLLEGE`) were already in the schema; Section 11 is what seeds `SUBJECT` trees.

**Changed tables.**

- `Assessment` has a nullable `skillId` and two new nullable columns, `treeId` and `branchId`.
  The CHECK `Assessment_single_target` says exactly one of the three is set (`num_nonnulls("skillId", "treeId", "branchId") = 1`).
  The layer 1 two-target CHECK `Assessment_one_target` is dropped by the layer 2 migration after the new one is added.
  Indexes: (`treeId`, `type`) and (`branchId`, `type`).
- `AssessmentAttempt.deadlineAt` (nullable): the whole-attempt deadline, fixed when a timed attempt starts.

**New tables** (all with row level security enabled).

- `UserSubject`: one row per learner per followed tree, unique on (`userId`, `treeId`).
- `Paper`: `slug` (unique), `treeId`, optional `collegeId`, `title`, `source` (default `NORTH_PRACTICE`), optional `year`, `term` and `sourceUrl`, `minutes`, `published` (default false).
  CHECK: `minutes` between 1 and 600.
- `PaperQuestion`: unique on (`paperId`, `position`), an optional `skillId` (the topic, set null if the node is deleted), `kind`, `prompt`, `options`, `answerIndex`, `explanation`, `rubric`, `marks`.
  CHECK `PaperQuestion_key_check`: a question is `CHOICE` exactly when it has an `answerIndex`, so a choice question has a key and a written one never does.
  CHECK: `marks` between 1 and 100.
- `PaperAttempt`: `status` (the existing `AttemptStatus`), `startedAt`, `deadlineAt` (not null), `submittedAt`, `timedOut`, `answers` and `selfMarks` (JSON), `score` and `maxScore`.
- `QuestionDraft`: a proposed practice question with `skillId`, optional `paperId` and `sourceId` (plain columns, so the paper or source question may be gone), `prompt`, `options`, `answerIndex`, `explanation`, `status`, the `questionId` it became, and who created and reviewed it.

Both migrations are additive and guarded, so running them twice does nothing.

### The tree read rule

`readableTrees(userId)` in `src/lib/skills/access.ts` is the one filter for every learner-facing read of a tree.

- Signed out: published platform trees.
- A platform admin: every published tree.
- Anyone else: published platform trees plus the published trees of the college they are an ACTIVE member of.
  A PENDING member is not a member.

A tree the caller may not read answers 404, never 403.
`readableTreesOf(userId, kind)` narrows it to one kind; the skill map reads `SKILL` trees only and the subjects list reads `SUBJECT` trees only.
Papers add `readablePapers(userId)` in `src/lib/papers/access.ts`: published, on a readable tree, and either a platform paper (`collegeId` null) or one of the reader's own college.

### Subjects

Code: `src/lib/subjects/service.ts`, `src/lib/subjects/logic.ts`, `src/app/api/subjects/route.ts`.

- `listSubjects` returns the readable `SUBJECT` trees (at most 100, by sort order then name) with `topics`, `passed` (topics cleared by reading, proving or placement) and `followed`; followed subjects come first.
- `setSubjects` replaces the followed set with exactly the slugs sent, under the learner lock.
  More than 12 (`MAX_FOLLOWED`) is a 400, a repeated slug is a 400, and any slug that is not a readable subject refuses the whole request with a 404.
- `FOLLOW_CAP` in `logic.ts` repeats the number 12 for the browser, because `service.ts` cannot be imported there.
  Change both together.

### Timed sittings: mock, boss and sprint

A mock, a boss and a sprint are all "sittings": an `Assessment` of type `MOCK`, `BOSS` or `SPRINT` (`isSitting` in `src/lib/assessments/defaults.ts`).
They share one engine: the assessment attempt, with a `deadlineAt` for the whole attempt.
The defaults all live in `src/lib/assessments/defaults.ts`.

**The clock** (`src/lib/assessments/clock.ts`, `scoring.ts`).

- `deadlineAt` is the start plus the assessment's minutes, set by the server.
- `GRACE_MS` is 10 seconds: an attempt is past its deadline only when the time is more than `deadlineAt` plus 10 seconds.
- The close is lazy and idempotent.
  `settleIfExpired` runs first on every read and write of an attempt; when one is due it takes the learner lock and runs `closeExpired`.
  That grades every section still open from its saved answers (code never submitted scores 0), stamps `submittedAt` with the deadline, and grades the attempt.
  Run twice, or by two requests at once, it grades once, and it returns false when the attempt is not due.
- A close that happens because the clock ran out does not credit a play day (`timedOut`), since it can run days later.

**What a sitting draws.**
Only practice questions, through `mockPool` in `src/lib/assessments/mock.ts`: live multiple-choice questions (`QUIZ` or `RAPID_FIRE`) with `practice: true` on a live topic.
The proving bank (`practice: false`) is never dealt, because a mock would give its answers away.
`spread` deals round-robin over topics so no single topic fills the paper.
If fewer questions exist than the minimum the start is a 409 "not ready yet".

**Scoring.**
`gradeAttempt` (`src/lib/assessments/grading.ts`) scores a sitting by the section weights and writes `scorePercent`, with no result row and no node progress.
A mock and a sprint have no pass mark and pay no XP.
A handed-in mock or sprint counts as a play day (`play.mock`, `play.sprint`, 0 XP).

| | Mock (topic) | Mock (subject) | Boss | Kal exam hai |
|---|---|---|---|---|
| Assessment id | `mock:skill:<nodeId>` | `mock:tree:<treeId>` | `boss:<branchId>` | `sprint:<treeId>` |
| Target | a topic | a subject tree | a branch | a subject tree |
| Questions | 12, plus 1 challenge when a runner and a challenge exist | 30 | 12 quiz and 8 rapid fire, plus 1 challenge | 20 |
| Minutes | 30 | 60 | 30 | 25 |
| Minimum questions | 5 | 5 | 10 | 5 |
| Pass mark | none | none | 70 percent | none |
| XP | none | none | 150, once | none |
| Weights | quiz 60, code 40 | quiz 60 | quiz 40, rapid fire 25, code 35 | quiz 100 |

- A topic mock needs the topic unlocked (`assertUnlocked`) and is offered in the list only for topics with at least 5 practice questions.
  A subject mock is offered for every readable `SUBJECT` tree.
- Starting a sitting that is still running returns the running attempt; an expired one is closed first.

**Branch boss** (`src/lib/assessments/boss.ts`).

- `BOSSES` in `defaults.ts` lists the bosses on offer.
  It has one entry: the branch `core` of the tree `web-development`.
- Unlock rule: every topic of the branch must be cleared, with the same standing that unlocks dependent nodes (`standingsFor`: done, read through or placed).
  Otherwise the start is a 409 "Prove N more skills in <branch> first".
- Cooldown: 48 hours (`cooldownMs`) from the start of the learner's last attempt, win or lose.
  Inside it the start is a 409 with the time it opens again.
- The 12 and 8 split is kept when the bank is short, and no question sits in both phases.
  The coding phase takes the challenge of a randomly chosen topic of the branch, and is left out when none has one.
- The first defeat (a score of 70 percent or more) pays `BOSS_DEFAULTS.xp`, 150, through `applyActivity` with the action `boss.defeated`.
  The amount is decided on the server and paid once; later wins pay nothing.
  It is not under the 150 a day practice cap, because the action does not start with `play.`.
- A learner's boss row has a `state`: `running`, `locked`, `cooling`, `defeated` or `ready`.

**Kal exam hai** (`src/lib/assessments/sprint.ts`, `sprint-misses.ts`).

- The sprint topics are the 3 topics (`SPRINT_DEFAULTS.topics`) with the most questions in the published papers the learner may read, ties broken by topic order.
  A subject with no paper questions is filled from its first topics.
- When the sprint is graded, `scheduleEchoes` makes every missed topic due for a recall card now: it creates the `NodeMemory` row, or pulls a later `dueAt` forward.
  It never pushes a date back and never touches the box, the lapses or the dim fields.
- `GET /api/sprint/[attemptId]/misses` returns the "jo galat hua" sheet: wrong and blank answers grouped by topic, most misses first.
  It is a 409 until the sprint is graded.

**Never dim an unproven node.**
A sprint can create recall rows for topics the learner never passed.
`syncMemory` and `recordEcho` in `src/lib/play/choice.ts` count a lapse for such a row but never write `dimmedAt` for it, so only a node the learner has proven can dim.
The same file keeps the recall card from drawing the proving bank before a node is passed: only practice questions, or the bank of a node the learner has passed.

### Past papers

Code: `src/lib/papers/` (`access.ts`, `read.ts`, `attempt.ts`, `clock.ts`, `schemas.ts`), `src/app/api/papers`.

- A paper belongs to a `SUBJECT` tree.
  `listPapers` returns the readable papers of a tree, newest year first (no year last), then by title, with the question count, choice marks, written marks, the best score, the number of attempts and the running attempt.
- A paper question is multiple choice (2 to 6 options, one key, auto-graded) or written (a model answer in `explanation`, and a rubric of 1 to 8 points).
- **Attempts.**
  `startAttempt` takes the learner lock, resumes the running attempt (free) or creates one with `deadlineAt` = now plus the paper's minutes.
  A learner may start 10 new attempts an hour across all papers, otherwise a 429 "Too many new attempts".
  A paper with no questions is a 409.
- **Saving.**
  `saveAnswers` merges answers into the attempt after checking each against the paper's own questions: an id not on the paper is dropped, a choice must be null or an index inside the options, a written answer is text of at most 5000 characters (`MAX_ANSWER`), at most 100 answers per request.
  After the deadline plus the grace the attempt is closed on what was saved and the call is a 409 "Time is up".
- **Handing in.**
  `submitAttempt` accepts optional last answers, closes the attempt and grades the choice questions only: `score` is the sum of marks of correct choice answers and `maxScore` the sum of all choice marks.
  A second submit returns the graded attempt.
  A handed-in paper counts as a play day (`play.paper`, 0 XP).
  The lazy close (`settle` in `clock.ts`) works as for sittings and sets `timedOut`.
- **Solutions gate.**
  The answer key, explanation and rubric leave the server only for a graded attempt (`questionDto`), or from `GET /api/papers/[slug]?solutions=1`, which is a 409 "Hand in your attempt before you read the solutions" while the learner has a running attempt on that paper.
  An expired running attempt is settled first, so the gate cannot be held open by an attempt that has already timed out.
- **Self-marking.**
  `selfMark` is allowed only on a graded attempt and only for written questions of the paper; a mark may not exceed the question's marks.
  It writes `selfMarks` and never changes `score`.
- Each paper page offers Print: the screen hides its controls and prints the paper on white (`print:` classes in `PaperScreen.tsx`).

**Practice papers, not college exams.**
`source` says what a paper is.
`NORTH_PRACTICE` papers are written by North and may have no `year` (the schema refuses one).
`COLLEGE_EXAM` papers are real papers an admin adds, with a year, a term and an optional https `sourceUrl`.
The UI labels a North paper "North practice paper".

**Reserved slugs.**
`attempt` and `attempts` cannot be a paper slug, because they are path segments beside the slug in the app and in the API.

### The six subjects and the six practice papers

The seeder is `prisma/seeds/subjects.ts`, fed by `prisma/seeds/data/subjects/` (the `README.md` there is the writing guide).
There are six platform subject trees: `dsa`, `dbms`, `os`, `cn`, `maths` and `web-tech`.
Each has 6 topics, which are the nodes, grouped into units, which are the branches.
Each topic carries 6 quiz and 6 rapid fire test questions, 2 reasoning tasks and 6 practice questions, 3 quiz and 3 rapid fire (`TOPIC_COUNTS` in `prisma/seeds/data/subjects/types.ts`, checked by `subjects.test.ts`).
The practice questions are what mocks, sprints and bosses draw; the test questions prove the node.

The papers are `prisma/seeds/papers.ts`, fed by `prisma/seeds/data/papers/`: one `North practice paper: <subject name>` per subject, slugs `dsa-practice-1`, `dbms-practice-1`, `os-practice-1`, `cn-practice-1`, `maths-practice-1` and `web-tech-practice-1`.
Each is 60 minutes and 40 marks: 12 multiple-choice questions of 1 mark, then 4 written questions of 7 marks (`PAPER_SHAPE`).
They are never presented as real college exams: no college, university, year or course code appears in them.

### AI practice drafts

Code: `src/lib/papers/drafts.ts`, `draft-queue.ts`, `draft-schemas.ts`.

- An admin posts `{ paperId, questionIds?, perQuestion? }`.
  `questionIds` is 1 to 5 questions of that paper; without it the first 5 questions that have a topic are used.
  `perQuestion` is 1 to 3 (default 1).
- With no AI connected the call is a 503; when every model call fails it is a 502.
  Each call has a 60 second timeout and a 2500 token limit.
- Each draft has a 10 to 1500 character prompt, exactly 4 distinct options, a key and an explanation.
  A malformed item is dropped.
- The duplicate check compares prompts with everything except letters and digits removed and lowercased (`norm`), against the source question, the topic's whole question bank and the topic's pending drafts.
  A match is dropped.
  The response is `{ stored, dropped }`, with the dropped count by reason: `ai_failed`, `malformed`, `duplicate`, `no_topic`, `topic_retired`.
- A draft is stored as `PENDING` and reaches no learner.
  Approve (optionally with an edit) creates one `Question` with `practice: true`, kind `QUIZ`, key `draft:<id>`; reject creates none.
  Only a pending draft can be decided: the status change is the claim, so a second decision is a 409 "That draft was already decided".
  Approving a draft whose topic was retired is a 409 and rolls the claim back.
- The queue is oldest first, 50 a page, with a keyset cursor.

### Duet, Stitch Nor, Roast my code and Voice explain

**Duet** (`src/lib/play/cards-nor.ts`, `items/duet.ts`): two versions of a snippet; the learner picks the one to merge and the reason from three.
Both must be right.
3 XP, a 45 second window, and the sides and the reasons are shuffled by the card's variant.
There are 12 authored items.

**Stitch Nor** (`items/stitch.ts`, `src/lib/play/stitch.ts`): Nor makes a confident wrong take and the learner corrects it.
Four replies to pick from, or, when an AI is connected, a typed correction of 40 to 600 characters marked against the item's rubric with the Say it straight pass mark (`AI_PASS_SCORE` 70 and `AI_PASS_CONFIDENCE` 0.7).
The mark happens on the server before the transaction and the verdict is stored with the answer; a client can never send a verdict.
3 XP, no time window, typed corrections limited to 10 an hour per learner (`STITCH_TYPED_PER_HOUR`).
There are 10 authored items.
Both cards are free play only: the Stack does not deal them.

**Roast my code** (`src/lib/play/roast.ts`, `GET /api/roast`): a readability roast of the caller's own passing JavaScript submission.
It has ten static rules (`var`, loose equality, nested ternary, long function, deep nesting, `console.log`, single letter names, magic numbers, commented-out code, long lines), returns at most 5 roasts (`MAX_ROASTS`) in rule order with one line per rule, and says so when the code is clean.
There is no parser: a small scanner blanks strings, regex literals and comments first, so a rule about code never fires on text that is not code.
It reads one row, pays no XP and stores nothing.
A submission that did not pass is a 409, and so is one that is not JavaScript.

**Voice explain** (`src/lib/lessons/practice.ts`, `src/app/api/lessons/[id]/explain/route.ts`): Say it straight accepts `via: 'voice' | 'text'` (default `text`).
The browser sends the transcript, never audio.
A typed answer is 1 to 200 characters (`EXPLAIN_MAX_TEXT`) and a spoken one 1 to 400 (`EXPLAIN_MAX_VOICE`).
The marking and the XP are the same, and `via` is recorded in the activity details.
The screen side is `useSpeechInput.ts` (the browser's Web Speech API) and `VoiceInput.tsx` (hold to talk).

### Routes

All routes need a signed-in caller unless stated.

| Route | Who | What |
|---|---|---|
| `GET /api/subjects` | user | `{ ok, subjects }`, each `{ slug, name, description, category, owner, topics, passed, followed }`. |
| `PUT /api/subjects` | user | Body `{ slugs }`; replaces the followed set, returns `{ ok, subjects }`. 30 a minute. |
| `GET /api/mocks?tree=<slug>` | user | The mocks of one readable tree (default the primary tree): the subject mock, then one per topic with enough questions, each with minutes, best score and running attempt. |
| `POST /api/mocks` | user | Body `{ skillId }` or `{ treeSlug }`; starts or resumes, returns `{ attempt }`. 10 an hour. |
| `GET /api/boss` | user | `{ bosses }`, one entry per boss the learner may read: branch, tree, `state`, `remaining`, `nextAt`, `attemptId`, `best`, `defeatedAt`. |
| `POST /api/boss` | user | Body `{ branch }` (a branch slug from `BOSSES`); returns `{ attempt }`. 10 an hour. |
| `GET /api/sprint?tree=<slug>` | user | The sprint of a subject: topics, minutes, questions, `canStart`, `reason`, `attemptId`, `last`. |
| `POST /api/sprint` | user | Body `{ treeSlug }`; returns `{ attempt }`. 10 an hour. |
| `GET /api/sprint/[attemptId]/misses` | user | The sheet of misses by topic, with `score` and `maxScore`. |
| `GET /api/assessments/attempts/[id]` | user | The attempt of any assessment, mock, boss and sprint included. |
| `POST /api/assessments/attempts/[id]/sections` | user | Body `{ kind, action: open \| save \| run \| submit, ... }` for a section (`run` is for the coding section; `open` works for any section). Save 30 a minute, run 20 a minute. |
| `GET /api/papers?tree=<slug>` | user | `{ papers }` of one readable subject. |
| `GET /api/papers/[slug]` | user | `{ paper }`; add `?solutions=1` for keys, explanations and rubrics (409 during a running attempt). |
| `POST /api/papers/[slug]/attempts` | user | Start or resume, returns `{ attempt }`. 10 new attempts an hour. |
| `GET /api/papers/attempts/[id]` | owner | `{ attempt }` with the paper; keys only once graded. |
| `POST /api/papers/attempts/[id]` | owner | Body `{ action: save, answers }` returns `{ saved }`; `{ action: submit, answers? }` and `{ action: mark, marks }` return `{ attempt }`. 30 a minute for each action. |
| `GET /api/roast?submission=<id>` | owner of the submission | `{ lines, clean, note? }`. 30 an hour. |
| `POST /api/lessons/[id]/explain` | user | Body `{ text, gotIt, via? }`; 60 a minute, and 10 a minute for the AI-marked ones. |
| `GET /api/admin/papers` | admin | `{ papers }`, all of them. |
| `POST /api/admin/papers` | admin | Creates an unpublished paper, 201 `{ paper }`; 409 for a taken slug. 60 a minute. |
| `GET /api/admin/papers/[id]` | admin | `{ paper }`. |
| `PUT /api/admin/papers/[id]` | admin | Replaces the fields and the whole ordered question list (a question with an `id` is updated, one without is created, one missing is deleted); returns `{ paper }`. A paper with no questions cannot be published. 60 a minute. |
| `DELETE /api/admin/papers/[id]` | admin | Deletes the paper, its questions and its attempts; `{ ok }`. 60 a minute. |
| `POST /api/admin/papers/drafts` | admin | Generates drafts, 201 `{ stored, dropped }`. 2 a minute. |
| `GET /api/admin/papers/drafts?status&paperId&cursor` | admin | `{ items, nextCursor }`. |
| `PATCH /api/admin/papers/drafts/[id]` | admin | Body `{ action: approve, edit? }` or `{ action: reject }`; returns `{ id, status, questionId }`. |

`POST /api/play/prompts/[id]`, which already existed (Section 14), takes the Duet and Stitch answers, including a typed Stitch correction.

### Screens

- `/chart`: the subjects (`src/components/chart/`): follow and unfollow, topics with links to each topic's test, and links to past papers and mock exams.
  The follow button is disabled at the cap, and its message tells the learner to unfollow one subject before following another.
- `/chart/pyqs?tree=<slug>`: the paper list; `/chart/pyqs/[slug]`: the paper with Print and the attempt button; `/chart/pyqs/attempt/[id]`: the runner, the review and the self-marking step (`src/components/papers/`, `src/lib/papers/usePaperAttempt.ts`, which autosaves 800 ms after the last edit and retries after 4 seconds).
- `/chart/mock`: the mock list with the sprint card; `/chart/mock/attempt/[id]`: the sitting runner for a mock, a boss and a sprint; `/chart/mock/sprint/[attemptId]`: the misses sheet (`src/components/mock/`, `src/lib/assessments/useSittingRunner.ts`).
- The skill map shows the boss row of a branch (`src/components/trace/BranchBoss.tsx`, read by `SkillMap.tsx`).
- `/admin/papers`, `/admin/papers/new`, `/admin/papers/[id]` and `/admin/papers/drafts`: the editor and the review queue (`src/components/admin/papers/`).
- The Duet and Stitch cards are in `src/components/play/cards/`, the roast panel is `src/components/prove/RoastPanel.tsx`.

### Rules for future work

1. Practice questions never enter a proving test, and proving questions never enter a mock, boss or sprint.
   `practice: false` is what the node test deals; `mockPool` demands `practice: true`.
2. AI text reaches learners only through approval.
   A draft is a `QuestionDraft` until an admin approves it; nothing else may write an AI question into `Question`.
3. A practice paper is never labelled as a college exam, and a paper with a `NORTH_PRACTICE` source has no year.
4. A re-seed overwrites the seeded paper text, keys and marks.
   A seeded paper is owned by its data file in `prisma/seeds/data/papers/`, so a correction goes there, not in the admin screen.
   A re-seed keeps the `published` flag of an existing paper and removes surplus questions only when the paper has no attempts.
5. Solutions stay closed while an attempt is running: no key, explanation or rubric in an attempt that is not graded, and a 409 on `?solutions=1` during one.
6. Never dim an unproven node.
   Any new code that writes `dimmedAt` must check that the learner passed the node.
7. A clock is the server's: the deadline is stored, the grace is 10 seconds, and every read and write of an attempt must run the lazy close first.
8. Every read of a tree, paper or attempt goes through `readableTrees` and `readablePapers`, and answers 404 when the caller may not read it.
9. A mock, a sprint and a paper pay no XP; a boss pays once.
   A client never sends an amount.
10. A new boss is one more entry in `BOSSES`, and the branch must exist in a readable tree.
11. Every new table needs `ENABLE ROW LEVEL SECURITY`, as the two migrations do.

### Migrations and seeding

- Production needs `npm run db:deploy` (or the build, which runs `prisma migrate deploy`) for the two migrations, then `npm run db:seed` for the six subjects, their questions and the six papers.
  The seed order is skills, questions, subjects, then papers.
  Without the seed, `/chart` lists no subjects and mocks, sprints and bosses are "not ready yet".
- A new subject tree is created unpublished and published once it is fully seeded; an existing tree keeps its `published` flag.
- The seeded question bank is owned by the seed, so re-seeding overwrites an edit to a seeded question.

### Code and tests

Tests are `npm test` (unit), `npm run test:db` (database, needs `npm run db:up`) and `npm run test:e2e` (browser).
Unit tests for this section: `src/lib/assessments/sitting.test.ts`, `src/lib/subjects/logic.test.ts`, `src/lib/papers/form.test.ts`, `logic.test.ts` and `schemas.test.ts`, `src/lib/play/roast.test.ts`, `src/lib/play/items-nor.test.ts`, `src/lib/lessons/voice.test.ts`, and the data tests `prisma/seeds/data/subjects/subjects.test.ts` and `prisma/seeds/data/papers/papers.test.ts`.
Database tests: `src/app/api/subjects/subjects.db.test.ts`, `src/app/api/mocks/mocks.db.test.ts`, `src/app/api/boss/boss.db.test.ts`, `src/app/api/sprint/sprint.db.test.ts`, `src/app/api/papers/papers.db.test.ts`, `src/app/api/admin/papers/drafts/drafts.db.test.ts`, `src/app/api/roast/roast.db.test.ts`, `src/app/api/play/nor.db.test.ts`, `src/app/api/lessons/practice.db.test.ts`, `src/lib/skills/access.db.test.ts`, `src/test/db/seed-subjects.db.test.ts` and `src/test/db/seed-papers.db.test.ts`.
Browser specs for these screens are in `e2e/`: `chart-subjects`, `chart-papers`, `chart-mock` (the sprint and its misses sheet), `admin-papers` and `play-wave3`.
No browser spec covers a Branch boss sitting.

### Known limits and shortcuts

- `listSubjects` reads at most 100 subjects before it puts the followed ones first, so a followed subject past 100 would not be listed.
- The paper client saves on exit with a keepalive request, and browsers cap that body at 64 KB, so a very long attempt may not be saved by it; the debounced saves cover it.
- The recall candidate query loads every eligible question id; that is fine for a bank of thousands.
- The roast scanner reads a `/` after `)` or `}` as division, does not understand comments inside `${ }`, blanks a template nested more than 20 deep to the end of the file, and does not check class or object methods, only `function` and `=> {`.
- The subjects seeder does not retire a topic that is dropped from the data; do that by hand.
- Self-marking is the learner's own; nothing checks it, and it never counts toward `score`.
- The sprint's likeliest topics come from the questions of the papers in the database, so a subject with no papers falls back to its first 3 topics.

### Not in this section yet

- Real college exam papers: only the six North practice papers are seeded.
- A topic page for the nodes of a subject: a topic links to its test only.
- More than one boss: `BOSSES` has one entry, the `core` branch of the `web-development` tree.

### College content: a college's own subjects and past papers

Layer 4 lets the staff of a college keep that college's own subject trees and past papers.
Staff are an ACTIVE `TEACHER` or `COLLEGE_ADMIN` of an APPROVED college, or a platform admin.
The migration is `20261215000300_college_trees`.

**Who may write.**
Every route calls `requireCollegeStaff(slug, write)` in `src/lib/skills/college-staff.ts`, in this order:
- signed out is 401 (`requireUser`);
- no college with that slug is 404;
- not active staff of that college (`requireCollegeRole`, which a platform admin always passes) is 403 while the college is APPROVED, and 404 while it is not, so nobody outside learns that a pending or rejected college exists;
- staff of a college that is not APPROVED get 403 ("This college is not approved yet.");
- a write (not a GET) then spends the rate limit `college-content:<user id>`, 30 a minute, 429 after that.

**Routes** (all under `/api/colleges/[slug]/content`):

| Route | What |
|---|---|
| `GET /trees` | `{ trees }`: the college's own trees, published or not, as the admin sees them. |
| `POST /trees` with `{ action: 'create', tree: { slug, name, description, category } }` | Creates an unpublished tree, 201 `{ tree }`. The body is strict. 409 for a taken slug or the cap. |
| `POST /trees` with `{ op, ... }` | One change, returns `{ trees }`. Ops: `tree.update` (`id`, `data` with any of `name`, `description`, `category`, `published`), `branch.create` (`data` with `treeId`, `slug`, `name`, `description`), `branch.update` (`id`, `data` with `name`, `description`), `node.create` (`data` with `treeId`, `slug` and the topic fields), `node.update` (`id`, `data`), `node.retire` (`id`, `retired`), `node.setPrerequisites` (`id`, `prerequisiteIds`, at most 50). Any other `op` is 403 before the shape is read. |
| `GET /papers` | `{ papers }` of this college only. |
| `POST /papers` | Body of the admin paper create (`slug`, `treeSlug`, paper fields); 201 `{ paper }`. |
| `GET`, `PUT`, `DELETE /papers/[id]` | One paper of this college, update, delete. |

The topic fields are `name` (160), `description` (600), `whyNow` (600 or null), `branchId` or null, `difficulty`, `estimatedHours` (0.5 to 500) and `topics` (20 points of 80 characters).
Units are branches.
Every id from a request is looked up with the college's id as well, so another college's tree, a platform tree and a missing one all answer 404.
A paper's `source` is replaced with `COLLEGE_EXAM` whatever the client sent.
A paper is created on a published subject of the platform or of this college; anything else is 404.

**Slugs.**
The stored slug of a tree or paper is `<college slug>-<typed>`, made by `namespacedSlug`.
The typed part is checked against the full length: a tree slug is at most 64 characters stored (`MAX_TREE_SLUG`), a paper slug at most 80 (`MAX_PAPER_SLUG`).
A longer one is 400 with the room left, and a college whose own slug leaves no room gets 400 too.
Unit and topic slugs are made by the screens from the name plus a short suffix (`innerSlug`).

**What staff cannot set.**
The staff schemas have no `xp` and no `passPercent`, and a body that carries them has them dropped.
A new topic gets 0 XP (`COLLEGE_NODE_XP`) and a 70 percent pass mark (`DEFAULT_PASS_PERCENT`).
An update never touches either.
Staff cannot set `kind`, `ownerType` or `collegeId` either: a tree is always a `SUBJECT` owned by the college and created unpublished.
Publishing a tree with no live topic is 409.

**Caps.**
At most 40 trees per college (`MAX_COLLEGE_TREES`) and 200 papers per college (`MAX_COLLEGE_PAPERS`), both 409.
Both are counted inside a transaction that holds an advisory lock for the college, so two requests at once cannot both pass.

**The CHECK constraint.**
`SkillTree_owner_college_check` makes `("ownerType" = 'COLLEGE') = ("collegeId" IS NOT NULL)`, so a tree is college-owned exactly when it names a college.
The migration `20261215000300_college_trees` adds it guarded, as a no-op when re-applied.

**Who can read it.**
`readableTrees` in `src/lib/skills/access.ts`: a signed-out visitor reads published platform trees only; a platform admin reads every published tree; anyone else reads published platform trees plus the published trees of the college they are an ACTIVE member of.
A PENDING member is not a member.
A draft is read through the staff routes only.
`readablePapers` in `src/lib/papers/access.ts` adds that a paper is published, on a readable tree, and either a platform paper or one of the reader's own college.
Everything else answers 404, never 403.

**Deliberately platform-only.**
- Play questions: `choiceWhere` in `src/lib/play/choice.ts` takes only live nodes of a published platform tree (`PUBLIC_TREE`), because that filter knows no reader.
- Recruiter views: `src/lib/careers/recruit.ts` counts and lists only passed skill tests on platform trees, and its skill list is platform nodes only.
- The public report in `src/lib/careers/report.ts` lists passed tests on platform trees only.
- The newsletter uses `readableTrees` for the learner, so a college node reaches only its own members.

**Screens** (`src/components/college-content/`, pages under `src/app/(platform)/(zones)/huddle/college/content/`):
- `/huddle/college/content`: `ContentHome.tsx`, the subject list (`SubjectList.tsx`, `NewSubjectForm.tsx`) and the past paper table;
- `/huddle/college/content/subjects/[id]`: `SubjectEditor.tsx` with `SubjectDetails.tsx` (rename, publish), `UnitsPanel.tsx` and `TopicsPanel.tsx` (`TopicForm.tsx`, `TopicRow.tsx`, `PrereqPicker.tsx`);
- `/huddle/college/content/papers`, `/papers/new` and `/papers/[id]`: `CollegePaperScreen.tsx`, which reuses the admin paper editor through `papersConfig.tsx`;
- `StaffGate.tsx` reads `/api/colleges/me` and shows "This page is for college staff" to anyone who is not staff; a 403 from any later call drops the page back to that state;
- the pure rules (who is staff, stored slugs, the body of each op) are in `src/lib/college-content/logic.ts`, and `CollegeView.tsx` links to the screen through `ContentLink.tsx`.

Tests: `src/lib/college-content/logic.test.ts`, `src/app/api/colleges/content.db.test.ts` and the browser spec `e2e/college-content.spec.ts`.

**Known gaps.**
- There is no cap on the number of topics in a college tree, only on trees and papers.
- A request makes one tree operation, so a change that spans several (a unit and then a topic) is several requests, and one can fail after another succeeded.
- Retiring a topic deletes its prerequisite links, both ways, for good; restoring it does not bring them back.
- A topic is retired, never deleted.

---

## 27. Final push: the report's remaining promises (2026-12-04)

Nine promises from the final report were missing or fake.
All nine are now built, each behind its own tests.

### Signed credentials

Passing a skill test issues a credential signed with Ed25519, in the shape of a W3C Verifiable Credential.
The private half of the issuer key is stored encrypted through `src/lib/crypto/secrets.ts`, so production needs `SECRETS_ENCRYPTION_KEY`.
Anyone can check a credential at its public page `/c/[id]` or its status endpoint, and the holder or an admin can revoke one with a reason.
Credentials are issued lazily, when the learner lists their own (`GET /api/credentials`) or their public profile is first viewed.
Suspected copies are listed for admins at `/admin/similarity`.

### QR code on the public profile

`/u/[username]` ends with a QR code for its own URL, drawn on the server as SVG.
The encoder in `src/lib/qr/encode.ts` is written in the repo rather than added as a package: byte mode, error correction level M, versions 1 to 10, all eight masks with the standard penalty.
It was checked by decoding its output with two OpenCV decoders, and a unit test pins one decoded symbol.

### College analytics

`/huddle/college/analytics` shows cohort progress (skills passed, test pass rates, a placement-readiness score) to college admins and teachers, and the college's published placement aggregates to every verified member.
Both can be exported as CSV.
Thapar's 2025-26 placement season is imported as aggregates only: companies, roles, CTC bands, months and branch figures, with no student named.

### Broadcast read receipts and the similarity panel

The sender of a college broadcast sees how many recipients have read it.
An admin reviewing coding submissions sees pairs of similar submissions side by side at `/admin/similarity`; similarity stays a signal and never changes a verdict.

### Two more skill tracks

Python and data science, and cloud and DevOps, are full skill trees with tests, seeded from `prisma/seeds/data/tracks/`.
The map, Prove and the test runner have a track switcher.
A skill slug that is unique across readable trees resolves without naming its tree.

### More coding challenges

16 challenges were added for 11 more skills, bringing the bank to 19 challenges across 12 skills.
Each has a whole reference program per language, kept in a test-only file and run against Piston in CI, and every starter is checked to fail as given.
Java compiles inside the 3 second limit on Piston, so `lru-cache`, `shape-areas` and `parse-request-line` offer no Java.

### The drift feed and the dive playground

drift is built on every visit from North's own data (`src/lib/drift/feed.ts`): events and open challenges under their own visibility rules, peer pass counts shown only from 3 up and never naming anyone, market and placement figures, new courses and college announcements.
dive runs code in the Piston runner through `POST /api/dive/run`: five languages, standard input, 20 runs a minute, ungraded and never stored.
Every coding challenge is a starting point, with its public view only.

### Content

- 37 free courses with North's own study notes (`Course.notes`, loaded on demand) and links to free videos, playlists and texts, plus seven free roadmaps.
- A college library: `AcademicSubject` and `AcademicResource`, with 132 Thapar subjects for years 1 to 3 and 5,412 links to notes, past papers, books and videos.
  Only links are stored, never a copy of a book, and every link must be https.
  The library is for verified members of the college.

### Not done

- The social mechanics of play wave 3: duels and Duel Hour, squads, the college league, study raid, Lantern tier, peer review and meme cards.
- Share cards and Wrapped.
- College SSO.

