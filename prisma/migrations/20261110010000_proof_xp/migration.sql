-- Proof-based XP: quests are verified by the server (AUTO) or by a reviewer
-- (EVIDENCE), and students submit proof for review.
--
-- Shared database: every statement is guarded and safe to re-run. UserQuest had
-- no reader or writer before this, so swapping its unique key is safe.

-- ─── Enums ───────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "QuestVerification" AS ENUM ('AUTO', 'EVIDENCE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "QuestPeriod" AS ENUM ('DAILY', 'WEEKLY', 'ONCE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SubmissionCategory" AS ENUM ('QUEST', 'PROJECT', 'OPEN_SOURCE', 'GSSOC', 'HACKATHON');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Quest and UserQuest ─────────────────────────────────────────────────────

ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "active" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "evidenceHint" TEXT;
ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "period" "QuestPeriod" NOT NULL DEFAULT 'ONCE';
ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "rule" JSONB;
ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Quest" ADD COLUMN IF NOT EXISTS "verification" "QuestVerification" NOT NULL DEFAULT 'AUTO';

ALTER TABLE "UserQuest" ADD COLUMN IF NOT EXISTS "claimedAt" TIMESTAMP(3);
ALTER TABLE "UserQuest" ADD COLUMN IF NOT EXISTS "periodKey" TEXT NOT NULL DEFAULT 'once';
ALTER TABLE "UserQuest" ADD COLUMN IF NOT EXISTS "xpAwarded" INTEGER NOT NULL DEFAULT 0;

-- One claim per quest per period, replacing one claim per quest ever.
DROP INDEX IF EXISTS "UserQuest_userId_questId_key";
CREATE UNIQUE INDEX IF NOT EXISTS "UserQuest_userId_questId_periodKey_key"
  ON "UserQuest"("userId", "questId", "periodKey");

DO $$ BEGIN
  ALTER TABLE "Quest" ADD CONSTRAINT "Quest_reward_range" CHECK ("reward" BETWEEN 0 AND 2000);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Submission ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Submission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "SubmissionCategory" NOT NULL,
    "questId" TEXT,
    "periodKey" TEXT,
    "title" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "urlKey" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "SubmissionStatus" NOT NULL DEFAULT 'PENDING',
    "reviewerId" TEXT,
    "reviewNote" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Submission_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "Submission_status_createdAt_idx" ON "Submission"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "Submission_userId_createdAt_idx" ON "Submission"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "Submission_questId_idx" ON "Submission"("questId");

DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_questId_fkey"
    FOREIGN KEY ("questId") REFERENCES "Quest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_reviewerId_fkey"
    FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Anti-abuse rules the Prisma schema language cannot express ─────────────

-- The same proof (normalised link) cannot be submitted twice in a category,
-- by anyone, unless the earlier one was rejected.
CREATE UNIQUE INDEX IF NOT EXISTS "Submission_live_proof_unique"
  ON "Submission"("category", "urlKey") WHERE "status" <> 'REJECTED';

-- At most one live submission per quest per period per student.
CREATE UNIQUE INDEX IF NOT EXISTS "Submission_live_quest_period_unique"
  ON "Submission"("userId", "questId", "periodKey")
  WHERE "questId" IS NOT NULL AND "status" <> 'REJECTED';

-- A reviewer can never approve their own work.
DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_not_self_reviewed"
    CHECK ("reviewerId" IS NULL OR "reviewerId" <> "userId");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- A decision always records who made it and when; a rejection always says why.
DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_decision_complete"
    CHECK (
      ("status" = 'PENDING' AND "reviewedAt" IS NULL)
      OR ("status" <> 'PENDING' AND "reviewedAt" IS NOT NULL AND "reviewerId" IS NOT NULL)
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_rejection_has_reason"
    CHECK ("status" <> 'REJECTED' OR length(coalesce("reviewNote", '')) > 0);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_xp_range"
    CHECK ("xpAwarded" BETWEEN 0 AND 2000 AND ("status" = 'APPROVED' OR "xpAwarded" = 0));
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Row level security ──────────────────────────────────────────────────────

ALTER TABLE "Submission" ENABLE ROW LEVEL SECURITY;
