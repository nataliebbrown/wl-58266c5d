import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { ERAS } from '@/lib/timewalk/eras';
import { DISCOVERIES, FIRSTBORN, discoveryById, wantsTeaching, type CitedRef, type Discovery } from './discoveries';
import { BEGINNER_PLANS } from './beginner';

const lexicon: [string, ...string[]][] = JSON.parse(readFileSync('public/data/original/lexicon/index.json', 'utf8'));
const strongs = new Set(lexicon.map(e => e[0]));

const allCites = (d: Discovery): CitedRef[] => [
  d.verse.cite,
  d.reflection.cite,
  ...d.thread.rows.map(r => r.cite),
  ...d.thread.end.cites,
  ...d.sections.flatMap(s => s.cites ?? []),
  ...d.journey.days.map(x => x.cite),
  ...d.walkthrough.verses.flatMap(v => (v.marks ?? []).flatMap(m => m.note.cites ?? [])),
  ...d.walkthrough.context.cites,
];

describe.each(DISCOVERIES.map(d => [d.id, d] as const))('first discovery: %s', (_id, d) => {
  it('cites only real books and chapters', () => {
    for (const c of allCites(d)) {
      const book = BIBLE_BOOKS.find(b => b.name === c.ref.book);
      expect(book, c.label).toBeDefined();
      expect(c.ref.chapter, c.label).toBeGreaterThan(0);
      expect(c.ref.chapter, c.label).toBeLessThanOrEqual(book!.chapters);
    }
  });

  it('marks only words that are in the verse', () => {
    const marks = d.walkthrough.verses.flatMap(v => (v.marks ?? []).map(m => ({ v, m })));
    expect(marks.length).toBeGreaterThanOrEqual(4);
    for (const { v, m } of marks) expect(v.text, `${d.id} v${v.n}: "${m.phrase}"`).toContain(m.phrase);
  });

  it('opens the right chapter, with six steps in its thread and thirty days', () => {
    expect(BIBLE_BOOKS.some(b => b.name === d.walkthrough.book)).toBe(true);
    expect(d.thread.rows).toHaveLength(6);
    expect(d.journey.days).toHaveLength(30);
  });

  it('goes deeper into real words and eras', () => {
    expect(d.steps).toHaveLength(3);
    for (const st of d.steps) {
      if (st.kind !== 'visit') continue;
      if (st.path === '/translation') expect(strongs.has(String(st.state?.strong)), String(st.state?.strong)).toBe(true);
      if (st.path === '/timewalk') expect(ERAS.some(e => e.id === st.state?.eraId), String(st.state?.eraId)).toBe(true);
    }
  });
});

describe('first discoveries', () => {
  it('are what going-deeper readers start from', () => {
    expect(BEGINNER_PLANS.believer_going_deeper.discovery).toBe(FIRSTBORN);
    expect(discoveryById('psalm-23')?.walkthrough.book).toBe('Psalms');
    expect(discoveryById('skipped')).toBeUndefined();
  });

  it('offer the teaching outline only to people who lead', () => {
    expect(wantsTeaching({ currentSeason: 'spiritual_growth', communityPreference: 'both_personal_group' })).toBe(false);
    expect(wantsTeaching({ currentSeason: 'ministry_preparation' })).toBe(true);
    expect(wantsTeaching({ communityPreference: 'group_leader' })).toBe(true);
  });
});
