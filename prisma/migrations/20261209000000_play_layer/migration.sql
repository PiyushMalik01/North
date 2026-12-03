-- Play layer: practice prompts and the daily Stack, daily puzzles, spaced
-- recall per passed node (Echo), calm mode, practice-only questions, and the
-- elapsed time of a code submission.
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
  CREATE TYPE "PlayKind" AS ENUM (
    'QUIZ', 'ECHO', 'PREDICT', 'BUG_HUNT', 'PARSONS',
    'WAIT_FOR_IT', 'SWIPE_SORT', 'EVENT_LOOP', 'BIG_O', 'REGEX'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "calmMode" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "Question" ADD COLUMN IF NOT EXISTS "practice" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CodeSubmission" ADD COLUMN IF NOT EXISTS "elapsedMs" INTEGER;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "PlayPrompt" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "PlayKind" NOT NULL,
    "ref" TEXT NOT NULL,
    "variant" INTEGER NOT NULL,
    "skillId" TEXT,
    "dealId" TEXT,
    "position" INTEGER,
    "day" DATE NOT NULL,
    "payload" JSONB NOT NULL,
    "answer" JSONB NOT NULL,
    "issuedAt" TIMESTAMP(3),
    "windowMs" INTEGER,
    "calm" BOOLEAN NOT NULL DEFAULT false,
    "answeredAt" TIMESTAMP(3),
    "response" JSONB,
    "correct" BOOLEAN,
    "late" BOOLEAN,
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlayPrompt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "StackDeal" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "finishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StackDeal_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DailyPuzzle" (
    "id" TEXT NOT NULL,
    "kind" "PlayKind" NOT NULL,
    "day" DATE NOT NULL,
    "number" INTEGER NOT NULL,
    "ref" TEXT NOT NULL,

    CONSTRAINT "DailyPuzzle_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "DailyPuzzleAttempt" (
    "id" TEXT NOT NULL,
    "puzzleId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "variant" INTEGER NOT NULL,
    "guesses" JSONB NOT NULL,
    "tries" INTEGER NOT NULL DEFAULT 0,
    "solved" BOOLEAN NOT NULL DEFAULT false,
    "finishedAt" TIMESTAMP(3),
    "xpAwarded" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailyPuzzleAttempt_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "NodeMemory" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "box" INTEGER NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3) NOT NULL,
    "lapses" INTEGER NOT NULL DEFAULT 0,
    "lastRecalledAt" TIMESTAMP(3),
    "lapseCountedFor" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NodeMemory_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "PlayPrompt_userId_day_idx" ON "PlayPrompt"("userId", "day");
CREATE INDEX IF NOT EXISTS "PlayPrompt_dealId_position_idx" ON "PlayPrompt"("dealId", "position");
CREATE UNIQUE INDEX IF NOT EXISTS "StackDeal_userId_day_key" ON "StackDeal"("userId", "day");
CREATE UNIQUE INDEX IF NOT EXISTS "DailyPuzzle_kind_day_key" ON "DailyPuzzle"("kind", "day");
CREATE UNIQUE INDEX IF NOT EXISTS "DailyPuzzleAttempt_puzzleId_userId_key" ON "DailyPuzzleAttempt"("puzzleId", "userId");
CREATE UNIQUE INDEX IF NOT EXISTS "NodeMemory_userId_skillId_key" ON "NodeMemory"("userId", "skillId");
CREATE INDEX IF NOT EXISTS "NodeMemory_userId_dueAt_idx" ON "NodeMemory"("userId", "dueAt");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('PlayPrompt', 'PlayPrompt_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PlayPrompt', 'PlayPrompt_dealId_fkey',
  'FOREIGN KEY ("dealId") REFERENCES "StackDeal"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('StackDeal', 'StackDeal_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('DailyPuzzleAttempt', 'DailyPuzzleAttempt_puzzleId_fkey',
  'FOREIGN KEY ("puzzleId") REFERENCES "DailyPuzzle"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('DailyPuzzleAttempt', 'DailyPuzzleAttempt_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NodeMemory', 'NodeMemory_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NodeMemory', 'NodeMemory_skillId_fkey',
  'FOREIGN KEY ("skillId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "PlayPrompt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "StackDeal" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DailyPuzzle" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "DailyPuzzleAttempt" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NodeMemory" ENABLE ROW LEVEL SECURITY;
