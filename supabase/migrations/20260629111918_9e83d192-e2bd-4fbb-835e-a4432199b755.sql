
DROP POLICY IF EXISTS "Cache readable by all authenticated" ON public.api_cache;
DROP POLICY IF EXISTS "Cache writable by all authenticated" ON public.api_cache;
DROP POLICY IF EXISTS "Cache updatable by all authenticated" ON public.api_cache;
REVOKE SELECT, INSERT, UPDATE, DELETE ON public.api_cache FROM authenticated;
-- service_role bypasses RLS, no policies needed for backend use.
