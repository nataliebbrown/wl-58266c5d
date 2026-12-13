import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { BIBLE_BOOKS } from '../bibleApi';
import { stepCode } from '../originalLanguage';
import { ALL_DAY_VERSES, BOOK_FOCUS, getDayVerse, parseFocusRef } from './bookFocus';

const ROOT = path.resolve(__dirname, '../../../public/data/original/text');

function verseExists(ref: string) {
  const p = parseFocusRef(ref);
  expect(p, `cannot parse ${ref}`).toBeTruthy();
  const book = BIBLE_BOOKS.find(b => b.name === p!.book);
  expect(book, `unknown book in ${ref}`).toBeTruthy();
  const file = path.join(ROOT, stepCode(p!.book)!, `${p!.chapter}.json`);
  expect(fs.existsSync(file), `missing chapter for ${ref}`).toBe(true);
  const verses = JSON.parse(fs.readFileSync(file, 'utf8'));
  expect(verses[String(p!.verse)], `missing verse ${ref}`).toBeTruthy();
  if (p!.endVerse) expect(verses[String(p!.endVerse)], `missing end verse ${ref}`).toBeTruthy();
}

describe('home book focus', () => {
  it('covers all 66 books', () => {
    for (const b of BIBLE_BOOKS) expect(BOOK_FOCUS[b.name], b.name).toBeTruthy();
  });

  it('every key verse is real and in its own book', () => {
    for (const [book, f] of Object.entries(BOOK_FOCUS)) {
      verseExists(f.ref);
      expect(parseFocusRef(f.ref)!.book).toBe(book);
    }
  });

  it('every verse of the day is real', () => {
    for (const v of ALL_DAY_VERSES) verseExists(v.ref);
    expect(getDayVerse(false, new Date(2026, 4, 19)).text).toBeTruthy();
  });
});
