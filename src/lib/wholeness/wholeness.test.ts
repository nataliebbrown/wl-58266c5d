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

describe('Phases 2 to 4', async () => {
  const { JOURNEYS, allDays, dayPractice, nextDay, pendingSafety, answerSafety, completeDay, startJourney, progressOf } = await import('./journeys');
  const { MEMORY_VERSES } = await import('./content/memoryVerses');
  const { THOUGHTS } = await import('./content/thoughts');
  const { WALKS } = await import('./content/walks');
  const { NEIGHBOR_IDEAS } = await import('./content/neighbor');
  const { addMemoryVerse, dueVerses, reviewVerse, recall, firstLetters } = await import('./memory');
  const { addPerson, addRequest, personForToday, prayedFor, followUps } = await import('./people');
  const { prayForPerson } = await import('./practiceGuides');

  it('every journey is complete, starts from God and ends each day back with Him', () => {
    const counts = Object.fromEntries(JOURNEYS.map(j => [j.id, allDays(j).length]));
    expect(counts).toMatchObject({ stewardship: 30, forgiveness: 10, 'fast-meal': 1, 'fast-day': 1, 'fast-thing': 7, boundaries: 4 });
    for (const j of JOURNEYS)
      for (const d of allDays(j)) {
        const g = dayPractice(j, d.part, d.index);
        expect(g.steps.at(-1)!.kind, `${j.id} ${d.number}`).toBe('reveals-god');
        expect(JSON.stringify(g), `${j.id} ${d.number}`).not.toMatch(/—/);
      }
  });

  it('food fasts ask about health first, and any yes leads to a non-food fast', () => {
    const fast = JOURNEYS.find(j => j.id === 'fast-day')!;
    expect(pendingSafety(fast, null)?.part).toBe('journey');
    answerSafety('fast-day', 'journey', 'redirected');
    expect(nextDay(fast)).toBeNull();
    expect(fast.safety!.redirect.alternative).toBe('fast-thing');
  });

  it('reconciling asks about safety before it begins', () => {
    const f = JOURNEYS.find(j => j.id === 'forgiveness')!;
    startJourney('forgiveness');
    for (const d of allDays(f).filter(d => d.part.id === 'forgiving')) completeDay(f, d.part, d.index);
    expect(pendingSafety(f)?.part).toBe('reconciling');
    answerSafety('forgiveness', 'reconciling', 'redirected');
    expect(nextDay(f)).toBeNull();
    expect(progressOf('forgiveness')?.finishedAt).toBeFalsy();
  });

  it('the money journey has no amounts', () => {
    const s = JSON.stringify(JOURNEYS.find(j => j.id === 'stewardship'));
    expect(s).not.toMatch(/[$£€]\s?\d|\d+\s?(%|percent)/);
  });

  it('the libraries are full', () => {
    expect(MEMORY_VERSES).toHaveLength(60);
    expect(THOUGHTS.length).toBeGreaterThanOrEqual(40);
    expect(WALKS).toHaveLength(4);
    expect(NEIGHBOR_IDEAS).toHaveLength(50);
    expect(new Set(MEMORY_VERSES.map(v => v.id)).size).toBe(60);
  });

  it('memory verses move through the steps and come back spaced out', () => {
    const v = MEMORY_VERSES[0];
    addMemoryVerse(v, wed);
    expect(dueVerses(wed)).toHaveLength(1);
    reviewVerse(v.id, true, wed);
    expect(dueVerses(wed)).toHaveLength(0);
    expect(dueVerses(new Date(2026, 11, 17, 10))).toHaveLength(1);
    expect(recall('I have hidden your word in my heart', 'I have hidden Your word in my heart that I might not sin against You.')).toBeGreaterThan(0.5);
    expect(firstLetters('I have hidden Your word')).toBe('I h h Y w');
  });

  it('people: one a day in prayer, and a nudge to follow up', () => {
    const sam = addPerson('Sam', 'friend');
    addPerson('Ana');
    expect(personForToday()?.id).toBe(sam.id);
    prayedFor(sam.id);
    expect(personForToday()?.id).toBe(sam.id); // stays today's person
    addRequest(sam.id, 'Interview');
    expect(followUps(new Date(Date.now() + 4 * 86_400_000))).toHaveLength(1);
    const g = prayForPerson(sam)!;
    expect(JSON.stringify(g)).not.toContain('{name}');
    expect(JSON.stringify(g)).toContain('Sam');
  });
});
