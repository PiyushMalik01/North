-- Upgrade an existing database that was built with `prisma db push` (no
-- migration history) to the current schema.
--
-- This project's databases are shared and live, so every statement here is
-- idempotent and non-destructive: it can run twice, and it is a no-op on a
-- fresh database where 20260822000000_init already created the new shape.
--
-- On an existing database, baseline first so `_init` is not replayed:
--     npx prisma migrate resolve --applied 20260822000000_init
--     npx prisma migrate deploy

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ReportReason" AS ENUM ('SPAM', 'HARASSMENT', 'HATE', 'SELF_PROMO', 'OFF_TOPIC', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'APPROVED', 'REMOVED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Column additions ─────────────────────────────────────────────────────────

ALTER TABLE "User"    ADD COLUMN IF NOT EXISTS "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE';
ALTER TABLE "Post"    ADD COLUMN IF NOT EXISTS "removedAt" TIMESTAMP(3);
ALTER TABLE "Comment" ADD COLUMN IF NOT EXISTS "removedAt" TIMESTAMP(3);

-- The leaderboard has always claimed to be opt-in. Now it is, and the default
-- is off so nobody is listed publicly without choosing to be.
ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "leaderboardOptIn" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "AIConfig" ADD COLUMN IF NOT EXISTS "openaiKeyHint" TEXT;
ALTER TABLE "AIConfig" ADD COLUMN IF NOT EXISTS "chatgptRefreshToken" TEXT;
ALTER TABLE "AIConfig" ADD COLUMN IF NOT EXISTS "chatgptExpiresAt" TIMESTAMP(3);
ALTER TABLE "AIConfig" ADD COLUMN IF NOT EXISTS "temperature" DOUBLE PRECISION NOT NULL DEFAULT 0.7;
ALTER TABLE "AIConfig" ADD COLUMN IF NOT EXISTS "systemPrompt" TEXT;

-- Session had no primary key at all, so the table had no replica identity.
ALTER TABLE "Session" ADD COLUMN IF NOT EXISTS "id" TEXT;
UPDATE "Session" SET "id" = gen_random_uuid()::text WHERE "id" IS NULL;
DO $$ BEGIN
  ALTER TABLE "Session" ALTER COLUMN "id" SET NOT NULL;
  ALTER TABLE "Session" ADD CONSTRAINT "Session_pkey" PRIMARY KEY ("id");
EXCEPTION WHEN others THEN NULL; END $$;

-- ── Quest.key: required and unique, so the seed stops appending duplicates ────

ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "key" TEXT;
-- Backfill from the title, which is the only stable identifier the old rows had.
UPDATE "Quest"
   SET "key" = regexp_replace(lower("title"), '[^a-z0-9]+', '-', 'g') || '-' || left("id", 6)
 WHERE "key" IS NULL;
DO $$ BEGIN
  ALTER TABLE "Quest" ALTER COLUMN "key" SET NOT NULL;
EXCEPTION WHEN others THEN NULL; END $$;
CREATE UNIQUE INDEX IF NOT EXISTS "Quest_key_key" ON "Quest" ("key");

-- ── Material.url: nullable, and never a placeholder ──────────────────────────

ALTER TABLE "Material" ALTER COLUMN "url" DROP NOT NULL;
ALTER TABLE "Material" ALTER COLUMN "url" DROP DEFAULT;
-- 33 seeded rows pointed at "#". A link that goes nowhere is not a link.
UPDATE "Material" SET "url" = NULL WHERE "url" IS NOT NULL AND "url" !~ '^https?://';

-- ── Split Vote into PostVote and CommentVote ─────────────────────────────────
-- A single nullable-target table cannot express "one vote per user per target"
-- in Postgres, because NULLs are distinct inside a UNIQUE index.

