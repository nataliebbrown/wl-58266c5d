// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-sermon: Sophia teaches a step of Behind the Text aloud the way a good Bible teacher does:
// she reads a verse or two, then expounds on it, then reads the next and expounds on that. The
// spoken teaching is written from the saved teaching (its explanations, the notes on the phrases she
// marked, the word studies, footnotes and cross-references), so it overlaps the card without
// repeating it word for word. She reads the Berean Standard Bible (free to use, including in audio).
//
// POST { book, chapter, start, end, step, peek? }   step: "intro" | "s1".."s9" | "thread" | "god"
//   -> { url, segments: [{ kind: "read" | "teach", from, to, text, para, mark, start, end }] }
//
// Written once (Claude, the main model) and recorded once (OpenAI "Sage"), then shared with everyone:
// the script and its timings in the table teaching_sermons, the audio in the "narration" bucket.
// With `peek`, only what's already recorded (never writes or records, so it costs nothing).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { generateJson, ModelError } from "../_shared/sophiaModel.ts";
import { chapterVerses } from "../_shared/bible.ts";
import { RATE, silence, speakLines, STYLE, wav } from "../_shared/voice.ts";

/** Bump when the script rules or the voice change, so steps are written and recorded again */
const VERSION = "m1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};
const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
const base = () => Deno.env.get("SUPABASE_URL");
const admin = () => {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  return { apikey: key, Authorization: `Bearer ${key}` };
};

/** Reading Scripture aloud: the same voice, slower and with weight */
const READ_STYLE = STYLE.replace(
  /Pacing:[^\n]*/,
  "Pacing: Unhurried and deliberate, about 135 to 145 words per minute, reading Scripture aloud to a class. Let each phrase land, with natural pauses at commas and line breaks."
).replace(/Delivery:[^\n]*/, "Delivery: Reading the Bible aloud before teaching on it: clear, reverent and warm, never theatrical.");

async function loadTeaching(book: string, chapter: number, start: number, end: number) {
  const suffix = `:BSB:${book}:${chapter}:${start}-${end}`;
  const res = await fetch(`${base()}/rest/v1/teachings?key=like.*${encodeURIComponent(suffix)}&select=key,data,created_at&order=created_at.desc&limit=1`, { headers: admin() });
  const rows = res.ok ? await res.json() : [];
  return rows[0] ?? null;
}

async function sha(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, "0")).join("");
}

/** The card's paragraphs for a step, in the order the app shows them (the script points at them by number) */
function cardParas(t, step: string): string[] {
  if (step === "intro") return [t.intro, ...(t.context?.parts?.length ? t.context.parts.map(p => p.text) : t.context?.paragraphs ?? [])].filter(Boolean);
  if (step === "thread" && t.thread) return [t.thread.sub, ...t.thread.rows.map(r => `${r.to}. ${r.note}`), t.thread.end?.finale].filter(Boolean);
  if (step === "god") return t.god?.paragraphs ?? [];
  return t.stops?.find(s => s.id === step)?.paragraphs ?? [];
}

const SCHEMA = {
  type: "object",
  properties: {
    segments: {
      type: "array",
      items: {
        type: "object",
        properties: {
          kind: { type: "string", enum: ["read", "teach"] },
          from: { type: "integer", description: "First verse read, or taught on (0 when speaking generally)" },
          to: { type: "integer", description: "Last verse read, or taught on (0 when speaking generally)" },
          text: { type: "string", description: "For teach: the words Sophia says. For read: empty (the verses are read exactly)." },
          para: { type: "integer", description: "For teach: the number of the card paragraph this draws on most, or -1" },
          mark: { type: "string", description: "For teach: the exact marked phrase whose note this explains, or empty" },
        },
        required: ["kind", "from", "to", "text", "para", "mark"],
      },
    },
  },
  required: ["segments"],
};

