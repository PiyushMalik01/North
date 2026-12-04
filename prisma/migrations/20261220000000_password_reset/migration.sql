-- Forgot password: one-time reset links, and the moment a password last
-- changed so older sessions can be dropped.
--
-- Only a SHA-256 of each token is stored. Additive and guarded throughout, so
-- the file is a no-op when it has already been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "passwordChangedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "PasswordReset" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PasswordReset_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "PasswordReset_tokenHash_key" ON "PasswordReset"("tokenHash");
CREATE INDEX IF NOT EXISTS "PasswordReset_userId_idx" ON "PasswordReset"("userId");

SELECT pg_temp.add_constraint('PasswordReset', 'PasswordReset_userId_fkey',
  'FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE');
-- A SHA-256 in hex is exactly 64 characters.
SELECT pg_temp.add_constraint('PasswordReset', 'PasswordReset_tokenHash_format',
  'CHECK ("tokenHash" ~ ''^[0-9a-f]{64}$'')');
SELECT pg_temp.add_constraint('PasswordReset', 'PasswordReset_expires_after_created',
  'CHECK ("expiresAt" > "createdAt")');

ALTER TABLE "PasswordReset" ENABLE ROW LEVEL SECURITY;
