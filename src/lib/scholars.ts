// ============ Where scholars differ ============
//
// The honest open questions in a chapter: interpretation, translation, manuscripts,
// history, uncertain places. Written once per chapter and shared, and often empty:
// nothing is invented. Every question is backed by a footnote, the study notes, a
// classic commentary, or a place whose location is uncertain (checked on the server).

import { getChapterPlaces } from '@/lib/bibleGeo';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-scholars`;
const LOCAL_KEY = 'wl-scholar-notes';

export type QuestionKind = 'interpretation' | 'translation' | 'manuscript' | 'history' | 'place';

export interface ScholarQuestion {
  verses: [number, number];
  kind: QuestionKind;
  question: string;
  agreed: string;
  views: { view: string; heldBy: string }[];
  unknown?: string;
  /** What the passage shows about God whichever view is right */
  god?: string;
  source: { kind: 'footnote' | 'notes' | 'commentary' | 'places'; label: string };
}

export interface ScholarNotes {
  book: string;
  chapter: number;
  questions: ScholarQuestion[];
}

export const KIND_LABEL: Record<QuestionKind, string> = {
  interpretation: 'Interpretation',
  translation: 'Translation',
  manuscript: 'Manuscripts',
  history: 'History',
  place: 'Place',
};

const key = (book: string, chapter: number) => `${book}:${chapter}`;

function readLocal(): Record<string, ScholarNotes> {
  try {
    return JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '{}');
  } catch {
    return {};
  }
}

const inflight = new Map<string, Promise<ScholarNotes>>();

/** The chapter's open questions (instant once this device or the server has them) */
export function getScholarNotes(book: string, chapter: number): Promise<ScholarNotes> {
  const k = key(book, chapter);
  const local = readLocal()[k];
  if (local) return Promise.resolve(local);
  let p = inflight.get(k);
  if (!p) {
    p = (async () => {
      const places = await getChapterPlaces(book, chapter).catch(() => []);
      const res = await fetch(FUNCTION_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
        body: JSON.stringify({ book, chapter, places: places.map(pl => ({ name: pl.name, verses: pl.verses, confidence: pl.confidence })) }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok || !body.notes) throw new Error(body.error ?? 'Something went wrong. Please try again.');
      const notes: ScholarNotes = { book: body.notes.book, chapter: body.notes.chapter, questions: body.notes.questions ?? [] };
      try {
        localStorage.setItem(LOCAL_KEY, JSON.stringify({ ...readLocal(), [k]: notes }));
      } catch {
        /* storage full */
      }
      return notes;
    })().finally(() => inflight.delete(k));
    inflight.set(k, p);
  }
  return p;
}

/** Questions touching these verses */
export function questionsFor(notes: ScholarNotes | null, a: number, b: number): ScholarQuestion[] {
  return (notes?.questions ?? []).filter(q => q.verses[0] <= b && q.verses[1] >= a);
}
