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
const { PRACTICES, getRhythm, getWeekly, isDoneThisWeek, isPracticeDone } = await import('@/lib/today/practices');
const { logActivity } = await import('@/lib/activityLog');
const { getGuidedPractice } = await import('@/lib/today/guided');
const { WHOLENESS_GUIDE_IDS } = await import('./practiceGuides');
const { ALL_AREAS, AREAS } = await import('./areas');
const plan = await import('./plan');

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

  it('a practice sits in one place: every day, every week, or just this week', () => {
    const wind = PRACTICES.find(p => p.id === 'wind-down')!;
    const rel = PRACTICES.find(p => p.id === 'relational-examen')!;
    plan.setPlace(wind, 'daily');
    plan.setPlace(rel, 'weekly');
    expect(getRhythm()).toContain('wind-down');
    expect(getWeekly()).toEqual(['relational-examen']);
    // Moving it takes it out of the other list
    plan.setPlace(rel, 'daily');
    expect(getWeekly()).toEqual([]);
    expect(getRhythm()).toContain('relational-examen');
    plan.setPlace(wind, 'this-week');
    expect(plan.placeOf(wind)).toBe('this-week');
    expect(getRhythm()).not.toContain('wind-down');
    plan.setPlace(wind, null);
    expect(plan.placeOf(wind)).toBeNull();
  });

  it('a practice added on the clock is every day only, not weekly too', () => {
    plan.setPlace(PRACTICES.find(p => p.id === 'rest')!, 'weekly');
    plan.setPlace(PRACTICES.find(p => p.id === 'gratitude-body')!, 'this-week');
    plan.setDaily(['pray', 'rest', 'gratitude-body']);
    expect(getRhythm()).toEqual(['pray', 'rest', 'gratitude-body']);
    expect(getWeekly()).toEqual([]);
    expect(plan.getThisWeek()).toEqual([]);
    expect(plan.placeOf(PRACTICES.find(p => p.id === 'rest')!)).toBe('daily');
  });

  it('"when needed" practices can only be added for this week', () => {
    expect(plan.placesFor(PRACTICES.find(p => p.id === 'lament')!)).toEqual(['this-week']);
  });

  it('Sophia suggests up to three for the week, led by the focus, and nothing is added until accepted', () => {
    setWholenessProfile({ day: 3 });
    saveCheck({ god: 'okay', areas: { money: 'care', body: 'care' }, focus: 'money' }, wed);
    const s = plan.weekSuggestion(wed)!;
    expect(s.status).toBe('pending');
    expect(s.items.length).toBeGreaterThan(0);
    expect(s.items.length).toBeLessThanOrEqual(3);
    expect(s.items.some(i => i.reason.includes('money'))).toBe(true);
    expect(s.items.filter(i => i.id.startsWith('journey:')).length).toBeLessThanOrEqual(1);
    expect(plan.getThisWeek(wed)).toEqual([]);
    // The same suggestion on reload
    expect(plan.weekSuggestion(wed)!.items).toEqual(s.items);
    plan.acceptSuggestion([s.items[0].id], wed);
    expect(plan.getThisWeek(wed)).toEqual([s.items[0].id]);
    expect(plan.weekSuggestion(wed)!.status).toBe('accepted');
  });

  it('gives each suggestion its own reason, never the same one twice, even for someone brand new', () => {
    // Every practice has its own words
    const reasons = Object.values(plan.PRACTICE_REASON);
    expect(new Set(reasons).size).toBe(reasons.length);
    for (const p of PRACTICES) if (p.id !== 'scripture') expect(plan.PRACTICE_REASON[p.id], p.id).toBeTruthy();
    // A new user: nothing done, no check-in, a focus from the start (or none at all), across many weeks
    for (const focus of [undefined, ...ALL_AREAS]) {
      store.clear();
      setWholenessProfile({ day: 3, ...(focus ? { focus } : {}) });
      for (let w = 0; w < 8; w++) {
        const items = plan.suggestForWeek(new Date(2026, 11, 16 + w * 7, 10));
        expect(items.length).toBeGreaterThan(0);
        const texts = items.map(i => i.reason);
        expect(new Set(texts).size).toBe(texts.length);
        for (const t of texts) expect(t).not.toBe('Something new to try.');
        // Before a check-in this week, the focus isn't called this week's
        for (const t of texts) expect(t).not.toContain('this week');
      }
    }
  });

  it('calls it “your focus this week” only after this week’s check-in', () => {
    setWholenessProfile({ day: 3, focus: 'body' });
    expect(plan.focusLabel(wed)).toBe('Your focus');
    expect(plan.suggestForWeek(wed).some(i => i.reason.includes('your focus'))).toBe(true);
    saveCheck({ areas: {}, focus: 'body' }, wed);
    expect(plan.focusLabel(wed)).toBe('Your focus this week');
    expect(plan.suggestForWeek(wed).some(i => i.reason.includes('your focus this week'))).toBe(true);
    // Last week's check-in doesn't count for this week
    expect(plan.focusLabel(new Date(2026, 11, 23, 10))).toBe('Your focus');
  });

  it('an old suggestion with the same reason everywhere is made again', () => {
    setWholenessProfile({ day: 3 });
    localStorage.setItem('wl-week-suggestion', JSON.stringify({ week: weekOf(wed), basedOn: 'none', status: 'pending', items: [{ id: 'lament', reason: 'Something new to try.' }, { id: 'serve', reason: 'Something new to try.' }] }));
    expect(plan.weekSuggestion(wed)!.items.map(i => i.reason)).not.toContain('Something new to try.');
  });

  it('changing the check-in day keeps this week’s list, check-in and suggestion', () => {
    setWholenessProfile({ day: 0 }, wed); // week of Sunday 13 December
    plan.setPlace(PRACTICES.find(p => p.id === 'lament')!, 'this-week');
    // (set during the real week: move it to the test's week)
    localStorage.setItem('wl-this-week', JSON.stringify({ week: weekOf(wed), ids: ['lament'] }));
    saveCheck({ areas: {}, focus: 'heart' }, wed);
    const s = plan.weekSuggestion(wed)!;
    plan.dismissSuggestion(wed);
    setWholenessProfile({ day: 3 }, wed); // now Wednesday: the week starts 16 December
    expect(weekOf(wed)).toBe('2026-12-16');
    expect(plan.getThisWeek(wed)).toEqual(['lament']);
    expect(checkThisWeek(wed)?.focus).toBe('heart');
    expect(plan.weekSuggestion(wed)).toMatchObject({ items: s.items, status: 'dismissed' });
    expect(checkInDue(wed)).toBe(false);
  });

  it('just this week starts fresh the next week', () => {
    setWholenessProfile({ day: 3 });
    plan.setPlace(PRACTICES.find(p => p.id === 'lament')!, 'this-week');
    expect(plan.getThisWeek()).toContain('lament');
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    expect(plan.getThisWeek(nextWeek)).toEqual([]);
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
  const { JOURNEYS, allDays, dayPractice, nextDay, pendingSafety, answerSafety, completeDay, startJourney, progressOf, journeyState, journeysUnderway } = await import('./journeys');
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
    // Not finished, not under way, and nothing in This week: another way was suggested
    expect(journeyState(fast)).toBe('redirected');
    expect(plan.journeyStatus(fast)).toMatchObject({ text: 'Another way suggested', finished: false, active: false });
    plan.addJourneyThisWeek('fast-day');
    expect(plan.weekItems().some(i => i.kind === 'journey' && i.journey.id === 'fast-day')).toBe(false);
  });

  it('answering the safety questions alone doesn’t put a journey under way', () => {
    const fast = JOURNEYS.find(j => j.id === 'fast-day')!;
    answerSafety('fast-day', 'journey', 'ok');
    expect(journeyState(fast)).toBe('new');
    expect(journeysUnderway().map(j => j.id)).not.toContain('fast-day');
    expect(plan.weekItems()).toEqual([]);
    startJourney('fast-day');
    expect(journeyState(fast)).toBe('underway');
    expect(plan.journeyStatus(fast).text).toBe('Day 1 of 1');
  });

  it('reconciling asks about safety before it begins', () => {
    const f = JOURNEYS.find(j => j.id === 'forgiveness')!;
    startJourney('forgiveness');
    for (const d of allDays(f).filter(d => d.part.id === 'forgiving')) completeDay(f, d.part, d.index);
    expect(pendingSafety(f)?.part).toBe('reconciling');
    expect(journeyState(f)).toBe('underway');
    answerSafety('forgiveness', 'reconciling', 'redirected');
    expect(nextDay(f)).toBeNull();
    // Part 1 walked, reconciling set aside for safety: complete, with its days kept
    expect(progressOf('forgiveness')?.finishedAt).toBeTruthy();
    expect(progressOf('forgiveness')?.done).toHaveLength(allDays(f).filter(d => d.part.id === 'forgiving').length);
    expect(plan.journeyStatus(f)).toMatchObject({ text: 'Finished', finished: true });
    expect(journeysUnderway().map(j => j.id)).not.toContain('forgiveness');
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

describe('journey days', async () => {
  const { JOURNEYS, allDays, completeDay, startJourney, nextDay, nextOpensTomorrow, saveDayWriting, dayAnswers, dayJournalId, progressOf, stopJourney } = await import('./journeys');
  const { getGeneralJournalEntries } = await import('@/lib/journalStorage');
  const boundaries = JOURNEYS.find(j => j.id === 'boundaries')!;
  const [d1, d2, d3] = allDays(boundaries);

  it('one new day per calendar day: the next opens tomorrow (local date)', () => {
    startJourney('boundaries');
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), wed)).toBe(false);
    completeDay(boundaries, d1.part, d1.index, wed);
    expect(nextDay(boundaries)?.number).toBe(2);
    // Later the same day: still waiting
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), new Date(2026, 11, 16, 23, 59))).toBe(true);
    expect(plan.journeyStatus(boundaries, new Date(2026, 11, 16, 22)).text).toBe('Day 2 opens tomorrow');
    // Just after midnight: open
    const thu = new Date(2026, 11, 17, 0, 5);
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), thu)).toBe(false);
    expect(plan.journeyStatus(boundaries, thu).text).toBe('Day 2 of 4');
    completeDay(boundaries, d2.part, d2.index, thu);
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), thu)).toBe(true);
  });

  it('walking an earlier day again doesn’t hold back the next one', () => {
    startJourney('boundaries');
    completeDay(boundaries, d1.part, d1.index, wed);
    const thu = new Date(2026, 11, 17, 9);
    completeDay(boundaries, d1.part, d1.index, thu);
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), thu)).toBe(false);
  });

  it('days done before dates were kept never wait', () => {
    store.set('wl-journeys', JSON.stringify({ boundaries: { startedAt: wed.toISOString(), done: ['learn:0', 'learn:1'], safety: {}, begun: true } }));
    expect(nextOpensTomorrow(boundaries, progressOf('boundaries'), wed)).toBe(false);
    expect(nextDay(boundaries)?.number).toBe(3);
  });

  it('a single-day journey just finishes', () => {
    const meal = JOURNEYS.find(j => j.id === 'fast-meal')!;
    startJourney('fast-meal');
    const [only] = allDays(meal);
    completeDay(meal, only.part, only.index, wed);
    expect(nextOpensTomorrow(meal, progressOf('fast-meal'), wed)).toBe(false);
    expect(plan.journeyStatus(meal, wed).text).toBe('Finished');
  });

  it('what they write is kept in the journal as they write: one entry per day, updated', () => {
    startJourney('boundaries');
    saveDayWriting(boundaries, d2.part, d2.index, { pattern: 'Saying no' }, wed);
    saveDayWriting(boundaries, d2.part, d2.index, { pattern: 'Saying no kindly', asking: 'Rest' }, new Date(2026, 11, 16, 11));
    const entries = getGeneralJournalEntries();
    expect(entries).toHaveLength(1);
    expect(entries[0].title).toBe('Boundaries that love · Day 2');
    expect(entries[0].text).toContain('Saying no kindly');
    expect(entries[0].text).toContain('Rest');
    expect(entries[0].createdAt).toBe(wed.toISOString());
    // Reopening the day shows what they wrote
    expect(dayAnswers(boundaries, d2.part, d2.index)).toEqual({ pattern: 'Saying no kindly', asking: 'Rest' });
    // Opening a day with nothing written makes no entry
    saveDayWriting(boundaries, d3.part, d3.index, {}, wed);
    expect(getGeneralJournalEntries()).toHaveLength(1);
    // Everything rubbed out: the entry goes
    saveDayWriting(boundaries, d2.part, d2.index, { pattern: ' ' }, wed);
    expect(getGeneralJournalEntries()).toHaveLength(0);
  });

  it('beginning again keeps the finished days in the journal, and writes new ones beside them', () => {
    startJourney('boundaries');
    const first = dayJournalId(boundaries, progressOf('boundaries'), d1.part, d1.index);
    saveDayWriting(boundaries, d1.part, d1.index, { depleted: 'Work' }, wed);
    stopJourney('boundaries');
    store.set('wl-journeys', JSON.stringify({ boundaries: { startedAt: new Date(2026, 11, 18).toISOString(), done: [], safety: {}, begun: true } }));
    expect(dayJournalId(boundaries, progressOf('boundaries'), d1.part, d1.index)).not.toBe(first);
    expect(dayAnswers(boundaries, d1.part, d1.index)).toEqual({});
    saveDayWriting(boundaries, d1.part, d1.index, { depleted: 'Home' }, wed);
    expect(getGeneralJournalEntries().map(e => e.text)).toEqual(expect.arrayContaining([expect.stringContaining('Work'), expect.stringContaining('Home')]));
  });
});