const RULES = `You are Sophia, teaching the Bible aloud like a gifted expository teacher: someone who reads the text, then opens it up, verse by verse. This is spoken, not read: it should sound like a warm, thoughtful class or sermon, not like an article.

Write the spoken teaching as segments:
- "read" segments: Sophia reads verses aloud, exactly as written (you give only "from" and "to"; the app supplies the words). Usually one or two verses at a time, at most three.
- "teach" segments: what Sophia says. Each is one spoken paragraph of 40 to 110 words.

How a good teacher does it:
- Lead into each reading naturally ("Look at verse five." "Listen to how verse six answers that."), then read it, then expound: what it says, what the words mean, why it matters in its setting, how it connects to the rest of Scripture, and what it shows about God.
- Draw on everything given: the card's explanations, the notes on the marked phrases, the word studies (say the Hebrew or Greek word, what it means, and why it matters), the footnotes and cross-references. Go deeper than the card where the material allows; never copy it word for word.
- After a reading, quote short phrases back ("'Comfort, comfort my people.' Notice it is said twice.").
- Speak to the listener as "you" and "we". Warm, clear, unhurried, confident. Vary sentence length. No jargon without explaining it.

Faithfulness (most important):
- Only say what the passage, the material given, or well-established background supports. Never invent quotations, statistics, archaeology, or what a scholar or commentator said. Name a commentator or source only if it appears in the material.
- Where scholars differ, say so plainly and briefly.
- Never put words in God's mouth or in a biblical person's mouth beyond what the text says.

Spoken form:
- No markdown, lists, headings, parentheses, brackets, or verse citations like "40:3". Say "verse three" or "Isaiah chapter forty".
- Write numbers and abbreviations as they should be spoken. Spell Hebrew and Greek words the way they sound (for example "nacham", "logos").
- Do not announce yourself, do not say "in this segment", and do not end with a summary of what you covered.`;

function stepBrief(t, step: string, verses: { n: number; text: string }[]) {
  const paras = cardParas(t, step);
  const passage = verses.map(v => `[${v.n}] ${v.text}`).join("\n");
  const outline = `Teaching: "${t.title}" on ${t.label}.\nStops: ${t.stops.map((s, i) => `${i + 1}. ${s.title} (verses ${s.verses[0]}-${s.verses[1]})`).join("; ")}.`;
  const numbered = paras.map((p, i) => `(${i}) ${p}`).join("\n\n");
  if (step === "intro") {
    return {
      length: "about 1 and a half to 2 minutes spoken (220 to 300 words), usually no readings",
      job: `Open the class. Welcome the listener into ${t.label}, give the title's big idea, and set the scene: where this sits in the book, who wrote it and to whom, what was happening, and why it matters. End by inviting them to listen as you walk through it, verse by verse. You may read the opening verse if it draws them in, but usually do not read here: the verses are read at each stop.`,
      material: `${outline}\n\nIntro: ${t.intro}\n\nContext: ${t.context?.heading ?? ""}\n${numbered}\n\nThe passage (BSB):\n${passage}`,
      range: [t.start, t.end],
    };
  }
  if (step === "thread") {
    const rows = t.thread?.rows ?? [];
    return {
      length: "about 2 to 3 minutes spoken (300 to 420 words), no readings",
      job: `Follow the theme "${t.thread?.title}" through Scripture to Christ, stop by stop, as a teacher tracing a thread on a whiteboard. Quote short phrases from the places named where you are sure of the wording, but do not read whole verses (there are no "read" segments here). End with how it arrives at Jesus.`,
      material: `${outline}\n\nThe thread: ${t.thread?.title}\n${numbered}\n\nPlaces on the thread: ${rows.map(r => `${r.to} (${r.cite?.label})`).join("; ")}\nEnding: ${t.thread?.end?.title}. ${t.thread?.end?.finale ?? ""}\n\nThe passage (BSB):\n${passage}`,
      range: [t.start, t.end],
    };
  }
  if (step === "god") {
    return {
      length: "about 2 minutes spoken (260 to 340 words)",
      job: `Bring the class home: what this passage shows about who God is, and what that means for the listener today. You may read one key verse again, once, if it lands the point. Close by handing them the question to sit with: "${t.god?.question ?? ""}" (say it in your own words as the very last thing, then stop).`,
      material: `${outline}\n\n${t.god?.title}\n${numbered}\n\nThe passage (BSB):\n${passage}`,
      range: [t.start, t.end],
    };
  }
  const stop = t.stops.find(s => s.id === step);
  const [a, b] = stop.verses;
  const marks = (stop.marks ?? []).map(m => `- verse ${m.verse}, "${m.phrase}": ${m.note?.title}. ${m.note?.body}`).join("\n");
  const sources = (stop.sources ?? [])
    .map(s => (s.word ? `- word study, verse ${s.word.verse}: ${s.word.original} (${s.word.translit}), "${s.word.gloss}", ${s.word.strong}` : `- ${s.kind}: ${s.label}`))
    .join("\n");
  return {
    length: "3 to 4 minutes spoken in all, including the readings (450 to 600 words of teaching)",
    job: `Teach stop "${stop.title}", verses ${a} to ${b}. Read every verse from ${a} to ${b} in order (each exactly once), a verse or two at a time, and expound on each reading before moving on. Begin with a brief lead-in, then the first reading. Use the marked phrases' notes and the word studies at the verses they belong to (set "mark" to the exact phrase when a teach segment explains it).${stop.question ? ` End by posing this question for the listener to answer in their own words: "${stop.question}" (say it naturally as the last thing, then stop).` : ""}`,
    material: `${outline}\n\nThis stop's card:\n${numbered}\n\nPhrases Sophia marked, with her notes:\n${marks || "(none)"}\n\nBehind this stop:\n${sources || "(none)"}\n\nThe passage (BSB), this stop is verses ${a}-${b}:\n${passage}`,
    range: [a, b],
  };
}