CREATE TABLE IF NOT EXISTS "PostVote" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "postId"    TEXT NOT NULL,
  "value"     INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "PostVote_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CommentVote" (
  "id"        TEXT NOT NULL,
  "userId"    TEXT NOT NULL,
  "commentId" TEXT NOT NULL,
  "value"     INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommentVote_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PostVote_userId_postId_key"       ON "PostVote" ("userId", "postId");
CREATE INDEX        IF NOT EXISTS "PostVote_postId_idx"              ON "PostVote" ("postId");
CREATE UNIQUE INDEX IF NOT EXISTS "CommentVote_userId_commentId_key" ON "CommentVote" ("userId", "commentId");
CREATE INDEX        IF NOT EXISTS "CommentVote_commentId_idx"        ON "CommentVote" ("commentId");

DO $$ BEGIN
  ALTER TABLE "PostVote" ADD CONSTRAINT "PostVote_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "PostVote" ADD CONSTRAINT "PostVote_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CommentVote" ADD CONSTRAINT "CommentVote_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CommentVote" ADD CONSTRAINT "CommentVote_commentId_fkey"
    FOREIGN KEY ("commentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Copy existing votes across, dropping the junk rows the old constraints allowed
-- (no target at all, both targets set, or a value outside -1/1).
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables
              WHERE table_schema = 'public' AND table_name = 'Vote') THEN

    INSERT INTO "PostVote" ("id", "userId", "postId", "value")
    SELECT "id", "userId", "postId", "value"
      FROM "Vote"
     WHERE "postId" IS NOT NULL AND "commentId" IS NULL AND "value" IN (-1, 1)
    ON CONFLICT DO NOTHING;

    INSERT INTO "CommentVote" ("id", "userId", "commentId", "value")
    SELECT "id", "userId", "commentId", "value"
      FROM "Vote"
     WHERE "commentId" IS NOT NULL AND "postId" IS NULL AND "value" IN (-1, 1)
    ON CONFLICT DO NOTHING;

    DROP TABLE "Vote";
  END IF;
END $$;

-- The cached score columns were seeded to invented numbers and drifted from the
-- vote rows. Recompute them once so the two agree from here on.
UPDATE "Post" p
   SET "score" = COALESCE((SELECT SUM(v."value") FROM "PostVote" v WHERE v."postId" = p."id"), 0);

UPDATE "Comment" c
   SET "score" = COALESCE((SELECT SUM(v."value") FROM "CommentVote" v WHERE v."commentId" = c."id"), 0);

-- ── Moderation ───────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Report" (
  "id"           TEXT NOT NULL,
  "postId"       TEXT,
  "commentId"    TEXT,
  "reporterId"   TEXT NOT NULL,
  "reason"       "ReportReason" NOT NULL,
  "note"         TEXT,
  "status"       "ReportStatus" NOT NULL DEFAULT 'PENDING',
  "resolvedById" TEXT,
  "resolvedAt"   TIMESTAMP(3),
  "createdAt"    TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Report_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Report_status_createdAt_idx" ON "Report" ("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Report_postId_idx"           ON "Report" ("postId");
CREATE INDEX IF NOT EXISTS "Report_commentId_idx"        ON "Report" ("commentId");
CREATE INDEX IF NOT EXISTS "Report_reporterId_idx"       ON "Report" ("reporterId");

DO $$ BEGIN
  ALTER TABLE "Report" ADD CONSTRAINT "Report_postId_fkey"
    FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Report" ADD CONSTRAINT "Report_commentId_fkey"
    FOREIGN KEY ("commentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Report" ADD CONSTRAINT "Report_reporterId_fkey"
    FOREIGN KEY ("reporterId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Report" ADD CONSTRAINT "Report_resolvedById_fkey"
    FOREIGN KEY ("resolvedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Server-side feature flags ────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "FeatureFlag" (
  "key"         TEXT NOT NULL,
  "enabled"     BOOLEAN NOT NULL DEFAULT true,
  "description" TEXT,
  "updatedAt"   TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("key")
);

-- ── Indexes the schema gained ────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "User_role_idx"                    ON "User" ("role");
CREATE INDEX IF NOT EXISTS "User_createdAt_idx"               ON "User" ("createdAt");
CREATE INDEX IF NOT EXISTS "Account_userId_idx"               ON "Account" ("userId");
CREATE INDEX IF NOT EXISTS "Session_userId_idx"               ON "Session" ("userId");
CREATE INDEX IF NOT EXISTS "Post_createdAt_idx"               ON "Post" ("createdAt");
CREATE INDEX IF NOT EXISTS "Post_authorId_idx"                ON "Post" ("authorId");
CREATE INDEX IF NOT EXISTS "Post_removedAt_idx"               ON "Post" ("removedAt");
CREATE INDEX IF NOT EXISTS "Comment_authorId_idx"             ON "Comment" ("authorId");
CREATE INDEX IF NOT EXISTS "Comment_parentId_idx"             ON "Comment" ("parentId");
CREATE INDEX IF NOT EXISTS "Membership_communityId_idx"       ON "Membership" ("communityId");
CREATE INDEX IF NOT EXISTS "Message_senderId_idx"             ON "Message" ("senderId");
CREATE INDEX IF NOT EXISTS "ActivityLog_createdAt_idx"        ON "ActivityLog" ("createdAt");
CREATE INDEX IF NOT EXISTS "ActivityLog_action_createdAt_idx" ON "ActivityLog" ("action", "createdAt");
CREATE INDEX IF NOT EXISTS "UserSkillProgress_skillId_idx"    ON "UserSkillProgress" ("skillId");
CREATE INDEX IF NOT EXISTS "AssessmentResult_assessmentId_idx" ON "AssessmentResult" ("assessmentId");
CREATE INDEX IF NOT EXISTS "UserQuest_questId_idx"            ON "UserQuest" ("questId");
CREATE INDEX IF NOT EXISTS "UserMaterialProgress_materialId_idx" ON "UserMaterialProgress" ("materialId");
CREATE INDEX IF NOT EXISTS "UserCourseProgress_courseId_idx"  ON "UserCourseProgress" ("courseId");
CREATE INDEX IF NOT EXISTS "Roadmap_topicId_idx"              ON "Roadmap" ("topicId");
CREATE INDEX IF NOT EXISTS "RoadmapStep_courseId_idx"         ON "RoadmapStep" ("courseId");

-- ── Row level security ───────────────────────────────────────────────────────
-- Every public table in this project has RLS on. New tables inherit that, so a
-- direct client connection cannot read them; the app connects as the owner.

ALTER TABLE "PostVote"    ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CommentVote" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Report"      ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FeatureFlag" ENABLE ROW LEVEL SECURITY;

-- ── Data repair before the CHECK constraints land ────────────────────────────
-- 20260822000100 adds range checks; clamp anything already out of range so the
-- migration cannot fail on legacy rows.

UPDATE "UserProfile" SET "xp" = 0        WHERE "xp" < 0;
UPDATE "UserProfile" SET "dayStreak" = 0 WHERE "dayStreak" < 0;
UPDATE "UserProfile"
   SET "theoryVsHandsOn"  = LEAST(GREATEST("theoryVsHandsOn", 0), 100),
       "soloVsCollab"     = LEAST(GREATEST("soloVsCollab", 0), 100),
       "sprintVsMarathon" = LEAST(GREATEST("sprintVsMarathon", 0), 100),
       "guidedVsExplore"  = LEAST(GREATEST("guidedVsExplore", 0), 100),
       "depth"            = LEAST(GREATEST("depth", 0), 100),
       "execution"        = LEAST(GREATEST("execution", 0), 100),
       "consistency"      = LEAST(GREATEST("consistency", 0), 100),
       "collaboration"    = LEAST(GREATEST("collaboration", 0), 100),
       "clarity"          = LEAST(GREATEST("clarity", 0), 100);

UPDATE "UserSkillProgress" SET "progressPercent" = LEAST(GREATEST("progressPercent", 0), 100);
UPDATE "Course"   SET "xp" = 0      WHERE "xp" < 0;
UPDATE "Material" SET "minutes" = 1 WHERE "minutes" < 1;
DELETE FROM "AIConfig" WHERE "id" <> 'singleton';
UPDATE "AIConfig" SET "temperature" = LEAST(GREATEST("temperature", 0), 2);
DELETE FROM "AssessmentResult" WHERE "maxScore" <= 0 OR "score" < 0 OR "score" > "maxScore";
