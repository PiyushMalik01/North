-- Section 11, layer 1: the subjects a learner follows, mock assessments (one
-- per skill, or one that spans a whole subject tree), and a stored deadline for
-- a timed attempt.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- A timed practice sitting. It never proves a node and never pays XP.
ALTER TYPE "AssessmentType" ADD VALUE IF NOT EXISTS 'MOCK';

-- A mock exam belongs to a subject tree instead of one node, so the node
-- becomes optional and exactly one of the two is set.
ALTER TABLE "Assessment" ADD COLUMN IF NOT EXISTS "treeId" TEXT;
ALTER TABLE "Assessment" ALTER COLUMN "skillId" DROP NOT NULL;

SELECT pg_temp.add_constraint('Assessment', 'Assessment_treeId_fkey',
  'FOREIGN KEY ("treeId") REFERENCES "SkillTree"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Assessment', 'Assessment_one_target',
  'CHECK (("skillId" IS NULL) <> ("treeId" IS NULL))');

CREATE INDEX IF NOT EXISTS "Assessment_treeId_type_idx" ON "Assessment"("treeId", "type");

-- Fixed when a timed attempt starts; null means no whole-attempt limit.
ALTER TABLE "AssessmentAttempt" ADD COLUMN IF NOT EXISTS "deadlineAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "UserSubject" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "treeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserSubject_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserSubject_userId_treeId_key" ON "UserSubject"("userId", "treeId");
CREATE INDEX IF NOT EXISTS "UserSubject_treeId_idx" ON "UserSubject"("treeId");

SELECT pg_temp.add_constraint('UserSubject', 'UserSubject_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('UserSubject', 'UserSubject_treeId_fkey',
  'FOREIGN KEY ("treeId") REFERENCES "SkillTree"("id") ON DELETE CASCADE ON UPDATE CASCADE');

ALTER TABLE "UserSubject" ENABLE ROW LEVEL SECURITY;
