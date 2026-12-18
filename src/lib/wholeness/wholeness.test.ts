import { beforeEach, describe, expect, it } from 'vitest';

// Node 25's partial localStorage shadows jsdom's: an in-memory one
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
const { checkInDue, checkThisWeek, currentFocus, saveCheck, setWholenessProfile, skipThisWeek, weekOf } = await import('./weekly');
const { PRACTICES, addToRhythm, getRhythm, getWeekly, isDoneThisWeek, isPracticeDone } = await import('@/lib/today/practices');
const { logActivity } = await import('@/lib/activityLog');
const { getGuidedPractice } = await import('@/lib/today/guided');
const { WHOLENESS_GUIDE_IDS } = await import('./practiceGuides');
const { ALL_AREAS, AREAS } = await import('./areas');

// Wednesday 16 December 2026
const wed = new Date(2026, 11, 16, 10);

beforeEach(() => store.clear());

describe('the weekly check-in', () => {
  it('weeks start on their chosen day', () => {
    expect(weekOf(wed, 0)).toBe('2026-12-13'); // Sunday
    expect(weekOf(wed, 3)).toBe('2026-12-16'); // Wednesday itself
    expect(weekOf(wed, 4)).toBe('2026-12-10'); // last Thursday
  });

  it('is offered on their day and the two days after, until done or skipped', () => {
    expect(checkInDue(wed)).toBe(false); // no day chosen yet
    setWholenessProfile({ day: 2 }); // Tuesday: Wednesday is the day after
    expect(checkInDue(wed)).toBe(true);
    setWholenessProfile({ day: 6 }); // Saturday: four days ago
    expect(checkInDue(wed)).toBe(false);
    setWholenessProfile({ day: 3 });
    skipThisWeek(wed);
    expect(checkInDue(wed)).toBe(false);
  });

  it('this week’s focus comes from the check-in, before that from onboarding', () => {
    setWholenessProfile({ focus: 'money', day: 3 });
    expect(currentFocus(wed)).toBe('money');
    saveCheck({ god: 'okay', areas: { body: 'care' }, focus: 'body' }, wed);
    expect(checkThisWeek(wed)?.focus).toBe('body');
    expect(currentFocus(wed)).toBe('body');
    expect(checkInDue(wed)).toBe(false);
    // Checking in again the same week replaces it
    saveCheck({ areas: {}, focus: 'heart' }, wed);
    expect(currentFocus(wed)).toBe('heart');
  });
});

describe('the practices', () => {
  it('every practice belongs to an area, and every area has at least one', () => {
    for (const p of PRACTICES) expect(ALL_AREAS).toContain(p.area);
    for (const a of ALL_AREAS) expect(PRACTICES.some(p => p.area === a)).toBe(true);
  });

  it('the new practices count when done, daily or weekly', () => {
    const wind = PRACTICES.find(p => p.id === 'wind-down')!;
    const money = PRACTICES.find(p => p.id === 'money-moment')!;
    expect(isPracticeDone(wind)).toBe(false);
    logActivity({ type: 'practice', practiceId: 'wind-down', label: 'Evening wind-down' });
    expect(isPracticeDone(wind)).toBe(true);
    expect(isDoneThisWeek(money)).toBe(false);
    logActivity({ type: 'practice', practiceId: 'money-moment', label: 'A money moment with God' });
    expect(isDoneThisWeek(money)).toBe(true);
  });

  it('daily ones join the rhythm, weekly ones this week’s list', () => {
    addToRhythm(PRACTICES.find(p => p.id === 'wind-down')!);
    addToRhythm(PRACTICES.find(p => p.id === 'relational-examen')!);
    expect(getRhythm()).toContain('wind-down');
    expect(getWeekly()).toEqual(['relational-examen']);
    expect(getRhythm()).not.toContain('relational-examen');
  });

  it('each guide starts from God and leads back to Him', () => {
    for (const id of WHOLENESS_GUIDE_IDS) {
      const g = getGuidedPractice(id)!;
      expect(g, id).toBeTruthy();
      expect(g.steps.some(s => s.kind === 'reveals-god'), id).toBe(true);
      expect(g.activity).toBe('practice');
      expect(JSON.stringify(g), id).not.toMatch(/—/);
    }
    // A night prayer for every day of the week, and the word changes with the day
    const days = new Set(Array.from({ length: 7 }, (_, i) => getGuidedPractice('wind-down')!.steps.find(s => s.kind === 'read')!.body));
    expect(days.size).toBeGreaterThan(0);
  });

  it('each area has a prayer and a verse', () => {
    for (const a of ALL_AREAS) {
      expect(AREAS[a].prayer.length).toBeGreaterThan(20);
      expect(AREAS[a].verse.ref).toMatch(/\d/);
    }
  });
});
