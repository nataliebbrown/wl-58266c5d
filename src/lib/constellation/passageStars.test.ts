import { describe, expect, it } from 'vitest';
import { PASSAGE_FOCUS } from '@/lib/home/passageFocus';
import { STARS, STAR_IDS } from './stars';
import { SECTION_STARS, starsForChapter, starsForPassage } from './passageStars';

const sectionsPerBook = PASSAGE_FOCUS.reduce<Record<string, number>>((acc, s) => ((acc[s.book] = (acc[s.book] ?? 0) + 1), acc), {});

describe('passage stars', () => {
  it('has one entry for every section of every book', () => {
    expect(Object.keys(SECTION_STARS).sort()).toEqual(Object.keys(sectionsPerBook).sort());
    for (const [book, n] of Object.entries(sectionsPerBook)) expect(SECTION_STARS[book], book).toHaveLength(n);
  });

  it('gives each section two to four real stars', () => {
    for (const [book, entries] of Object.entries(SECTION_STARS)) {
      entries.forEach((ids, i) => {
        expect(ids.length, `${book} #${i + 1}`).toBeGreaterThanOrEqual(2);
        expect(ids.length, `${book} #${i + 1}`).toBeLessThanOrEqual(4);
        expect(new Set(ids).size, `${book} #${i + 1} repeats`).toBe(ids.length);
        ids.forEach(id => expect(STAR_IDS.has(id), `${book} #${i + 1}: ${id}`).toBe(true));
      });
    }
  });

  it('uses every star somewhere', () => {
    const used = new Set(Object.values(SECTION_STARS).flat(2));
    expect(STARS.filter(s => !used.has(s.id)).map(s => s.id)).toEqual([]);
  });

  it('finds the right stars for familiar chapters', () => {
    expect(starsForChapter('Genesis', 1)).toContain('creator');
    expect(starsForChapter('Genesis', 16)).toContain('el-roi');
    const ps23 = starsForChapter('Psalms', 23);
    expect(ps23.includes('shepherd') || ps23.includes('raah')).toBe(true);
    expect(starsForChapter('Romans', 15)).toContain('hope');
    expect(starsForChapter('John', 11)).toContain('resurrection');
    expect(starsForChapter('Nowhere', 1)).toEqual([]);
  });

  it('combines a span of chapters, up to four stars', () => {
    const s = starsForPassage('Genesis', 1, 6);
    expect(s.length).toBeGreaterThan(0);
    expect(s.length).toBeLessThanOrEqual(4);
    expect(starsForPassage('Nowhere', 1, 3)).toEqual([]);
  });
});
