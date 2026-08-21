-- Row level security for a freshly created database.
--
-- Every public table in this project runs with RLS enabled. The application
-- connects as the table owner, which bypasses RLS, so this changes nothing for
-- the app while closing off direct Supabase client connections (the `anon` and
-- `authenticated` roles) that would otherwise read these tables.
--
-- Existing databases already have this; the loop is a no-op there.
DO $$
DECLARE t record;
BEGIN
  FOR t IN
    SELECT tablename
      FROM pg_tables
     WHERE schemaname = 'public'
       AND tablename <> '_prisma_migrations'
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
