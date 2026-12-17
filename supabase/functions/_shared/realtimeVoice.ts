// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Sophia's voice through OpenAI's Realtime API (gpt-realtime-2.1-mini). The Speech API model
// (gpt-4o-mini-tts) shuts down on January 6, 2027; the Realtime models are its replacement.
//
// The Realtime API is made for conversation, so each line is asked for out of band ("say exactly
// the following", with no conversation around it), and what it said comes back as a transcript.
// Every clip is checked against the words it was given and recorded again if it strays.
//
// One WebSocket session reads several lines in turn (one response at a time), so a step keeps the
// same voice and a few sessions can run side by side.

import { wav } from "./voice.ts";

export const RT_MODEL = "gpt-realtime-2.1-mini";
/** Listens back to every clip (the Realtime transcript is the model's own text, not what the audio says) */
export const CHECK_MODEL = "gpt-transcribe";
const URL = `wss://api.openai.com/v1/realtime?model=${RT_MODEL}`;

export type RtOptions = { voice: string; instructions: string; speed?: number; /** words that help the listener spell names */ vocabulary?: string };
export type RtClip = { pcm: Uint8Array; transcript: string; heard: string; audioTokens: number; textTokens: number; tries: number; ms: number };

/** What a clip really says, heard by a separate speech-to-text model */
export async function hear(key: string, pcm: Uint8Array, prompt = "", language?: string): Promise<string> {
  const form = new FormData();
  if (language) form.append("language", language);
  form.append("file", new Blob([wav([pcm])], { type: "audio/wav" }), "clip.wav");
  form.append("model", CHECK_MODEL);
  if (prompt) form.append("prompt", prompt.slice(0, 800));
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", { method: "POST", headers: { Authorization: `Bearer ${key}` }, body: form });
    if (res.ok) return (await res.json()).text ?? "";
    if (res.status !== 429 && res.status < 500) throw new Error(`transcribe ${res.status} ${(await res.text()).slice(0, 120)}`);
    await new Promise(r => setTimeout(r, 800 * (attempt + 1)));
  }
  throw new Error("transcribe: busy");
}

