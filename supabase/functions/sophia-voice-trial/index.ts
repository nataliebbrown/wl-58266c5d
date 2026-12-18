// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// sophia-voice-trial: the same short sermon sample read by each candidate voice, to choose Sophia's
// voice for the Realtime API (the Speech API model shuts down on January 6, 2027).
//
// POST { voice: "tts-sage" | "sage" | "marin" | "cedar" | ... }
//   -> { url, seconds, lines: [{ kind, text, said, score, tries, ms, seconds }], audioTokens, textTokens, ms }
//
// Only the fixed sample below is ever read, and each voice is recorded once and kept, so this can't
// be used to make other audio or to run up the bill.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { LIMITS, guard, tooBig } from "../_shared/guard.ts";
import { RATE, READ_SPEED, READ_STYLE, silence, speak, SPEED, STYLE, wav } from "../_shared/voice.ts";
import { RT_MODEL, readAll, fidelity, hear } from "../_shared/realtimeVoice.ts";

const TRIAL = "t10";
const VOICES = ["tts-sage", "sage", "marin", "cedar", "coral", "shimmer", "ballad", "verse", "alloy", "ash", "echo"];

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


// A minute of Behind the Text, as Sophia teaches it: the reading (BSB) and the teaching, with the
// hard parts: Hebrew words, names, references, numbers and dates, a long sentence, a question.
const SAMPLE = [
  { kind: "read", text: "Comfort, comfort My people, says your God." },
  { kind: "read", text: "Speak tenderly to Jerusalem, and proclaim to her that her forced labor has been completed; her iniquity has been pardoned. For she has received from the hand of the LORD double for all her sins." },
  { kind: "teach", text: "Notice how the chapter opens. After thirty-nine chapters of warning, the very first word is comfort, and God says it twice." },
  { kind: "teach", text: "The Hebrew word is nachamu, from nacham, and it carries the sense of a deep breath of relief after grief." },
  { kind: "teach", text: "Isaiah 40:3–5 picks this up with a voice in the wilderness, and all four Gospels hear John the Baptist in it." },
  { kind: "teach", text: "When Babylon burned the temple in 586 BC, the exiles who heard these words had lost the land, the king, and the house of God, and they would wait about seventy years before Cyrus let the first of them go home under Zerubbabel." },
  { kind: "teach", text: "Melchizedek, Nebuchadnezzar, and the Septuagint will all come up later, but hold on to this: God speaks first, and He speaks tenderly." },
  { kind: "teach", text: "So here is a question to sit with: where do you need to hear that your warfare is ended?" },
  // Other languages: original script inside English, whole verses in Hebrew and Greek, transliteration, Aramaic, Latin
  { kind: "teach", text: "The Bible's first word is בְּרֵאשִׁית, bereshit, which means in the beginning." },
  { kind: "teach", text: "John chooses the Greek word λόγος, logos, for the Word who was with God." },
  { kind: "read", text: "שְׁמַע יִשְׂרָאֵל יְהוָה אֱלֹהֵינוּ יְהוָה אֶחָד" },
  { kind: "read", text: "Ἐν ἀρχῇ ἦν ὁ λόγος, καὶ ὁ λόγος ἦν πρὸς τὸν θεόν, καὶ θεὸς ἦν ὁ λόγος." },
  { kind: "teach", text: "From the cross Jesus cried out in Aramaic, Eloi, Eloi, lema sabachthani, my God, my God, why have You forsaken me?" },
  { kind: "teach", text: "The Reformers summed it up in Latin: sola gratia, sola fide, solus Christus, and Paul's own word for grace is charis." },
];

