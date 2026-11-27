-- Run in the Supabase SQL editor as the project owner, AFTER `prisma migrate deploy`.
--
-- Prashnex does not use Supabase's Data API. The NestJS API connects with the
-- `postgres` role and enforces every authorization rule in application code.
-- Enabling RLS with no policies makes the public schema deny-by-default for
-- `anon` and `authenticated`, in case the Data API is left enabled.
--
-- Do not use `FORCE ROW LEVEL SECURITY` here: Prisma's role must remain able to
-- read and write every table.

DO $$
DECLARE
  table_row record;
BEGIN
  FOR table_row IN
    SELECT tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  LOOP
    BEGIN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', table_row.tablename);
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE NOTICE 'Skipping %: current role does not own the table', table_row.tablename;
    END;
  END LOOP;
END
$$;

REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated;
REVOKE ALL ON SCHEMA public FROM anon, authenticated;

-- Future tables created by the migration role also deny these roles by default.
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon, authenticated;
ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon, authenticated;

-- Verify: every public table should show rowsecurity = true.
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
ORDER BY tablename;
