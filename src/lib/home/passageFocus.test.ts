import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { PASSAGE_FOCUS, passageTitle } from './passageFocus';

describe('passage focus', () => {
  it('covers every chapter of every book with contiguous sections', () => {
    for (const book of BIBLE_BOOKS) {
      const sections = PASSAGE_FOCUS.filter(s => s.book === book.name);
      expect(sections.length, book.name).toBeGreaterThan(0);
      let next = 1;
      for (const s of sections) {
        expect(s.from, `${book.name} ${s.from}`).toBe(next);
        expect(s.from <= s.to, `${book.name} ${s.from}-${s.to}`).toBe(true);
        next = s.to + 1;
      }
      expect(next - 1, book.name).toBe(book.chapters);
    }
    // No stray books
    const names = new Set(BIBLE_BOOKS.map(b => b.name));
    for (const s of PASSAGE_FOCUS) expect(names.has(s.book), s.book).toBe(true);
  });

  it('keeps titles short', () => {
    for (const s of PASSAGE_FOCUS) {
      expect(s.title.trim().length, `${s.book} ${s.from}`).toBeGreaterThan(0);
      expect(s.title.length, `${s.book} ${s.from}: ${s.title}`).toBeLessThanOrEqual(48);
    }
  });

  it('titles a day of reading by its passage, not its book', () => {
    expect(passageTitle('Genesis', 1)).toBe('The God who speaks life');
    expect(passageTitle('Genesis', 4, 'Genesis', 6)).not.toBe('The God who speaks life');
    expect(passageTitle('Exodus', 14)).toBe('The God who makes a way');
    expect(passageTitle('Psalms', 23)).toBeTruthy();
    expect(passageTitle('Nowhere', 1)).toBeUndefined();
  });
});
