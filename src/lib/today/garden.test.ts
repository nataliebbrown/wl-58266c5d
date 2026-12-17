import { describe, expect, it } from 'vitest';
import { PLANTS, growthOf, reachOf, stageFor } from './garden';
import { DAY_POSITION } from './rhythmStart';

const day = (d: string, type: string, extra: Record<string, string> = {}) => ({ id: d + type, type, at: `${d}T09:00:00`, label: 'x', ...extra });

describe('the rhythm garden', () => {
  it('has a plant for every practice', () => {
    for (const id of Object.keys(DAY_POSITION)) expect(PLANTS[id], id).toBeDefined();
  });

  it('grows with the days tended, and never goes back', () => {
    expect([0, 1, 2, 3, 4, 7, 8, 14, 15, 90].map(stageFor)).toEqual([0, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
    expect(reachOf(0)).toBeLessThan(reachOf(5));
  });

  it('counts different days, not times', () => {
    const events = [day('2026-12-01', 'gratitude'), day('2026-12-01', 'gratitude'), day('2026-12-03', 'gratitude'), day('2026-12-03', 'prayer')] as never[];
    expect(growthOf('gratitude', events)).toEqual({ days: 2, stage: 2 });
    expect(growthOf('pray', events)).toEqual({ days: 1, stage: 1 });
    expect(growthOf('examen', events)).toEqual({ days: 0, stage: 0 });
  });
});
