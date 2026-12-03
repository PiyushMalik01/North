-- Shared rate-limit windows.
--
-- The limiter used to count in process memory, so on serverless hosting every
-- instance had its own budget and a cold start reset it. One row per limited
-- key (for example "signin:e:someone@example.com") holds the count for the
-- current window.
--
-- Additive and guarded, so it is safe to run on the shared database and a
-- no-op if it has already been applied.

CREATE TABLE IF NOT EXISTS "RateLimitWindow" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "resetAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimitWindow_pkey" PRIMARY KEY ("key")
);

-- Expired windows are swept by "resetAt".
CREATE INDEX IF NOT EXISTS "RateLimitWindow_resetAt_idx" ON "RateLimitWindow"("resetAt");

-- Every public table has row level security on; the app connects as the owner.
ALTER TABLE "RateLimitWindow" ENABLE ROW LEVEL SECURITY;
