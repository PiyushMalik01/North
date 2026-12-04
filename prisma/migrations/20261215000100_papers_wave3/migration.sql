-- Section 11, layer 2: past papers (typed questions, timed online attempts),
-- AI-written practice drafts that wait for an admin, the branch boss and the
-- Kal exam hai sprint as assessment types, and two new play card kinds.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION pg_temp.add_enum(name text, labels text[]) RETURNS void AS $fn$
BEGIN
  EXECUTE format('CREATE TYPE %I AS ENUM (%s)', name,
    (SELECT string_agg(quote_literal(l), ', ') FROM unnest(labels) AS l));
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

ALTER TYPE "AssessmentType" ADD VALUE IF NOT EXISTS 'BOSS';
ALTER TYPE "AssessmentType" ADD VALUE IF NOT EXISTS 'SPRINT';
ALTER TYPE "PlayKind" ADD VALUE IF NOT EXISTS 'DUET';
ALTER TYPE "PlayKind" ADD VALUE IF NOT EXISTS 'STITCH';

-- A branch boss belongs to a branch, so an assessment now has exactly one of
-- three targets. The new CHECK is added before the two-target one is dropped.
ALTER TABLE "Assessment" ADD COLUMN IF NOT EXISTS "branchId" TEXT;
SELECT pg_temp.add_constraint('Assessment', 'Assessment_branchId_fkey',
  'FOREIGN KEY ("branchId") REFERENCES "SkillBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Assessment', 'Assessment_single_target',
  'CHECK (num_nonnulls("skillId", "treeId", "branchId") = 1)');
ALTER TABLE "Assessment" DROP CONSTRAINT IF EXISTS "Assessment_one_target";
CREATE INDEX IF NOT EXISTS "Assessment_branchId_type_idx" ON "Assessment"("branchId", "type");

SELECT pg_temp.add_enum('PaperSource', ARRAY['NORTH_PRACTICE', 'COLLEGE_EXAM']);
SELECT pg_temp.add_enum('PaperQuestionKind', ARRAY['CHOICE', 'WRITTEN']);
SELECT pg_temp.add_enum('DraftStatus', ARRAY['PENDING', 'APPROVED', 'REJECTED']);

CREATE TABLE IF NOT EXISTS "Paper" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "treeId" TEXT NOT NULL,
    "collegeId" TEXT,
    "title" TEXT NOT NULL,
    "source" "PaperSource" NOT NULL DEFAULT 'NORTH_PRACTICE',
    "year" INTEGER,
    "term" TEXT,
    "sourceUrl" TEXT,
    "minutes" INTEGER NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Paper_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "Paper_slug_key" ON "Paper"("slug");
CREATE INDEX IF NOT EXISTS "Paper_treeId_published_idx" ON "Paper"("treeId", "published");
CREATE INDEX IF NOT EXISTS "Paper_collegeId_idx" ON "Paper"("collegeId");

SELECT pg_temp.add_constraint('Paper', 'Paper_treeId_fkey',
  'FOREIGN KEY ("treeId") REFERENCES "SkillTree"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Paper', 'Paper_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Paper', 'Paper_minutes_check', 'CHECK ("minutes" BETWEEN 1 AND 600)');

CREATE TABLE IF NOT EXISTS "PaperQuestion" (
    "id" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "skillId" TEXT,
    "kind" "PaperQuestionKind" NOT NULL,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "answerIndex" INTEGER,
    "explanation" TEXT,
    "rubric" TEXT[],
    "marks" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaperQuestion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PaperQuestion_paperId_position_key" ON "PaperQuestion"("paperId", "position");
CREATE INDEX IF NOT EXISTS "PaperQuestion_skillId_idx" ON "PaperQuestion"("skillId");

SELECT pg_temp.add_constraint('PaperQuestion', 'PaperQuestion_paperId_fkey',
  'FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PaperQuestion', 'PaperQuestion_skillId_fkey',
  'FOREIGN KEY ("skillId") REFERENCES "SkillNode"("id") ON DELETE SET NULL ON UPDATE CASCADE');
-- A choice question carries its key; a written one never does.
SELECT pg_temp.add_constraint('PaperQuestion', 'PaperQuestion_key_check',
  'CHECK (("kind" = ''CHOICE'') = ("answerIndex" IS NOT NULL))');
SELECT pg_temp.add_constraint('PaperQuestion', 'PaperQuestion_marks_check', 'CHECK ("marks" BETWEEN 1 AND 100)');

CREATE TABLE IF NOT EXISTS "PaperAttempt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "paperId" TEXT NOT NULL,
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineAt" TIMESTAMP(3) NOT NULL,
    "submittedAt" TIMESTAMP(3),
    "timedOut" BOOLEAN NOT NULL DEFAULT false,
    "answers" JSONB NOT NULL DEFAULT '{}',
    "selfMarks" JSONB NOT NULL DEFAULT '{}',
    "score" INTEGER,
    "maxScore" INTEGER,

    CONSTRAINT "PaperAttempt_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "PaperAttempt_userId_paperId_idx" ON "PaperAttempt"("userId", "paperId");
CREATE INDEX IF NOT EXISTS "PaperAttempt_paperId_idx" ON "PaperAttempt"("paperId");

SELECT pg_temp.add_constraint('PaperAttempt', 'PaperAttempt_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PaperAttempt', 'PaperAttempt_paperId_fkey',
  'FOREIGN KEY ("paperId") REFERENCES "Paper"("id") ON DELETE CASCADE ON UPDATE CASCADE');

CREATE TABLE IF NOT EXISTS "QuestionDraft" (
    "id" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "paperId" TEXT,
    "sourceId" TEXT,
    "prompt" TEXT NOT NULL,
    "options" TEXT[],
    "answerIndex" INTEGER NOT NULL,
    "explanation" TEXT,
    "status" "DraftStatus" NOT NULL DEFAULT 'PENDING',
    "questionId" TEXT,
    "createdById" TEXT,
    "reviewedById" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "QuestionDraft_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "QuestionDraft_status_createdAt_idx" ON "QuestionDraft"("status", "createdAt");
CREATE INDEX IF NOT EXISTS "QuestionDraft_skillId_idx" ON "QuestionDraft"("skillId");

SELECT pg_temp.add_constraint('QuestionDraft', 'QuestionDraft_skillId_fkey',
  'FOREIGN KEY ("skillId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');

ALTER TABLE "Paper" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaperQuestion" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PaperAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "QuestionDraft" ENABLE ROW LEVEL SECURITY;
