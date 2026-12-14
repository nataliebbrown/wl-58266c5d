import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { FIRSTBORN, wantsTeaching, type CitedRef } from './discoveries';
import { BEGINNER_PLANS } from './beginner';

const allCites = (): CitedRef[] => [
  FIRSTBORN.verse.cite,
  FIRSTBORN.reflection.cite,
  ...FIRSTBORN.thread.rows.map(r => r.cite),
  ...FIRSTBORN.thread.end.cites,
  ...FIRSTBORN.sections.flatMap(s => s.cites ?? []),
  ...FIRSTBORN.journey.days.map(d => d.cite),
];

describe('first discovery: the firstborn', () => {
  it('cites only real books and chapters', () => {
    for (const c of allCites()) {
      const book = BIBLE_BOOKS.find(b => b.name === c.ref.book);
      expect(book, c.label).toBeDefined();
      expect(c.ref.chapter, c.label).toBeGreaterThan(0);
      expect(c.ref.chapter, c.label).toBeLessThanOrEqual(book!.chapters);
    }
  });

  it('has six reversals and a thirty-day journey', () => {
    expect(FIRSTBORN.thread.rows).toHaveLength(6);
    expect(FIRSTBORN.journey.days).toHaveLength(30);
  });

  it('is what going-deeper readers open on', () => {
    expect(BEGINNER_PLANS.believer_going_deeper.discovery).toBe(FIRSTBORN);
  });

  it('offers the teaching outline only to people who lead', () => {
    expect(wantsTeaching({ currentSeason: 'spiritual_growth', communityPreference: 'both_personal_group' })).toBe(false);
    expect(wantsTeaching({ currentSeason: 'ministry_preparation' })).toBe(true);
    expect(wantsTeaching({ communityPreference: 'group_leader' })).toBe(true);
  });
});
