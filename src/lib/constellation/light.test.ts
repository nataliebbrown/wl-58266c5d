import { beforeEach, describe, expect, it } from 'vitest';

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

const { addLight, brightness, connections, constellationContext, getMoments, journey, lightPassage, newStars, season, setNotResonating, shift } = await import('./light');
const { STARS } = await import('./stars');

const DAY = 86_400_000;
const NOW = new Date('2026-12-14T12:00:00Z').getTime();
const ago = (days: number) => new Date(NOW - days * DAY).toISOString();

describe('the constellation', () => {
  beforeEach(() => store.clear());

  it('has many stars, each with a name, a verse and a place in the sky', () => {
    expect(STARS.length).toBeGreaterThan(100);
    expect(new Set(STARS.map(s => s.id)).size).toBe(STARS.length);
    STARS.forEach(s => {
      expect(s.name && s.anchor && s.label).toBeTruthy();
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.y).toBeLessThanOrEqual(600);
    });
  });

  it('lights a passage’s stars, once per refId, and ignores unknown stars', () => {
    expect(lightPassage('Psalms', 23, 'reading', { refId: 'r1' })).not.toBeNull();
    expect(lightPassage('Psalms', 23, 'reading', { refId: 'r1' })).toBeNull();
    expect(getMoments()).toHaveLength(1);
    expect(addLight({ stars: ['not-a-star'], source: 'chat', label: 'x' })).toBeNull();
  });

  it('fades light over time (the season, not the lifetime)', () => {
    addLight({ stars: ['hope'], source: 'journal', label: 'old', at: ago(60) });
    addLight({ stars: ['refuge'], source: 'journal', label: 'new', at: ago(1) });
    const b = brightness(getMoments(), NOW);
    expect(b.refuge).toBeGreaterThan(b.hope * 4);
  });

  it('finds the season, a shift, and new stars', () => {
    for (let d = 40; d < 58; d += 3) addLight({ stars: ['provider'], source: 'reading', label: 'then', at: ago(d) });
    for (let d = 1; d < 12; d += 2) addLight({ stars: ['hope', 'peace'], source: 'journal', label: 'now', at: ago(d) });
    expect(season(getMoments(), NOW)[0]).toMatch(/hope|peace/);
    expect(shift(getMoments(), NOW)).toEqual({ from: 'provider', to: expect.stringMatching(/hope|peace/) });
    expect(newStars(getMoments(), NOW)).not.toContain('provider');
    // Only once they've let Sophia see what they're doing
    expect(constellationContext(getMoments(), NOW)).toBe('');
    store.set('wl-sophia-app-aware', 'on');
    expect(constellationContext(getMoments(), NOW)).toContain('God of hope');
  });

  it('connects stars that light up together', () => {
    addLight({ stars: ['refuge', 'faithful'], source: 'study', label: 'a', at: ago(2) });
    addLight({ stars: ['refuge', 'faithful'], source: 'study', label: 'b', at: ago(1) });
    const c = connections(getMoments(), NOW);
    expect(c[0]).toMatchObject({ a: 'faithful', b: 'refuge' });
  });

  it('shows how it has changed, month by month', () => {
    addLight({ stars: ['provider'], source: 'reading', label: 'oct', at: '2026-10-05T12:00:00Z' });
    addLight({ stars: ['hope'], source: 'reading', label: 'dec', at: '2026-12-05T12:00:00Z' });
    expect(journey(getMoments()).map(m => [m.month, m.stars[0]])).toEqual([
      ['2026-10', 'provider'],
      ['2026-12', 'hope'],
    ]);
  });

  it('holds a noticing loosely when it doesn’t resonate', () => {
    for (let d = 1; d < 10; d += 2) addLight({ stars: ['hope'], source: 'journal', label: 'now', at: new Date(Date.now() - d * DAY).toISOString() });
    expect(season()).toContain('hope');
    setNotResonating(['hope']);
    expect(season()).not.toContain('hope');
  });
});
