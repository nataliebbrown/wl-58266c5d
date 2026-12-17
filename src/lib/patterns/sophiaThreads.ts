// ============ Threads Sophia traces on request ============
//
// "Trace water through the Bible": the sophia-thread function returns stops checked as real
// verses (or says plainly that it isn't a real thread). Traced threads are kept on this device
// so they can be walked again without asking twice.

import type { Theme } from './themes';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-thread`;
const KEY = 'wl-sophia-threads';

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);
export const slug = (topic: string) =>
  `sophia-${topic.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'thread'}`;

export function getSophiaThreads(): (Theme & { topic: string; tracedAt: string })[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}

function save(t: Theme & { topic: string; tracedAt: string }) {
  try {
    localStorage.setItem(KEY, JSON.stringify([t, ...getSophiaThreads().filter(x => x.id !== t.id)].slice(0, 30)));
  } catch {
    /* storage full: it just isn't kept */
  }
}

export function forgetSophiaThread(id: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify(getSophiaThreads().filter(x => x.id !== id)));
  } catch {
    /* ignore */
  }
}

export type TraceResult = { thread: Theme } | { notFound: string };

export async function traceThread(topic: string): Promise<TraceResult> {
  const id = slug(topic);
  const kept = getSophiaThreads().find(t => t.id === id);
  if (kept) return { thread: kept };
  const res = await fetch(FUNCTION_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
    body: JSON.stringify({ topic }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? 'Sophia couldn’t trace that just now. Please try again.');
  if (body.notFound) return { notFound: body.notFound };
  const t = body.thread as { title: string; summary: string; aboutGod: string; points: { book: string; chapter: number; verse: number; endVerse?: number; note: string }[] };
  const thread = {
    id,
    topic: topic.trim(),
    tracedAt: new Date().toISOString(),
    title: t.title,
    summary: t.summary,
    aboutGod: t.aboutGod,
    reviewed: true,
    by: 'sophia' as const,
    points: t.points.map(p => ({
      label: `${short(p.book)} ${p.chapter}:${p.verse}${p.endVerse ? `–${p.endVerse}` : ''}`,
      ref: { book: p.book, chapter: p.chapter, verse: p.verse },
      note: p.note,
    })),
  };
  save(thread);
  return { thread };
}
