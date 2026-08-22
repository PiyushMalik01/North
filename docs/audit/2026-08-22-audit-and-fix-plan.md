# North - Full-Stack Audit and Fix Plan

Date: 2026-08-22.
Scope: the whole repository, with the emphasis the brief asked for - backend correctness, security, and anything still faked, hardcoded, or left as a placeholder.
Method: four parallel read-only audits (routes, mock data, admin/AI, seeds/schema) plus a direct read of every API route, store, and lib module.

Baseline before any change: `npx tsc --noEmit` clean, `npm run lint` 10 warnings, `npm test` 67 passing.

---

## 1. What is actually real today

Only three surfaces talk to Postgres end to end.

| Surface | Status |
|---|---|
| CMS content chain (`Topic -> Course -> Material -> Roadmap`) | Real. `GET/POST /api/content` -> `lib/content/db.ts`. |
| Huddle (rooms, posts, comments, votes, chat) | Real queries, but unauthenticated (see B-1). |
| Course/material progress + XP | Real rows, but the XP amount is chosen by the client (see B-4). |

Everything else a student sees as *their own data* - XP, streak, level, attributes, badges, leaderboard rank, activity history, completed skill nodes, dashboard tiles - is a hardcoded literal or a localStorage value seeded from a fake constant, including when they are logged in.

Twelve Prisma models have no code reading or writing them at all: `SkillTree`, `SkillNode`, `SkillPrerequisite`, `UserSkillProgress`, `Assessment`, `AssessmentResult`, `Quest`, `UserQuest`, `LearningContent`, `ActivityLog`, `VerificationToken`, and the write path of `Membership`.
`UserProfile` has 17 columns and exactly one of them (`xp`) is ever touched.

---

## 2. Findings

Severity: **C** critical, **H** high, **M** medium, **L** low.

### 2.1 Authentication and authorization

| id | sev | finding |
|---|---|---|
| A-1 | C | `src/lib/huddle/session.ts:9-23` - `getCurrentUser()` falls back to the seeded user `piyush@north.dev` when there is no session. Every huddle endpoint uses it, so an anonymous request posts, comments, votes, reads DMs and sends DMs as that real account. |
| A-2 | C | `src/app/api/ai/{connect,poll,disconnect,status}/route.ts` - no session check and no role check. Anyone on the internet can overwrite the platform's OpenAI key, complete their own OAuth device flow and bind their token, wipe the credentials, or change the global model. |
| A-3 | C | `src/app/api/ai/chat/route.ts` - no session check, no rate limit, no size or message-count cap, and `systemPrompt` is taken from the request body. It is an unmetered LLM proxy on the operator's key with a caller-controlled system prompt. |
| A-4 | H | No `src/middleware.ts` exists. Only `src/middleware.ts.bak`. Every platform route (`/dashboard`, all 13 zones, `/skills`, `/profile`, `/diagnostic`, `/codespaces`) is fully public. Verified: `GET /dashboard` returns 200 with no redirect. |
| A-5 | H | Turbopack's persistent cache in `.next/` is still emitting a middleware bundle compiled from the deleted `src/middleware.ts`. The build is not reproducible: this machine ships a gate, a fresh clone ships none. |
| A-6 | H | `src/lib/auth.ts:54-66` - `token.role` is only read from the DB on `signIn`/`signUp`. A demoted admin keeps admin access until the JWT expires; a promoted user does not get it. Both the admin layout and `/api/content` trust this claim. |
| A-7 | H | `src/lib/auth.ts:16` - `pages.newUser: '/profile/setup'` does not exist. Every first-time Google sign-in lands on a 404. Credential signup goes to `/onboarding` instead, so the two paths disagree. |
| A-8 | M | `src/app/api/huddle/threads/[id]/messages/route.ts` - GET and POST never check that the caller participates in the thread. Any user can read and write any DM by id. Same for `.../read`. |
| A-9 | M | `src/app/api/auth/register/route.ts` - no email format validation, no normalization (so `A@b.com` and `a@b.com` become two accounts and login is case-sensitive), no rate limit, no `UserProfile` created, and a non-string password bypasses the length check and 500s. |
| A-10 | M | `prisma/seed-platform.ts:32-53` - `DEMO_PASSWORD = 'north1234'` is bcrypt-hashed onto six accounts including `admin@north.dev` with `role: ADMIN`, and printed to stdout. Anyone who runs the seed against a reachable database owns the admin panel, which owns the API-key store. |
| A-11 | M | `src/app/admin/layout.tsx` redirects after the RSC stream opens, so an unauthenticated `GET /admin` answers 200 with `<title>Admin Overview</title>`. No admin data leaks, but crawlers and no-JS clients see a 200. |

