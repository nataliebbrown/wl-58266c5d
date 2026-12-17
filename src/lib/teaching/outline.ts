// ============ "Teach this": a sermon or lesson outline from a teaching ============
//
// For pastors, group leaders and those preparing for ministry (src/lib/experience.ts). Written once
// per teaching by Sophia (sophia-outline) and shared.

import type { Teaching } from './types';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-outline`;

export interface Outline {
  bigIdea: string;
  points: { heading: string; from: number; to: number; note: string }[];
  aboutGod: string;
  application: string;
  closing: string;
}

const known = new Map<string, Promise<Outline>>();

export function getOutline(t: Pick<Teaching, 'book' | 'chapter' | 'start' | 'end'>): Promise<Outline> {
  const key = `${t.book}:${t.chapter}:${t.start}-${t.end}`;
  let p = known.get(key);
  if (!p) {
    p = fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ book: t.book, chapter: t.chapter, start: t.start, end: t.end }),
    }).then(async res => {
      const out = await res.json().catch(() => ({}));
      if (!res.ok || !out.outline) throw new Error(out.error ?? 'Couldn’t write the outline.');
      return out.outline as Outline;
    });
    p.catch(() => known.delete(key));
    known.set(key, p);
  }
  return p;
}

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);

/** The outline as markdown (for the journal, or to share) */
export function outlineMarkdown(t: Pick<Teaching, 'book' | 'chapter' | 'label'>, o: Outline): string {
  const v = (p: Outline['points'][number]) => `${short(t.book)} ${t.chapter}:${p.from}${p.to !== p.from ? `–${p.to}` : ''}`;
  return [
    `*Teaching outline · ${t.label}*`,
    `## The big idea`,
    o.bigIdea,
    `## Points`,
    ...o.points.map((p, i) => `${i + 1}. **${p.heading}** (${v(p)}): ${p.note}`),
    `## What it shows about God`,
    o.aboutGod,
    `## Application`,
    o.application,
    `## To close`,
    o.closing,
  ].join('\n\n');
}
