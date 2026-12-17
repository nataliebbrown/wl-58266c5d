import { describe, it, expect, beforeEach, vi } from 'vitest';
import { BIBLE_BOOKS } from './bibleApi';
import {
  getPlanSequence,
  getPlanDays,
  formatDay,
  choosePlan,
  setDayComplete,
  getCurrentDay,
  getActivePlan,
  getTodayPlanDay,
  syncPlanWithReading,
  type ReadingPlanId,
} from './readingPlan';
import { dateKey, logActivity } from './activityLog';
import { chaptersReadToday, getPractice, isPracticeDone, scriptureReadToday } from './today/practices';

const TOTAL = BIBLE_BOOKS.reduce((n, b) => n + b.chapters, 0);

describe('reading plans', () => {
  // Node 25 ships a partial global localStorage that shadows jsdom's; use an in-memory one
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });

  it.each(['canonical', 'chronological'] as ReadingPlanId[])('%s covers all chapters exactly once', planId => {
    const seq = getPlanSequence(planId);
    expect(TOTAL).toBe(1189);
    expect(seq).toHaveLength(TOTAL);
    expect(new Set(seq.map(c => `${c.book} ${c.chapter}`)).size).toBe(TOTAL);
  });

  it('starts at Genesis 1 and labels days compactly', () => {
    const days = getPlanDays('canonical');
    expect(formatDay(days[0])).toBe('Genesis 1–3');
    // Genesis has 50 chapters: day 17 = Genesis 49–50 + Exodus 1
    expect(formatDay(days[16])).toBe('Genesis 49–50 · Exodus 1');
  });

  it('chronological reads Job after Genesis 11', () => {
    const seq = getPlanSequence('chronological');
    const i = seq.findIndex(c => c.book === 'Job' && c.chapter === 1);
    expect(seq[i - 1]).toEqual({ book: 'Genesis', chapter: 11 });
  });

  it('tracks the current day as the first unfinished day', () => {
    choosePlan('canonical');
    expect(getCurrentDay(getActivePlan()!)).toBe(1);
    setDayComplete('canonical', 1, true);
    setDayComplete('canonical', 2, true);
    expect(getCurrentDay(getActivePlan()!)).toBe(3);
    setDayComplete('canonical', 1, false);
    expect(getCurrentDay(getActivePlan()!)).toBe(1);
  });

  it('keeps progress separately for each plan', () => {
    choosePlan('canonical');
    setDayComplete('canonical', 1, true);
    choosePlan('chronological');
    expect(getCurrentDay(getActivePlan()!)).toBe(1);
    choosePlan('canonical');
    expect(getCurrentDay(getActivePlan()!)).toBe(2);
  });
});

describe('the plan keeps up with reading', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, String(v)),
      removeItem: (k: string) => void store.delete(k),
      clear: () => store.clear(),
    });
  });
  const read = (book: string, chapter: number, at: Date) =>
    logActivity({ type: 'reading', label: `${book} ${chapter}`, refId: `read:${book}:${chapter}:${dateKey(at)}`, at: at.toISOString() });

  it('marks a day read once all its chapters are read, dated when the last one was', () => {
    const yesterday = new Date(Date.now() - 86_400_000);
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(yesterday.getTime() - 60_000);
    choosePlan('canonical');
    vi.useRealTimers();
    read('Genesis', 1, yesterday);
    read('Genesis', 2, yesterday);
    expect(syncPlanWithReading()).toBe(false);
    read('Genesis', 3, yesterday);
    expect(syncPlanWithReading()).toBe(true);
    const plan = getActivePlan()!;
    expect(plan.completedDays).toEqual([1]);
    // Read yesterday, so today is Day 2 (not "Day 1, done")
    expect(getTodayPlanDay(plan)).toEqual({ day: 2, doneToday: false });
    // And Read Scripture counts for yesterday, not today
    const scripture = getPractice('scripture')!;
    expect(isPracticeDone(scripture, dateKey(yesterday))).toBe(true);
    expect(isPracticeDone(scripture)).toBe(false);
  });

  it('with a plan, reading other chapters does not check off Read Scripture', () => {
    choosePlan('canonical');
    read('Psalms', 23, new Date());
    syncPlanWithReading();
    expect(isPracticeDone(getPractice('scripture')!)).toBe(false);
    setDayComplete('canonical', 1, true);
    expect(isPracticeDone(getPractice('scripture')!)).toBe(true);
  });

  it('a day unmarked by hand is not marked again by reading', () => {
    choosePlan('canonical');
    [1, 2, 3].forEach(c => read('Genesis', c, new Date()));
    syncPlanWithReading();
    setDayComplete('canonical', 1, false);
    expect(syncPlanWithReading()).toBe(false);
    expect(getActivePlan()!.completedDays).toEqual([]);
    expect(isPracticeDone(getPractice('scripture')!)).toBe(false);
  });
  it('without a plan, any chapter read today counts, and Home can say which', () => {
    expect(scriptureReadToday()).toBe(false);
    read('John', 1, new Date());
    read('John', 2, new Date());
    expect(scriptureReadToday()).toBe(true);
    expect(isPracticeDone(getPractice('scripture')!)).toBe(true);
    expect(chaptersReadToday().map(c => c.label)).toEqual(['John 1', 'John 2']);
  });

  it('with a plan, only today’s plan day counts, for both', () => {
    choosePlan('canonical');
    read('Psalms', 23, new Date());
    syncPlanWithReading();
    expect(scriptureReadToday()).toBe(false);
    expect(isPracticeDone(getPractice('scripture')!)).toBe(false);
    setDayComplete('canonical', 1, true);
    expect(scriptureReadToday()).toBe(true);
    expect(isPracticeDone(getPractice('scripture')!)).toBe(true);
  });
});
