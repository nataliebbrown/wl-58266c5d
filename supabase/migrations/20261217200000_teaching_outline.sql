-- "Teach this": a sermon or lesson outline from a teaching (big idea, points with verses, what it
-- shows about God, application, a closing question). Written once by the server (sophia-outline), shared.
CREATE TABLE IF NOT EXISTS public.teaching_outline (
  key TEXT PRIMARY KEY,               -- "o1:<teaching key>:<hash of its parts>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teaching_outline ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read teaching outlines" ON public.teaching_outline;
CREATE POLICY "Anyone can read teaching outlines"
ON public.teaching_outline
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
