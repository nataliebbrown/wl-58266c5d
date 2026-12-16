-- Sophia's narration for Behind the Text: each step recorded once (OpenAI, voice "Sage")
-- and shared. Public to read; written only by the server (service role).
INSERT INTO storage.buckets (id, name, public)
VALUES ('narration', 'narration', true)
ON CONFLICT (id) DO UPDATE SET public = true;
