// ============ "Bring this to your group" ============
//
// For people in a small group (or leading one): three discussion questions for each step of a
// Behind the Text teaching, and a note for the leader. Written once by Sophia (sophia-group), shared.

import type { Teaching } from './types';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-group`;

export interface GroupStep {
  questions: string[];
  leader: string;
}

const known = new Map<string, Promise<Record<string, GroupStep>>>();

export function getGroupQuestions(t: Pick<Teaching, 'book' | 'chapter' | 'start' | 'end'>): Promise<Record<string, GroupStep>> {
  const key = `${t.book}:${t.chapter}:${t.start}-${t.end}`;
  let p = known.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ book: t.book, chapter: t.chapter, start: t.start, end: t.end }),
    }).then(async res => {
      const out = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(out.error ?? 'Couldn’t write the questions.');
      return (out.steps ?? {}) as Record<string, GroupStep>;
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}

/** The questions as text to share (a message to the group) */
export function groupText(label: string, part: string, g: GroupStep, withLeader: boolean): string {
  return [`${label} · ${part}`, '', ...g.questions.map((q, i) => `${i + 1}. ${q}`), ...(withLeader && g.leader ? ['', `For the leader: ${g.leader}`] : [])].join('\n');
}
