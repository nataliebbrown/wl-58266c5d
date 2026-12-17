// ============ Behind the Text, taught aloud ============
//
// Sophia reads a verse or two (BSB), then expounds on it, then moves on: written and recorded once on
// the server (sophia-sermon) and shared. Each part comes with when it starts in the recording, so the
// page can light up the verses being read or taught on, and the card paragraph it draws from.

import type { Teaching } from './types';
import type { NarrationStep } from './narration';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-sermon`;

export interface SermonPart {
  kind: 'read' | 'teach';
  /** Verses read, or taught on (0 when speaking generally) */
  from: number;
  to: number;
  text: string;
  /** The card paragraph it draws on (index into the step's paragraphs as the app shows them), or -1 */
  para: number;
  /** The marked phrase it explains, if any */
  mark: string;
  start: number;
  end: number;
}

export interface Sermon {
  url: string;
  segments: SermonPart[];
  duration: number;
}

const known = new Map<string, Promise<Sermon>>();

/** A step's teaching. With `peek`, only one already recorded (never writes or records, so it costs nothing). */
export function getSermon(t: Teaching, step: NarrationStep, opts: { peek?: boolean } = {}): Promise<Sermon> {
  const key = `${t.id}:${step}`;
  const have = known.get(key);
  if (have) return have;
  const p = fetch(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
    body: JSON.stringify({ book: t.book, chapter: t.chapter, start: t.start, end: t.end, step, peek: !!opts.peek }),
  }).then(async res => {
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.url) throw Object.assign(new Error(body.error ?? 'Couldn’t load the teaching.'), { status: res.status });
    return body as Sermon;
  });
  known.set(key, p);
  // A peek that found nothing (or a failure) shouldn't stop a real request later
  p.catch(() => known.delete(key));
  return p;
}

/** The part playing at a moment (holding through the pause after it) */
export function partAt(parts: SermonPart[], t: number): SermonPart | null {
  let cur: SermonPart | null = null;
  for (const s of parts) {
    if (s.start <= t + 0.05) cur = s;
    else break;
  }
  return cur;
}

/** The step's card paragraphs, in the order the server numbers them (and as <Spoken> matches them) */
export function cardParas(t: Teaching, step: NarrationStep): string[] {
  if (step === 'intro') return [t.intro, ...(t.context?.parts?.length ? t.context.parts.map(p => p.text) : (t.context?.paragraphs ?? []))].filter(Boolean);
  if (step === 'thread' && t.thread) return [t.thread.sub, ...t.thread.rows.map(r => `${r.to}. ${r.note}`), t.thread.end?.finale].filter(Boolean) as string[];
  if (step === 'god') return t.god.paragraphs;
  return t.stops.find(s => s.id === step)?.paragraphs ?? [];
}
