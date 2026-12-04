-- Section 13: the signed-in app's theme and accent, stored on the profile so a
-- choice follows the learner to another device. LIGHT and "ink" are the look
-- the app has always had, so every existing learner sees no change.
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
  CREATE TYPE "AppTheme" AS ENUM ('LIGHT', 'DARK');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "appTheme" "AppTheme" NOT NULL DEFAULT 'LIGHT';
ALTER TABLE "UserProfile" ADD COLUMN IF NOT EXISTS "accent" TEXT NOT NULL DEFAULT 'ink';

-- Keep in step with APP_ACCENTS in src/lib/theme/accents.ts.
SELECT pg_temp.add_constraint('UserProfile', 'UserProfile_accent_known',
  'CHECK ("accent" IN (''ink'', ''blue'', ''green'', ''purple'', ''pink'', ''orange''))');
