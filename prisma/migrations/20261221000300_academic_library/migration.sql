-- A college's own subjects (years 1 to 4) and links to their study material.
-- Additive and idempotent; RLS on, as on every table.

DO $$ BEGIN
  CREATE TYPE "AcademicResourceKind" AS ENUM ('SYLLABUS', 'NOTES', 'SLIDES', 'PYQ', 'TUTORIAL', 'SOLUTION', 'BOOK', 'LAB', 'ASSIGNMENT', 'QUIZ', 'PLAYLIST', 'COURSE_SITE', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "AcademicSubject" (
  "id" TEXT NOT NULL,
  "collegeId" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "code" TEXT,
  "name" TEXT NOT NULL,
  "year" INTEGER NOT NULL,
  "semester" INTEGER,
  "branches" TEXT[],
  "electiveType" TEXT,
  "sourceUrl" TEXT,
  "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "AcademicSubject_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AcademicResource" (
  "id" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "kind" "AcademicResourceKind" NOT NULL,
  "title" TEXT NOT NULL,
  "exam" TEXT,
  "examYear" INTEGER,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "AcademicResource_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "AcademicSubject_collegeId_slug_key" ON "AcademicSubject"("collegeId", "slug");
CREATE INDEX IF NOT EXISTS "AcademicSubject_collegeId_year_idx" ON "AcademicSubject"("collegeId", "year");
CREATE INDEX IF NOT EXISTS "AcademicResource_subjectId_kind_sortOrder_idx" ON "AcademicResource"("subjectId", "kind", "sortOrder");

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(t TEXT, n TEXT, def TEXT) RETURNS void AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = n) THEN
    EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', t, n, def);
  END IF;
END $$ LANGUAGE plpgsql;

SELECT pg_temp.add_constraint('AcademicSubject', 'AcademicSubject_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AcademicResource', 'AcademicResource_subjectId_fkey',
  'FOREIGN KEY ("subjectId") REFERENCES "AcademicSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AcademicSubject', 'AcademicSubject_year_check', 'CHECK ("year" BETWEEN 1 AND 5)');
SELECT pg_temp.add_constraint('AcademicResource', 'AcademicResource_url_check', 'CHECK ("url" LIKE ''https://%'')');

ALTER TABLE "AcademicSubject" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AcademicResource" ENABLE ROW LEVEL SECURITY;
