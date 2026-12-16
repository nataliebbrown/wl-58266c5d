// ============ Sophia's narration (Behind the Text) ============
//
// Each step is recorded once on the server (OpenAI, voice "Sage") and saved for
// everyone. The words come from the saved teaching, never from here.

import type { Teaching } from './types';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-voice`;
const known = new Map<string, Promise<{ url: string; text: string }>>();

export type NarrationStep = 'intro' | 'thread' | 'god' | `s${number}`;

/** The step's recording. With `peek`, only an existing one (never records, so it costs nothing). */
export function getNarration(t: Teaching, step: NarrationStep, opts: { peek?: boolean } = {}): Promise<{ url: string; text: string }> {
  const key = `${t.id}:${step}${opts.peek ? ':peek' : ''}`;
  let p = known.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ book: t.book, chapter: t.chapter, start: t.start, end: t.end, step, peek: !!opts.peek }),
    }).then(async res => {
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.url) throw new Error(body.error ?? 'Couldn’t load the narration.');
      // A peek that found nothing shouldn't stop a real recording later
      if (opts.peek) known.delete(key);
      return { url: body.url as string, text: body.text as string };
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}
