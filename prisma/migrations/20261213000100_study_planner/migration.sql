-- Section 9 layer (b): the study timetable and the life planner.
-- Weekday study minutes on the profile, generated study sessions per IST day,
-- and the checkpoints a learner writes into their life planner.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "StudySessionStatus" AS ENUM ('PLANNED', 'DONE', 'MISSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "CheckpointHorizon" AS ENUM ('WEEK', 'MONTH', 'HALF_YEAR', 'YEAR');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "studyMinutes" INTEGER[] DEFAULT ARRAY[]::INTEGER[];

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "StudySession" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "nodeId" TEXT NOT NULL,
    "minutes" INTEGER NOT NULL,
    "status" "StudySessionStatus" NOT NULL DEFAULT 'PLANNED',
    "order" INTEGER NOT NULL DEFAULT 0,
    "lighter" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StudySession_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "LifeCheckpoint" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "horizon" "CheckpointHorizon" NOT NULL,
    "periodStart" DATE NOT NULL,
    "title" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LifeCheckpoint_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "StudySession_userId_day_idx" ON "StudySession"("userId", "day");
CREATE UNIQUE INDEX IF NOT EXISTS "StudySession_userId_day_nodeId_key" ON "StudySession"("userId", "day", "nodeId");
CREATE INDEX IF NOT EXISTS "LifeCheckpoint_userId_periodStart_idx" ON "LifeCheckpoint"("userId", "periodStart");

-- ── Foreign keys and checks ──────────────────────────────────────────────────

SELECT pg_temp.add_constraint('StudySession', 'StudySession_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('StudySession', 'StudySession_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('LifeCheckpoint', 'LifeCheckpoint_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

SELECT pg_temp.add_constraint('StudySession', 'StudySession_minutes_range',
  'CHECK ("minutes" BETWEEN 1 AND 600)');
SELECT pg_temp.add_constraint('LifeCheckpoint', 'LifeCheckpoint_title_length',
  'CHECK (char_length("title") BETWEEN 1 AND 140)');
SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_studyMinutes_shape',
  'CHECK (cardinality("studyMinutes") IN (0, 7) AND 0 <= ALL ("studyMinutes") AND 600 >= ALL ("studyMinutes"))');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "StudySession" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "LifeCheckpoint" ENABLE ROW LEVEL SECURITY;
