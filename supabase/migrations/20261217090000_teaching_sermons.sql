-- Behind the Text, taught aloud: Sophia reads a verse or two, then expounds on it. Each step's
-- spoken script and the timing of every reading and teaching part in its recording (the audio is in
-- the "narration" bucket). Written once by the server and shared; readable by anyone.
CREATE TABLE IF NOT EXISTS public.teaching_sermons (
  key TEXT PRIMARY KEY,               -- e.g. "m1:t6:BSB:Isaiah:40:1-6:s1:<hash of the teaching>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.teaching_sermons ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read teaching sermons" ON public.teaching_sermons;
CREATE POLICY "Anyone can read teaching sermons"
ON public.teaching_sermons
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
