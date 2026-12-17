// ============ People web: Sophia's word on how two people are connected ============
//
// From the sophia-people function (written once per pair and shared); kept on this device too.

import type { BibleReference } from '@/lib/bibleApi';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-people`;
const KEY = 'wl-people-links';

export interface PeopleLink {
  summary: string;
  refs: (BibleReference & { label: string })[];
}

const pairKey = (a: string, b: string) => [a, b].sort().join('|');

function readAll(): Record<string, PeopleLink> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function savedLink(a: string, b: string): PeopleLink | undefined {
  return readAll()[pairKey(a, b)];
}

const inFlight = new Map<string, Promise<PeopleLink | null>>();

export function explainLink(input: {
  a: { id: string; name: string; title?: string; bio?: string };
  b: { id: string; name: string; title?: string; bio?: string };
  tie: string | null;
  verses: BibleReference[];
  events: { title: string; refs: string[] }[];
}): Promise<PeopleLink | null> {
  const k = pairKey(input.a.id, input.b.id);
  const kept = readAll()[k];
  if (kept) return Promise.resolve(kept);
  let p = inFlight.get(k);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ ...input, verses: input.verses.slice(0, 6).map(v => ({ book: v.book, chapter: v.chapter, verse: v.verse })) }),
    })
      .then(r => r.json().catch(() => ({})))
      .then(body => {
        const link = body?.link as PeopleLink | undefined;
        if (!link?.summary) return null;
        try {
          localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [k]: link }));
        } catch {
          /* storage full: it's still saved on the server */
        }
        return link;
      })
      .catch(() => null)
      .finally(() => inFlight.delete(k));
    inFlight.set(k, p);
  }
  return p;
}
