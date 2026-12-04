-- A college's own subjects (years 1 to 4) and links to their study material.
-- Additive and idempotent; RLS on, as on every table.
-- Tables are College*, not Academic*: the shared database already holds Academic* objects from another branch.

DO $$ BEGIN
  CREATE TYPE "CollegeResourceKind" AS ENUM ('SYLLABUS', 'NOTES', 'SLIDES', 'PYQ', 'TUTORIAL', 'SOLUTION', 'BOOK', 'LAB', 'ASSIGNMENT', 'QUIZ', 'PLAYLIST', 'COURSE_SITE', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "CollegeSubject" (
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
  CONSTRAINT "CollegeSubject_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "CollegeResource" (
  "id" TEXT NOT NULL,
  "subjectId" TEXT NOT NULL,
  "kind" "CollegeResourceKind" NOT NULL,
  "title" TEXT NOT NULL,
  "exam" TEXT,
  "examYear" INTEGER,
  "url" TEXT NOT NULL,
  "sortOrder" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "CollegeResource_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "CollegeSubject_collegeId_slug_key" ON "CollegeSubject"("collegeId", "slug");
CREATE INDEX IF NOT EXISTS "CollegeSubject_collegeId_year_idx" ON "CollegeSubject"("collegeId", "year");
CREATE INDEX IF NOT EXISTS "CollegeResource_subjectId_kind_sortOrder_idx" ON "CollegeResource"("subjectId", "kind", "sortOrder");

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

SELECT pg_temp.add_constraint('CollegeSubject', 'CollegeSubject_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeResource', 'CollegeResource_subjectId_fkey',
  'FOREIGN KEY ("subjectId") REFERENCES "CollegeSubject"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('CollegeSubject', 'CollegeSubject_year_check', 'CHECK ("year" BETWEEN 1 AND 5)');
SELECT pg_temp.add_constraint('CollegeResource', 'CollegeResource_url_check', 'CHECK ("url" LIKE ''https://%'')');

ALTER TABLE "CollegeSubject" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CollegeResource" ENABLE ROW LEVEL SECURITY;
