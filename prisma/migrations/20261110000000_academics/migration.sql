-- Academics (chart): a student's own semesters, subjects, timetable and
-- deadlines, plus admin-managed past papers and mock papers.
--
-- The database is shared across worktrees, so every statement is guarded and
-- the migration is safe to re-run. New tables get RLS like every other table.

-- ─── Enums ───────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "AcademicTaskKind" AS ENUM ('EXAM', 'ASSIGNMENT', 'QUIZ', 'PROJECT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "AcademicResourceKind" AS ENUM ('PYQ', 'MOCK');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Tables ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Semester" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "isCurrent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Semester_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AcademicSubject" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "semesterId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "credits" DOUBLE PRECISION NOT NULL,
    "grade" TEXT,
    "syllabusProgress" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicSubject_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "ClassSlot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "weekday" INTEGER NOT NULL,
    "startMinute" INTEGER NOT NULL,
    "endMinute" INTEGER NOT NULL,
    "room" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClassSlot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AcademicTask" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "subjectId" TEXT,
    "kind" "AcademicTaskKind" NOT NULL,
    "title" TEXT NOT NULL,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicTask_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AcademicResource" (
    "id" TEXT NOT NULL,
    "kind" "AcademicResourceKind" NOT NULL,
    "subjectCode" TEXT NOT NULL,
    "subjectName" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "year" INTEGER,
    "url" TEXT NOT NULL,
    "durationMin" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AcademicResource_pkey" PRIMARY KEY ("id")
);

-- ─── Indexes ─────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "Semester_userId_number_key" ON "Semester"("userId", "number");
CREATE INDEX IF NOT EXISTS "AcademicSubject_userId_idx" ON "AcademicSubject"("userId");
CREATE INDEX IF NOT EXISTS "AcademicSubject_semesterId_idx" ON "AcademicSubject"("semesterId");
CREATE INDEX IF NOT EXISTS "AcademicSubject_code_idx" ON "AcademicSubject"("code");
CREATE INDEX IF NOT EXISTS "ClassSlot_userId_weekday_idx" ON "ClassSlot"("userId", "weekday");
CREATE INDEX IF NOT EXISTS "ClassSlot_subjectId_idx" ON "ClassSlot"("subjectId");
CREATE INDEX IF NOT EXISTS "AcademicTask_userId_dueAt_idx" ON "AcademicTask"("userId", "dueAt");
CREATE INDEX IF NOT EXISTS "AcademicTask_subjectId_idx" ON "AcademicTask"("subjectId");
CREATE INDEX IF NOT EXISTS "AcademicResource_subjectCode_idx" ON "AcademicResource"("subjectCode");
CREATE INDEX IF NOT EXISTS "AcademicResource_kind_idx" ON "AcademicResource"("kind");

-- ─── Foreign keys ────────────────────────────────────────────────────────────

DO $$ BEGIN
  ALTER TABLE "Semester" ADD CONSTRAINT "Semester_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AcademicSubject" ADD CONSTRAINT "AcademicSubject_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AcademicSubject" ADD CONSTRAINT "AcademicSubject_semesterId_fkey" FOREIGN KEY ("semesterId") REFERENCES "Semester"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ClassSlot" ADD CONSTRAINT "ClassSlot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "ClassSlot" ADD CONSTRAINT "ClassSlot_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "AcademicSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AcademicTask" ADD CONSTRAINT "AcademicTask_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  ALTER TABLE "AcademicTask" ADD CONSTRAINT "AcademicTask_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "AcademicSubject"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Integrity the Prisma schema language cannot express ────────────────────

-- At most one current semester per student.
CREATE UNIQUE INDEX IF NOT EXISTS "Semester_one_current_per_user"
  ON "Semester"("userId") WHERE "isCurrent";

DO $$ BEGIN
  ALTER TABLE "Semester" ADD CONSTRAINT "Semester_number_range"
    CHECK ("number" BETWEEN 1 AND 16);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AcademicSubject" ADD CONSTRAINT "AcademicSubject_credits_range"
    CHECK ("credits" > 0 AND "credits" <= 30);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AcademicSubject" ADD CONSTRAINT "AcademicSubject_progress_range"
    CHECK ("syllabusProgress" BETWEEN 0 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ClassSlot" ADD CONSTRAINT "ClassSlot_weekday_range"
    CHECK ("weekday" BETWEEN 1 AND 7);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "ClassSlot" ADD CONSTRAINT "ClassSlot_time_range"
    CHECK ("startMinute" >= 0 AND "endMinute" <= 1440 AND "startMinute" < "endMinute");
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "AcademicResource" ADD CONSTRAINT "AcademicResource_duration_range"
    CHECK ("durationMin" IS NULL OR "durationMin" BETWEEN 1 AND 600);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ─── Row level security ──────────────────────────────────────────────────────

ALTER TABLE "Semester" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademicSubject" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ClassSlot" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademicTask" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademicResource" ENABLE ROW LEVEL SECURITY;
