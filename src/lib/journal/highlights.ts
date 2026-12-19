// ============ Highlighted verses, gathered in the Journal ============
//
// Highlights are saved in the Bible reader (src/lib/highlights.ts): book, chapter, verse, color and
// an optional note. The Journal lists them by chapter, newest first, so they can be found again.

import type { VerseHighlight } from '@/lib/highlights';

export interface HighlightGroup {
  /** "John 3" (Psalms read "Psalm 23") */
  label: string;
  book: string;
  chapter: number;
  /** Verses in order */
  highlights: VerseHighlight[];
  /** The newest highlight in the chapter */
  latest: string;
}

export const bookLabel = (book: string) => (book === 'Psalms' ? 'Psalm' : book);
export const highlightRef = (h: Pick<VerseHighlight, 'book' | 'chapter' | 'verse'>) => `${bookLabel(h.book)} ${h.chapter}:${h.verse}`;

/** By chapter: the chapter highlighted most recently first; verses in order within it */
export function groupHighlights(all: VerseHighlight[]): HighlightGroup[] {
  const map = new Map<string, HighlightGroup>();
  for (const h of all) {
    const k = `${h.book}:${h.chapter}`;
    const g = map.get(k) ?? { label: `${bookLabel(h.book)} ${h.chapter}`, book: h.book, chapter: h.chapter, highlights: [], latest: '' };
    g.highlights.push(h);
    if (h.createdAt > g.latest) g.latest = h.createdAt;
    map.set(k, g);
  }
  const groups = [...map.values()];
  for (const g of groups) g.highlights.sort((a, b) => a.verse - b.verse);
  return groups.sort((a, b) => b.latest.localeCompare(a.latest));
}

/** Search highlights by reference, note or verse text */
export function searchHighlights(all: VerseHighlight[], q: string, verseText: (h: VerseHighlight) => string | undefined = () => undefined): VerseHighlight[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return all;
  return all.filter(h => {
    const hay = `${highlightRef(h)}\n${h.book} ${h.chapter}\n${h.note ?? ''}\n${verseText(h) ?? ''}`.toLowerCase();
    return words.every(w => hay.includes(w));
  });
}