### 2.2 Data integrity

| id | sev | finding |
|---|---|---|
| B-1 | C | `src/app/api/progress/route.ts:63-155` - `xp` and `amount` come from the request body and are applied as raw `increment`. `{"op":"addXp","amount":999999999}` self-awards unlimited XP. `completeCourse` is not checked against whether the course's materials are actually complete. |
| B-2 | H | `src/app/api/huddle/vote/route.ts:14-16,33-35` - the read that computes the score delta happens outside the transaction. Two concurrent votes both read `existing = null`, both increment, and the score inflates past the number of vote rows. |
| B-3 | H | `prisma/schema.prisma:423-436` - `Vote` uses `@@unique([userId, postId])` and `@@unique([userId, commentId])` over nullable columns. Postgres treats NULLs as distinct, so neither constraint binds the half of the table it is meant to guard; unlimited `(userId, NULL, NULL)` rows are legal, a row with *both* targets set is legal and double-counts, and `value` has no CHECK so a `5` permanently corrupts `Post.score`. |
| B-4 | H | `Post.score`/`Comment.score` are denormalized counters with no reconciliation. `Vote` cascades on user/post/comment delete without decrementing, so scores drift permanently. The seed writes scores (42/88/27) that never matched the one vote row it creates. |
| B-5 | H | `src/store/contentStore.ts` - the client generates the primary key (`uid('t')`) and sends it as the row id, and optimistic edits are never rolled back when the server rejects. The admin sees "saved" content that does not exist. `hydrate()` sets its guard flag and never clears it on failure. |
| B-6 | M | `src/lib/content/db.ts` - `mutateContent` casts raw `unknown` straight into Prisma (`data.tags as string[]`). Wrong types reach the driver and 500. `sortOrder` is never set on create so all rows are 0 and the CMS ordering is meaningless. The roadmap step rewrite is `deleteMany` then `createMany` outside a transaction. |
| B-7 | M | `src/app/api/huddle/{posts,threads/[id]/messages}/route.ts` - keyset pagination uses `createdAt` alone, which is not unique. The seed stamps sibling comments with an identical timestamp, so rows are silently skipped across page boundaries. |
| B-8 | M | `src/app/api/huddle/comments/route.ts` - `postId` and `parentId` are not validated, so a comment can be nested under a parent belonging to a different post. |
| B-9 | M | `prisma/seed-huddle.ts:46-53` and `prisma/seed-platform.ts:56-61` - unguarded global `deleteMany()` across eight and five tables. Running a seed against production wipes every real post, comment, vote, DM, membership, and all content. The content wipe cascades into `UserMaterialProgress`/`UserCourseProgress` while leaving `UserProfile.xp` intact, so XP survives work the database no longer believes happened. |
| B-10 | M | `prisma/seed.ts:115-124` - quests use `create`, not `upsert`, and `Quest` has no unique column, so every re-run appends five more. |
| B-11 | M | `tsx` is not in `dependencies` or `devDependencies`, so all three `db:seed*` scripts fail on a clean `npm ci`. There is also no `prisma.seed` hook, so `prisma db seed` and `migrate reset` do nothing. |
| B-12 | H | `prisma/migrations/` does not exist. Schema is applied with `db push` (unversioned DDL, implicit data loss) and `npm run build` never runs `migrate deploy`, so a deploy can ship code against an unmigrated database. Raw-SQL constraints (needed for B-3) are currently impossible. |

### 2.3 Missing indexes

