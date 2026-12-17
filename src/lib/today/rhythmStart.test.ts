import { beforeEach, describe, expect, it } from 'vitest';
import { getPractice } from './practices';
import { DAY_POSITION, DAY_PRACTICES, TASTES, clearRhythmTour, peekRhythmTour, queueRhythmTour, suggestFirst } from './rhythmStart';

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

const base = { gentle: false, format: 'text' as const };

describe('where a rhythm begins', () => {
  beforeEach(() => localStorage.clear());

  it('places every practice in the day, with its words', () => {
    for (const id of Object.keys(DAY_POSITION)) {
      expect(getPractice(id), id).toBeDefined();
      expect(TASTES[id], id).toBeDefined();
    }
    expect(DAY_PRACTICES.map(p => p.id)[0]).toBe('scripture');
  });

  it('suggests something gentle in a hard season', () => {
    expect(suggestFirst(['scripture', 'pray', 'meditate'], 'morning', { ...base, gentle: true }).id).toBe('meditate');
    expect(suggestFirst(['scripture', 'pray'], 'morning', { ...base, gentle: true }).id).toBe('pray');
  });

  it('suggests what fits the time of day', () => {
    expect(suggestFirst(['scripture', 'pray', 'gratitude', 'examen'], 'evening', base).id).toBe('gratitude');
    expect(suggestFirst(['scripture', 'pray', 'examen'], 'night', base).id).toBe('examen');
    expect(suggestFirst(['scripture', 'pray', 'gratitude'], 'morning', base).id).toBe('scripture');
    expect(suggestFirst(['scripture', 'pray'], 'morning', { ...base, format: 'hands-on' }).id).toBe('pray');
    // Only practices in their rhythm
    expect(['rest', 'serve']).toContain(suggestFirst(['rest', 'serve'], 'midday', base).id);
  });

  it('hands Home what they did, once', () => {
    expect(peekRhythmTour()).toBeNull();
    queueRhythmTour('gratitude');
    expect(peekRhythmTour()).toEqual({ practiceId: 'gratitude' });
    clearRhythmTour();
    expect(peekRhythmTour()).toBeNull();
    queueRhythmTour(null);
    expect(peekRhythmTour()).toEqual({ practiceId: null });
  });
});