/** Check the script: readings inside the range, every stop verse read in order, teaching that isn't empty */
function check(segments, step: string, range: [number, number], paraCount: number, marks: string[]) {
  const [a, b] = range;
  const out = [];
  for (const s of segments ?? []) {
    if (s.kind === "read") {
      const from = Math.max(a, Math.min(s.from, s.to));
      const to = Math.min(b, Math.max(s.from, s.to));
      if (from > to || to - from > 3) continue;
      out.push({ kind: "read", from, to, text: "", para: -1, mark: "" });
    } else {
      const text = String(s.text ?? "")
        .replace(/[*_#`[\]]/g, "")
        .replace(/\s+/g, " ")
        .trim();
      if (text.split(" ").length < 4) continue;
      const known = s.from >= a && s.to <= b && s.from <= s.to && s.from > 0;
      out.push({ kind: "teach", from: known ? s.from : 0, to: known ? s.to : 0, text: text.slice(0, 1400), para: Number.isInteger(s.para) && s.para >= 0 && s.para < paraCount ? s.para : -1, mark: marks.includes(s.mark) ? s.mark : "" });
    }
  }
  if (/^s\d+$/.test(step)) {
    // Each verse of the stop read, in order
    const read = out.filter(s => s.kind === "read").flatMap(s => Array.from({ length: s.to - s.from + 1 }, (_, i) => s.from + i));
    const want = Array.from({ length: b - a + 1 }, (_, i) => a + i);
    if (want.some(v => !read.includes(v))) return null;
    for (let i = 1; i < read.length; i++) if (read[i] < read[i - 1]) return null;
  }
  if (out.filter(s => s.kind === "teach").length < 2) return null;
  return out;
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
    const t = row.data;
    if (step === "thread" && !t.thread) return json({ error: "That step wasn't found." }, 404);
    if (/^s\d+$/.test(step) && !t.stops?.some(s => s.id === step)) return json({ error: "That step wasn't found." }, 404);

    // Already written and recorded for this version of the teaching
    const teachingHash = await sha(JSON.stringify([t.title, t.intro, t.context, t.thread, t.stops, t.god]));
    const key = `${VERSION}:${row.key}:${step}:${teachingHash}`;
    const saved = await fetch(`${base()}/rest/v1/teaching_sermons?key=eq.${encodeURIComponent(key)}&select=data`, { headers: admin() });
    const savedRows = saved.ok ? await saved.json() : [];
    if (savedRows[0]?.data?.url) return json({ ...savedRows[0].data, cached: true });
    if (body.peek) return json({ error: "Not recorded yet." }, 404);

    const openai = Deno.env.get("OPENAI_API_KEY");
    if (!openai) return json({ error: "Narration isn't set up yet." }, 500);

    // ---- Write it ----
    const verses = (await chapterVerses(book, chapter)).filter(v => v.n >= start && v.n <= end);
    if (!verses.length) return json({ error: "Couldn't read the passage." }, 502);
    const brief = stepBrief(t, step, verses);
    const paras = cardParas(t, step);
    const marks = (t.stops.find(s => s.id === step)?.marks ?? []).map(m => m.phrase);
    let segments = null;
    let model = "";
    const began = Date.now();
    // A second try only if there's time left to record (the function has a time limit)
    for (let attempt = 0; attempt < 2 && !segments && (attempt === 0 || Date.now() - began < 45000); attempt++) {
      const res = await generateJson(
        [
          { role: "system", content: RULES },
          { role: "user", content: `Length: ${brief.length}.\n\nYour job: ${brief.job}\n\nMaterial:\n${brief.material}\n\nThe card paragraphs are numbered (0), (1)… Set "para" on each teach segment to the one it draws on most (or -1).` },
        ],
        SCHEMA,
        "sermon",
        { reasoning: "medium" }
      );
      model = res.model;
      segments = check(res.data?.segments, step, brief.range, paras.length, marks);
    }
    if (!segments) return json({ error: "Couldn't write this part of the teaching. Please try again." }, 502);
    const byN = new Map(verses.map(v => [v.n, v.text]));
    for (const s of segments) if (s.kind === "read") s.text = Array.from({ length: s.to - s.from + 1 }, (_, i) => byN.get(s.from + i) ?? "").join(" ").trim();

    // ---- Record it: each segment on its own, joined with real pauses ----
    let clips: Uint8Array[];
    try {
      clips = await speakLines(openai, segments.map(s => ({ text: s.text, instructions: s.kind === "read" ? READ_STYLE : STYLE })));
    } catch (e) {
      const status = (e as { status?: number }).status;
      return json({ error: status === 429 ? "Sophia’s voice is busy right now. Please try again in a moment." : "Couldn’t record this part. Please try again." }, status === 429 ? 429 : 502);
    }
    const pieces: Uint8Array[] = [];
    let at = 0;
    const timed = segments.map((s, i) => {
      // A beat after each reading before she teaches on it; a shorter one between teaching paragraphs
      const pause = i === segments.length - 1 ? 0.3 : s.kind === "read" ? 0.8 : segments[i + 1].kind === "read" ? 0.6 : 0.45;
      const len = clips[i].length / 2 / RATE;
      pieces.push(clips[i], silence(pause));
      const out = { ...s, start: Math.round(at * 100) / 100, end: Math.round((at + len) * 100) / 100 };
      at += len + pause;
      return out;
    });
    const audio = wav(pieces);
    const path = `sermons/${VERSION}/${book.replace(/\s+/g, "_")}/${chapter}/${start}-${end}/${step}-${teachingHash}.wav`;
    const up = await fetch(`${base()}/storage/v1/object/narration/${path}`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "audio/wav", "x-upsert": "true", "Cache-Control": "max-age=31536000" },
      body: audio,
    });
    if (!up.ok) {
      console.error("Couldn't save the sermon audio:", up.status, (await up.text()).slice(0, 300));
      return json({ error: "Couldn’t save the recording. Please try again." }, 502);
    }
    const data = { url: `${base()}/storage/v1/object/public/narration/${path}`, segments: timed, duration: Math.round(at * 100) / 100 };
    const ins = await fetch(`${base()}/rest/v1/teaching_sermons`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", Prefer: "resolution=merge-duplicates" },
      body: JSON.stringify({ key, data, model }),
    });
    if (!ins.ok) console.error("Couldn't save the sermon:", ins.status, (await ins.text()).slice(0, 300));
    return json({ ...data, cached: false });
  } catch (e) {
    console.error("Sermon error:", e);
    const status = e instanceof ModelError ? (e.status === 429 ? 429 : 502) : 500;
    return json({ error: status === 429 ? "Sophia is busy right now. Please try again in a moment." : "Something went wrong with the teaching. Please try again." }, status);
  }
});
