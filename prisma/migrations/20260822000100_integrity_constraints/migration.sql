-- Constraints Prisma's schema language cannot express.
--
-- Applied after the baseline so the data model is enforced by the database, not
-- only by application code. Every statement is guarded: these databases are
-- shared and long-lived, and a half-applied migration must be re-runnable.
--
-- 20260822000050 repairs any out-of-range legacy data first, so nothing here
-- can fail on rows that predate the constraint.

CREATE OR REPLACE FUNCTION pg_temp.add_check(tbl text, name text, expr text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I CHECK (%s)', tbl, name, expr);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Votes ────────────────────────────────────────────────────────────────────
-- A vote is -1 or 1. Anything else silently corrupts the cached score columns,
-- which are maintained with `increment` and never recomputed.
SELECT pg_temp.add_check('PostVote',    'PostVote_value_check',    '"value" IN (-1, 1)');
SELECT pg_temp.add_check('CommentVote', 'CommentVote_value_check', '"value" IN (-1, 1)');

-- ── Reports ──────────────────────────────────────────────────────────────────
-- A report targets exactly one of a post or a comment. Nullable columns plus a
-- UNIQUE index cannot express this (NULLs are distinct in Postgres), so it is a
-- CHECK plus two partial unique indexes.
SELECT pg_temp.add_check(
  'Report', 'Report_single_target_check',
  'num_nonnulls("postId", "commentId") = 1'
);

SELECT pg_temp.add_check(
  'Report', 'Report_resolution_complete_check',
  '("status" = ''PENDING'' AND "resolvedAt" IS NULL)
   OR ("status" <> ''PENDING'' AND "resolvedAt" IS NOT NULL)'
);

-- One report per person per target.
CREATE UNIQUE INDEX IF NOT EXISTS "Report_reporter_post_key"
  ON "Report" ("reporterId", "postId")
  WHERE "postId" IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS "Report_reporter_comment_key"
  ON "Report" ("reporterId", "commentId")
  WHERE "commentId" IS NOT NULL;

-- ── Progress / gamification ──────────────────────────────────────────────────
SELECT pg_temp.add_check('UserProfile', 'UserProfile_xp_check',     '"xp" >= 0');
SELECT pg_temp.add_check('UserProfile', 'UserProfile_streak_check', '"dayStreak" >= 0');

-- The onboarding axes and attribute axes are 0-100 scales.
SELECT pg_temp.add_check(
  'UserProfile', 'UserProfile_axes_range_check',
  '"theoryVsHandsOn"  BETWEEN 0 AND 100 AND
   "soloVsCollab"     BETWEEN 0 AND 100 AND
   "sprintVsMarathon" BETWEEN 0 AND 100 AND
   "guidedVsExplore"  BETWEEN 0 AND 100 AND
   "depth"            BETWEEN 0 AND 100 AND
   "execution"        BETWEEN 0 AND 100 AND
   "consistency"      BETWEEN 0 AND 100 AND
   "collaboration"    BETWEEN 0 AND 100 AND
   "clarity"          BETWEEN 0 AND 100'
);

SELECT pg_temp.add_check(
  'UserSkillProgress', 'UserSkillProgress_percent_check',
  '"progressPercent" BETWEEN 0 AND 100'
);

SELECT pg_temp.add_check(
  'AssessmentResult', 'AssessmentResult_score_check',
  '"score" >= 0 AND "maxScore" > 0 AND "score" <= "maxScore"'
);

-- ── Content ──────────────────────────────────────────────────────────────────
SELECT pg_temp.add_check('Course',   'Course_xp_check',        '"xp" >= 0');
SELECT pg_temp.add_check('Material', 'Material_minutes_check', '"minutes" > 0');

-- A material either links out or is completed in-app. A placeholder "#" is
-- neither, and was the reason 33 seeded materials pointed nowhere.
SELECT pg_temp.add_check(
  'Material', 'Material_url_not_placeholder_check',
  '"url" IS NULL OR "url" ~ ''^https?://'''
);

-- ── AI config ────────────────────────────────────────────────────────────────
-- Enforce the singleton, so a second row can never shadow the real credentials.
SELECT pg_temp.add_check('AIConfig', 'AIConfig_singleton_check',   '"id" = ''singleton''');
SELECT pg_temp.add_check('AIConfig', 'AIConfig_temperature_check', '"temperature" >= 0 AND "temperature" <= 2');

-- ── Feed performance ─────────────────────────────────────────────────────────
-- Every feed query filters `removedAt IS NULL` and sorts by createdAt DESC.
-- Partial indexes keep those scans off removed rows entirely.
CREATE INDEX IF NOT EXISTS "Post_live_feed_idx"
  ON "Post" ("createdAt" DESC, "id" DESC)
  WHERE "removedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "Post_live_community_feed_idx"
  ON "Post" ("communityId", "createdAt" DESC, "id" DESC)
  WHERE "removedAt" IS NULL;

CREATE INDEX IF NOT EXISTS "Comment_live_post_idx"
  ON "Comment" ("postId", "createdAt" ASC)
  WHERE "removedAt" IS NULL;

-- Keyset pagination on messages uses (createdAt, id) so that rows sharing a
-- timestamp are not skipped across a page boundary.
CREATE INDEX IF NOT EXISTS "Message_thread_keyset_idx"
  ON "Message" ("threadId", "createdAt" DESC, "id" DESC);
