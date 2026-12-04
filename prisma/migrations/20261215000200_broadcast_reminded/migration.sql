-- Section 10: Broadcast.remindedAt, set when the reminder fan-out has finished.
-- Additive and guarded, so the file is a no-op when it has already been applied.

ALTER TABLE "Broadcast" ADD COLUMN IF NOT EXISTS "remindedAt" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "Broadcast_remindAt_pending_idx" ON "Broadcast" ("remindAt") WHERE "remindedAt" IS NULL;
