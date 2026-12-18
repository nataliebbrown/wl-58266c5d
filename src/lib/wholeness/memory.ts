// ============ Memory verses: hiding God's word in your heart ============
//
// "I have hidden Your word in my heart" (Psalm 119:11). A verse at a time, a couple of minutes a
// day: read it, fill in the gaps, first letters only, then from memory. Each verse comes back just
// before it fades (spaced review). No scores: verses they know are "hidden in your heart".

import { dateKey } from '@/lib/activityLog';

export interface Learning {
  id: string;
  reference: string;
  text: string;
  /** 0 read · 1 gaps · 2 first letters · 3+ from memory; 5 and above: hidden in your heart */
  stage: number;
  /** The day it next comes back */
  next: string;
  addedAt: string;
}

export const LEARNED_STAGE = 5;
/** Days until it comes back, after each stage */
const INTERVALS = [1, 1, 2, 4, 7, 21, 45];

const KEY = 'wl-memory-verses';
export const MEMORY_EVENT = 'memory:changed';

function read(): Learning[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}
function write(all: Learning[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(MEMORY_EVENT));
}

export const getLearning = (): Learning[] => read();
const addDays = (now: Date, n: number) => dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));

export function addMemoryVerse(v: { id: string; reference: string; text: string }, now = new Date()) {
  if (read().some(x => x.id === v.id)) return;
  write([...read(), { ...v, stage: 0, next: dateKey(now), addedAt: now.toISOString() }]);
}
export function removeMemoryVerse(id: string) {
  write(read().filter(x => x.id !== id));
}

/** Verses to practice today (at most three, oldest first) */
export function dueVerses(now = new Date(), max = 3): Learning[] {
  const today = dateKey(now);
  return read()
    .filter(x => x.next <= today)
    .sort((a, b) => a.next.localeCompare(b.next) || a.addedAt.localeCompare(b.addedAt))
    .slice(0, max);
}

/** After practicing: forward a stage (and further apart), or back a little to see it again tomorrow */
export function reviewVerse(id: string, knewIt: boolean, now = new Date()) {
  write(
    read().map(x => {
      if (x.id !== id) return x;
      const stage = knewIt ? x.stage + 1 : Math.max(0, x.stage - 1);
      return { ...x, stage, next: addDays(now, knewIt ? INTERVALS[Math.min(x.stage, INTERVALS.length - 1)] : 1) };
    }),
  );
}

/** The verse with gaps: every third word hidden (from the second) */
export function withGaps(text: string): { word: string; hidden: boolean }[] {
  return text.split(/\s+/).map((word, i) => ({ word, hidden: i % 3 === 1 && /\w/.test(word) }));
}

/** First letters only, keeping punctuation ("I h h Y w i m h") */
export const firstLetters = (text: string) => text.split(/\s+/).map(w => w.replace(/^([^A-Za-z]*)([A-Za-z])[A-Za-z’']*/, '$1$2')).join(' ');

/** How much of the verse they remembered (0 to 1), ignoring case and punctuation */
export function recall(typed: string, text: string): number {
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(Boolean);
  const want = norm(text);
  const got = norm(typed);
  if (!want.length) return 0;
  let j = 0;
  let hits = 0;
  for (const w of want) {
    const k = got.indexOf(w, j);
    if (k !== -1) {
      hits++;
      j = k + 1;
    }
  }
  return hits / want.length;
}
