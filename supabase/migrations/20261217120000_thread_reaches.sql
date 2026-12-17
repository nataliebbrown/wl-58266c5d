-- The Threads tool: Sophia's explanation of how a verse connects to the passages readers link to it
-- most. Written once by the server and shared; readable by anyone.
CREATE TABLE IF NOT EXISTS public.thread_reaches (
  key TEXT PRIMARY KEY,               -- e.g. "r1:Hebrews 1:2:<hash of the links>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.thread_reaches ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read thread reaches" ON public.thread_reaches;
CREATE POLICY "Anyone can read thread reaches"
ON public.thread_reaches
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
