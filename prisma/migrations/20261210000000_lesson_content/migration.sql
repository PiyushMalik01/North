-- Lesson content: who wrote a lesson, whether students can see it, a
-- say-it-in-your-own-words prompt, and the per-lesson checkpoint, feedback and
-- explanation tables.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied. Existing lessons become CURATED and PUBLISHED, as they were.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "ContentOrigin" AS ENUM ('CURATED', 'NORTH', 'AI');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ContentStatus" AS ENUM ('DRAFT', 'PUBLISHED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "LearningContent"
  ADD COLUMN IF NOT EXISTS "origin" "ContentOrigin" NOT NULL DEFAULT 'CURATED',
  ADD COLUMN IF NOT EXISTS "status" "ContentStatus" NOT NULL DEFAULT 'PUBLISHED',
  ADD COLUMN IF NOT EXISTS "explainPrompt" TEXT,
  ADD COLUMN IF NOT EXISTS "modelAnswer" TEXT,
  ADD COLUMN IF NOT EXISTS "reviewedAt" TIMESTAMP(3);

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "LessonCheckpoint" (
    "id" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "answerIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonCheckpoint_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CheckpointAnswer" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "checkpointId" TEXT NOT NULL,
    "chosenIndex" INTEGER NOT NULL,
    "correct" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CheckpointAnswer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "LessonFeedback" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "helpful" BOOLEAN NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonFeedback_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "LessonExplanation" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "gotIt" BOOLEAN NOT NULL,
    "xpAwarded" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LessonExplanation_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "LearningContent_skillId_status_idx" ON "LearningContent"("skillId", "status");
CREATE UNIQUE INDEX IF NOT EXISTS "LessonCheckpoint_contentId_key" ON "LessonCheckpoint"("contentId");
CREATE UNIQUE INDEX IF NOT EXISTS "CheckpointAnswer_userId_checkpointId_key" ON "CheckpointAnswer"("userId", "checkpointId");
CREATE INDEX IF NOT EXISTS "CheckpointAnswer_checkpointId_idx" ON "CheckpointAnswer"("checkpointId");
CREATE UNIQUE INDEX IF NOT EXISTS "LessonFeedback_userId_contentId_key" ON "LessonFeedback"("userId", "contentId");
CREATE INDEX IF NOT EXISTS "LessonFeedback_contentId_idx" ON "LessonFeedback"("contentId");
CREATE UNIQUE INDEX IF NOT EXISTS "LessonExplanation_userId_contentId_key" ON "LessonExplanation"("userId", "contentId");
CREATE INDEX IF NOT EXISTS "LessonExplanation_contentId_idx" ON "LessonExplanation"("contentId");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('LessonCheckpoint', 'LessonCheckpoint_contentId_fkey', 'FOREIGN KEY ("contentId") REFERENCES "LearningContent"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CheckpointAnswer', 'CheckpointAnswer_userId_fkey', 'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CheckpointAnswer', 'CheckpointAnswer_checkpointId_fkey', 'FOREIGN KEY ("checkpointId") REFERENCES "LessonCheckpoint"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('LessonFeedback', 'LessonFeedback_userId_fkey', 'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('LessonFeedback', 'LessonFeedback_contentId_fkey', 'FOREIGN KEY ("contentId") REFERENCES "LearningContent"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('LessonExplanation', 'LessonExplanation_userId_fkey', 'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('LessonExplanation', 'LessonExplanation_contentId_fkey', 'FOREIGN KEY ("contentId") REFERENCES "LearningContent"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "LessonCheckpoint" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CheckpointAnswer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LessonFeedback" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LessonExplanation" ENABLE ROW LEVEL SECURITY;
