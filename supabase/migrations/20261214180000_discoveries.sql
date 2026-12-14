-- Generated discoveries (Sophia's deep dives on any passage), cached so a
-- passage is written once and opens instantly after that.
-- Readable by anyone; written only by the server (service role).
CREATE TABLE IF NOT EXISTS public.discoveries (
  key TEXT PRIMARY KEY,               -- e.g. "BSB:Romans:8:31-35"
  data JSONB NOT NULL,                -- the checked discovery
  model TEXT,                         -- which model wrote it
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.discoveries ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read discoveries" ON public.discoveries;
CREATE POLICY "Anyone can read discoveries"
ON public.discoveries
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
