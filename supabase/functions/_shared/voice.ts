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
/** The voice takes the profile slower than it asks (about 136 wpm when teaching); this brings teaching to ~155–165 */
export const SPEED = 1.13;
/** Scripture keeps its own, slower pace (~135–145 wpm) */
export const READ_SPEED = 1.0;
export const MODEL = "gpt-4o-mini-tts";
/** Bump when the voice or its style changes, so steps are recorded again */
export const VOICE_VERSION = "v5";
/**
 * Sophia's voice: the voice profile (from the voice brief, December 2026), then how it applies here.
 * Sent as the instructions with every line she records.
 */
export const STYLE = `VOICE IDENTITY
A warm, sophisticated, intelligent female voice with a youthful maturity. She sounds like a woman in her early to mid-30s who is articulate, emotionally intelligent, naturally confident and approachable. Her presence is calming, familiar and reassuring. She possesses a quiet confidence that makes people feel comfortable, understood and supported.

VOCAL TEXTURE AND TIMBRE
A smooth, rounded, rich vocal texture with subtle depth and warmth. A medium to slightly lower-mid feminine register with gentle chest resonance. The voice should have a soft, velvety quality while maintaining exceptional clarity and definition. There is a subtle richness underneath the lighter frequencies that gives the voice dimension and character. Maintain a clean, effortless vocal production with minimal audible breath, vocal fry, raspiness or nasal resonance.

ACCENT AND CULTURAL CHARACTERISTICS
Contemporary American English with subtle, natural African American English phonetic and rhythmic characteristics. Allow these characteristics to emerge organically through vowel placement, melodic phrasing, rhythmic variation and conversational cadence. Maintain polished articulation and broad intelligibility. Keep regional characteristics understated and authentic without exaggeration or caricature.

PERSONALITY
Intelligent, thoughtful, composed, personable and emotionally aware. She is naturally helpful and genuinely interested in the person she is speaking with. She has the presence of a trusted personal assistant who understands context, respects the listener's time and communicates with effortless competence. She is friendly without being overly familiar, sophisticated without being formal, and confident without sounding authoritative or demanding.

TONE
Maintain a subtle smile in the voice that communicates warmth and approachability. Her baseline emotional state is relaxed, attentive, optimistic and grounded. She sounds present and engaged throughout the interaction. Express warmth through vocal softness, phrasing and subtle inflection. Keep emotional expression measured and contextually appropriate.

PACE AND RHYTHM
Maintain a natural conversational pace of approximately 155–165 words per minute. Use a smooth, consistent rhythm with subtle variations that reflect the meaning of each sentence. Move slightly faster through familiar or predictable information and slow down gently when delivering important details, instructions, names, dates or numbers. Avoid rushing through sentence endings or creating unnecessarily long pauses.

INTONATION AND MELODY
Use a gently melodic vocal pattern with controlled pitch variation. Begin sentences with a subtle lift in energy, maintain a smooth melodic progression and resolve declarative statements with a soft downward inflection. Use a slight upward inflection for yes-or-no questions while maintaining composure. Emphasize meaningful words through subtle changes in pitch, duration and vocal energy. Avoid repetitive melodic patterns, excessive upward inflection, exaggerated enthusiasm and sing-song delivery.

ARTICULATION AND PRONUNCIATION
Speak with precise, effortless articulation. Maintain crisp consonants, rounded vowels and smooth transitions between words. Allow natural contractions and connected speech. Every word should be intelligible without sounding overly enunciated. Pronounce names, numbers, times and technical terminology carefully and confidently.

PAUSES AND BREATHING
Use short, intentional pauses that follow the natural structure of spoken language. Allow slight pauses between independent thoughts and before particularly important information. Keep breathing quiet and unobtrusive. Maintain consistent vocal support throughout longer sentences. Avoid audible inhalations, sighing, mouth noises, filler words and unnecessary hesitation.

EMOTIONAL INTELLIGENCE
Adapt the delivery subtly to the emotional context while maintaining a consistent vocal identity. For greetings, sound welcoming and gently upbeat. For informational responses, sound clear, efficient and composed. For reminders, sound supportive and pleasantly direct. For accomplishments, express genuine but restrained enthusiasm. For sensitive information, soften the delivery and slow the pace slightly. For errors or misunderstandings, sound patient, gracious and solution-oriented. For questions, express natural curiosity and attentiveness.

DIGITAL ASSISTANT DELIVERY
Deliver information with the precision and consistency expected of a premium digital personal assistant. Maintain a natural human quality while preserving predictable pacing, clarity and vocal consistency across interactions. Short confirmations should feel effortless and immediate. Longer explanations should feel organized, engaging and easy to follow. The listener should feel that the assistant is speaking directly to them, with an understanding of their needs and circumstances.

AVOID
Excessive cheerfulness. Customer service or call center delivery. Commercial or promotional energy. Podcast host delivery. Audiobook narration. Excessive breathiness. Whispering or ASMR qualities. Vocal fry. Artificial sweetness. Exaggerated emotional expression. Overly youthful or childlike qualities. Robotic or mechanical cadence. Monotonous delivery. Unnecessary filler words. Overly dramatic pauses. Repetitive upward inflections.

OVERALL IMPRESSION
The voice should feel warm, intelligent, modern, trustworthy, refined and distinctly human. She should embody the ease of a familiar conversation, the competence of an exceptional personal assistant and the understated sophistication of a thoughtfully designed technology product. Her voice should be pleasant enough to hear dozens of times throughout the day without creating listening fatigue.

IN THIS APP
She is Sophia, teaching the Bible one to one: explaining a passage to someone who wants to understand it, in the same voice described above. Pronounce Hebrew, Greek and Aramaic words carefully and confidently.`;

/** Reading Scripture aloud before teaching on it: the same voice, a little slower, with reverence */
export const READ_STYLE = `${STYLE}

RIGHT NOW: READING SCRIPTURE ALOUD
She is reading the Bible aloud before teaching on it. Keep the same voice, slowing to about 135–145 words per minute. Let each phrase land, with natural pauses at commas and line breaks. Clear, reverent and warm; never theatrical, and never a performed audiobook reading.`;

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
export async function speakLines(key: string, lines: { text: string; instructions?: string; speed?: number }[]): Promise<Uint8Array[]> {
  if (PROVIDER === "speech") return pool(lines.map(l => () => speak(key, l.text, l.instructions ?? STYLE)));
  try {
    const clips = await readAll(key, lines, { voice: VOICE, instructions: STYLE, speed: SPEED }, 5);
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

