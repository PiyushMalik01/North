-- Section 12 layer (c): consent for the public profile and recruiter search.
-- A public handle, and two switches that are off until the learner turns them
-- on. Recruiter visibility needs the public profile as well (CHECK).
--
-- Additive and guarded throughout, so the file is a no-op when it has already
-- been applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "username" TEXT;
ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "publicProfile" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "recruiterVisible" BOOLEAN NOT NULL DEFAULT false;

CREATE UNIQUE INDEX IF NOT EXISTS "UserProfile_username_key" ON "UserProfile"("username");

SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_username_format',
  'CHECK ("username" IS NULL OR "username" ~ ''^[a-z0-9_]{3,24}$'')');
SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_recruiter_needs_public',
  'CHECK (NOT "recruiterVisible" OR "publicProfile")');
