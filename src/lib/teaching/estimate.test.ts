import { describe, it, expect } from 'vitest';
import { keptTeachingFor, teachingDuration, teachingMinutes } from './estimate';
import type { Teaching } from './types';

const stops = (n: number) => Array.from({ length: n }, () => ({})) as Teaching['stops'];

describe('teaching time', () => {
  it('counts the stops, the thread and the debrief', () => {
    expect(teachingMinutes({ stops: stops(4), thread: null })).toBe(19);
    expect(teachingDuration({ stops: stops(3), thread: {} as Teaching['thread'] })).toBe('about 18 minutes');
  });
  it('gives an honest range before the teaching is written, covering every possible length', () => {
    expect(teachingDuration(null)).toBe('about 15–25 minutes');
    for (const n of [3, 4, 5]) for (const thread of [null, {} as Teaching['thread']]) {
      const m = teachingMinutes({ stops: stops(n), thread });
      expect(m).toBeGreaterThanOrEqual(15);
      expect(m).toBeLessThanOrEqual(25);
    }
  });
  it('finds the kept teaching for the block holding a verse', () => {
    const t = { id: 'teaching:John:3:13-18' } as Teaching;
    const kept = { [t.id]: t };
    expect(keptTeachingFor('John', 3, 16, kept)).toBe(t);
    expect(keptTeachingFor('John', 3, 12, kept)).toBeNull();
    expect(keptTeachingFor('John', 4, 16, kept)).toBeNull();
  });
});
