-- "Bring this to your group": three discussion questions for each step of a teaching, and a note for
-- the leader. Written once by the server (sophia-group) and shared.
CREATE TABLE IF NOT EXISTS public.teaching_group (
  key TEXT PRIMARY KEY,               -- "g1:<teaching key>:<hash of its parts>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teaching_group ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read teaching group questions" ON public.teaching_group;
CREATE POLICY "Anyone can read teaching group questions"
ON public.teaching_group
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
