import { describe, it, expect } from 'vitest';
import { passageInView } from './passageInView';

describe('passageInView', () => {
  it('follows the chapter in view, not the one the reader opened at', () => {
    expect(passageInView({ book: 'Genesis', chapter: 1 }, 'Genesis 2')).toEqual({
      chapter: { book: 'Genesis', chapter: 2 },
      chapterLabel: 'Genesis 2',
      label: 'Genesis 2',
      isChapter: true,
    });
  });
  it('names a tapped verse or a discovery passage', () => {
    expect(passageInView({ book: 'John', chapter: 1 }, 'John 3:16')).toMatchObject({ chapterLabel: 'John 3', label: 'John 3:16', isChapter: false });
    expect(passageInView({ book: 'Romans', chapter: 8 }, 'Romans 8:25–30')).toMatchObject({ label: 'Romans 8:25–30', isChapter: false });
  });
  it('says Psalm for one psalm', () => {
    expect(passageInView({ book: 'Psalms', chapter: 22 }, 'Psalm 23')).toMatchObject({ chapterLabel: 'Psalm 23', label: 'Psalm 23' });
  });
  it('falls back to the opened reference', () => {
    expect(passageInView({ book: 'Mark', chapter: 4 }, undefined)).toMatchObject({ label: 'Mark 4', isChapter: true });
    expect(passageInView({ book: 'Mark', chapter: 4 }, 'A discovery about the sower')).toMatchObject({ label: 'Mark 4' });
    expect(passageInView(null, 'Mark 4')).toBeNull();
  });
});
