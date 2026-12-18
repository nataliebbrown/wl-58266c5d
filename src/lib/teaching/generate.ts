// ============ Behind the Text with Sophia: asking for a teaching ============
//
// A chapter is taught in blocks of a few verses (the same blocks for everyone, so
// each one is written once and shared). The app sends the block's original words
// and cross-references from its own data; the server fetches the notes and
// commentaries itself and checks everything before it comes back.

import { getChapterWords } from '@/lib/originalLanguage';
import { fetchCrossRefs } from '@/lib/studyResources';
import { getChapterPlaces } from '@/lib/bibleGeo';
import type { Teaching, TeachingRequest } from './types';
import { AiRequestError, TEACHING_TIMEOUT_MS, postJson, serverMessage } from '@/lib/aiRequest';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-teaching`;
const LOCAL_KEY = 'wl-teachings';
/** Verses per block */
export const BLOCK = 6;

export class TeachingError extends Error {}

/** The block of the chapter that holds this verse */
export function blockFor(verse: number, lastVerse?: number): { start: number; end: number } {
  const start = Math.floor((Math.max(1, verse) - 1) / BLOCK) * BLOCK + 1;
  const end = start + BLOCK - 1;
  return { start, end: lastVerse ? Math.min(end, lastVerse) : end };
}

/** Every block in a chapter of this length */
export function blocksOf(lastVerse: number): { start: number; end: number }[] {
  const out: { start: number; end: number }[] = [];
  for (let s = 1; s <= lastVerse; s += BLOCK) out.push({ start: s, end: Math.min(s + BLOCK - 1, lastVerse) });
  return out;
}

export const teachingId = (r: TeachingRequest) => `teaching:${r.book}:${r.chapter}:${r.start}-${r.end}`;

export function readTeachings(): Record<string, Teaching> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function getLocalTeaching(id: string): Teaching | null {
  return readTeachings()[id] ?? null;
}

function keepLocal(t: Teaching) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...readTeachings(), [t.id]: t }));
  } catch {
    /* storage full */
  }
}

/** The block's original words and cross-references, to ground the teaching */
async function grounding(req: TeachingRequest) {
  const [words, refs, places] = await Promise.all([
    getChapterWords(req.book, req.chapter).catch(() => ({})),
    fetchCrossRefs(req.book, req.chapter).catch(() => []),
    getChapterPlaces(req.book, req.chapter).catch(() => []),
  ]);
  const w: { verse: number; original: string; translit: string; gloss: string; strong: string }[] = [];
  for (let v = req.start; v <= req.end; v++) {
    for (const x of (words as Record<number, { original: string; translit: string; gloss: string; strong: string }[]>)[v] ?? []) {
      // Content words carry the meaning (skip tiny function words like "the", "and")
      if (x.gloss && x.gloss.replace(/[^a-z]/gi, '').length > 2) w.push({ verse: v, original: x.original, translit: x.translit, gloss: x.gloss, strong: x.strong });
    }
  }
  const crossrefs = refs
    .filter(r => r.verse >= req.start && r.verse <= req.end)
    .flatMap(r => r.groups.flatMap(g => g.refs.slice(0, 3).map(x => x.label)))
    .slice(0, 40);
  // Places mentioned in the block (OpenBible.info geodata), with how sure scholars are of each location
  const placesOut = places
    .filter(p => p.verses.some(v => v >= req.start && v <= req.end))
    .slice(0, 12)
    .map(p => ({ name: p.name, type: p.type, verses: p.verses.filter(v => v >= req.start && v <= req.end), confidence: p.confidence, description: (p.description ?? '').slice(0, 200) }));
  return { words: w.slice(0, 80), crossrefs, places: placesOut };
}

/** A teaching for this block (instant if this device or the server already has it) */
export async function requestTeaching(req: TeachingRequest, signal?: AbortSignal): Promise<Teaching> {
  // Saved here before drawings were added: fetch the newer version (journal pages keep working either way)
  const local = getLocalTeaching(teachingId(req));
  if (local?.verses && (local.context === null || local.context?.parts)) return local;
  const g = await grounding(req);
  let res: { ok: boolean; body: { teaching?: Teaching; error?: string } };
  try {
    // Teaching a block can take ~35 seconds; after 75 it's stuck
    res = await postJson(FUNCTION_URL, { ...req, ...g }, { signal, timeoutMs: TEACHING_TIMEOUT_MS });
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e;
    throw new TeachingError(e instanceof AiRequestError ? e.message : 'Couldn’t reach Sophia. Check your connection and try again.');
  }
  if (!res.ok || !res.body.teaching) throw new TeachingError(serverMessage(res.body, 'Something went wrong with this teaching. Please try again.'));
  const t = res.body.teaching;
  keepLocal(t);
  return t;
}

/** Check it yourself: the verse on Bible Hub and Blue Letter Bible */
export function externalLinks(book: string, chapter: number, verse: number) {
  const slug = book.toLowerCase().replace(/ /g, '_').replace('song_of_solomon', 'songs').replace('psalms', 'psalms');
  const blb: Record<string, string> = {
    Genesis: 'gen', Exodus: 'exo', Leviticus: 'lev', Numbers: 'num', Deuteronomy: 'deu', Joshua: 'jos', Judges: 'jdg', Ruth: 'rth',
    '1 Samuel': '1sa', '2 Samuel': '2sa', '1 Kings': '1ki', '2 Kings': '2ki', '1 Chronicles': '1ch', '2 Chronicles': '2ch', Ezra: 'ezr',
    Nehemiah: 'neh', Esther: 'est', Job: 'job', Psalms: 'psa', Proverbs: 'pro', Ecclesiastes: 'ecc', 'Song of Solomon': 'sng', Isaiah: 'isa',
    Jeremiah: 'jer', Lamentations: 'lam', Ezekiel: 'eze', Daniel: 'dan', Hosea: 'hos', Joel: 'joe', Amos: 'amo', Obadiah: 'oba', Jonah: 'jon',
    Micah: 'mic', Nahum: 'nah', Habakkuk: 'hab', Zephaniah: 'zep', Haggai: 'hag', Zechariah: 'zec', Malachi: 'mal', Matthew: 'mat', Mark: 'mar',
    Luke: 'luk', John: 'jhn', Acts: 'act', Romans: 'rom', '1 Corinthians': '1co', '2 Corinthians': '2co', Galatians: 'gal', Ephesians: 'eph',
    Philippians: 'phl', Colossians: 'col', '1 Thessalonians': '1th', '2 Thessalonians': '2th', '1 Timothy': '1ti', '2 Timothy': '2ti', Titus: 'tit',
    Philemon: 'phm', Hebrews: 'heb', James: 'jas', '1 Peter': '1pe', '2 Peter': '2pe', '1 John': '1jo', '2 John': '2jo', '3 John': '3jo', Jude: 'jde', Revelation: 'rev',
  };
  return {
    bibleHub: `https://biblehub.com/${slug}/${chapter}-${verse}.htm`,
    blueLetter: blb[book] ? `https://www.blueletterbible.org/bsb/${blb[book]}/${chapter}/${verse}/` : null,
  };
}
