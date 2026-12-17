// ============ How a verse connects to where it reaches (the Threads tool) ============
//
// Sophia reads the verse and the passages readers link to it most (BSB) and explains the thread they
// form: an overview, a note on each link, and what it shows about God. Written once on the server
// (sophia-reach) and shared.

import type { BibleReference } from '@/lib/bibleApi';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-reach`;

export interface Reach {
  overview: string;
  aboutGod: string;
  links: { label: string; note: string }[];
}

const known = new Map<string, Promise<Reach>>();

export function getReach(book: string, chapter: number, verse: number | null, links: { fromVerse: number; ref: BibleReference & { endVerse?: number } }[]): Promise<Reach> {
  const body = {
    book,
    chapter,
    verse: verse ?? undefined,
    links: links.map(l => ({ fromVerse: l.fromVerse, book: l.ref.book, chapter: l.ref.chapter, verse: l.ref.verse, endVerse: l.ref.endVerse })),
  };
  const key = JSON.stringify(body);
  let p = known.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify(body),
    }).then(async res => {
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.reach) throw new Error(out.error ?? 'Couldn’t explain these links.');
      return out.reach as Reach;
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}
