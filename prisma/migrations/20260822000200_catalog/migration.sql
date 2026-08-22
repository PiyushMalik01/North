-- Course catalog: providers, modules, skill tags, and prerequisites.
--
-- These tables reached the shared database through `prisma db push` on another
-- worktree, so they exist there but had no migration recording them. A fresh
-- clone running `migrate deploy` would otherwise get a schema without them and
-- fail the moment the catalog seeder or /api/content ran.
--
-- Every statement is guarded, so this is a no-op on the shared database and
-- creates the objects on a fresh one.

-- ─── Tables ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Provider" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "websiteUrl" TEXT NOT NULL,
    "logoUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Provider_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CourseModule" (
    "id" TEXT NOT NULL,
    "courseId" TEXT NOT NULL,
    "moduleNumber" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "estimatedHours" DOUBLE PRECISION NOT NULL,
    "url" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CourseModule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "SkillTag" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SkillTag_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CourseSkill" (
    "courseId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,

    CONSTRAINT "CourseSkill_pkey" PRIMARY KEY ("courseId","skillId")
);

CREATE TABLE IF NOT EXISTS "CoursePrerequisite" (
    "courseId" TEXT NOT NULL,
    "prereqId" TEXT NOT NULL,

    CONSTRAINT "CoursePrerequisite_pkey" PRIMARY KEY ("courseId","prereqId")
);

-- ─── Course catalog columns ──────────────────────────────────────────────────

ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "code" TEXT;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "providerId" TEXT;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "workloadHours" DOUBLE PRECISION NOT NULL DEFAULT 0;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "isFree" BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "certAvailable" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "thumbnailUrl" TEXT;
ALTER TABLE "Course" ADD COLUMN IF NOT EXISTS "externalUrl" TEXT;

-- ─── Indexes ─────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "Provider_slug_key" ON "Provider"("slug");
CREATE UNIQUE INDEX IF NOT EXISTS "Course_code_key" ON "Course"("code");
CREATE INDEX IF NOT EXISTS "CourseModule_courseId_moduleNumber_idx" ON "CourseModule"("courseId", "moduleNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "CourseModule_courseId_moduleNumber_key" ON "CourseModule"("courseId", "moduleNumber");
CREATE UNIQUE INDEX IF NOT EXISTS "SkillTag_slug_key" ON "SkillTag"("slug");
CREATE INDEX IF NOT EXISTS "SkillTag_category_idx" ON "SkillTag"("category");
CREATE INDEX IF NOT EXISTS "CourseSkill_skillId_idx" ON "CourseSkill"("skillId");
CREATE INDEX IF NOT EXISTS "CoursePrerequisite_prereqId_idx" ON "CoursePrerequisite"("prereqId");

-- ─── Foreign keys ────────────────────────────────────────────────────────────

DO $$ BEGIN
  ALTER TABLE "Course" ADD CONSTRAINT "Course_providerId_fkey"
    FOREIGN KEY ("providerId") REFERENCES "Provider"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CourseModule" ADD CONSTRAINT "CourseModule_courseId_fkey"
    FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CourseSkill" ADD CONSTRAINT "CourseSkill_courseId_fkey"
    FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CourseSkill" ADD CONSTRAINT "CourseSkill_skillId_fkey"
    FOREIGN KEY ("skillId") REFERENCES "SkillTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CoursePrerequisite" ADD CONSTRAINT "CoursePrerequisite_courseId_fkey"
    FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "CoursePrerequisite" ADD CONSTRAINT "CoursePrerequisite_prereqId_fkey"
    FOREIGN KEY ("prereqId") REFERENCES "Course"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Row level security ──────────────────────────────────────────────────────
-- Every existing public table has RLS on; new ones must match.

ALTER TABLE "Provider" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CourseModule" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SkillTag" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CourseSkill" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CoursePrerequisite" ENABLE ROW LEVEL SECURITY;
