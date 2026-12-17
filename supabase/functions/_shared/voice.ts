// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Sophia's voice ("Sage"): shared by the narration functions (sophia-sermon, sophia-voice).
//
// Recorded with OpenAI's Realtime API (gpt-realtime-2.1-mini), every line listened back to and
// recorded again if it strays from the words (see realtimeVoice.ts). The Speech API model
// (gpt-4o-mini-tts) shuts down on January 6, 2027; it stays here only as PROVIDER "speech".

import { readAll } from "./realtimeVoice.ts";

export const PROVIDER: "realtime" | "speech" = "realtime";
export const VOICE = "sage";
export const MODEL = "gpt-4o-mini-tts";
/** Bump when the voice or its style changes, so steps are recorded again */
export const VOICE_VERSION = "v4";
export const STYLE = [
  "Voice: A warm, smooth, confident adult female voice with a rich, slightly lower-mid vocal register and a subtle natural resonance.",
  "Accent: Contemporary American English with subtle African American English phonetic and rhythmic characteristics. Keep the accent natural, understated, and authentic.",
  "Tone: Calm, intelligent, approachable, reassuring, and quietly confident. Maintain a subtle smile in the voice.",
  "Pacing: Moderately brisk, consistent, and efficient, approximately 155 to 165 words per minute. Use short, natural pauses between phrases, and a clear, brief pause at the end of each sentence.",
  "Intonation: Controlled and gently melodic, with subtle pitch variation and smooth downward inflections at the end of statements.",
  "Pronunciation: Crisp, articulate, and precise, with smooth transitions between words and natural vowel sounds. Pronounce Hebrew and Greek words carefully.",
  "Delivery: A polished, premium digital personal assistant, here teaching the Bible. Maintain consistent vocal energy and clarity throughout.",
  "Avoid: Excessive enthusiasm, breathiness, vocal fry, exaggerated inflections, theatrical delivery, filler words, and overly emotional expression.",
].join("\n");

// Real pauses: each sentence is recorded on its own and joined with silence (the app finds
// sentences and paragraphs by these exact silences to highlight what's being said)
export const RATE = 24000; // OpenAI's PCM: 24 kHz, 16-bit, mono
export const PAUSE_SENTENCE = 0.35;
export const PAUSE_PARAGRAPH = 0.7;

export async function speak(key: string, input: string, instructions = STYLE): Promise<Uint8Array> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://api.openai.com/v1/audio/speech", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ model: MODEL, voice: VOICE, input, instructions, response_format: "pcm" }),
    });
    if (res.ok) return new Uint8Array(await res.arrayBuffer());
    const detail = await res.text();
    console.error("OpenAI TTS error:", res.status, detail.slice(0, 300));
    if (res.status !== 429 && res.status < 500) throw Object.assign(new Error("tts"), { status: res.status });
    await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
  }
  throw Object.assign(new Error("tts"), { status: 429 });
}

/**
 * Sophia reads each line (raw 24 kHz PCM back, in order). Each line can carry its own style
 * (reading Scripture is slower than teaching). Throws { status } on failure (429 when busy).
 */
export async function speakLines(key: string, lines: { text: string; instructions?: string }[]): Promise<Uint8Array[]> {
  if (PROVIDER === "speech") return pool(lines.map(l => () => speak(key, l.text, l.instructions ?? STYLE)));
  try {
    const clips = await readAll(key, lines, { voice: VOICE, instructions: STYLE }, 5);
    clips.forEach((c, i) => c.score < 0.9 && console.warn(`Kept a reading that didn't fully match (${c.score.toFixed(2)} after ${c.tries} tries): "${lines[i].text.slice(0, 100)}" -> "${c.heard.slice(0, 100)}"`));
    return clips.map(c => c.pcm);
  } catch (e) {
    console.error("Realtime voice error:", (e as Error)?.message);
    throw Object.assign(new Error("tts"), { status: (e as { status?: number }).status === 429 ? 429 : 502 });
  }
}

/** Run jobs a few at a time */
export async function pool<T>(jobs: (() => Promise<T>)[], size = 4): Promise<T[]> {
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

export const silence = (seconds: number) => new Uint8Array(Math.round(seconds * RATE) * 2);

/** PCM pieces joined into one WAV file */
export function wav(pieces: Uint8Array[]): Uint8Array {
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

