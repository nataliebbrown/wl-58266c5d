-- TimeWalk "Be there" scenes: a picture of the setting for a moment in the story (the land, the
-- season, what you'd see and hear), written once by Sophia and shared. Readable by anyone; written
-- only by the server (service role).
CREATE TABLE IF NOT EXISTS public.timewalk_scenes (
  key TEXT PRIMARY KEY,               -- e.g. "s1:adf74d4:Genesis 12:6–7:day"
  data JSONB NOT NULL,
  model TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.timewalk_scenes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read TimeWalk scenes" ON public.timewalk_scenes;
CREATE POLICY "Anyone can read TimeWalk scenes"
ON public.timewalk_scenes
FOR SELECT
USING (true);

NOTIFY pgrst, 'reload schema';
