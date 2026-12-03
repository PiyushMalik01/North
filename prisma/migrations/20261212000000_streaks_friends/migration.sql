-- Streaks and friends: the longest streak and streak freezes on the profile,
-- the dim state of a recalled node, and friendships (which also carry a duo
-- streak between the two).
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
  CREATE TYPE "FriendStatus" AS ENUM ('PENDING', 'ACCEPTED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "UserProfile"
  ADD COLUMN IF NOT EXISTS "longestStreak" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "streakFreezes" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "attributesAt" TIMESTAMP(3);

-- The longest streak starts from the current one. It only ever raises the
-- value, so a second run changes nothing.
UPDATE "UserProfile" SET "longestStreak" = "dayStreak" WHERE "longestStreak" < "dayStreak";

ALTER TABLE "NodeMemory"
  ADD COLUMN IF NOT EXISTS "dimmedAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "rightInARow" INTEGER NOT NULL DEFAULT 0;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Friendship" (
    "id" TEXT NOT NULL,
    "lowId" TEXT NOT NULL,
    "highId" TEXT NOT NULL,
    "requesterId" TEXT NOT NULL,
    "status" "FriendStatus" NOT NULL DEFAULT 'PENDING',
    "duoInvitedBy" TEXT,
    "duoSince" DATE,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "acceptedAt" TIMESTAMP(3),

    CONSTRAINT "Friendship_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE UNIQUE INDEX IF NOT EXISTS "Friendship_lowId_highId_key" ON "Friendship"("lowId", "highId");
CREATE INDEX IF NOT EXISTS "Friendship_highId_idx" ON "Friendship"("highId");

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('Friendship', 'Friendship_lowId_fkey',
  'FOREIGN KEY ("lowId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Friendship', 'Friendship_highId_fkey',
  'FOREIGN KEY ("highId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Checks ───────────────────────────────────────────────────────────────────

-- One row per pair needs one way to write a pair.
SELECT pg_temp.add_constraint('Friendship', 'Friendship_pair_order_check',
  'CHECK ("lowId" < "highId")');
SELECT pg_temp.add_constraint('Friendship', 'Friendship_requester_check',
  'CHECK ("requesterId" IN ("lowId", "highId"))');
SELECT pg_temp.add_constraint('Friendship', 'Friendship_duo_inviter_check',
  'CHECK ("duoInvitedBy" IS NULL OR "duoInvitedBy" IN ("lowId", "highId"))');
SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_streakFreezes_check',
  'CHECK ("streakFreezes" BETWEEN 0 AND 2)');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "Friendship" ENABLE ROW LEVEL SECURITY;
