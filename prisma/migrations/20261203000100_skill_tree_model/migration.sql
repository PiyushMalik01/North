-- One skill model.
--
-- The skill tree becomes the single source of truth for what a learner can
-- study, replacing two static files in the app. This adds what the existing
-- SkillTree / SkillNode tables were missing: tree kind and owner, branches,
-- node rewards and rules, node-to-course links, and per-lesson progress.
--
-- Additive and guarded throughout. Nothing is dropped or rewritten, every new
-- column has a default or is nullable, and the whole file is a no-op when it
-- has already been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "TreeKind" AS ENUM ('SKILL', 'SUBJECT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "TreeOwner" AS ENUM ('PLATFORM', 'COLLEGE');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Trees ────────────────────────────────────────────────────────────────────
-- Existing trees are platform-owned skill trees and stay published.

ALTER TABLE "SkillTree" ADD COLUMN IF NOT EXISTS "kind" "TreeKind" NOT NULL DEFAULT 'SKILL';
ALTER TABLE "SkillTree" ADD COLUMN IF NOT EXISTS "ownerType" "TreeOwner" NOT NULL DEFAULT 'PLATFORM';
ALTER TABLE "SkillTree" ADD COLUMN IF NOT EXISTS "collegeId" TEXT;
ALTER TABLE "SkillTree" ADD COLUMN IF NOT EXISTS "published" BOOLEAN NOT NULL DEFAULT true;

-- ── Branches ─────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "SkillBranch" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "treeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SkillBranch_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "SkillBranch_treeId_slug_key" ON "SkillBranch"("treeId", "slug");

-- ── Nodes ────────────────────────────────────────────────────────────────────

ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "whyNow" TEXT;
ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "xp" INTEGER NOT NULL DEFAULT 100;
ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "passPercent" INTEGER NOT NULL DEFAULT 70;
ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "exercise" JSONB;
ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "retiredAt" TIMESTAMP(3);
ALTER TABLE "SkillNode" ADD COLUMN IF NOT EXISTS "branchId" TEXT;

CREATE INDEX IF NOT EXISTS "SkillNode_branchId_idx" ON "SkillNode"("branchId");

-- ── Node to course links ─────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "SkillNodeCourse" (
    "nodeId" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "SkillNodeCourse_pkey" PRIMARY KEY ("nodeId","courseId")
);

CREATE INDEX IF NOT EXISTS "SkillNodeCourse_courseId_idx" ON "SkillNodeCourse"("courseId");

-- ── Lessons ──────────────────────────────────────────────────────────────────

ALTER TABLE "LearningContent" ADD COLUMN IF NOT EXISTS "key" TEXT;
ALTER TABLE "LearningContent" ADD COLUMN IF NOT EXISTS "source" TEXT;
ALTER TABLE "LearningContent" ADD COLUMN IF NOT EXISTS "minutes" INTEGER NOT NULL DEFAULT 10;
ALTER TABLE "LearningContent" ADD COLUMN IF NOT EXISTS "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- NULL keys are distinct, so rows written before this column existed are fine.
CREATE UNIQUE INDEX IF NOT EXISTS "LearningContent_skillId_key_key" ON "LearningContent"("skillId", "key");
CREATE INDEX IF NOT EXISTS "LearningContent_skillId_sortOrder_idx" ON "LearningContent"("skillId", "sortOrder");

-- ── Per-lesson progress ──────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "UserContentProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "contentId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserContentProgress_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "UserContentProgress_userId_contentId_key" ON "UserContentProgress"("userId", "contentId");
CREATE INDEX IF NOT EXISTS "UserContentProgress_contentId_idx" ON "UserContentProgress"("contentId");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('SkillBranch', 'SkillBranch_treeId_fkey',
  'FOREIGN KEY ("treeId") REFERENCES "SkillTree"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('SkillNode', 'SkillNode_branchId_fkey',
  'FOREIGN KEY ("branchId") REFERENCES "SkillBranch"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('SkillNodeCourse', 'SkillNodeCourse_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('SkillNodeCourse', 'SkillNodeCourse_courseId_fkey',
  'FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('UserContentProgress', 'UserContentProgress_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('UserContentProgress', 'UserContentProgress_contentId_fkey',
  'FOREIGN KEY ("contentId") REFERENCES "LearningContent"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Checks Prisma cannot express ─────────────────────────────────────────────
-- A node's reward is never negative and its pass mark is a real percentage.
-- A node cannot be its own prerequisite.

SELECT pg_temp.add_constraint('SkillNode', 'SkillNode_xp_check', 'CHECK ("xp" >= 0)');
SELECT pg_temp.add_constraint('SkillNode', 'SkillNode_passPercent_check', 'CHECK ("passPercent" BETWEEN 1 AND 100)');
SELECT pg_temp.add_constraint('LearningContent', 'LearningContent_minutes_check', 'CHECK ("minutes" >= 0)');
SELECT pg_temp.add_constraint('SkillPrerequisite', 'SkillPrerequisite_not_self_check', 'CHECK ("skillId" <> "prerequisiteId")');

-- ── Row level security ───────────────────────────────────────────────────────
-- Every public table has it on; the app connects as the owner.

ALTER TABLE "SkillBranch" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SkillNodeCourse" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserContentProgress" ENABLE ROW LEVEL SECURITY;
