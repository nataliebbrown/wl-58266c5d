import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  },
});
const { BEGINNER_PLANS } = await import('./beginner');
const { FIRST_STEPS, firstPrayer, firstStepsFor, guideById, weekProgress, withFirstSteps } = await import('./firstSteps');

describe('first steps for someone new', () => {
  beforeEach(() => store.clear());

  it('is live once reviewed; unreviewed wording only shows when previewing drafts', () => {
    expect(firstStepsFor('new_to_faith')?.title).toBe('Your first steps with Jesus');
    expect(firstStepsFor('exploring_faith')?.title).toBe('A few ways to look around');
    expect(firstStepsFor('believer_going_deeper')).toBeNull();
    const copy = FIRST_STEPS.new_to_faith!;
    copy.reviewed = false;
    try {
      expect(firstStepsFor('new_to_faith')).toBeNull();
      expect(guideById('first-john-1')).toBeNull();
      store.set('wl-preview-drafts', '1');
      expect(firstStepsFor('new_to_faith')).not.toBeNull();
    } finally {
      copy.reviewed = true;
    }
  });

  it('explains every step, guides the first reading, and offers the first prayer', () => {
    store.set('wl-preview-drafts', '1');
    for (const persona of ['new_to_faith', 'exploring_faith'] as const) {
      const plan = withFirstSteps(BEGINNER_PLANS[persona], persona);
      plan.steps.forEach(s => expect(s.why, `${persona} ${s.id}`).toBeTruthy());
      expect(plan.steps.find(s => s.kind === 'read')?.guide, persona).toBe(FIRST_STEPS[persona]!.reading.id);
      expect(FIRST_STEPS[persona]!.week.days).toHaveLength(7);
    }
    const pray = withFirstSteps(BEGINNER_PLANS.new_to_faith, 'new_to_faith').steps.find(s => s.kind === 'practice');
    expect(pray && pray.kind === 'practice' && pray.practiceId).toBe('pray-first');
    expect(firstPrayer('pray-first')?.steps.map(s => s.title)).toEqual(['Thank', 'Tell', 'Ask', 'Amen']);
    expect(guideById('week:exploring_faith:7')?.book).toBe('John');
  });

  it('paces the week one reading a day', () => {
    const days = FIRST_STEPS.new_to_faith!.week.days;
    const start = '2026-12-01T08:00:00';
    const read = (d: string, i: number) => ({ id: d, type: 'reading', label: 'x', at: `${d}T09:00:00`, refId: `read:${days[i].book}:${days[i].chapter}:${d}` });
    expect(weekProgress(days, start, [], new Date('2026-12-01T10:00:00'))).toMatchObject({ current: 0, waiting: false, doneCount: 0 });
    const one = [read('2026-12-01', 0)] as never[];
    expect(weekProgress(days, start, one, new Date('2026-12-01T20:00:00'))).toMatchObject({ current: 1, waiting: true, doneCount: 1 });
    expect(weekProgress(days, start, one, new Date('2026-12-02T08:00:00'))).toMatchObject({ current: 1, waiting: false });
    // Reading before the week began doesn't count
    expect(weekProgress(days, start, [read('2026-11-20', 0)] as never[], new Date('2026-12-01T10:00:00')).doneCount).toBe(0);
    const all = days.map((_, i) => read(`2026-12-0${i + 1}`, i)) as never[];
    expect(weekProgress(days, start, all, new Date('2026-12-09T10:00:00')).finished).toBe(true);
  });
});
