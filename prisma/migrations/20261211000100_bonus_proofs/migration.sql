-- Bonus XP proofs: students submit links to work done outside North (a shipped
-- project, a merged pull request, GSSoC, a hackathon win) and a reviewer
-- approves or rejects them. Quests are untouched.
--
-- Shared database: every statement is guarded and safe to re-run.

-- ─── Enums ───────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "SubmissionCategory" AS ENUM ('PROJECT', 'OPEN_SOURCE', 'GSSOC', 'HACKATHON');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SubmissionStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Submission ──────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Submission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "category" "SubmissionCategory" NOT NULL,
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

DO $$ BEGIN
  ALTER TABLE "Submission" ADD CONSTRAINT "Submission_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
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
