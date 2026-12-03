-- History of code submissions: every graded attempt is kept, not only passes.
--
-- Columns and an index only. Rows written before this are all passes in
-- JavaScript, so the defaults and the null language describe them correctly.
-- Guarded throughout, so the file is a no-op when it has already been applied.

ALTER TABLE "CodeSubmission"
  ADD COLUMN IF NOT EXISTS "language"    TEXT,
  ADD COLUMN IF NOT EXISTS "passed"      BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "passedCount" INTEGER,
  ADD COLUMN IF NOT EXISTS "total"       INTEGER;

CREATE INDEX IF NOT EXISTS "CodeSubmission_userId_challengeId_createdAt_idx"
  ON "CodeSubmission" ("userId", "challengeId", "createdAt");