`Post.createdAt` (the global feed's only sort, currently a full scan), `Post.authorId`, `Comment.authorId`, `Comment.parentId`, `Vote.postId`, `Vote.commentId`, `Membership.communityId`, `Message.senderId`, `Account.userId`, and the trailing column of every `@@unique([userId, x])` progress table.
`Session` has no `@id` at all, so the Postgres table has no primary key.

### 2.4 Secrets and error handling

| id | sev | finding |
|---|---|---|
| S-1 | H | `AIConfig.openaiApiKey` and `AIConfig.chatgptAccessToken` are stored as plaintext. A database read, backup, or console session yields a live OpenAI key. |
| S-2 | H | `GET /api/ai/status` is unauthenticated and returns `key.slice(0,5) + '...' + key.slice(-4)` - the first five and last four characters of a live secret, to anyone. |
| S-3 | H | `src/app/api/ai/{chat,poll,connect}/route.ts` relay raw upstream and provider error bodies to the client. OpenAI errors echo partial keys and request ids; a Prisma failure can surface connection detail. |
| S-4 | M | `POST /api/ai/disconnect` clears *both* credentials from inside its `catch` block and returns `{success:true}`, so a malformed body destroys the AI configuration and reports success. |
| S-5 | M | `PATCH /api/ai/status` returns HTTP 200 with a normal-looking body on failure. Five paths in `/api/ai/poll` return 200 with `status:'error'`. |
| S-6 | M | `/api/content` and `/api/progress` use bare `catch { }` with no logging, so every CMS write failure vanishes without a trace. |
| S-7 | M | The ChatGPT OAuth path receives `code_verifier` from the remote instead of generating it locally (which defeats PKCE), parses `id_token` without verifying its signature, and unconditionally overwrites the admin's configured model with `gpt-5.2`. No refresh token is stored, so the connection dies silently at expiry. |
| S-8 | M | `src/lib/ai/constants.ts` hardcodes the Codex CLI's OAuth client id and ChatGPT's private `backend-api/codex/responses` endpoint. Undocumented, unversioned, and not a supportable integration path. |
| S-9 | L | `sanitizeToAscii` silently strips every `{{...}}` span from user messages - on a platform that teaches templating. |

### 2.5 Admin panel: controls that do nothing

There is no `/api/admin/*` route at all. Only `/admin/content` is real.

| Control | Reality |
|---|---|
| Promote to admin / Make teacher (`UsersTable.tsx:66`) | Local `useState` + a success toast. Nothing persists. |
| Suspend / Reactivate (`UsersTable.tsx:72`) | Same. There is no `status` column to suspend into. |
| Moderation Approve / Remove (`ModerationQueue.tsx:120,125`) | Same. There is no `Report` model and no `removed` flag on `Post`/`Comment`. |
| Maintenance mode (`SystemPanel.tsx:68`) | Writes a flag to **localStorage**, per browser. The card claims "non-admin access is restricted"; nothing anywhere enforces it. |
| Zone feature flags x9 (`SystemPanel.tsx:73`) | localStorage, per browser. Only hides nav tabs; the routes stay reachable by URL. |
| `nor - AI` Save (`AiSettings.tsx:65`) | Writes provider/model/temperature/system prompt to localStorage. Nothing reads them. The real `AIConfig` table never sees any of it. |
| Content "Reset to seed" (`ContentManager.tsx:29`) | Resets the local store only and toasts success; the DB is untouched and the next load restores the old data. |
| Health cards, KPIs, "Database: degraded" banner | Literal JSX. They will keep claiming the database is offline when it is healthy. |

`AIConnectionPanel.tsx` - the only component that talks to the real AI endpoints - is imported by nothing.
`/admin/ai` renders the localStorage-only `AiSettings` instead.
The zone descriptions in `SystemPanel.tsx:23-33` also contradict `components/nest/zones.ts` for seven of nine zones.

### 2.6 Fabricated user-facing data

`src/store/progressStore.ts:45-63` initialises every visitor - signed in or not - with `xp: 2340`, `streakDays: 7`, three completed nodes, two earned badges, and a full attribute radar.
`hydrate()` overwrites only `xp`, `completedMaterialIds`, `completedCourseIds`, so the rest of the fiction survives login.
The store persists to a single `north-progress` localStorage key with no user namespacing, so on a shared browser one account inherits another's progress.
Six of eleven mutators (`completeNode`, `passAssessment`, `toggleQuestStep`, `claimQuest`, `toggleSavedDrift`, `earnGleam`) never write through to the server at all.

The whole nest dashboard is literal: the 7-day streak prose, "540 xp / 4 proofs / 3 dives", "12 proven / 25 total", "03:45h in dive", the activity chart's bezier path, "274 in your flock", and six course cards with invented learner counts and star ratings that do not correspond to any real `Course` row.
`/perch` ranks eight fake users from `data/platform/admin.ts` and hardcodes `MY_EMAIL = 'piyush@north.dev'` to decide which row is "you".
`/profile` is entirely hardcoded down to "Student Name", "student@college.edu", "Current Streak: 3 days" (which contradicts the 7 shown everywhere else), and a stale note saying editing arrives "once authentication is connected".
`/halo` renders `mockPlayer.northStar` as the signed-in user's goal.
`curriculum.ts:989` and `skill-trees/web-development.ts:242` each ship a `mockUserProgress` map marking skills complete for every visitor.

### 2.7 Routes

| id | sev | finding |
|---|---|---|
| R-1 | H | `/settings` is linked from the icon rail and the topbar - present on every internal screen - plus the dashboard profile rail. The route does not exist. |
| R-2 | H | `notFound()` answers **HTTP 200** because the root layout flushes `<head>` before the 404 resolves. `/api/does-not-exist` and `/_next/static/nope.js` both return a full HTML document with a 200. |
| R-3 | M | The zone catch-all sits at the origin root (both enclosing groups are parenthesised) and `activeZone` matches on `startsWith(href + '/')`, so `/trace/typo` and `/dashboard/garbage` silently render a zone stub instead of 404ing. |
| R-4 | M | 13 nav destinations resolve only to a placeholder stub: `/trace/roadmap`, `/trace/notes`, `/dive/sandbox`, `/prove/logic`, `/prove/quiz`, `/field/market`, `/field/firms`, `/chart/plan`, `/chart/pyqs`, `/chart/mock`, `/halo/trail`, `/halo/stats`, `/halo/crest`. They are rendered as real tabs. |
| R-5 | M | `ROUTES` in `src/constants/index.ts` has zero consumers and six entries pointing at routes that do not exist, while omitting every zone that does. `CLAUDE.md` instructs contributors to maintain it. |
| R-6 | M | `sitemap.ts` advertises 12 authenticated app screens to crawlers and omits every public page (`/blog`, `/skills`, 50 SSG skill pages). `robots.ts` allows everything including `/admin` and `/api`. |
| R-7 | M | `/codespaces` and `/dive` are two independent Monaco IDEs for the same feature; `zones.ts` literally describes dive as "codespaces". |
| R-8 | M | Orphans: `/profile`, `/admin`, `/intro`, `/skills`, `/skills/[slug]`, `/diagnostic` are unreachable from the app nav. `/skills` is also a dead end internally - the tree's node components contain no links at all and the detail panel's CTA has no `onClick`. |
| R-9 | L | There is no reachable logout control. The only `signOut` call lives in `components/nest/TopNav.tsx`, which nothing renders. |
| R-10 | L | Placeholder `href="#"` on the PYQ download button and five footer links. All 33 seeded materials have `url: '#'`, and `Material.url` defaults to `'#'` in the schema, so "learning" a course is ticking boxes with nothing behind them. |

### 2.8 Dead code

`src/store/{authStore,skillStore,uiStore}.ts`, `src/lib/api/client.ts` (the Axios client `CLAUDE.md` says all API calls go through - zero imports), `src/data/menuData.ts`, `src/components/platform/Sidebar.tsx`, `src/components/nest/{Shell,TopNav,SubPill,NestHome,PolarScene}.tsx`, `src/components/nest/rail/*`, five of seven `nest/cards/*`, all eight `components/game/*`, all six `components/app/ui/*`, `components/admin/{AIConnectionPanel,ApiKeyCard,ModelCard,OAuthCard}.tsx`, and `components/shared/OverlayMenu.tsx`.

### 2.9 Documentation drift

`GOALS.md` still says "Database - none / Authentication - none / Backend API - none".
`CLAUDE.md` describes a project with a landing page and a CodeSpaces prototype, no Prisma, no NextAuth, no zones, no admin, no huddle, and points at a NestJS backend on `localhost:3001` that does not exist.
`.env` documents `OPENAI_API_KEY` and `OPENAI_MODEL`, neither of which any code reads.

---

## 3. The fix plan

Ordered so that each phase leaves the tree green (`tsc`, `lint`, `test`).

### Phase 1 - Shut the holes (backend, security)

1. Shared route infrastructure: `lib/api/errors.ts` (one envelope, correlation-id logging, never relay upstream detail), `lib/api/guard.ts` (`requireUser` / `requireAdmin`, no demo fallback), `lib/api/rate-limit.ts`, `lib/crypto/secrets.ts` (AES-256-GCM envelope encryption).
2. Delete the demo-user fallback; every huddle endpoint returns 401 when anonymous. Authorize thread participation on read, write, and read-receipt.
3. Restore a single authoritative `src/middleware.ts` with deny-by-default protection over the whole app surface; delete `middleware.ts.bak`; clear `.next` so the cache ghost stops shipping.
4. Refresh `token.role` from the database on a short TTL and hard-stop suspended accounts at sign-in and on every request.
5. Gate all `/api/ai/*` behind ADMIN. Rework `/api/ai/chat`: server-owned system prompt selected by id, message-count and length caps, per-caller rate limit, generic errors.
6. Encrypt provider credentials at rest; return only a boolean plus a non-reversible label from status.
7. `/api/progress`: derive every XP amount server-side from `Course.xp`, verify course prerequisites (all materials complete) before awarding, make each op a single transaction, drop the client-supplied `addXp`.
8. Zod-validate every endpoint body. Server-generate all primary keys.
9. Fix `pages.newUser`; harden `/api/auth/register` (zod, lowercase email, rate limit, create `UserProfile`, correct 409).

### Phase 2 - Schema and migrations

10. Add `User.status`, `Report`, `Post.removedAt`/`Comment.removedAt`, `Quest.key @unique`, `FeatureFlag`, and `AIConfig.{temperature,systemPrompt,chatgptRefreshToken,chatgptExpiresAt}`.
11. Baseline `prisma/migrations/` offline with `prisma migrate diff`, then a second migration carrying the raw SQL that Prisma cannot express: partial unique indexes and XOR/value CHECKs on `Vote`, plus every missing index from 2.3.
12. Add `prisma migrate deploy` to the build, add `tsx`, wire the `prisma.seed` hook, and make `prisma.config.ts` fail with a readable message instead of a non-null assertion.
13. Rewrite the seeds: one idempotent entrypoint, upsert instead of global `deleteMany`, password from the environment, and a hard refusal to run against production.

### Phase 3 - Build the backend that the admin panel pretends to have

14. `/api/profile` and `/api/onboarding` - persist the computed onboarding profile into `UserProfile` and make `/profile` and `/halo` read it.
15. `/api/admin/users` - real list, role change, suspend/reactivate, with self-demotion and last-admin guards.
16. `/api/admin/stats` and `/api/admin/health` - real counts and real probes; anything with no source is removed rather than faked.
17. `/api/admin/flags` - server-side feature flags and maintenance mode, enforced in middleware for every non-admin.
18. `/api/admin/moderation` + `POST /api/huddle/report` - real reports, real removal, removed content filtered out of every feed query.
19. Community join/leave, message polling, and `ActivityLog` writes on real events, feeding a server-computed `dayStreak`.
20. Replace `/admin/ai` with a panel bound to the real endpoints.

### Phase 4 - Delete the fiction

21. Zero-initialise `progressStore`, namespace its storage per user, hydrate from the server, and write through every mutator that has a server counterpart.
22. Replace the dashboard, `/halo`, `/perch`, and `/profile` literals with derived values.
23. Fix `/settings`, the `href="#"` controls, `ROUTES`, `robots.ts`, `sitemap.ts`, and the 404 status.
24. Remove the dead modules listed in 2.8 and refresh `CLAUDE.md` / `GOALS.md`.

---

## 4. Status

Phases 1 to 4 are implemented. Verification after the work: `tsc --noEmit` clean, `eslint` 0 errors (3 pre-existing `exhaustive-deps` warnings in the GSAP hooks, down from 10 problems), 131 tests passing (up from 67), `next build` succeeds and the 50 `/skills/*` pages still prerender.

Not done, and why:

- R-2 (`notFound()` answering HTTP 200) was listed as fixed in an earlier pass but
  was not. Verified against a production build: the cause is not the `<head>` in
  the root layout, as the finding above guesses.
  It is `src/app/loading.tsx`, a root-level `loading.tsx` that wraps the entire
  app in a Suspense boundary, so the shell streams with a 200 before any page can
  resolve to a 404.
  That file is now removed and must not come back: put a `loading.tsx` in a
  subtree that needs one, never at the app root.
  Unmatched `/api/*` paths were a second, separate case - they fell through to the
  page tree and answered HTML.
  `src/app/api/[...path]/route.ts` now returns a JSON 404 for those.
  `/_next/static/*` misses still answer 200; that path is served by Next's own
  static handler, before any application code runs.

- The 13 stub zones (R-4) are new product surfaces, not defects. They are catalogued above and left stubbed.
- The three competing skill-tree datasets (3.1) need a product decision about which one wins before they can be merged into `SkillNode`.
- `prove`, `spark`, `drift`, `flare`, `ping`, `chart` and `field` still read from `src/data/platform/*`. Their content is authored, not user data, so it is honest as a static catalogue — but assessment *results* and quest claims stay client-local until `Assessment`/`Quest` get write paths.
- Migrations are written but **not applied**. This worktree has no database credentials, and the target is a shared live Supabase project. Run the baseline procedure in `prisma/migrations/README.md`.
- `tsx` was added to `devDependencies` (it was missing entirely, so every seed script failed on a clean `npm ci`). `npm install` has not been run: `node_modules` is shared with the main checkout and two other active worktrees.

### Explicitly out of scope

Building the 13 stub zones (R-4) is new product work, not a defect fix; they are catalogued above and left stubbed.
Reconciling the three competing skill-tree datasets into `SkillNode` (3.1) is a content migration that needs a product decision about which dataset wins.
Migrations are generated but **not applied** - this worktree has no database credentials, and applying DDL to the live Supabase project is the operator's call.
