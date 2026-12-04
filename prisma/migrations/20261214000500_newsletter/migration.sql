-- Section 9 layer (c): per-skill newsletters. Learners subscribe to a skill; an
-- admin curates an issue (links plus a short summary); sending puts it in every
-- subscriber's inbox and queues one email each. NewsletterDelivery's primary
-- key makes the email send idempotent, so a cron run that dies half way picks
-- up where it stopped and nobody gets the same issue twice.
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

DO $$ BEGIN
  CREATE TYPE "NewsletterStatus" AS ENUM ('DRAFT', 'SENDING', 'SENT');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  CREATE TYPE "DeliveryStatus" AS ENUM ('SENT', 'FAILED', 'SKIPPED');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "NewsletterSubscription" (
    "userId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsletterSubscription_pkey" PRIMARY KEY ("userId","nodeId")
);

CREATE TABLE IF NOT EXISTS "NewsletterIssue" (
    "id" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "items" JSONB NOT NULL DEFAULT '[]',
    "status" "NewsletterStatus" NOT NULL DEFAULT 'DRAFT',
    "createdById" TEXT,
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "NewsletterIssue_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "NewsletterDelivery" (
    "issueId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "status" "DeliveryStatus" NOT NULL,
    "detail" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "NewsletterDelivery_pkey" PRIMARY KEY ("issueId","userId")
);

CREATE INDEX IF NOT EXISTS "NewsletterSubscription_nodeId_idx" ON "NewsletterSubscription"("nodeId");
CREATE INDEX IF NOT EXISTS "NewsletterIssue_nodeId_status_sentAt_idx" ON "NewsletterIssue"("nodeId", "status", "sentAt");
CREATE INDEX IF NOT EXISTS "NewsletterIssue_status_idx" ON "NewsletterIssue"("status");
CREATE INDEX IF NOT EXISTS "NewsletterDelivery_userId_idx" ON "NewsletterDelivery"("userId");

SELECT pg_temp.add_constraint('NewsletterSubscription', 'NewsletterSubscription_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NewsletterSubscription', 'NewsletterSubscription_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_createdById_fkey',
  'FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NewsletterDelivery', 'NewsletterDelivery_issueId_fkey',
  'FOREIGN KEY ("issueId") REFERENCES "NewsletterIssue"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('NewsletterDelivery', 'NewsletterDelivery_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');

SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_title_length',
  'CHECK (char_length("title") BETWEEN 1 AND 140)');
SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_summary_length',
  'CHECK (char_length("summary") BETWEEN 1 AND 4000)');
SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_items_array',
  'CHECK (jsonb_typeof("items") = ''array'' AND jsonb_array_length("items") <= 20)');
SELECT pg_temp.add_constraint('NewsletterIssue', 'NewsletterIssue_sent_has_time',
  'CHECK ("status" = ''DRAFT'' OR "sentAt" IS NOT NULL)');

ALTER TABLE "NewsletterSubscription" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterIssue" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "NewsletterDelivery" ENABLE ROW LEVEL SECURITY;
