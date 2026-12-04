-- Community gaps: private and college-only communities, archiving, reports
-- on chat messages, moderator removal of a message, and a daily cap on the
-- social points votes can move.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied. Two things are rewritten in place, both safely:
--   * Report's one-target CHECK now counts messageId as a third target
--     (dropped and re-added under a new name).
--   * PostVote.points and CommentVote.points are backfilled once from the
--     existing votes, so taking a vote back later takes back what it gave.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

DO $$ BEGIN
  CREATE TYPE "CommunityVisibility" AS ENUM ('OPEN', 'PRIVATE', 'COLLEGE');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

-- ── Communities ──────────────────────────────────────────────────────────────
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "visibility" "CommunityVisibility" NOT NULL DEFAULT 'OPEN';
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "collegeId" TEXT;
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "inviteCode" TEXT;
ALTER TABLE "Community" ADD COLUMN IF NOT EXISTS "archivedAt" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "Community_inviteCode_key" ON "Community"("inviteCode");
CREATE INDEX IF NOT EXISTS "Community_collegeId_idx" ON "Community"("collegeId");

SELECT pg_temp.add_constraint('Community', 'Community_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE SET NULL ON UPDATE CASCADE');
-- A private community always has a code, and nothing else has one.
SELECT pg_temp.add_constraint('Community', 'Community_invite_code_check',
  'CHECK (("visibility" = ''PRIVATE'') = ("inviteCode" IS NOT NULL))');
SELECT pg_temp.add_constraint('Community', 'Community_invite_code_format',
  'CHECK ("inviteCode" IS NULL OR "inviteCode" ~ ''^[A-Za-z0-9_-]{12,32}$'')');
-- Only a college community names a college (it may lose it if the college is deleted).
SELECT pg_temp.add_constraint('Community', 'Community_college_only_check',
  'CHECK ("visibility" = ''COLLEGE'' OR "collegeId" IS NULL)');

-- ── Chat messages: removal and reports ───────────────────────────────────────
ALTER TABLE "Message" ADD COLUMN IF NOT EXISTS "removedAt" TIMESTAMP(3);
ALTER TABLE "Report" ADD COLUMN IF NOT EXISTS "messageId" TEXT;
CREATE INDEX IF NOT EXISTS "Report_messageId_idx" ON "Report"("messageId");
SELECT pg_temp.add_constraint('Report', 'Report_messageId_fkey',
  'FOREIGN KEY ("messageId") REFERENCES "Message"("id") ON DELETE CASCADE ON UPDATE CASCADE');

ALTER TABLE "Report" DROP CONSTRAINT IF EXISTS "Report_single_target_check";
SELECT pg_temp.add_constraint('Report', 'Report_one_target_check',
  'CHECK (num_nonnulls("postId", "commentId", "messageId") = 1)');
-- One report per person per message, like posts and comments.
CREATE UNIQUE INDEX IF NOT EXISTS "Report_reporter_message_key"
  ON "Report" ("reporterId", "messageId")
  WHERE "messageId" IS NOT NULL;

-- ── Vote points and the daily cap ────────────────────────────────────────────
ALTER TABLE "PostVote" ADD COLUMN IF NOT EXISTS "points" INTEGER;
ALTER TABLE "CommentVote" ADD COLUMN IF NOT EXISTS "points" INTEGER;

-- Every existing vote gave its value to the author unless it was their own.
UPDATE "PostVote" v SET "points" = CASE WHEN v."userId" = p."authorId" THEN 0 ELSE v."value" END
  FROM "Post" p WHERE p."id" = v."postId" AND v."points" IS NULL;
UPDATE "CommentVote" v SET "points" = CASE WHEN v."userId" = c."authorId" THEN 0 ELSE v."value" END
  FROM "Comment" c WHERE c."id" = v."commentId" AND v."points" IS NULL;

ALTER TABLE "PostVote" ALTER COLUMN "points" SET DEFAULT 0;
ALTER TABLE "PostVote" ALTER COLUMN "points" SET NOT NULL;
ALTER TABLE "CommentVote" ALTER COLUMN "points" SET DEFAULT 0;
ALTER TABLE "CommentVote" ALTER COLUMN "points" SET NOT NULL;

-- A vote gives nothing, or exactly its own direction.
SELECT pg_temp.add_constraint('PostVote', 'PostVote_points_check',
  'CHECK ("points" = 0 OR "points" = "value")');
SELECT pg_temp.add_constraint('CommentVote', 'CommentVote_points_check',
  'CHECK ("points" = 0 OR "points" = "value")');

CREATE TABLE IF NOT EXISTS "SocialPointDay" (
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "gained" INTEGER NOT NULL DEFAULT 0,
    "lost" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "SocialPointDay_pkey" PRIMARY KEY ("userId","day")
);
SELECT pg_temp.add_constraint('SocialPointDay', 'SocialPointDay_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('SocialPointDay', 'SocialPointDay_counts_check',
  'CHECK ("gained" >= 0 AND "lost" >= 0)');
ALTER TABLE "SocialPointDay" ENABLE ROW LEVEL SECURITY;
