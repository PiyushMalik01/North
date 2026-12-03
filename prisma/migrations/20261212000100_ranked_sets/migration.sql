-- Ranked Sets: one entry per learner per IST week, with the score the learner
-- called first. Plus two indexes for reads that walk one learner's play history
-- by time (duo streaks, the friend speed board, the echo window).
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "RankedEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "week" DATE NOT NULL,
    "predicted" INTEGER NOT NULL,
    "promptIds" TEXT[],
    "ratingBefore" INTEGER NOT NULL,
    "score" INTEGER,
    "ratingAfter" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "finishedAt" TIMESTAMP(3),

    CONSTRAINT "RankedEntry_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "RankedEntry_userId_week_key" ON "RankedEntry"("userId", "week");
CREATE INDEX IF NOT EXISTS "DailyPuzzleAttempt_userId_createdAt_idx" ON "DailyPuzzleAttempt"("userId", "createdAt");
CREATE INDEX IF NOT EXISTS "PlayPrompt_userId_answeredAt_idx" ON "PlayPrompt"("userId", "answeredAt");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('RankedEntry', 'RankedEntry_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Checks ───────────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('RankedEntry', 'RankedEntry_predicted_check',
  'CHECK ("predicted" BETWEEN 0 AND 100)');
SELECT pg_temp.add_constraint('RankedEntry', 'RankedEntry_score_check',
  'CHECK ("score" IS NULL OR "score" BETWEEN 0 AND 100)');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "RankedEntry" ENABLE ROW LEVEL SECURITY;
