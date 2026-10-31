-- api_cache is written and read exclusively by the server (service role, which
-- bypasses RLS). Lock it down from anon/authenticated clients and add an
-- explicit deny policy so the linter is satisfied and the intent is documented.
REVOKE ALL ON public.api_cache FROM anon, authenticated;

DROP POLICY IF EXISTS "Cache readable by all authenticated" ON public.api_cache;
DROP POLICY IF EXISTS "Cache writable by all authenticated" ON public.api_cache;
DROP POLICY IF EXISTS "Cache updatable by all authenticated" ON public.api_cache;
DROP POLICY IF EXISTS "Cache is server-only" ON public.api_cache;

CREATE POLICY "Cache is server-only"
  ON public.api_cache
  FOR ALL
  TO anon, authenticated
  USING (false)
  WITH CHECK (false);