-- "Where scholars differ": the open questions on a chapter (interpretation, translation,
-- manuscripts, history, places), written once and shared. Often empty: nothing is invented.
-- Readable by anyone; written only by the server (service role).
CREATE TABLE IF NOT EXISTS public.scholar_notes (
  key TEXT PRIMARY KEY,               -- e.g. "d1:BSB:Genesis:1"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.scholar_notes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read scholar notes" ON public.scholar_notes;
CREATE POLICY "Anyone can read scholar notes"
ON public.scholar_notes
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
