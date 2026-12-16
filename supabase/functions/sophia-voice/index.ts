// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-voice: Sophia reads a step of Behind the Text aloud.
//
// POST { book, chapter, start, end, step }   step: "intro" | "s1".."s6" | "thread" | "god"
//   -> { url, text }   (the saved recording, and the exact words it says)
//
// The words come from the saved teaching on the server, never from the request,
// so this can only ever read Sophia's own checked teachings. Each step is recorded
// once with OpenAI's text-to-speech (voice "Sage"), saved to the public
// "narration" storage bucket, and served from there to everyone after that.
// The OpenAI key stays on the server (OPENAI_API_KEY secret).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const VOICE = "sage";
const MODEL = "gpt-4o-mini-tts";
/** Bump when the voice or its style changes, so steps are recorded again */
const VOICE_VERSION = "v1";
const STYLE =
  "You are Sophia, a warm, thoughtful Bible teacher. Speak calmly and unhurriedly, like a gentle podcast host sitting with a friend. Let the meaning land: brief natural pauses between thoughts, a little warmth on what it shows about God. Pronounce Hebrew and Greek words carefully.";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const base = () => Deno.env.get("SUPABASE_URL");
const admin = () => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}` };
};

/** The newest saved teaching for this passage */
async function loadTeaching(book: string, chapter: number, start: number, end: number) {
  const suffix = `:BSB:${book}:${chapter}:${start}-${end}`;
  const res = await fetch(`${base()}/rest/v1/teachings?key=like.*${encodeURIComponent(suffix)}&select=key,data,created_at&order=created_at.desc&limit=1`, { headers: admin() });
  const rows = res.ok ? await res.json() : [];
  return rows[0] ?? null;
}

/** The words of one step, as the app shows them */
function stepText(t, step: string): string | null {
  if (step === "intro") return [t.title, t.intro, ...(t.context?.parts ?? []).map(p => p.text)].filter(Boolean).join("\n\n");
  if (step === "thread" && t.thread) return [t.thread.title, t.thread.sub, ...t.thread.rows.map(r => `${r.to}. ${r.note}`), t.thread.end?.title, t.thread.end?.finale].filter(Boolean).join("\n\n");
  if (step === "god") return [t.god?.title, ...(t.god?.paragraphs ?? [])].filter(Boolean).join("\n\n");
  const stop = (t.stops ?? []).find(s => s.id === step);
  return stop ? [stop.title, ...stop.paragraphs].join("\n\n") : null;
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  try {
    const body = await req.json();
    const book = String(body.book ?? "");
    const chapter = Number(body.chapter);
    const start = Number(body.start);
    const end = Number(body.end);
    const step = String(body.step ?? "");
    if (!book || !Number.isInteger(chapter) || !Number.isInteger(start) || !Number.isInteger(end) || !/^(intro|thread|god|s\d{1,2})$/.test(step)) return json({ error: "That step wasn't found." }, 400);

    const row = await loadTeaching(book, chapter, start, end);
    if (!row) return json({ error: "That teaching hasn't been written yet." }, 404);
    const text = stepText(row.data, step);
    if (!text) return json({ error: "That step wasn't found." }, 404);

    // Already recorded (same words, same voice): serve the saved recording
    const path = `${VOICE_VERSION}/${book.replace(/\s+/g, "_")}/${chapter}/${start}-${end}/${step}-${await sha(text)}.mp3`;
    const publicUrl = `${base()}/storage/v1/object/public/narration/${path}`;
    const head = await fetch(publicUrl, { method: "HEAD" });
    if (head.ok) return json({ url: publicUrl, text, cached: true });

    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return json({ error: "Narration isn't set up yet." }, 500);
    const tts = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, voice: VOICE, input: text.slice(0, 4000), instructions: STYLE, response_format: "mp3" }),
    });
    if (!tts.ok) {
      const detail = await tts.text();
      console.error("OpenAI TTS error:", tts.status, detail.slice(0, 400));
      return json({ error: tts.status === 429 ? "Sophia’s voice is busy right now. Please try again in a moment." : "Couldn’t record this step. Please try again." }, tts.status === 429 ? 429 : 502);
    }
    const audio = new Uint8Array(await tts.arrayBuffer());

    const up = await fetch(`${base()}/storage/v1/object/narration/${path}`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "audio/mpeg", "x-upsert": "true", "Cache-Control": "max-age=31536000" },
      body: audio,
    });
    if (!up.ok) console.error("Couldn't save narration:", up.status, (await up.text()).slice(0, 300));
    return json({ url: publicUrl, text, cached: false });
  } catch (error) {
    console.error("Voice error:", error);
    return json({ error: "Something went wrong with the narration. Please try again." }, 500);
  }
});
