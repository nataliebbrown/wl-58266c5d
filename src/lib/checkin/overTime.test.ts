import { beforeEach, describe, expect, it } from 'vitest';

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
Object.defineProperty(globalThis, 'window', { configurable: true, value: { dispatchEvent: () => true } });
const { markSeasonAsked, monthOf, mostOften, noticeNotes, noticePattern, seasonAsk, setNoticing } = await import('./overTime');

const now = new Date(2026, 11, 20, 12);
const day = (n: number) => new Date(2026, 11, 20 - n, 9);
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const check = (n: number, heart: string, god: string) => ({ date: key(day(n)), at: day(n).toISOString(), heart: { id: heart, x: 0, y: 0 }, god: { id: god, x: 0, y: 0 } });

describe('the check-in over time', () => {
  beforeEach(() => store.clear());

  it('gathers a month by day, and the words chosen most', () => {
    const all = [check(0, 'tired', 'seeking'), check(1, 'tired', 'seeking'), check(2, 'peaceful', 'loved'), check(30, 'joyful', 'loved')];
    const m = monthOf(2026, 11, all);
    expect([...m.keys()].sort((a, b) => a - b)).toEqual([18, 19, 20]);
    expect(mostOften([...m.values()])).toEqual({ heart: ['Tired'], god: ['Seeking'] });
  });

  it('notices a pattern only with enough check-ins, worded as something noticed', () => {
    const checks = Array.from({ length: 12 }, (_, i) => (i % 2 === 0 ? check(i, 'peaceful', 'loved') : check(i, 'tired', 'distant')));
    const prayed = checks.filter((_, i) => i % 2 === 0).map((c, i) => ({ id: `p${i}`, type: 'prayer', label: 'Pray', at: c.at }));
    expect(noticePattern(checks.slice(0, 6), prayed as never)).toBeNull();
    const p = noticePattern(checks, prayed as never);
    expect(p).toMatch(/^Just something I noticed: On days you prayed, you more often felt (closer to God|lighter in your heart)\.$/);
    expect(noticePattern(checks, [] as never)).toBeNull();
  });

  it('tells Sophia only when they’ve turned noticing on', () => {
    expect(noticeNotes()).toEqual([]);
    setNoticing(true);
    expect(noticeNotes()).toEqual([]); // nothing to notice yet
  });

  it('asks about their season when weeks of check-ins suggest it changed, at most once a month', () => {
    const heavy = Array.from({ length: 8 }, (_, i) => check(i, i < 7 ? 'tired' : 'peaceful', 'seeking'));
    expect(seasonAsk('spiritual_growth', heavy, now)?.id).toBe('heavy');
    expect(seasonAsk('difficult_situation', heavy, now)).toBeNull();
    expect(seasonAsk('spiritual_growth', heavy.slice(0, 4), now)).toBeNull();
    const wrestling = Array.from({ length: 8 }, (_, i) => check(i, 'peaceful', 'doubting'));
    expect(seasonAsk('spiritual_growth', wrestling, now)?.id).toBe('wrestling');
    const lighter = Array.from({ length: 8 }, (_, i) => check(i, 'peaceful', 'loved'));
    expect(seasonAsk('difficult_situation', lighter, now)).toMatchObject({ id: 'lighter', yes: { season: 'spiritual_growth' } });
    markSeasonAsked(now);
    expect(seasonAsk('spiritual_growth', heavy, now)).toBeNull();
  });
});
