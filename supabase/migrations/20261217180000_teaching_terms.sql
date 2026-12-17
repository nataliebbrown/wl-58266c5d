-- Plain words for Behind the Text: the terms in a teaching someone new to the Bible may not know,
-- each with a one-sentence meaning. Written once by the server (sophia-terms) and shared.
CREATE TABLE IF NOT EXISTS public.teaching_terms (
  key TEXT PRIMARY KEY,               -- "w1:<teaching key>:<hash of its text>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teaching_terms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read teaching terms" ON public.teaching_terms;
CREATE POLICY "Anyone can read teaching terms"
ON public.teaching_terms
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
