-- Section 12 layers (a) and (b): the careers dataset. Curated roles with their
-- demand, pay band, source and date checked; the skills each role needs; and
-- the firms that hire for them.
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
  CREATE TYPE "MarketTrend" AS ENUM ('UP', 'FLAT', 'DOWN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

CREATE TABLE IF NOT EXISTS "MarketRole" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "demand" INTEGER NOT NULL,
    "trend" "MarketTrend" NOT NULL DEFAULT 'FLAT',
    "salaryMinLpa" INTEGER,
    "salaryMaxLpa" INTEGER,
    "source" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "asOf" DATE NOT NULL,
    "published" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MarketRole_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "MarketRoleSkill" (
    "roleId" TEXT NOT NULL,
    "nodeId" TEXT NOT NULL,
    "weight" INTEGER NOT NULL DEFAULT 2,

    CONSTRAINT "MarketRoleSkill_pkey" PRIMARY KEY ("roleId","nodeId")
);

CREATE TABLE IF NOT EXISTS "Firm" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "blurb" TEXT NOT NULL,
    "sector" TEXT NOT NULL,
    "url" TEXT,
    "stack" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "published" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Firm_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "FirmRole" (
    "firmId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,

    CONSTRAINT "FirmRole_pkey" PRIMARY KEY ("firmId","roleId")
);

CREATE UNIQUE INDEX IF NOT EXISTS "MarketRole_slug_key" ON "MarketRole"("slug");

CREATE INDEX IF NOT EXISTS "MarketRole_published_sortOrder_idx" ON "MarketRole"("published", "sortOrder");

CREATE INDEX IF NOT EXISTS "MarketRoleSkill_nodeId_idx" ON "MarketRoleSkill"("nodeId");

CREATE UNIQUE INDEX IF NOT EXISTS "Firm_slug_key" ON "Firm"("slug");

CREATE INDEX IF NOT EXISTS "Firm_published_sortOrder_idx" ON "Firm"("published", "sortOrder");

CREATE INDEX IF NOT EXISTS "FirmRole_roleId_idx" ON "FirmRole"("roleId");





SELECT pg_temp.add_constraint('MarketRoleSkill', 'MarketRoleSkill_roleId_fkey',
  'FOREIGN KEY ("roleId") REFERENCES "MarketRole"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('MarketRoleSkill', 'MarketRoleSkill_nodeId_fkey',
  'FOREIGN KEY ("nodeId") REFERENCES "SkillNode"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('FirmRole', 'FirmRole_firmId_fkey',
  'FOREIGN KEY ("firmId") REFERENCES "Firm"("id") ON DELETE CASCADE ON UPDATE CASCADE');
SELECT pg_temp.add_constraint('FirmRole', 'FirmRole_roleId_fkey',
  'FOREIGN KEY ("roleId") REFERENCES "MarketRole"("id") ON DELETE CASCADE ON UPDATE CASCADE');

SELECT pg_temp.add_constraint('MarketRole', 'MarketRole_demand_range', 'CHECK ("demand" BETWEEN 0 AND 100)');
SELECT pg_temp.add_constraint('MarketRole', 'MarketRole_salary_band',
  'CHECK ("salaryMinLpa" IS NULL OR "salaryMaxLpa" IS NULL OR ("salaryMinLpa" >= 0 AND "salaryMinLpa" <= "salaryMaxLpa"))');
SELECT pg_temp.add_constraint('MarketRoleSkill', 'MarketRoleSkill_weight_range', 'CHECK ("weight" BETWEEN 1 AND 3)');

ALTER TABLE "MarketRole" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "MarketRoleSkill" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Firm" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "FirmRole" ENABLE ROW LEVEL SECURITY;
