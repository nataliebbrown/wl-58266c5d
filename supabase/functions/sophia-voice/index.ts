// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-voice: Sophia reads a step of Behind the Text aloud.
//
// POST { book, chapter, start, end, step }   step: "intro" | "s1".."s6" | "thread" | "god"
//   -> { url, text }   (the saved recording, and the exact words it says)
// POST { scene }   a TimeWalk scene's setting (saved by sophia-scene), read the same way
// POST { opening }   Sophia's first words in "Talk with Sophia" (fixed lines in _shared/first-conversation.json)
// POST { reply, sig }   one of her chat replies, signed by chat-sophia (so only her words are ever read)
// POST { lesson, part }   one part of a Learn lesson's podcast (the words in _shared/lessons.json)
//
// The words come from the saved teaching on the server, never from the request,
// so this can only ever read Sophia's own checked teachings. Each step is recorded
// once in Sophia's voice (Sage, through OpenAI's Realtime API; see _shared/voice.ts), saved to the public
// "narration" storage bucket, and served from there to everyone after that.
// Chat replies are personal, so they're saved in the PRIVATE "narration_private" bucket instead and
// handed back as a signed link that stops working after an hour (asked again, a fresh link is made).
// The OpenAI key stays on the server (OPENAI_API_KEY secret).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { PAUSE_PARAGRAPH, PAUSE_SENTENCE, silence, speakLines, wav } from "../_shared/voice.ts";
import { replyIsSophias } from "../_shared/replySig.ts";
import FIRST from "../_shared/first-conversation.json" with { type: "json" };
import LESSONS from "../_shared/lessons.json" with { type: "json" };

/** A chat reply as it should sound: no markdown marks, lists as sentences */
function spoken(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s*/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*(?:[-*•]|\d+[.)])\s+/gm, "")
    .replace(/[*_`~]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

/** Bump when the voice or its style changes, so steps are recorded again (new ones are Sage on the Realtime API; older recordings keep playing) */
const VOICE_VERSION = "v5";

/** A step's words as paragraphs of sentences */
function sentences(text: string): string[][] {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => p.split(/(?<=[.!?…][”"’']?)\s+(?=[“"‘']?[A-Z0-9])/).map(x => x.trim()).filter(Boolean));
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

/** Chat-reply recordings: a private bucket, read only through signed links */
const PRIVATE_BUCKET = "narration_private";
/** How long a signed link to a chat-reply recording works (seconds) */
const SIGNED_SECONDS = 3600;

/** A one-hour signed link to a private recording, or null if it isn't saved (or can't be signed) */
async function signedUrl(path: string): Promise<string | null> {
  const res = await fetch(`${base()}/storage/v1/object/sign/${PRIVATE_BUCKET}/${path}`, {
    method: "POST",
    headers: { ...admin(), "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: SIGNED_SECONDS }),
  });
  if (!res.ok) return null;
  const out = await res.json().catch(() => null);
  const rel = out?.signedURL ?? out?.signedUrl;
  if (!rel) return null;
  return /^https?:/.test(rel) ? rel : `${base()}/storage/v1${rel.startsWith("/") ? "" : "/"}${rel}`;
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 30000) ?? (await guard(req, "sophia-voice", LIMITS.voice));
  if (refused) return refused;
  try {
    const body = await req.json();
    let text: string | null;
    let path: string;
    /** A chat reply: kept private, served only through a short-lived signed link */
    let isPrivate = false;
    if (body.lesson !== undefined) {
      // A Learn lesson's podcast: the stored lesson's own words, one part at a time, recorded only when someone plays it
      const id = String(body.lesson);
      const part = Number(body.part);
      const lesson = (LESSONS as Record<string, { parts: string[] }>)[id];
      if (!/^[a-z0-9-]{3,60}$/.test(id) || !lesson || !Number.isInteger(part) || part < 0 || part >= lesson.parts.length) return json({ error: "That part of the lesson wasn't found." }, 404);
      text = lesson.parts[part];
      path = `${VOICE_VERSION}/lessons/${id}/${part}-${await sha(text)}.wav`;
    } else if (body.opening) {
      // Sophia's first words in "Talk with Sophia": fixed lines, chosen by key
      const k = String(body.opening);
      text = (FIRST as { openings: Record<string, { text: string }> }).openings[k]?.text ?? null;
      if (!text) return json({ error: "That line wasn't found." }, 404);
      path = `${VOICE_VERSION}/openings/${k}-${await sha(text)}.wav`;
    } else if (body.reply !== undefined) {
      // One of Sophia's chat replies: only with chat-sophia's signature, so only her words
      const raw = String(body.reply ?? "").trim();
      if (!raw || raw.length > 4000 || !(await replyIsSophias(raw, String(body.sig ?? "")))) return json({ error: "That reply can’t be read aloud." }, 403);
      text = spoken(raw);
      path = `${VOICE_VERSION}/replies/${await sha(raw)}.wav`;
      isPrivate = true;
    } else if (body.scene) {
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
    const bucket = isPrivate ? PRIVATE_BUCKET : "narration";
    const publicUrl = `${base()}/storage/v1/object/public/narration/${path}`;
    if (isPrivate) {
      const signed = await signedUrl(path);
      if (signed) return json({ url: signed, text, cached: true });
    } else {
      const head = await fetch(publicUrl, { method: "HEAD" });
      if (head.ok) return json({ url: publicUrl, text, cached: true });
    }
    // Just checking (the app preparing the player): never record, so it costs nothing
    if (body.peek) return json({ error: "Not recorded yet." }, 404);

    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return json({ error: "Narration isn't set up yet." }, 500);
    // Each sentence recorded on its own (a few at a time), then joined with real pauses: a short one
    // between sentences and a longer one between paragraphs, which is how the app follows along
    const paras = sentences(text.slice(0, 6000));
    const flat = paras.flatMap((sents, pi) => sents.map((sent, si) => ({ sent, pause: si < sents.length - 1 ? PAUSE_SENTENCE : pi === paras.length - 1 ? 0.3 : PAUSE_PARAGRAPH })));
    let clips: Uint8Array[];
    try {
      clips = await speakLines(key, flat.map(x => ({ text: x.sent })));
    } catch (e) {
      const status = (e as { status?: number }).status;
      return json({ error: status === 429 ? "Sophia’s voice is busy right now. Please try again in a moment." : "Couldn’t record this step. Please try again." }, status === 429 ? 429 : 502);
    }
    const audio = wav(clips.flatMap((c, i) => [c, silence(flat[i].pause)]));

    const up = await fetch(`${base()}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "audio/wav", "x-upsert": "true", "Cache-Control": isPrivate ? "private, max-age=3600" : "max-age=31536000" },
      body: audio,
    });
    if (!up.ok) console.error("Couldn't save narration:", up.status, (await up.text()).slice(0, 300));
    if (isPrivate) {
      const signed = up.ok ? await signedUrl(path) : null;
      if (!signed) return json({ error: "Couldn’t play this reply just now. Please try again in a moment." }, 502);
      return json({ url: signed, text, cached: false });
    }
    return json({ url: publicUrl, text, cached: false });
  } catch (error) {
    console.error("Voice error:", error);
    return json({ error: "Something went wrong with the narration. Please try again." }, 500);
  }
});
