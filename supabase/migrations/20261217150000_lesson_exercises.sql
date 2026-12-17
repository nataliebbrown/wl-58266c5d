-- Learn exercises, made doable in the app: each exercise as a few steps to work through (a text box,
-- a table to fill in, a checklist, a passage to read, a choice). Written once by the server
-- (sophia-exercise) and shared; readable by anyone. What a learner writes stays on their device.
CREATE TABLE IF NOT EXISTS public.lesson_exercises (
  key TEXT PRIMARY KEY,               -- e.g. "x2:theo-p1-m1-s1-l1:0:<hash of the instructions>"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.lesson_exercises ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read lesson exercises" ON public.lesson_exercises;
CREATE POLICY "Anyone can read lesson exercises"
ON public.lesson_exercises
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
