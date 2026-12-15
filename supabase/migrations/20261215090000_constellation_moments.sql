-- The reader's constellation: every moment of light (a chapter read, a study,
-- what they wrote), so their sky follows them to every device.
-- Each row is readable and writable only by its owner.
CREATE TABLE IF NOT EXISTS public.constellation_moments (
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  id TEXT NOT NULL,                    -- the moment's id on the device ("l-<ms>-…")
  at TIMESTAMPTZ NOT NULL,             -- when it happened
  data JSONB NOT NULL,                 -- the moment: stars, source, label, weight…
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id)
);

ALTER TABLE public.constellation_moments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own constellation" ON public.constellation_moments;
CREATE POLICY "Users read their own constellation" ON public.constellation_moments
FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users add to their own constellation" ON public.constellation_moments;
CREATE POLICY "Users add to their own constellation" ON public.constellation_moments
FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users update their own constellation" ON public.constellation_moments;
CREATE POLICY "Users update their own constellation" ON public.constellation_moments
FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users remove from their own constellation" ON public.constellation_moments;
CREATE POLICY "Users remove from their own constellation" ON public.constellation_moments
FOR DELETE USING (auth.uid() = user_id);

NOTIFY pgrst, 'reload schema';
