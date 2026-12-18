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
const { FEELINGS } = await import('@/lib/start/startAnywhere');
const { GOD_WORDS, HEART_WORDS, checkInNotes, getCheckIns, nearest, prayerFor, saveCheckIn, shapeOf, skipToday, skippedToday, todaysCheckIn } = await import('./checkin');

const day = new Date(2026, 11, 17, 9);

describe('the daily check-in', () => {
  beforeEach(() => store.clear());

  it('has words in all four areas of the heart, and all four places with God, each with a meaning and real passages', () => {
    expect(new Set(HEART_WORDS.map(w => w.area))).toEqual(new Set(['storm', 'bright', 'rain', 'still']));
    expect(new Set(GOD_WORDS.map(w => w.place))).toEqual(new Set(['near-settled', 'near-wrestling', 'far-settled', 'far-wrestling']));
    for (const w of [...HEART_WORDS, ...GOD_WORDS]) expect(w.meaning, w.id).toBeTruthy();
    for (const w of HEART_WORDS) expect(FEELINGS.some(f => f.id === w.feeling), w.id).toBe(true);
  });

  it('places each word where it belongs', () => {
    expect(nearest(HEART_WORDS, -0.9, -0.9, 1)[0].area).toBe('rain');
    expect(nearest(HEART_WORDS, 0.9, 0.9, 1)[0].area).toBe('bright');
    expect(nearest(GOD_WORDS, -0.2, 0, 1)[0].place).toBe('near-settled');
    expect(nearest(GOD_WORDS, 0.8, 0, 1)[0].place).toBe('far-wrestling');
  });

  it('keeps one check-in a day, and remembers a skipped day', () => {
    saveCheckIn({ heart: { id: 'tired', x: 0, y: 0 }, god: { id: 'distant', x: 0, y: 0 } }, day);
    saveCheckIn({ heart: { id: 'joyful', x: 0, y: 0 }, god: { id: 'loved', x: 0, y: 0 } }, new Date(2026, 11, 17, 20));
    expect(getCheckIns()).toHaveLength(1);
    expect(todaysCheckIn(day)?.heart.id).toBe('joyful');
    expect(skippedToday(day)).toBe(false);
    skipToday(day);
    expect(skippedToday(day)).toBe(true);
  });

  it('shapes the day: gentle for a heavy heart, honest Scripture when wrestling, care when needed', () => {
    const c = (heart: string, god: string) => ({ date: '', at: '', heart: { id: heart, x: 0, y: 0 }, god: { id: god, x: 0, y: 0 } });
    expect(shapeOf(c('tired', 'distant'))).toMatchObject({ gentle: true, feeling: 'doubting', practice: 'pray' });
    expect(shapeOf(c('anxious', 'loved'))).toMatchObject({ gentle: true, feeling: 'anxious', practice: 'meditate' });
    expect(shapeOf(c('joyful', 'in-awe'))).toMatchObject({ gentle: false, feeling: 'joyful', practice: 'gratitude' });
    expect(shapeOf(c('hopeless', 'loved'))?.care).toBe(true);
    const notes = checkInNotes(c('hopeless', 'angry-god'));
    expect(notes.join(' ')).toMatch(/Hopeless/);
    expect(notes.join(' ')).toMatch(/crisis line/);
    expect(checkInNotes(null)).toEqual([]);
  });

  it('offers a prayer for where they are: about God unless close and settled, then for their heart', () => {
    const s = (heart: string, god: string) => shapeOf({ date: '', at: '', heart: { id: heart, x: 0, y: 0 }, god: { id: god, x: 0, y: 0 } })!;
    expect(prayerFor(s('sad', 'dry'))).toMatch(/faithful/);
    expect(prayerFor(s('sad', 'loved'))).toMatch(/heavy/);
  });
});
