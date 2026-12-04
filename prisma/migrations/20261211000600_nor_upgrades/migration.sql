-- Nor upgrades: stored chat history, and the AI mark for Say it straight with
-- a rubric per prompt.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "NorRole" AS ENUM ('USER', 'ASSISTANT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "NorMode" AS ENUM ('ASSIST', 'ASSESSMENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "LearningContent"
  ADD COLUMN IF NOT EXISTS "explainRubric" TEXT[] DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "LessonExplanation"
  ADD COLUMN IF NOT EXISTS "aiScore" INTEGER,
  ADD COLUMN IF NOT EXISTS "aiFeedback" TEXT,
  ADD COLUMN IF NOT EXISTS "aiPassed" BOOLEAN,
  ADD COLUMN IF NOT EXISTS "aiMarkedAt" TIMESTAMP(3);

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "NorMessage" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "NorRole" NOT NULL,
    "content" TEXT NOT NULL,
    "mode" "NorMode" NOT NULL DEFAULT 'ASSIST',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NorMessage_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "NorMessage_userId_createdAt_idx" ON "NorMessage"("userId", "createdAt");

DO $$ BEGIN
  ALTER TABLE "NorMessage" ADD CONSTRAINT "NorMessage_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE "NorMessage" ENABLE ROW LEVEL SECURITY;
