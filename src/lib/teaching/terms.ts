// ============ Plain words for Behind the Text ============
//
// For someone new to the Bible or exploring faith: the terms in a teaching they may not know, each
// with a one-sentence meaning (written once by Sophia on the server, sophia-terms, and shared).

import type { Teaching } from './types';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-terms`;

export interface Term {
  term: string;
  meaning: string;
}

const known = new Map<string, Promise<Term[]>>();

export function getTerms(t: Pick<Teaching, 'book' | 'chapter' | 'start' | 'end'>): Promise<Term[]> {
  const key = `${t.book}:${t.chapter}:${t.start}-${t.end}`;
  let p = known.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ book: t.book, chapter: t.chapter, start: t.start, end: t.end }),
    }).then(async res => {
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error ?? 'Couldn’t explain the terms.');
      return (out.terms ?? []) as Term[];
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}

/** Split text into plain runs and the terms in it (each term marked at its first appearance only) */
export function markTerms(text: string, terms: Term[], used: Set<string>): (string | Term)[] {
  if (!terms.length) return [text];
  const fresh = terms.filter(t => !used.has(t.term.toLowerCase())).sort((a, b) => b.term.length - a.term.length);
  if (!fresh.length) return [text];
  const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(${fresh.map(t => esc(t.term)).join('|')})\\b`, 'gi');
  const out: (string | Term)[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const found = fresh.find(t => t.term.toLowerCase() === m[0].toLowerCase());
    if (!found || used.has(found.term.toLowerCase())) continue;
    used.add(found.term.toLowerCase());
    if (m.index! > last) out.push(text.slice(last, m.index));
    out.push({ term: m[0], meaning: found.meaning });
    last = m.index! + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}
