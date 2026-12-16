// ============ Behind the Text with Sophia: shapes ============

import type { BibleReference } from '@/lib/bibleApi';
import type { MarkStyle, ThreadIconName } from '@/lib/home/discoveries';

export type SourceKind = 'setting' | 'original' | 'crossref' | 'notes' | 'commentary' | 'footnote' | 'place';

export interface TeachingWord {
  original: string;
  translit: string;
  gloss: string;
  strong: string;
  verse: number;
}

export interface TeachingSource {
  kind: SourceKind;
  label: string;
  ref?: BibleReference & { endVerse?: number };
  word?: TeachingWord;
}

export interface TeachingStop {
  id: string;
  /** [first, last] verse of the stop */
  verses: [number, number];
  title: string;
  paragraphs: string[];
  sources: TeachingSource[];
  /** Sophia asks the reader, to answer in their own words */
  question?: string;
  /** Drawn on the page at this stop (Discovery's highlights, underlines and circles) */
  marks?: TeachingMark[];
}

export interface TeachingMark {
  verse: number;
  phrase: string;
  style: MarkStyle;
  note: { title: string; body: string };
}

type Cite = { label: string; ref: BibleReference & { endVerse?: number } };

export interface Teaching {
  id: string;
  book: string;
  chapter: number;
  start: number;
  end: number;
  /** "Romans 8:25–30" */
  label: string;
  title: string;
  intro: string;
  /** The passage (BSB), for drawing on it */
  verses?: { n: number; text: string }[];
  /** For context: where you are in the book, and what came just before */
  context?: { heading: string; paragraphs: string[]; parts?: { label: string; text: string }[]; cites: Cite[] } | null;
  /** Follow the thread: the theme through Scripture to Christ */
  thread?: { title: string; sub: string; rows: { icon: ThreadIconName; to: string; note: string; cite: Cite }[]; end: { title: string; finale: string } } | null;
  stops: TeachingStop[];
  god: { title: string; paragraphs: string[]; question?: string };
  debrief: {
    remember: { prompt: string; answer: string }[];
    word: (TeachingWord & { meaning: string; why: string }) | null;
    connect: { label: string; ref: BibleReference & { endVerse?: number }; text: string; prompt: string } | null;
    respond: string;
  };
  sources: { label: string; ref: BibleReference; text: string }[];
  generated?: { model: string; createdAt: string; cached: boolean };
}

export interface TeachingRequest {
  book: string;
  chapter: number;
  start: number;
  end: number;
}
