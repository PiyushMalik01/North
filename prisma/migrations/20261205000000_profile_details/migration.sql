-- Optional personal details on the profile, plus columns that later pull
-- requests in this section fill: the avatar, a saved custom track, and the
-- result of a placement test.
--
-- Columns only, all nullable or defaulted, so nothing existing is touched.
-- Guarded throughout, so the file is a no-op when it has already been applied.

ALTER TABLE "UserProfile"
  ADD COLUMN IF NOT EXISTS "location"    TEXT,
  ADD COLUMN IF NOT EXISTS "gender"      TEXT,
  ADD COLUMN IF NOT EXISTS "pronouns"    TEXT,
  ADD COLUMN IF NOT EXISTS "branch"      TEXT,
  ADD COLUMN IF NOT EXISTS "avatar"      JSONB,
  ADD COLUMN IF NOT EXISTS "weeklyHours" INTEGER,
  ADD COLUMN IF NOT EXISTS "track"       TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];

ALTER TABLE "UserSkillProgress"
  ADD COLUMN IF NOT EXISTS "claimedLevel"   "Difficulty",
  ADD COLUMN IF NOT EXISTS "placementScore" INTEGER,
  ADD COLUMN IF NOT EXISTS "placedAt"       TIMESTAMP(3);

DO $$ BEGIN
  ALTER TABLE "UserProfile"
    ADD CONSTRAINT "UserProfile_weeklyHours_check"
    CHECK ("weeklyHours" IS NULL OR "weeklyHours" BETWEEN 1 AND 80);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
