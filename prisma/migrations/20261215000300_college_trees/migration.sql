-- Section 11: a college's staff may now own subject trees, so the owner and
-- the college id must agree: a tree is college-owned exactly when it names a
-- college. Nothing created a college-owned tree before this, so no row is
-- expected to break the CHECK. Additive and guarded, a no-op when re-applied.

CREATE OR REPLACE FUNCTION pg_temp.add_constraint(tbl text, name text, definition text) RETURNS void AS $fn$
BEGIN
  EXECUTE format('ALTER TABLE %I ADD CONSTRAINT %I %s', tbl, name, definition);
EXCEPTION WHEN duplicate_object OR duplicate_table THEN NULL;
END;
$fn$ LANGUAGE plpgsql;

SELECT pg_temp.add_constraint('SkillTree', 'SkillTree_owner_college_check',
  'CHECK (("ownerType" = ''COLLEGE'') = ("collegeId" IS NOT NULL))');
