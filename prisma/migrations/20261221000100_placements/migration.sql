-- College analytics: campus placement records per college and season.
-- Aggregates only; no table here names a student.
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
  CREATE TYPE "PlacementKind" AS ENUM ('INTERN', 'FTE', 'INTERN_FTE', 'PPO', 'OTHER');
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "PlacementSeason" (
    "id" TEXT NOT NULL,
    "collegeId" TEXT NOT NULL,
    "session" TEXT NOT NULL,
    "source" TEXT,
    "sourceUpdatedAt" TIMESTAMP(3),
    "summary" JSONB NOT NULL,
    "importedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlacementSeason_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PlacementCompany" (
    "id" TEXT NOT NULL,
    "seasonId" TEXT NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "PlacementCompany_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PlacementOffer" (
    "id" TEXT NOT NULL,
    "companyId" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "kind" "PlacementKind" NOT NULL,
    "kindLabel" TEXT NOT NULL,
    "noticeDate" TIMESTAMP(3),
    "ctcLPA" DOUBLE PRECISION,
    "ctcLabel" TEXT,
    "stipendPerMonth" INTEGER,
    "stipendLabel" TEXT,
    "eligibleBranches" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "cgpaCutoff" DOUBLE PRECISION,
    "selected" INTEGER,
    "selectedByBranch" JSONB,
    "location" TEXT,

    CONSTRAINT "PlacementOffer_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "PlacementBranchStat" (
    "seasonId" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "offers" INTEGER NOT NULL,
    "batchStrength" INTEGER,

    CONSTRAINT "PlacementBranchStat_pkey" PRIMARY KEY ("seasonId","branch")
);

ALTER TABLE "PlacementSeason" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlacementCompany" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlacementOffer" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "PlacementBranchStat" ENABLE ROW LEVEL SECURITY;

CREATE UNIQUE INDEX IF NOT EXISTS "PlacementSeason_collegeId_session_key" ON "PlacementSeason"("collegeId", "session");
CREATE UNIQUE INDEX IF NOT EXISTS "PlacementCompany_seasonId_name_key" ON "PlacementCompany"("seasonId", "name");
CREATE INDEX IF NOT EXISTS "PlacementOffer_companyId_idx" ON "PlacementOffer"("companyId");

SELECT pg_temp.add_constraint('PlacementSeason', 'PlacementSeason_collegeId_fkey',
  'FOREIGN KEY ("collegeId") REFERENCES "College"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PlacementCompany', 'PlacementCompany_seasonId_fkey',
  'FOREIGN KEY ("seasonId") REFERENCES "PlacementSeason"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PlacementOffer', 'PlacementOffer_companyId_fkey',
  'FOREIGN KEY ("companyId") REFERENCES "PlacementCompany"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('PlacementBranchStat', 'PlacementBranchStat_seasonId_fkey',
  'FOREIGN KEY ("seasonId") REFERENCES "PlacementSeason"("id") ON DELETE CASCADE ON UPDATE CASCADE');

SELECT pg_temp.add_constraint('PlacementOffer', 'PlacementOffer_numbers_check',
  'CHECK (("ctcLPA" IS NULL OR "ctcLPA" >= 0) AND ("stipendPerMonth" IS NULL OR "stipendPerMonth" >= 0) AND ("selected" IS NULL OR "selected" >= 0) AND ("cgpaCutoff" IS NULL OR "cgpaCutoff" BETWEEN 0 AND 10))');
SELECT pg_temp.add_constraint('PlacementBranchStat', 'PlacementBranchStat_numbers_check',
  'CHECK ("offers" >= 0 AND ("batchStrength" IS NULL OR "batchStrength" >= 0))');
