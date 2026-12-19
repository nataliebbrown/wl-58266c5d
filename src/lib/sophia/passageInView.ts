// ============ The passage Sophia's Bible pane is about ============
//
// The reader scrolls on through chapters without changing the reference it opened at, so the
// pane goes by what's in view (the label on its chip: "Genesis 2", "John 3:16", a discovery's
// "Romans 8:25–30"), falling back to the reference it opened at.

import type { BibleReference } from '@/lib/bibleApi';
import { parseLooseReference } from '@/lib/bookNames';

export interface PassageInView {
  /** The chapter in view, e.g. { book: 'Genesis', chapter: 2 } */
  chapter: BibleReference;
  /** "Genesis 2", "Psalm 23" */
  chapterLabel: string;
  /** What the starters name: the verse or passage in focus, else the chapter */
  label: string;
  /** The label is a whole chapter (not a verse or a few verses) */
  isChapter: boolean;
}

export const chapterName = (book: string, chapter: number) => `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;

export function passageInView(opened: BibleReference | null | undefined, focusLabel?: string | null): PassageInView | null {
  if (!opened) return null;
  const focus = focusLabel ? parseLooseReference(focusLabel) : null;
  const inView = focus && focus.book === opened.book ? focus : null;
  const chapter = { book: opened.book, chapter: inView?.chapter ?? opened.chapter };
  const chapterLabel = chapterName(chapter.book, chapter.chapter);
  if (inView?.verse) return { chapter, chapterLabel, label: focusLabel!.trim(), isChapter: false };
  return { chapter, chapterLabel, label: chapterLabel, isChapter: true };
}
