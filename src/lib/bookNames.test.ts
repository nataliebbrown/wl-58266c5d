import { describe, it, expect } from 'vitest';
import { findBook, parseLooseReference } from './bookNames';
import { BIBLE_BOOKS } from './bibleApi';

describe('findBook', () => {
  it('reads common abbreviations', () => {
    const cases: Record<string, string> = {
      jn: 'John', Jhn: 'John', joh: 'John', '1jn': '1 John', '1 jn': '1 John', 'I John': '1 John', 'First John': '1 John',
      '1 cor': '1 Corinthians', '1co': '1 Corinthians', 'II Cor.': '2 Corinthians', ps: 'Psalms', psalm: 'Psalms',
      gen: 'Genesis', rom: 'Romans', mt: 'Matthew', mk: 'Mark', lk: 'Luke', phil: 'Philippians', phm: 'Philemon',
      'song of songs': 'Song of Solomon', rev: 'Revelation', deut: 'Deuteronomy', ex: 'Exodus', judg: 'Judges', jude: 'Jude',
    };
    for (const [typed, book] of Object.entries(cases)) expect(findBook(typed)?.name, typed).toBe(book);
  });

  it('finds every book by its full name and its own abbreviation', () => {
    for (const b of BIBLE_BOOKS) {
      expect(findBook(b.name)?.name).toBe(b.name);
      expect(findBook(b.abbreviation)?.name).toBe(b.name);
    }
  });

  it("won't guess when the letters fit more than one book", () => {
    expect(findBook('jo')).toBeUndefined();
    expect(findBook('ma')).toBeUndefined();
    expect(findBook('j')).toBeUndefined();
    expect(findBook('grace')).toBeUndefined();
  });
});

describe('parseLooseReference', () => {
  it('reads references in the usual shapes', () => {
    expect(parseLooseReference('jn 3 16')).toEqual({ book: 'John', chapter: 3, verse: 16, endVerse: undefined });
    expect(parseLooseReference('jn 3:16')).toMatchObject({ book: 'John', chapter: 3, verse: 16 });
    expect(parseLooseReference('Jhn 3:16')).toMatchObject({ book: 'John', chapter: 3, verse: 16 });
    expect(parseLooseReference('1 cor 13')).toEqual({ book: '1 Corinthians', chapter: 13, verse: undefined, endVerse: undefined });
    expect(parseLooseReference('1co 13:4-7')).toEqual({ book: '1 Corinthians', chapter: 13, verse: 4, endVerse: 7 });
    expect(parseLooseReference('ps 23')).toMatchObject({ book: 'Psalms', chapter: 23 });
    expect(parseLooseReference('gen 1')).toMatchObject({ book: 'Genesis', chapter: 1 });
    expect(parseLooseReference('rom 8.28')).toMatchObject({ book: 'Romans', chapter: 8, verse: 28 });
    expect(parseLooseReference('1jn 4')).toMatchObject({ book: '1 John', chapter: 4 });
    expect(parseLooseReference('Song of Solomon 2:4')).toMatchObject({ book: 'Song of Solomon', chapter: 2, verse: 4 });
    expect(parseLooseReference('John 3:16–18')).toMatchObject({ book: 'John', chapter: 3, verse: 16, endVerse: 18 });
  });

  it('cites one-chapter books by verse', () => {
    expect(parseLooseReference('jude 3')).toMatchObject({ book: 'Jude', chapter: 1, verse: 3 });
  });

  it('rejects things that are not references', () => {
    expect(parseLooseReference('grace')).toBeNull();
    expect(parseLooseReference('love 3')).toBeNull();
    expect(parseLooseReference('ps 151')).toBeNull();
    expect(parseLooseReference('jn')).toBeNull();
  });
});