const b64 = (s: string) => {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const join = (parts: Uint8Array[]) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) (out.set(p, o), (o += p.length));
  return out;
};

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
/** 0..9999 in words: 40 -> "forty", 119 -> "one hundred nineteen" */
export function numberWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` ${numberWords(n % 100)}` : ""}`;
  return `${numberWords(Math.floor(n / 1000))} thousand${n % 1000 ? ` ${numberWords(n % 1000)}` : ""}`;
}

/**
 * Bible references the way a teacher says them, so the voice never has to guess:
 * "Isaiah 40:3–5" -> "Isaiah forty, verses three to five"; "John 3:16" -> "John three, verse sixteen".
 * Only what's spoken changes; the words on screen stay as they are.
 */
export function spokenRefs(text: string): string {
  return text.replace(/\b((?:[1-3] )?[A-Z][a-z]+(?: of [A-Z][a-z]+)?) (\d{1,3}):(\d{1,3})(?:\s?[–—-]\s?(\d{1,3}))?\b/g, (_m, book, ch, v, end) => {
    const b = book.replace(/^([1-3]) /, (_: string, d: string) => `${["", "First", "Second", "Third"][Number(d)]} `);
    return end ? `${b} ${numberWords(+ch)}, verses ${numberWords(+v)} to ${numberWords(+end)}` : `${b} ${numberWords(+ch)}, verse ${numberWords(+v)}`;
  });
}

/** Words only: lowercase, no punctuation or accents/vowel points, numbers as words (so "39" and "thirty-nine" agree). Any script. */
export const words = (s: string) =>
  spokenRefs(s)
    .replace(/\b\d{1,4}\b/g, d => numberWords(Number(d)))
    .replace(/\bonto\b/gi, "on to")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/[’']/g, "")
    .replace(/[-־]/g, " ")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .map(hebrewKey);

/** Hebrew read aloud: the divine name is said as Adonai, and spellings with or without the optional vowel letters (ו, י) are one word */
function hebrewKey(w: string): string {
  if (!/[\u05D0-\u05EA]/.test(w)) return w;
  const k = w === "יהוה" ? "אדני" : w;
  return k[0] + k.slice(1).replace(/[וי]/g, "");
}

/** Hebrew or Greek letters in the text (they're read in their own language) */
export const scriptOf = (s: string): "he" | "el" | null => (/[\u0590-\u05FF]/.test(s) ? "he" : /[\u0370-\u03FF\u1F00-\u1FFF]/.test(s) ? "el" : null);
/** Mostly Hebrew or Greek, not English with a word or two */
const mostlyForeign = (s: string) => {
  const letters = s.replace(/[^\p{L}]/gu, "");
  const foreign = s.replace(/[^\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]/g, "").replace(/[\u0591-\u05C7]/g, "");
  return letters.length > 0 && foreign.length / letters.length > 0.6;
};

/** How closely what was said matches what was asked (0..1, by words in order) */
export function fidelity(expected: string, said: string): number {
  const a = words(expected);
  const b = words(said);
  if (!a.length) return b.length ? 0 : 1;
  // Edit distance over words
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return Math.max(0, 1 - prev[b.length] / a.length);
}

/** For a verse read wholly in Hebrew or Greek (same voice, nothing else to think about) */
const ORIGINAL_STYLE =
  "A warm, calm, clear female voice reading a Bible verse in its original language (Biblical Hebrew or Koine Greek) for a class. Use careful, standard scholarly pronunciation, every word distinct, unhurried and reverent. Read only the words given, once each, in order.";

const latinOnly = (s: string) => s.replace(/[\u0370-\u03FF\u1F00-\u1FFF\u0590-\u05FF]+/g, " ");

const ask = (text: string) =>
  `Read the text between the markers aloud, exactly as written: every word, in order, nothing added, nothing left out, no greeting or comment before or after. Read Hebrew in Hebrew and Greek in Greek, with their own pronunciation; read transliterated words (bereshit, logos, sabachthani) as the original-language words they are. The divine name יהוה is never pronounced: read it as Adonai.\n<<<\n${spokenRefs(text)}\n>>>`;

/** A session that reads lines one after another */
export class RealtimeReader {
  private ws: WebSocket;
  private ready: Promise<void>;
  private waiting: ((e: any) => void) | null = null;
  private dead: Error | null = null;

  constructor(private key: string, private opts: RtOptions) {
    // Server-side WebSockets can carry the key in a header (Deno); the subprotocol form is the fallback
    try {
      this.ws = new WebSocket(URL, { headers: { Authorization: `Bearer ${key}` } } as any);
    } catch {
      this.ws = new WebSocket(URL, ["realtime", `openai-insecure-api-key.${key}`]);
    }
    this.ready = new Promise((resolve, reject) => {
      this.ws.onopen = () => {
        this.send({
          type: "session.update",
          session: {
            type: "realtime",
            output_modalities: ["audio"],
            instructions: opts.instructions,
            audio: {
              input: { turn_detection: null },
              output: { voice: opts.voice, format: { type: "audio/pcm", rate: 24000 }, ...(opts.speed ? { speed: opts.speed } : {}) },
            },
          },
        });
        resolve();
      };
      this.ws.onerror = e => {
        this.dead = new Error(`realtime socket error: ${(e as any)?.message ?? "unknown"}`);
        reject(this.dead);
        this.waiting?.({ type: "socket.error" });
      };
      this.ws.onclose = e => {
        this.dead ??= new Error(`realtime socket closed: ${e.code} ${e.reason}`);
        this.waiting?.({ type: "socket.closed" });
      };
    });
    this.ws.onmessage = m => {
      const e = JSON.parse(typeof m.data === "string" ? m.data : new TextDecoder().decode(m.data));
      this.waiting?.(e);
    };
  }

  private send(e: object) {
    this.ws.send(JSON.stringify(e));
  }

  /** One line, read once (no checking) */
  private async once(text: string, instructions: string): Promise<Omit<RtClip, "tries" | "ms" | "heard">> {
    await this.ready;
    if (this.dead) throw this.dead;
    const audio: Uint8Array[] = [];
    let transcript = "";
    let audioTokens = 0;
    let textTokens = 0;
    const done = new Promise<void>((resolve, reject) => {
      this.waiting = e => {
        switch (e.type) {
          case "response.output_audio.delta":
          case "response.audio.delta":
            audio.push(b64(e.delta));
            break;
          case "response.output_audio_transcript.done":
          case "response.audio_transcript.done":
            transcript = e.transcript ?? transcript;
            break;
          case "response.output_audio_transcript.delta":
          case "response.audio_transcript.delta":
            if (!transcript) transcript = "";
            break;
          case "response.done": {
            const u = e.response?.usage?.output_token_details ?? {};
            audioTokens = u.audio_tokens ?? 0;
            textTokens = u.text_tokens ?? 0;
            if (e.response?.status !== "completed") return reject(Object.assign(new Error(`response ${e.response?.status}: ${JSON.stringify(e.response?.status_details ?? {}).slice(0, 200)}`), { status: 502 }));
            resolve();
            break;
          }
          case "error":
            console.error("Realtime error:", JSON.stringify(e.error).slice(0, 300));
            if (e.error?.code === "rate_limit_exceeded") return reject(Object.assign(new Error("rate limited"), { status: 429 }));
            // Errors about the session settings come before the response; only fail on errors once a response is due
            if (e.error?.type === "invalid_request_error") return reject(Object.assign(new Error(e.error.message), { status: 400 }));
            break;
          case "socket.error":
          case "socket.closed":
            reject(this.dead ?? new Error("socket closed"));
            break;
        }
      };
    });
    this.send({
      type: "response.create",
      response: { conversation: "none", input: [], output_modalities: ["audio"], instructions: `${instructions}\n\n${ask(text)}` },
    });
    await done;
    this.waiting = null;
    return { pcm: join(audio), transcript, audioTokens, textTokens };
  }

  /** One line, listened back to and read again (up to 3 times) if it strays from the words */
  async read(text: string, instructions = this.opts.instructions, min = 0.9): Promise<RtClip & { score: number }> {
    const t0 = Date.now();
    // A verse wholly in Hebrew or Greek: the English voice brief only gets in the way
    if (scriptOf(text) && mostlyForeign(text)) instructions = ORIGINAL_STYLE;
    let best: (Omit<RtClip, "tries" | "ms"> & { score: number }) | null = null;
    let tries = 0;
    for (; tries < 3; tries++) {
      const raw = await this.once(text, instructions);
      const lang = scriptOf(text);
      const foreign = lang && mostlyForeign(text);
      const heard = await hear(this.key, raw.pcm, this.opts.vocabulary ?? "", foreign ? lang : undefined).catch(e => (console.error("Couldn't listen back:", e.message), raw.transcript));
      const clip = { ...raw, heard };
      // A Hebrew or Greek word inside English may be heard back as a transliteration, so judge those lines on their English
      const score = lang && !foreign ? fidelity(latinOnly(text), latinOnly(heard)) : fidelity(text, heard);
      if (!best || score > best.score) best = { ...clip, score };
      if (score >= min) break;
      console.warn(`Realtime reading strayed (${score.toFixed(2)}): "${text.slice(0, 80)}" -> "${heard.slice(0, 80)}"`);
    }
    return { ...best!, tries: Math.min(tries + 1, 3), ms: Date.now() - t0 };
  }

  close() {
    try {
      this.ws.close();
    } catch {
      /* already closed */
    }
  }
}

/**
 * Read many lines across a few sessions (each session one line at a time); results in order.
 * A line can ask for its own speed (a session keeps one speed, so lines are grouped by it).
 */
export async function readAll(key: string, lines: { text: string; instructions?: string; speed?: number }[], opts: RtOptions, sessions = 4) {
  const out = new Array(lines.length);
  const groups = new Map<number, number[]>();
  lines.forEach((l, i) => {
    const s = l.speed ?? opts.speed ?? 1;
    groups.set(s, [...(groups.get(s) ?? []), i]);
  });
  const share = Math.max(1, Math.round(sessions / groups.size));
  await Promise.all(
    [...groups].map(async ([speed, idx]) => {
      const o = { ...opts, speed };
      let next = 0;
      const workers = Array.from({ length: Math.min(share, idx.length) }, async () => {
        const r = new RealtimeReader(key, o);
        try {
          while (next < idx.length) {
            const i = idx[next++];
            out[i] = await r.read(lines[i].text, lines[i].instructions ?? o.instructions);
            // Still not right after three tries: one more chance in a fresh session
            if (out[i].score < 0.9) {
              const fresh = new RealtimeReader(key, o);
              try {
                const again = await fresh.read(lines[i].text, lines[i].instructions ?? o.instructions);
                if (again.score > out[i].score) out[i] = { ...again, tries: out[i].tries + again.tries };
              } finally {
                fresh.close();
              }
            }
          }
        } finally {
          r.close();
        }
      });
      await Promise.all(workers);
    })
  );
  return out as (RtClip & { score: number })[];
}
