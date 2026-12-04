# Migrations

Until now this project had no migration history at all: the schema was applied with `prisma db push`, which performs unversioned DDL with implicit data loss and offers no rollback.
`npm run build` also never applied anything, so a deploy could ship code that expected columns nobody had created.

The migrations, in order.

| Migration | Purpose |
|---|---|
| `20260822000000_init` | The full current schema. Only ever runs on an empty database. |
| `20260822000010_enable_rls` | Enables row level security on every public table, matching the convention the existing database already follows. |
| `20260822000050_upgrade_from_db_push` | Transforms an existing `db push` database into the current schema. Fully idempotent, and a no-op on a fresh one. |
| `20260822000100_integrity_constraints` | CHECK constraints, partial unique indexes, and partial feed indexes that the Prisma schema language cannot express. |
| `20260822000200_catalog` | Providers, course modules, skill tags and course prerequisites, which had reached the shared database without a migration. |
| `20261203000000_rate_limit_window` | One table that holds rate-limit counters, so limits survive serverless cold starts. |
| `20261203000100_skill_tree_model` | Tree kind and owner, branches, node rewards and rules, node-to-course links, and per-lesson progress. Additive; the tree's content comes from `npm run db:seed`. |
| `20261204000000_assessment_engine` | The question bank, test sections, attempts, attempt sections and code submissions, plus the `SKILL` assessment type. Additive; the questions and each node's test come from `npm run db:seed`. |
| `20261205000000_profile_details` | Optional personal details, avatar, saved track and weekly hours (with a CHECK) on `UserProfile`, and placement columns on `UserSkillProgress`. Columns only. |
| `20261208000000_community_completion` | Community and thread owners, a college label, `User.socialPoints`, a progress-sharing flag, automatic reports (`Report.reporterId` nullable), `Award` and `UserBlock` with RLS, and a unique index that makes `Message.clientId` a dedupe key per thread and sender (repeats are blanked first). Additive apart from the nullable `reporterId` and that one-time blanking of repeated `clientId` values (no message is deleted). |
| `20261209000000_play_layer` | The play layer: the `PlayKind` enum, `PlayPrompt`, `StackDeal`, `DailyPuzzle`, `DailyPuzzleAttempt` and `NodeMemory` with RLS, plus `UserProfile.calmMode`, `Question.practice` and `CodeSubmission.elapsedMs`. Additive. |
| `20261210000000_lesson_content` | Lesson origin and status (the `ContentOrigin` and `ContentStatus` enums on `LearningContent`, existing lessons stay CURATED and PUBLISHED), the say-it prompt, model answer and `reviewedAt`, and `LessonCheckpoint`, `CheckpointAnswer`, `LessonFeedback` and `LessonExplanation` with RLS. Additive. |
| `20261211000600_nor_upgrades` | Nor's stored chat history (`NorMessage` with the `NorRole` and `NorMode` enums, RLS), the Say it straight rubric `LearningContent.explainRubric`, and the AI mark columns on `LessonExplanation`. Additive. |
| `20261212000000_streaks_friends` | `UserProfile.longestStreak` (starts from the current streak), `streakFreezes` (0 to 2, with a CHECK) and `attributesAt`; the dim state of a recalled node (`NodeMemory.dimmedAt`, `rightInARow`); `Friendship` with RLS, one row per pair in id order, which also carries the pair's duo streak. Additive. |
| `20261212000100_ranked_sets` | `RankedEntry` with RLS (one Ranked Set per learner per IST week, with the predicted score and CHECKs on both scores), and two indexes for reads of one learner's play history by time: `DailyPuzzleAttempt (userId, createdAt)` and `PlayPrompt (userId, answeredAt)`. Additive. |
| `20261213000000_colleges` | Section 10: `College`, `CollegeDomain` (lowercase, one college per domain) and `CollegeMember` (one college per person, ACTIVE only when verified, CHECK) with the `CollegeRole`, `MemberStatus` and `MemberVerification` enums; `TeacherApplication` (one pending per person); `Event` and `EventRegistration` (audience CHECK); `Challenge`, `ChallengeSubmission` (a repository or demo link, CHECK) and `ChallengeVote`; `Doubt` and `DoubtAnswer` (one helpful answer per doubt); `Broadcast`; and `UserProfile.mentorPoints` (never negative). All new tables have RLS. Additive. |

## A fresh database

```bash
npm run db:deploy   # prisma migrate deploy
npm run db:seed
```

## An existing database (the shared Supabase project)

The tables already exist, so `_init` must be recorded as applied rather than replayed.
Baseline once, then deploy:

```bash
npx prisma migrate resolve --applied 20260822000000_init
npx prisma migrate deploy
```

`_upgrade_from_db_push` then does the real work:

- adds `User.status`, `Post.removedAt`, `Comment.removedAt`, the new `AIConfig` columns, and a primary key for `Session`;
- backfills `Quest.key` from each quest's title so the unique index can be created;
- makes `Material.url` nullable and clears the 33 rows that pointed at `"#"`;
- splits `Vote` into `PostVote` and `CommentVote`, copying valid rows across and discarding the ones the old NULL-permissive constraints allowed (no target, both targets, or a value outside -1/1);
- recomputes `Post.score` and `Comment.score` from the vote rows, which had drifted from the invented values the old seed wrote;
- creates `Report` and `FeatureFlag`, enables RLS on all four new tables;
- adds every missing index;
- clamps out-of-range legacy values so the CHECK constraints in the next migration cannot fail.

## Notes

- The database is shared across git worktrees. Assume someone else is using it: migrations here are additive and idempotent by design.
- New tables need RLS enabled, because every existing public table has it on. `_upgrade_from_db_push` and `_enable_rls` both handle this; do the same for anything added later.
- `npm run build` now runs `prisma migrate deploy` before `next build`. Use `npm run build:no-migrate` when building without database access.
