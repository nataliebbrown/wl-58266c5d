// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-voice: Sophia reads a step of Behind the Text aloud.
//
// POST { book, chapter, start, end, step }   step: "intro" | "s1".."s6" | "thread" | "god"
//   -> { url, text }   (the saved recording, and the exact words it says)
// POST { scene }   a TimeWalk scene's setting (saved by sophia-scene), read the same way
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
const VOICE_VERSION = "v4";
const STYLE = [
  "Voice: A warm, smooth, confident adult female voice with a rich, slightly lower-mid vocal register and a subtle natural resonance.",
  "Accent: Contemporary American English with subtle African American English phonetic and rhythmic characteristics. Keep the accent natural, understated, and authentic.",
  "Tone: Calm, intelligent, approachable, reassuring, and quietly confident. Maintain a subtle smile in the voice.",
  "Pacing: Moderately brisk, consistent, and efficient, approximately 155 to 165 words per minute. Use short, natural pauses between phrases, and a clear, brief pause at the end of each sentence.",
  "Intonation: Controlled and gently melodic, with subtle pitch variation and smooth downward inflections at the end of statements.",
  "Pronunciation: Crisp, articulate, and precise, with smooth transitions between words and natural vowel sounds. Pronounce Hebrew and Greek words carefully.",
  "Delivery: A polished, premium digital personal assistant, here teaching the Bible. Maintain consistent vocal energy and clarity throughout.",
  "Avoid: Excessive enthusiasm, breathiness, vocal fry, exaggerated inflections, theatrical delivery, filler words, and overly emotional expression.",
].join("\n");

// Real pauses: each sentence is recorded on its own and joined with silence
const RATE = 24000; // OpenAI's PCM: 24 kHz, 16-bit, mono
const PAUSE_PARAGRAPH = 0.7;

/** A step's words as paragraphs of sentences */
function sentences(text: string): string[][] {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => p.split(/(?<=[.!?…][”"’']?)\s+(?=[“"‘']?[A-Z0-9])/).map(x => x.trim()).filter(Boolean));
}

async function speak(key: string, input: string): Promise<Uint8Array> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, voice: VOICE, input, instructions: STYLE, response_format: "pcm" }),
    });
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
    const detail = await res.text();
    console.error("OpenAI TTS error:", res.status, detail.slice(0, 300));
    if (res.status !== 429 && res.status < 500) throw Object.assign(new Error("tts"), { status: res.status });
    await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
  }
  throw Object.assign(new Error("tts"), { status: 429 });
}

/** Run jobs a few at a time */
async function pool<T>(jobs: (() => Promise<T>)[], size = 4): Promise<T[]> {
  const out: T[] = new Array(jobs.length);
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, jobs.length) }, async () => {
      while (next < jobs.length) {
        const i = next++;
        out[i] = await jobs[i]();
      }
    })
  );
  return out;
}

const silence = (seconds: number) => new Uint8Array(Math.round(seconds * RATE) * 2);

/** PCM pieces joined into one WAV file */
function wav(pieces: Uint8Array[]): Uint8Array {
  const dataLen = pieces.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(44 + dataLen);
  const v = new DataView(out.buffer);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + dataLen, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, dataLen, true);
  let o = 44;
  for (const p of pieces) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}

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
    let text: string | null;
    let path: string;
    if (body.scene) {
      // A TimeWalk scene: the words are the scene's saved setting, never the request's
      const sceneKey = String(body.scene);
      if (!/^[a-z0-9:_-]{3,80}$/.test(sceneKey)) return json({ error: "That scene wasn't found." }, 400);
      const res = await fetch(`${base()}/rest/v1/timewalk_scenes?key=eq.${encodeURIComponent(sceneKey)}&select=data`, { headers: admin() });
      const rows = res.ok ? await res.json() : [];
      text = rows[0]?.data?.setting ?? null;
      if (!text) return json({ error: "That scene hasn't been written yet." }, 404);
      path = `${VOICE_VERSION}/scenes/${sceneKey.replace(/:/g, "_")}-${await sha(text)}.wav`;
    } else {
      const book = String(body.book ?? "");
      const chapter = Number(body.chapter);
      const start = Number(body.start);
      const end = Number(body.end);
      const step = String(body.step ?? "");
      if (!book || !Number.isInteger(chapter) || !Number.isInteger(start) || !Number.isInteger(end) || !/^(intro|thread|god|s\d{1,2})$/.test(step)) return json({ error: "That step wasn't found." }, 400);

      const row = await loadTeaching(book, chapter, start, end);
      if (!row) return json({ error: "That teaching hasn't been written yet." }, 404);
      text = stepText(row.data, step);
      if (!text) return json({ error: "That step wasn't found." }, 404);
      path = `${VOICE_VERSION}/${book.replace(/\s+/g, "_")}/${chapter}/${start}-${end}/${step}-${await sha(text)}.wav`;
    }

    // Already recorded (same words, same voice): serve the saved recording
    const publicUrl = `${base()}/storage/v1/object/public/narration/${path}`;
    const head = await fetch(publicUrl, { method: "HEAD" });
    if (head.ok) return json({ url: publicUrl, text, cached: true });
    // Just checking (the app preparing the player): never record, so it costs nothing
    if (body.peek) return json({ error: "Not recorded yet." }, 404);

    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return json({ error: "Narration isn't set up yet." }, 500);
    // Each paragraph recorded on its own (a few at a time), then joined with real pauses
    const paras = sentences(text.slice(0, 6000));
    // One request per paragraph (the voice description is sent with each request, so fewer requests cost less);
    // the voice pauses between sentences itself, and real silence goes between paragraphs
    const flat = paras.map((sents, pi) => ({ sent: sents.join(" "), pause: pi === paras.length - 1 ? 0.3 : PAUSE_PARAGRAPH }));
    let clips: Uint8Array[];
    try {
      clips = await pool(flat.map(x => () => speak(key, x.sent)));
    } catch (e) {
      const status = (e as { status?: number }).status;
      return json({ error: status === 429 ? "Sophia’s voice is busy right now. Please try again in a moment." : "Couldn’t record this step. Please try again." }, status === 429 ? 429 : 502);
    }
    const audio = wav(clips.flatMap((c, i) => [c, silence(flat[i].pause)]));

    const up = await fetch(`${base()}/storage/v1/object/narration/${path}`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "audio/wav", "x-upsert": "true", "Cache-Control": "max-age=31536000" },
      body: audio,
    });
    if (!up.ok) console.error("Couldn't save narration:", up.status, (await up.text()).slice(0, 300));
    return json({ url: publicUrl, text, cached: false });
  } catch (error) {
    console.error("Voice error:", error);
    return json({ error: "Something went wrong with the narration. Please try again." }, 500);
  }
});
