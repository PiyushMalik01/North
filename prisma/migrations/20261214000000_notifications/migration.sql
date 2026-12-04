-- Section 9 layer (a): the inbox. Per-learner notifications, platform
-- announcements stored once, and per-learner read state for announcements.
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
  CREATE TYPE "NotificationKind" AS ENUM ('SYSTEM', 'SOCIAL', 'STREAK', 'ACHIEVEMENT', 'EVENT', 'REMINDER');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ── Tables ───────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" "NotificationKind" NOT NULL,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT,
    "key" TEXT,
    "readAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "Announcement" (
    "id" TEXT NOT NULL,
    "kind" "NotificationKind" NOT NULL DEFAULT 'SYSTEM',
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "link" TEXT,
    "publishedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Announcement_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "AnnouncementRead" (
    "userId" TEXT NOT NULL,
    "announcementId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnnouncementRead_pkey" PRIMARY KEY ("userId","announcementId")
);

-- ── Indexes ──────────────────────────────────────────────────────────────────

CREATE INDEX IF NOT EXISTS "Notification_userId_createdAt_idx" ON "Notification"("userId", "createdAt");
CREATE UNIQUE INDEX IF NOT EXISTS "Notification_userId_key_key" ON "Notification"("userId", "key");
CREATE INDEX IF NOT EXISTS "Announcement_publishedAt_idx" ON "Announcement"("publishedAt");
CREATE INDEX IF NOT EXISTS "AnnouncementRead_announcementId_idx" ON "AnnouncementRead"("announcementId");

-- ── Foreign keys and checks ──────────────────────────────────────────────────

SELECT pg_temp.add_constraint('Notification', 'Notification_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('Announcement', 'Announcement_createdById_fkey',
  'FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AnnouncementRead', 'AnnouncementRead_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('AnnouncementRead', 'AnnouncementRead_announcementId_fkey',
  'FOREIGN KEY ("announcementId") REFERENCES "Announcement"("id") ON DELETE CASCADE ON UPDATE CASCADE');

SELECT pg_temp.add_constraint('Notification', 'Notification_text_length',
  'CHECK (char_length("title") BETWEEN 1 AND 140 AND char_length("body") <= 2000)');
SELECT pg_temp.add_constraint('Announcement', 'Announcement_text_length',
  'CHECK (char_length("title") BETWEEN 1 AND 140 AND char_length("body") <= 2000)');

-- ── Row level security ───────────────────────────────────────────────────────

ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Announcement" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "AnnouncementRead" ENABLE ROW LEVEL SECURITY;
