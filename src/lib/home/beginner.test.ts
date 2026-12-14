import { beforeEach, describe, expect, it } from 'vitest';
import { getPractice } from '@/lib/today/practices';
import { BEGINNER_PLANS, activeDayCount, beginnerPlanFor, graduateHome, isBeginner, isStepDone, markAskedSophia, personaFor, seedStarterRhythm } from './beginner';

// A plain in-memory store, so the test doesn't depend on the runtime's localStorage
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

describe('beginner Home', () => {
  beforeEach(() => localStorage.clear());

  it('gives every persona three steps, a first reading and a two-practice starter rhythm', () => {
    for (const [id, plan] of Object.entries(BEGINNER_PLANS)) {
      expect(plan.steps, id).toHaveLength(3);
      expect(new Set(plan.steps.map(s => s.id)).size, id).toBe(3);
      expect(plan.rhythm, id).toHaveLength(2);
      plan.rhythm.forEach(p => expect(getPractice(p), `${id}: ${p}`).toBeDefined());
      plan.steps.forEach(s => {
        if (s.kind === 'practice') expect(getPractice(s.practiceId), id).toBeDefined();
      });
      expect(plan.firstReading.chapter, id).toBeGreaterThan(0);
    }
  });

  it('falls back to the default plan for unknown backgrounds', () => {
    expect(personaFor(null)).toBe('default');
    expect(personaFor('something_else')).toBe('default');
    expect(beginnerPlanFor('pastor_leader').title).toBe('For your own soul first');
  });

  it('checks off the Sophia step once they ask her something', () => {
    const step = BEGINNER_PLANS.new_to_faith.steps.find(s => s.kind === 'sophia')!;
    expect(isStepDone(step)).toBe(false);
    markAskedSophia();
    expect(isStepDone(step)).toBe(true);
  });

  it('seeds the starter rhythm only when they have not chosen one', () => {
    seedStarterRhythm(BEGINNER_PLANS.pastor_leader);
    expect(JSON.parse(localStorage.getItem('wl-today-rhythm')!)).toEqual(['scripture', 'rest']);
    seedStarterRhythm(BEGINNER_PLANS.new_to_faith);
    expect(JSON.parse(localStorage.getItem('wl-today-rhythm')!)).toEqual(['scripture', 'rest']);
  });

  it('graduates after three active days, or when they ask to', () => {
    expect(isBeginner()).toBe(true);
    const days = ['2026-01-01', '2026-01-02', '2026-01-03'].map((d, i) => ({ id: String(i), type: 'reading', at: `${d}T12:00:00`, label: 'x' }));
    localStorage.setItem('wl-activity-log', JSON.stringify(days));
    expect(activeDayCount()).toBe(3);
    expect(isBeginner()).toBe(false);
    localStorage.clear();
    graduateHome();
    expect(isBeginner()).toBe(false);
  });
});
