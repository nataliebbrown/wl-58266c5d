// ============ How a verse connects to where it reaches (the Threads tool) ============
//
// Sophia reads the verse and the passages readers link to it most (BSB) and explains the thread they
// form: an overview, a note on each link, and what it shows about God. Written once on the server
// (sophia-reach) and shared.

import type { BibleReference } from '@/lib/bibleApi';
import { AiRequestError, postJson, serverMessage } from '@/lib/aiRequest';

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
    p = postJson<{ reach?: Reach; error?: string }>(FUNCTION_URL, body).then(({ ok, body: out }) => {
      if (!ok || !out.reach) throw new AiRequestError(serverMessage(out, 'Sophia couldn’t explain these links just now.'));
      return out.reach;
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}
