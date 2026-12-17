// ============ Pattern Explorer: data loaders ============
//
// Static data in public/data/patterns, built by scripts/build-patterns.mjs:
//  - arcs.json          strongest cross-reference links between chapters (OpenBible.info, CC BY)
//  - connections/*.json strongest voted cross-references per verse
//  - quotes.json        New Testament verses quoting the Old (Free Use Bible API)
//  - people-web.json    people named in the same verses (Theographic, CC BY-SA)
//  - line.json          the promised line from Adam to Jesus (Theographic)

import type { BibleReference } from '@/lib/bibleApi';
import { bookFromStep, isOldTestament, parseStepRef, stepCode } from '@/lib/originalLanguage';

export const PATTERNS_ATTRIBUTION = {
  crossRefs: 'Cross-references: OpenBible.info (CC BY 4.0), ranked by reader votes',
  quotes: 'Old Testament quotations: Free Use Bible API (public domain data)',
  people: 'People data: Theographic Bible Metadata (CC BY-SA 4.0)',
};

export interface ArcData {
  /** STEPBible book codes, canonical order */
  books: string[];
  /** [bookIndex, chapter] for each chapter, canonical order */
  chapters: [number, number][];
  /** [chapterIndexA, chapterIndexB, weight] */
  links: [number, number, number][];
}

export interface Connection {
  fromVerse: number;
  ref: BibleReference;
  label: string;
  votes: number;
}

export interface QuoteEntry {
  nt: BibleReference;
  ntLabel: string;
  ot: { ref: BibleReference; label: string; book: string }[];
}

export interface LinePerson {
  id: string;
  name: string;
  note?: string;
}

const BASE = `${import.meta.env.BASE_URL}data/patterns`;
const cache = new Map<string, Promise<unknown>>();

function load<T>(rel: string): Promise<T | null> {
  let p = cache.get(rel) as Promise<T | null> | undefined;
  if (!p) {
    p = fetch(`${BASE}/${rel}`)
      .then(r => (r.ok ? (r.json() as Promise<T>) : null))
      .catch(() => {
        cache.delete(rel);
        return null;
      });
    cache.set(rel, p);
  }
  return p;
}

const short = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

/** "Jhn.1.1-3" -> reference with endVerse, plus a readable label */
export function parseRangeRef(raw: string): { ref: BibleReference; label: string } | null {
  const [start, end] = raw.split('-');
  const ref = parseStepRef(start);
  if (!ref) return null;
  let label = `${short(ref.book)} ${ref.chapter}:${ref.verse}`;
  if (end) {
    const parts = end.split('.');
    if (parts.length === 1) {
      ref.endVerse = Number(parts[0]);
      label += `–${parts[0]}`;
    } else if (parts.length === 3 && parts[0] === start.split('.')[0] && Number(parts[1]) === ref.chapter) {
      ref.endVerse = Number(parts[2]);
      label += `–${parts[2]}`;
    } else if (parts.length === 3) {
      label += `–${parts[1]}:${parts[2]}`;
    }
  }
  return { ref, label };
}

export function refLabel(ref: BibleReference): string {
  return `${short(ref.book)} ${ref.chapter}${ref.verse ? `:${ref.verse}` : ''}${ref.endVerse ? `–${ref.endVerse}` : ''}`;
}

export function getArcs(): Promise<ArcData | null> {
  return load<ArcData>('arcs.json');
}

export async function getConnections(book: string, chapter: number): Promise<Connection[]> {
  const code = stepCode(book);
  if (!code) return [];
  const data = await load<Record<string, [number, string, number][]>>(`connections/${code}.json`);
  const rows = data?.[String(chapter)] ?? [];
  return rows.flatMap(([fromVerse, raw, votes]) => {
    const parsed = parseRangeRef(raw);
    return parsed ? [{ fromVerse, votes, ...parsed }] : [];
  });
}

/**
 * The verses in a chapter that connect most strongly elsewhere: at most `max` of them, each with at
 * least `minLinks` strong links. Verse number -> how many places it links to. (The reader's quiet hint.)
 */
export function strongVerses(conns: Connection[], max = 3, minLinks = 3): Map<number, number> {
  const by = new Map<number, { n: number; votes: number }>();
  for (const c of conns) {
    const e = by.get(c.fromVerse) ?? { n: 0, votes: 0 };
    e.n++;
    e.votes += c.votes;
    by.set(c.fromVerse, e);
  }
  const ranked = [...by.entries()].filter(([, e]) => e.n >= minLinks).sort((a, b) => b[1].votes - a[1].votes).slice(0, max);
  return new Map(ranked.map(([v, e]) => [v, e.n]));
}

