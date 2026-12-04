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
| `20261214000000_notifications` | Section 9 inbox: the `NotificationKind` enum, `Notification` (per learner, unique on learner and key so a repeat is a no-op), `Announcement` (stored once for everyone) and `AnnouncementRead`, with length CHECKs and RLS. Additive. |
| `20261214000100_study_planner` | Section 9 timetable and life planner: `UserProfile.studyMinutes` (seven weekday minute budgets, CHECK 0 to 600), `StudySession` (unique per learner, IST day and skill) and `LifeCheckpoint`, the `StudySessionStatus` and `CheckpointHorizon` enums, CHECKs and RLS. Additive. |
| `20261214000200_careers_market` | Section 12 careers dataset: the `MarketTrend` enum, `MarketRole` (demand, pay band, source, date checked), `MarketRoleSkill` (weight 1 to 3 per skill node), `Firm` and `FirmRole`, with CHECKs and RLS. Additive; the starter rows come from `npm run db:seed` and are create-only. |
| `20261214000300_public_profile` | Section 12 consent: `UserProfile.username` (unique, CHECK lower case 3 to 24), `publicProfile` and `recruiterVisible`, both default false, with a CHECK that recruiter visibility needs the public profile. Additive. |
| `20261214000400_app_theme` | Section 13: the `AppTheme` enum and `UserProfile.appTheme` (default LIGHT) and `accent` (default `ink`, CHECK against the six accents in `src/lib/theme/accents.ts`). Additive; existing learners see no change. |
| `20261214000500_newsletter` | Section 9 layer (c): `NewsletterSubscription` (learner and skill), `NewsletterIssue` (curated links and summary, DRAFT, SENDING or SENT) and `NewsletterDelivery` (one email per issue and learner; the primary key makes sending idempotent), with CHECKs and RLS. Additive. |
| `20261215000000_subjects_timed` | Section 11: `UserSubject` with RLS (the subject trees a learner follows), the `MOCK` assessment type, `Assessment.treeId` with `skillId` made optional (exactly one is set, CHECK) for a mock exam that spans a subject tree, and `AssessmentAttempt.deadlineAt` for a timed attempt. Additive. |
| `20261215000100_papers_wave3` | Section 11 layer 2: `Paper`, `PaperQuestion`, `PaperAttempt` and `QuestionDraft` with RLS (typed past papers, timed online attempts, AI practice drafts that wait for an admin), the `BOSS` and `SPRINT` assessment types with `Assessment.branchId` (the CHECK now allows exactly one of three targets: `Assessment_single_target` replaces `Assessment_one_target`), and the `DUET` and `STITCH` play kinds. Additive. |
| `20261215000200_broadcast_reminded` | Section 10: `Broadcast.remindedAt` (set when the reminder fan-out has finished) and a partial index on `remindAt` for broadcasts not yet reminded. Additive. |
| `20261215000300_college_trees` | Section 11: `SkillTree_owner_college_check`, a CHECK that a tree is college-owned (`ownerType` COLLEGE) exactly when it has a `collegeId`, for the trees a college's staff create. Additive, no data change. |
| `20261220000000_password_reset` | Forgot password: `PasswordReset` (only a SHA-256 of each token, CHECK on its format and on expiry after creation, RLS) and `User.passwordChangedAt`, which drops sessions issued before a reset. Additive. |
| `20261220000100_community_gaps` | Community gaps: `CommunityVisibility` (OPEN, PRIVATE, COLLEGE) with `Community.visibility`, `collegeId`, `inviteCode` and `archivedAt` (CHECKs tie the code to private and the college to college-only); chat message reports (`Report.messageId`, exactly-one-target CHECK, a per-reporter unique index) and `Message.removedAt`; the daily cap on vote points (`SocialPointDay`, RLS) and `PostVote.points` / `CommentVote.points`, backfilled from existing votes. Additive. |
| `20261221000000_credentials_receipts` | Signed credentials: `IssuerKey` (Ed25519, private half encrypted) and `Credential` (one per learner and skill, from one passing attempt; score CHECK 0 to 100, a revocation needs a reason), plus an index on `Notification.key` for broadcast read receipts. RLS on. Additive. |
| `20261221000100_placements` | College placement records: the `PlacementKind` enum, `PlacementSeason` (one per college and session), `PlacementCompany`, `PlacementOffer` and `PlacementBranchStat`. Aggregates only, no student named. RLS on. Additive. |
| `20261221000200_course_notes` | `Course.notes`: North's own study notes for a catalog course (Markdown). Additive. |
| `20261221000300_academic_library` | A college's study library: the `CollegeResourceKind` enum, `CollegeSubject` (unique per college and slug, year CHECK 1 to 5) and `CollegeResource` (https links only, CHECK). The Prisma models are `AcademicSubject` and `AcademicResource`, mapped to these names because the shared database already holds `Academic*` objects from another branch. RLS on. Additive. |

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
- On Vercel only the production deployment applies migrations (`buildCommand` in `vercel.json`).
  Preview deployments share the production database, so a branch build that migrated would change it before the branch is merged.
