-- Behind the Text with Sophia: a teaching on a passage, written once and shared,
-- so it opens instantly after that. Readable by anyone; written only by the
-- server (service role). Holds the passage teaching only, never anything about a reader.
CREATE TABLE IF NOT EXISTS public.teachings (
  key TEXT PRIMARY KEY,               -- e.g. "t1:BSB:Romans:8:28-30"
  data JSONB NOT NULL,                -- the checked teaching
  model TEXT,                         -- which model wrote it
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teachings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read teachings" ON public.teachings;
CREATE POLICY "Anyone can read teachings"
ON public.teachings
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