export interface VersePair {
  a: BibleReference;
  b: BibleReference;
  aLabel: string;
  bLabel: string;
  votes: number;
}

/** The verse pairs readers link between two chapters, strongest first (from either side, without repeats) */
export async function versePairs(a: { book: string; chapter: number }, b: { book: string; chapter: number }, max = 3): Promise<VersePair[]> {
  const [fromA, fromB] = await Promise.all([getConnections(a.book, a.chapter), getConnections(b.book, b.chapter)]);
  const out: VersePair[] = [];
  for (const c of fromA)
    if (c.ref.book === b.book && c.ref.chapter === b.chapter) out.push({ a: { book: a.book, chapter: a.chapter, verse: c.fromVerse }, b: c.ref, aLabel: `${short(a.book)} ${a.chapter}:${c.fromVerse}`, bLabel: c.label, votes: c.votes });
  for (const c of fromB)
    if (c.ref.book === a.book && c.ref.chapter === a.chapter) out.push({ a: c.ref, b: { book: b.book, chapter: b.chapter, verse: c.fromVerse }, aLabel: c.label, bLabel: `${short(b.book)} ${b.chapter}:${c.fromVerse}`, votes: c.votes });
  const seen = new Set<string>();
  return out
    .sort((x, y) => y.votes - x.votes)
    .filter(p => (seen.has(p.aLabel + p.bLabel) ? false : (seen.add(p.aLabel + p.bLabel), true)))
    .slice(0, max);
}

/**
 * Today's connection: one of the strongest links between the Old and New Testaments, a different
 * one each day (the same for everyone on a given day). Chapter indexes into the arc data.
 */
export function dailyLink(data: ArcData, date = new Date()): { a: number; b: number } | null {
  const ntStart = data.books.indexOf('Mat');
  const across = data.links.filter(([x, y]) => (data.chapters[x][0] < ntStart) !== (data.chapters[y][0] < ntStart)).sort((p, q) => q[2] - p[2]).slice(0, 240);
  if (!across.length) return null;
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const [x, y] = across[day % across.length];
  return { a: Math.min(x, y), b: Math.max(x, y) };
}

export interface Echo {
  from: BibleReference;
  fromLabel: string;
  to: Connection;
}

/**
 * The strongest link out of a passage (a reading-plan day), preferring one that crosses
 * between the Testaments. Used for Home's "connects to" line once the reading is done.
 */
export async function bestEcho(chapters: { book: string; chapter: number }[]): Promise<Echo | null> {
  const all = (await Promise.all(chapters.map(async c => (await getConnections(c.book, c.chapter)).map(x => ({ ...x, book: c.book, chapter: c.chapter }))))).flat();
  if (!all.length) return null;
  const across = all.filter(x => isOldTestament(x.book) !== isOldTestament(x.ref.book));
  const elsewhere = all.filter(x => x.ref.book !== x.book);
  const pool = across.length ? across : elsewhere.length ? elsewhere : all;
  const best = pool.reduce((a, b) => (b.votes > a.votes ? b : a));
  return {
    from: { book: best.book, chapter: best.chapter, verse: best.fromVerse },
    fromLabel: `${short(best.book)} ${best.chapter}:${best.fromVerse}`,
    to: { fromVerse: best.fromVerse, ref: best.ref, label: best.label, votes: best.votes },
  };
}

export async function getQuotes(): Promise<QuoteEntry[]> {
  const data = await load<{ nt: string; ot: string[] }[]>('quotes.json');
  return (data ?? []).flatMap(q => {
    const nt = parseRangeRef(q.nt);
    if (!nt) return [];
    const ot = q.ot.flatMap(o => {
      const p = parseRangeRef(o);
      return p && isOldTestament(p.ref.book) ? [{ ...p, book: p.ref.book }] : [];
    });
    return ot.length ? [{ nt: nt.ref, ntLabel: nt.label, ot }] : [];
  });
}

export async function getPeopleWeb(): Promise<Record<string, [string, number][]>> {
  return (await load<Record<string, [string, number][]>>('people-web.json')) ?? {};
}

export async function getLine(): Promise<LinePerson[]> {
  return (await load<LinePerson[]>('line.json')) ?? [];
}

/** Book name for a STEPBible code, falling back to the code itself */
export function bookName(code: string): string {
  return bookFromStep(code) ?? code;
}
