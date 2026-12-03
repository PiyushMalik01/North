-- The assessment engine's tables.
--
-- A question bank per skill, the sections that make up a skill's test, one
-- attempt per sitting, and passing code submissions kept for plagiarism checks.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied. The new AssessmentType value is not used here: the seed, not
-- this migration, inserts the rows that carry it.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ────────────────────────────────────────────────────────────────────

ALTER TYPE "AssessmentType" ADD VALUE IF NOT EXISTS 'SKILL';

DO $$ BEGIN
  CREATE TYPE "AssessmentSectionKind" AS ENUM ('QUIZ', 'RAPID_FIRE', 'REASONING', 'CODING');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'PENDING_REVIEW', 'GRADED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Question" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "kind" "AssessmentSectionKind" NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "answerIndex" INTEGER,
    "explanation" TEXT,
    "rubric" TEXT[],
    "retiredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AssessmentSection" (
    "id" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "kind" "AssessmentSectionKind" NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "weight" INTEGER NOT NULL,
    "questionCount" INTEGER NOT NULL,
    "timeLimitSec" INTEGER,

    CONSTRAINT "AssessmentSection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AssessmentAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "assessmentId" TEXT NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "submittedAt" TIMESTAMP(3),
    "gradedAt" TIMESTAMP(3),
    "scorePercent" INTEGER,
    "passed" BOOLEAN,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "AssessmentAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AttemptSection" (
    "id" TEXT NOT NULL,
    "attemptId" TEXT NOT NULL,
    "kind" "AssessmentSectionKind" NOT NULL,
    "questionIds" TEXT[],
    "answers" JSONB,
    "startedAt" TIMESTAMP(3),
    "submittedAt" TIMESTAMP(3),
    "score" INTEGER,
    "maxScore" INTEGER NOT NULL,
    "feedback" TEXT,
    "confidence" DOUBLE PRECISION,
    "needsReview" BOOLEAN NOT NULL DEFAULT false,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),

    CONSTRAINT "AttemptSection_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CodeSubmission" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "challengeId" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "fingerprint" INTEGER[],
    "similarity" DOUBLE PRECISION,
    "similarToId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CodeSubmission_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "Question_key_key" ON "Question"("key");
CREATE INDEX IF NOT EXISTS "Question_skillId_kind_idx" ON "Question"("skillId", "kind");
CREATE UNIQUE INDEX IF NOT EXISTS "AssessmentSection_assessmentId_kind_key" ON "AssessmentSection"("assessmentId", "kind");
CREATE INDEX IF NOT EXISTS "AssessmentAttempt_userId_assessmentId_idx" ON "AssessmentAttempt"("userId", "assessmentId");
CREATE INDEX IF NOT EXISTS "AssessmentAttempt_status_idx" ON "AssessmentAttempt"("status");
CREATE UNIQUE INDEX IF NOT EXISTS "AttemptSection_attemptId_kind_key" ON "AttemptSection"("attemptId", "kind");
CREATE INDEX IF NOT EXISTS "AttemptSection_needsReview_idx" ON "AttemptSection"("needsReview");
CREATE INDEX IF NOT EXISTS "CodeSubmission_challengeId_idx" ON "CodeSubmission"("challengeId");
CREATE INDEX IF NOT EXISTS "CodeSubmission_userId_idx" ON "CodeSubmission"("userId");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('Question', 'Question_skillId_fkey',
  'FOREIGN KEY ("skillId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AssessmentSection', 'AssessmentSection_assessmentId_fkey',
  'FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AssessmentAttempt', 'AssessmentAttempt_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AssessmentAttempt', 'AssessmentAttempt_assessmentId_fkey',
  'FOREIGN KEY ("assessmentId") REFERENCES "Assessment"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AttemptSection', 'AttemptSection_attemptId_fkey',
  'FOREIGN KEY ("attemptId") REFERENCES "AssessmentAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AttemptSection', 'AttemptSection_reviewedById_fkey',
  'FOREIGN KEY ("reviewedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CodeSubmission', 'CodeSubmission_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Row level security ───────────────────────────────────────────────────────
-- Every public table has it on; the app connects as the owner.

ALTER TABLE "Question" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AssessmentSection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AssessmentAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AttemptSection" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CodeSubmission" ENABLE ROW LEVEL SECURITY;
