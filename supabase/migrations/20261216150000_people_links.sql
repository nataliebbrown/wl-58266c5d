-- People web: how two people are connected, explained once by Sophia (grounded in their profiles,
-- shared events and the verses naming both) and shared. Readable by anyone; written only by the
-- server (service role).
CREATE TABLE IF NOT EXISTS public.people_links (
  key TEXT PRIMARY KEY,               -- e.g. "p1:david_994|saul_2479"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.people_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read people links" ON public.people_links;
CREATE POLICY "Anyone can read people links"
ON public.people_links
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
