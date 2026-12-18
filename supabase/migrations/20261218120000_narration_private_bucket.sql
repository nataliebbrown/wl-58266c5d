-- Recordings of Sophia's chat replies (sophia-voice, { reply, sig }) are kept private:
-- no public URL, no policies for anyone but the server (service role). The app gets a
-- signed link from sophia-voice that expires after one hour. Lesson podcasts, teachings,
-- scenes and fixed lines stay in the public "narration" bucket.
INSERT INTO storage.buckets (id, name, public)
VALUES ('narration_private', 'narration_private', false)
ON CONFLICT (id) DO UPDATE SET public = false;

-- How many chat-reply recordings were saved publicly before this change (reported, not deleted)
SELECT count(*) AS public_reply_recordings
FROM storage.objects
WHERE bucket_id = 'narration' AND name LIKE '%/replies/%';