serve(async req => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });
  // Public, so counted: no one can misuse it or run up the bill (../_shared/guard.ts)
  const refused = tooBig(req, 10000) ?? (await guard(req, "sophia-voice-trial", LIMITS.trial));
  if (refused) return refused;
  try {
    const { voice, take } = await req.json();
    // A second take (1-3) of the same trial, to hear how much it varies
    const round = [1, 2, 3].includes(take) ? `-take${take}` : "";
    if (!VOICES.includes(voice)) return json({ error: `Pick one of: ${VOICES.join(", ")}` }, 400);
    const path = `trials/${TRIAL}/${voice}${round}`;

    // Recorded already: hand it back
    const kept = await fetch(`${base()}/storage/v1/object/public/narration/${path}.json`);
    if (kept.ok) return json({ ...(await kept.json()), cached: true });

    const key = Deno.env.get("OPENAI_API_KEY");
    if (!key) return json({ error: "Missing OPENAI_API_KEY" }, 500);
    const t0 = Date.now();

    let clips;
    if (voice === "tts-sage") {
      // Today's voice, for comparison (the Speech API, until it shuts down)
      clips = [];
      for (const s of SAMPLE) {
        const t = Date.now();
        const pcm = await speak(key, s.text, s.kind === "read" ? READ_STYLE : STYLE);
        clips.push({ pcm, transcript: "", score: null, tries: 1, ms: Date.now() - t, audioTokens: 0, textTokens: 0 });
      }
    } else {
      clips = await readAll(key, SAMPLE.map(s => (s.kind === "read" ? { text: s.text, instructions: READ_STYLE, speed: READ_SPEED } : { text: s.text, instructions: STYLE })), { voice, instructions: STYLE, speed: SPEED }, 4);
    }

    // What the audio really says: a separate speech-to-text model listens to each clip
    await Promise.all(
      clips.map(async (c, i) => {
        c.heard ??= await hear(key, c.pcm, "", /[\u0590-\u05FF]/.test(SAMPLE[i].text) && !/[a-z]/.test(SAMPLE[i].text) ? "he" : /[\u0370-\u03FF\u1F00-\u1FFF]/.test(SAMPLE[i].text) && !/[a-z]{3}/.test(SAMPLE[i].text.replace(/[\u0370-\u03FF\u1F00-\u1FFF]/g, "")) ? "el" : undefined).catch(e => `(couldn't transcribe: ${e.message})`);
        c.heardScore = fidelity(SAMPLE[i].text, c.heard);
      })
    );

    const pieces = [];
    clips.forEach((c, i) => pieces.push(c.pcm, silence(i === clips.length - 1 ? 0.3 : SAMPLE[i].kind === "read" ? 0.8 : 0.45)));
    const audio = wav(pieces);
    const up = await fetch(`${base()}/storage/v1/object/narration/${path}.wav`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "audio/wav", "x-upsert": "true" },
      body: audio,
    });
    if (!up.ok) return json({ error: `Couldn't save: ${up.status} ${(await up.text()).slice(0, 200)}` }, 502);

    const result = {
      voice,
      model: voice === "tts-sage" ? "gpt-4o-mini-tts" : RT_MODEL,
      url: `${base()}/storage/v1/object/public/narration/${path}.wav`,
      seconds: Math.round(((audio.length - 44) / 2 / RATE) * 10) / 10,
      ms: Date.now() - t0,
      audioTokens: clips.reduce((n, c) => n + (c.audioTokens ?? 0), 0),
      textTokens: clips.reduce((n, c) => n + (c.textTokens ?? 0), 0),
      lines: clips.map((c, i) => ({
        kind: SAMPLE[i].kind,
        text: SAMPLE[i].text,
        said: c.transcript,
        heard: c.heard,
        heardScore: Math.round(c.heardScore * 1000) / 1000,
        score: c.score ?? (c.transcript ? fidelity(SAMPLE[i].text, c.transcript) : null),
        tries: c.tries,
        ms: c.ms,
        seconds: Math.round((c.pcm.length / 2 / RATE) * 100) / 100,
        // How much of the clip's start and end is exact silence (our timing finds the gaps we add)
        zeroEdges: edges(c.pcm),
      })),
    };
    await fetch(`${base()}/storage/v1/object/narration/${path}.json`, {
      method: "POST",
      headers: { ...admin(), "Content-Type": "application/json", "x-upsert": "true" },
      body: JSON.stringify(result),
    });
    return json(result);
  } catch (e) {
    console.error("Voice trial error:", e);
    return json({ error: String(e?.message ?? e), status: e?.status }, 500);
  }
});

async function transcribe(key: string, audio: Uint8Array): Promise<string> {
  const form = new FormData();
  form.append("file", new Blob([audio], { type: "audio/wav" }), "clip.wav");
  form.append("model", "gpt-4o-transcribe");
  form.append("prompt", "A Bible teaching. Names: Zerubbabel, Melchizedek, Nebuchadnezzar, Cyrus, Septuagint. Hebrew: nachamu, nacham.");
  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
  if (!res.ok) throw new Error(`${res.status} ${(await res.text()).slice(0, 120)}`);
  return (await res.json()).text ?? "";
}

/** The longest run of exact zeros inside the clip (in seconds), and whether it starts or ends in silence */
function edges(pcm: Uint8Array) {
  const v = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.length / 2));
  let run = 0;
  let longest = 0;
  for (let i = 0; i < v.length; i++) {
    if (v[i] === 0) run++;
    else {
      longest = Math.max(longest, run);
      run = 0;
    }
  }
  longest = Math.max(longest, run);
  return { longestZeroRun: Math.round((longest / RATE) * 1000) / 1000 };
}
