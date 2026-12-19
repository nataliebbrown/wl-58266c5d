// ============ Generated discoveries ============
//
// Sophia writes a discovery for any passage (server: supabase/functions/sophia-discovery).
// The server checks every marked phrase, reference and quotation against the BSB
// and saves the result, so each passage is written once. This file asks for one,
// keeps a copy on this device, and turns it into the same Discovery shape the
// reader already draws for the three hand-written starters.

import type { BibleReference } from '@/lib/bibleApi';
import { DISCOVERIES, type CitedRef, type Discovery, type ThreadIconName } from '@/lib/home/discoveries';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-discovery`;
/** Verses in a generated passage (matches the server) */
export const DISCOVERY_SPAN = 5;
const LOCAL_KEY = 'wl-generated-discoveries';

export type DiscoveryRequest = { book: string; chapter: number; verse: number } | { book: string; chapter: number; start: number; end: number };

interface GeneratedPayload {
  id: string;
  walkthrough: Discovery['walkthrough'];
  thread: { title: string; sub: string; rows: { icon: string; to: string; note: string; cite: CitedRef }[]; end: { title: string; cites: CitedRef[] } };
  reflection: string;
  sources: { label: string; ref: BibleReference; text: string }[];
  generated: { model: string; createdAt: string; cached: boolean };
}

/** The verses a request covers (the same rule as the server, so the reader can blur around them while Sophia writes) */
export function requestRange(req: DiscoveryRequest): { start: number; end: number } {
  if ('start' in req) return { start: req.start, end: req.end };
  const start = Math.max(1, req.verse - 1);
  return { start, end: start + DISCOVERY_SPAN - 1 };
}

/** A hand-written starter covers this verse: use it instead of generating */
export function starterFor(book: string, chapter: number, verse: number): Discovery | undefined {
  return DISCOVERIES.find(d => {
    if (d.walkthrough.book !== book || d.walkthrough.chapter !== chapter) return false;
    const ns = d.walkthrough.verses.filter(v => !v.context).map(v => v.n);
    return verse >= Math.min(...ns) && verse <= Math.max(...ns);
  });
}

/** The first hand-written walkthrough in this chapter (instant, no AI needed) */
export function starterInChapter(book: string, chapter: number): Discovery | undefined {
  return DISCOVERIES.find(d => d.walkthrough.book === book && d.walkthrough.chapter === chapter);
}

function toDiscovery(p: GeneratedPayload): Discovery {
  const wt = p.walkthrough;
  return {
    id: p.id,
    card: { ref: wt.label, title: wt.heading, quote: '' },
    walkthrough: wt,
    title: wt.heading,
    verse: { text: '', emphasis: '', cite: { label: wt.label, ref: { book: wt.book, chapter: wt.chapter, verse: wt.verses[0]?.n } } },
    lede: [wt.intro],
    minutes: wt.minutes,
    thread: { ...p.thread, rows: p.thread.rows.map(r => ({ ...r, icon: r.icon as ThreadIconName })) },
    sections: [],
    closingQuestion: p.reflection,
    reflection: { place: wt.label, text: wt.intro, cite: { label: wt.label, ref: { book: wt.book, chapter: wt.chapter } } },
    questions: [],
    steps: [
      {
        id: 'sophia',
        kind: 'sophia',
        tag: 'Reflect with Sophia',
        time: 'Open-ended',
        label: p.reflection,
        detail: 'A sentence or two is enough.',
        prompt: `Help me reflect on ${wt.label}: ${p.reflection} Ask me one question at a time.`,
      },
    ],
    teach: { title: wt.heading, summary: '', outline: [] },
    reviewed: false,
    generated: p.generated,
    sources: p.sources,
  };
}

function readLocal(): Record<string, GeneratedPayload> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}');
  } catch {
    return {};
  }
}

const localKey = (req: DiscoveryRequest) => {
  const { start, end } = requestRange(req);
  return `${req.book}:${req.chapter}:${start}-${end}`;
};

export class DiscoveryError extends Error {}

/** Ask Sophia for a discovery (instant if this device or the server already has it) */
export async function requestDiscovery(req: DiscoveryRequest, signal?: AbortSignal): Promise<Discovery> {
  const key = localKey(req);
  const local = readLocal()[key];
  if (local) return toDiscovery(local);

  let res: Response;
  try {
    res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify(req),
      signal,
    });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new DiscoveryError("Couldn't reach Sophia. Check your connection and try again.");
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok || !body.discovery) throw new DiscoveryError(body.error ?? 'Something went wrong with this walkthrough. Please try again.');

  try {
    // Keep the last 30 on this device
    const all = readLocal();
    all[key] = body.discovery;
    const keys = Object.keys(all);
    for (const k of keys.slice(0, Math.max(0, keys.length - 30))) delete all[k];
    localStorage.setItem(LOCAL_KEY, JSON.stringify(all));
  } catch {
    /* storage full or blocked: fine, the server keeps it */
  }
  return toDiscovery(body.discovery);
}

/** The next passage after this discovery (for "Keep going"), or null at the end of the chapter */
export function nextRequest(d: Discovery, chapterLength?: number): DiscoveryRequest | null {
  const wt = d.walkthrough;
  const last = Math.max(...wt.verses.map(v => v.n));
  if (chapterLength && last >= chapterLength) return null;
  const start = last + 1;
  const end = chapterLength ? Math.min(chapterLength, start + DISCOVERY_SPAN - 1) : start + DISCOVERY_SPAN - 1;
  return { book: wt.book, chapter: wt.chapter, start, end };
}

/** What Sophia should know while someone is in this discovery (added to its chat context) */
export function discoveryContext(d: Discovery): string {
  const wt = d.walkthrough;
  const notes = wt.verses.flatMap(v => (v.marks ?? []).map(m => `- v${v.n} "${m.phrase}": ${m.note.title}. ${m.note.body}`));
  const thread = d.thread.rows.map(r => `- ${r.to} (${r.cite.label}): ${r.note}`);
  return [
    `The user is in a deep dive ("discovery") on ${wt.label}, open in the Bible reader: "${wt.heading}".`,
    `Passage (BSB):\n${wt.verses.map(v => `${v.n} ${v.text ?? ''}`).join('\n')}`,
    wt.context.paragraphs.length ? `Context shown to them: ${wt.context.paragraphs.join(' ')}` : '',
    notes.length ? `Margin notes shown to them:\n${notes.join('\n')}` : '',
    thread.length ? `Thread through Scripture shown to them (${d.thread.title}):\n${thread.join('\n')}` : '',
    d.generated ? 'This discovery was written by you (Sophia) and checked against the BSB text. If they question a note, look at it honestly and correct it if needed.' : '',
    'When they say "this", "this note" or "this passage", they mean this discovery. Answer from Scripture, cite references, and keep God at the center.',
  ]
    .filter(Boolean)
    .join('\n\n');
}
