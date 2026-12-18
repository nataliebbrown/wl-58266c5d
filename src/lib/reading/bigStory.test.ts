import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  },
});
const { BIBLE_BOOKS } = await import('@/lib/bibleApi');
const { BIG_STORY, STORY_MOMENTS, bigStoryAvailable, momentOf } = await import('./bigStory');
const { availablePlans, choosePlan, getActivePlan, getPlanDays, paceOf, restartPlan } = await import('@/lib/readingPlan');
const { PACES, lengthAt, planPath, suggestPlan } = await import('./readingStart');

describe('the big story', () => {
  beforeEach(() => store.clear());

  it('is thirty real chapters, one a day, in the order of the story', () => {
    expect(BIG_STORY).toHaveLength(30);
    for (const d of BIG_STORY) {
      const book = BIBLE_BOOKS.find(b => b.name === d.book);
      expect(book, d.book).toBeDefined();
      expect(d.chapter, `${d.book} ${d.chapter}`).toBeLessThanOrEqual(book!.chapters);
    }
    const moments = BIG_STORY.map(d => momentOf(d.book, d.chapter));
    expect(moments).toEqual([...moments].sort((a, b) => a - b));
    expect(new Set(moments).size).toBe(STORY_MOMENTS.length);
    expect(getPlanDays('story')).toHaveLength(30);
  });

  it('is offered only once reviewed (or previewed)', () => {
    expect(bigStoryAvailable()).toBe(false);
    expect(availablePlans().map(p => p.id)).toEqual(['canonical', 'chronological']);
    store.set('wl-preview-drafts', '1');
    expect(availablePlans().map(p => p.id)).toContain('story');
  });

  it('keeps the pace chosen at the start, and on starting again', () => {
    choosePlan('canonical', 1);
    expect(paceOf('canonical')).toBe(1);
    expect(getPlanDays('canonical')).toHaveLength(1189);
    expect(getPlanDays('canonical')[0].chapters).toEqual([{ book: 'Genesis', chapter: 1 }]);
    restartPlan('canonical');
    expect(getActivePlan()?.chaptersPerDay).toBe(1);
    // The big story is always a chapter a day; the usual pace is three
    choosePlan('story', 3);
    expect(paceOf('story')).toBe(1);
    expect(paceOf('chronological')).toBe(3);
  });

  it('suggests, measures and draws the plans', () => {
    expect(suggestPlan('new_to_faith', { plan: 'canonical' }).id).toBe('story');
    expect(suggestPlan('exploring_faith', { plan: 'chronological' }).id).toBe('story');
    expect(suggestPlan('believer_going_deeper', { plan: 'chronological' }).id).toBe('chronological');
    expect(PACES.map(p => lengthAt('canonical', p.chapters))).toEqual(['about 3 years', 'about a year and a half', 'about a year']);
    // Bible order goes back in the story (Job, the Psalms, the prophets); the big story never does
    const canon = planPath('canonical');
    expect(canon.some((m, n) => n > 0 && m < canon[n - 1])).toBe(true);
    const story = planPath('story');
    expect(story.every((m, n) => n === 0 || m >= story[n - 1])).toBe(true);
  });
});
