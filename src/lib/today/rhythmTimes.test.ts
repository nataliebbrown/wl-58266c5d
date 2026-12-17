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
Object.defineProperty(globalThis, 'window', { configurable: true, value: { dispatchEvent: () => true } });
const { dueNow, formatTime, getTimes, markReminded, nextUp, rhythmByTime, saveTimes, snap } = await import('./rhythmTimes');

const at = (h: number, m = 0) => new Date(2026, 11, 17, h, m);

describe('rhythm times', () => {
  beforeEach(() => store.clear());

  it('formats and snaps times', () => {
    expect(formatTime(0)).toBe('12:00 am');
    expect(formatTime(7 * 60 + 5)).toBe('7:05 am');
    expect(formatTime(12 * 60)).toBe('12:00 pm');
    expect(formatTime(21 * 60 + 30)).toBe('9:30 pm');
    expect(snap(7 * 60 + 8)).toBe(7 * 60 + 15);
    expect(snap(-10)).toBe(24 * 60 - 15);
    expect(snap(24 * 60 + 5)).toBe(0);
  });

  it('orders the rhythm by their times, once they have times', () => {
    expect(rhythmByTime(['examen', 'pray'], {}).map(x => x.at)).toEqual([null, null]);
    saveTimes({ examen: 1290, pray: 450 });
    expect(getTimes()).toEqual({ examen: 1290, pray: 450 });
    expect(rhythmByTime(['examen', 'pray']).map(x => x.id)).toEqual(['pray', 'examen']);
  });

  it('knows what is next today', () => {
    const times = { pray: 450, gratitude: 1200, examen: 1290 };
    expect(nextUp(['pray', 'gratitude', 'examen'], times, at(7, 40))?.id).toBe('pray');
    expect(nextUp(['pray', 'gratitude', 'examen'], times, at(16))?.id).toBe('gratitude');
    expect(nextUp(['pray'], {}, at(7))).toBeNull();
  });

  it('reminds once, in the ten minutes after a time', () => {
    const times = { pray: 450 };
    expect(dueNow(at(7, 25), ['pray'], times)).toEqual([]);
    expect(dueNow(at(7, 31), ['pray'], times)).toEqual(['pray']);
    markReminded('pray', at(7, 31));
    expect(dueNow(at(7, 33), ['pray'], times)).toEqual([]);
    expect(dueNow(at(7, 45), ['gratitude'], { gratitude: 450 })).toEqual([]);
  });
});
