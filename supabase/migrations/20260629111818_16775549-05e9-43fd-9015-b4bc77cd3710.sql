
CREATE TABLE IF NOT EXISTS public.api_cache (
  cache_key text PRIMARY KEY,
  payload jsonb NOT NULL,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.api_cache TO authenticated;
GRANT ALL ON public.api_cache TO service_role;
ALTER TABLE public.api_cache ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Cache readable by all authenticated" ON public.api_cache FOR SELECT TO authenticated USING (true);
CREATE POLICY "Cache writable by all authenticated" ON public.api_cache FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Cache updatable by all authenticated" ON public.api_cache FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE INDEX IF NOT EXISTS api_cache_expires_idx ON public.api_cache (expires_at);

ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS preferred_language text DEFAULT 'en';
