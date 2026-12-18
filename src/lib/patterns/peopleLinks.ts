// ============ People web: Sophia's word on how two people are connected ============
//
// From the sophia-people function (written once per pair and shared); kept on this device too.

import type { BibleReference } from '@/lib/bibleApi';
import { AiRequestError, postJson, serverMessage } from '@/lib/aiRequest';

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
    p = postJson<{ link?: PeopleLink; error?: string }>(FUNCTION_URL, { ...input, verses: input.verses.slice(0, 6).map(v => ({ book: v.book, chapter: v.chapter, verse: v.verse })) })
      .then(({ ok, body }) => {
        // The server couldn't write it (busy, or a problem): an error, so the page can offer Try again
        if (!ok) throw new AiRequestError(serverMessage(body, 'Sophia couldn’t explain this connection just now.'));
        const link = body?.link;
        // Nothing to say about this pair: not an error
        if (!link?.summary) return null;
        try {
          localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [k]: link }));
        } catch {
          /* storage full: it's still saved on the server */
        }
        return link;
      })
      .finally(() => inFlight.delete(k));
    inFlight.set(k, p);
  }
  return p;
}
