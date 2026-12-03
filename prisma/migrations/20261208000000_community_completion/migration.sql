-- Community completion schema: owners and a college label on communities and
-- threads, community standing on users, a per-member progress-sharing flag,
-- automatic reports (no reporter), awards and user blocks.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied. The one relaxation is Report.reporterId, now nullable.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

-- ── Enums ────────────────────────────────────────────────────────────────────

DO $$ BEGIN
  CREATE TYPE "AwardKind" AS ENUM ('HELPFUL', 'CLEAR', 'KIND');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Columns ──────────────────────────────────────────────────────────────────

ALTER TABLE "Community"
  ADD COLUMN IF NOT EXISTS "ownerId" TEXT,
  ADD COLUMN IF NOT EXISTS "college" TEXT;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "socialPoints" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Thread" ADD COLUMN IF NOT EXISTS "ownerId" TEXT;
ALTER TABLE "ThreadParticipant" ADD COLUMN IF NOT EXISTS "sharesProgress" BOOLEAN NOT NULL DEFAULT false;

-- Null means the automatic first pass filed it. No-op when already nullable.
ALTER TABLE "Report" ALTER COLUMN "reporterId" DROP NOT NULL;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Award" (
    "id" TEXT NOT NULL,
    "giverId" TEXT NOT NULL,
    "receiverId" TEXT NOT NULL,
    "postId" TEXT,
    "commentId" TEXT,
    "kind" "AwardKind" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Award_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "UserBlock" (
    "id" TEXT NOT NULL,
    "blockerId" TEXT NOT NULL,
    "blockedId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBlock_pkey" PRIMARY KEY ("id")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "Community_ownerId_idx" ON "Community"("ownerId");
CREATE INDEX IF NOT EXISTS "Award_receiverId_idx" ON "Award"("receiverId");
CREATE INDEX IF NOT EXISTS "Award_giverId_createdAt_idx" ON "Award"("giverId", "createdAt");
CREATE INDEX IF NOT EXISTS "Award_postId_idx" ON "Award"("postId");
CREATE INDEX IF NOT EXISTS "Award_commentId_idx" ON "Award"("commentId");
CREATE UNIQUE INDEX IF NOT EXISTS "UserBlock_blockerId_blockedId_key" ON "UserBlock"("blockerId", "blockedId");
CREATE INDEX IF NOT EXISTS "UserBlock_blockedId_idx" ON "UserBlock"("blockedId");

-- Prisma cannot express partial indexes. One award per giver per target, and
-- at most one automatic report per target.
CREATE UNIQUE INDEX IF NOT EXISTS "Award_giver_post_key"
  ON "Award" ("giverId", "postId") WHERE "postId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "Award_giver_comment_key"
  ON "Award" ("giverId", "commentId") WHERE "commentId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "Report_auto_post_key"
  ON "Report" ("postId") WHERE "reporterId" IS NULL AND "postId" IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS "Report_auto_comment_key"
  ON "Report" ("commentId") WHERE "reporterId" IS NULL AND "commentId" IS NOT NULL;

-- Message.clientId becomes a real dedupe key. Blank out repeats first (the
-- earliest row keeps its id); no message is deleted.
UPDATE "Message" m SET "clientId" = NULL
WHERE m."clientId" IS NOT NULL
  AND EXISTS (
    SELECT 1 FROM "Message" e
    WHERE e."threadId" = m."threadId" AND e."senderId" = m."senderId"
      AND e."clientId" = m."clientId"
      AND (e."createdAt", e."id") < (m."createdAt", m."id")
  );
CREATE UNIQUE INDEX IF NOT EXISTS "Message_thread_sender_client_key"
  ON "Message" ("threadId", "senderId", "clientId") WHERE "clientId" IS NOT NULL;

-- ── Foreign keys ─────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('Community', 'Community_ownerId_fkey',
  'FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Thread', 'Thread_ownerId_fkey',
  'FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Award', 'Award_giverId_fkey',
  'FOREIGN KEY ("giverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Award', 'Award_receiverId_fkey',
  'FOREIGN KEY ("receiverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Award', 'Award_postId_fkey',
  'FOREIGN KEY ("postId") REFERENCES "Post"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Award', 'Award_commentId_fkey',
  'FOREIGN KEY ("commentId") REFERENCES "Comment"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('UserBlock', 'UserBlock_blockerId_fkey',
  'FOREIGN KEY ("blockerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('UserBlock', 'UserBlock_blockedId_fkey',
  'FOREIGN KEY ("blockedId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

-- ── Checks ───────────────────────────────────────────────────────────────────

SELECT pg_temp.add_constraint('Award', 'Award_single_target_check',
  'CHECK (num_nonnulls("postId", "commentId") = 1)');
SELECT pg_temp.add_constraint('Award', 'Award_no_self_check',
  'CHECK ("giverId" <> "receiverId")');
SELECT pg_temp.add_constraint('UserBlock', 'UserBlock_no_self_check',
  'CHECK ("blockerId" <> "blockedId")');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "Award" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "UserBlock" ENABLE ROW LEVEL SECURITY;
