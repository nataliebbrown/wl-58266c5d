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

const { addLight, getMoments } = await import('./light');
const { markRecapSeen, monthRecap, namedConstellations, recapToOffer, seasonsTimeline, spanLabel } = await import('./story');

const NOW = new Date('2026-12-14T12:00:00Z').getTime();
const ago = (days: number) => new Date(NOW - days * 86_400_000).toISOString();

describe('the constellation’s story', () => {
  beforeEach(() => store.clear());

  it('names a group of stars that keeps lighting up together', () => {
    for (const d of [2, 5, 9, 12]) addLight({ stars: ['refuge', 'strength', 'fortress'], source: 'journal', label: 'j', at: ago(d) });
    addLight({ stars: ['hope', 'joy'], source: 'reading', label: 'once', at: ago(3) });
    const named = namedConstellations(getMoments(), NOW);
    expect(named).toHaveLength(1);
    expect(named[0]).toMatchObject({ name: 'The Shelter', verse: 'Psalm 46:1', active: true });
    expect([...named[0].stars].sort()).toEqual(['fortress', 'refuge', 'strength']);
  });

  it('gives a group no pattern fits a name of its own', () => {
    for (const d of [2, 5, 9]) addLight({ stars: ['potter', 'lamb', 'shepherd'], source: 'study', label: 's', at: ago(d) });
    const [c] = namedConstellations(getMoments(), NOW);
    expect(c.name).toMatch(/^The .+ Constellation$/);
  });

  it('recaps a month: what led, what was new, and what stood out', () => {
    addLight({ stars: ['provider'], source: 'reading', label: 'Psalm 23', at: '2026-10-03T12:00:00Z' });
    addLight({ stars: ['hope', 'peace'], source: 'reading', label: 'Romans 15', at: '2026-11-04T12:00:00Z' });
    addLight({ stars: ['hope', 'peace'], source: 'journal', label: 'Journal', at: '2026-11-09T12:00:00Z' });
    addLight({ stars: ['provider'], source: 'reading', label: 'Matthew 6', at: '2026-11-20T12:00:00Z' });
    const r = monthRecap('2026-11', getMoments())!;
    expect(r.name).toBe('November');
    expect(r.topStars[0]).toMatch(/hope|peace/);
    expect(r.newStars.sort()).toEqual(['hope', 'peace']);
    expect(r.highlight?.label).toBe('Journal');
    expect(r.pairs).toEqual([['hope', 'peace']]);
    expect(r.days).toBe(3);
    expect(monthRecap('2026-09', getMoments())).toBeNull();
  });

  it('offers last month’s recap in the first week only, until seen', () => {
    addLight({ stars: ['hope'], source: 'journal', label: 'j', at: '2026-11-09T12:00:00Z' });
    expect(recapToOffer(new Date('2026-12-03T12:00:00'), getMoments())?.month).toBe('2026-11');
    expect(recapToOffer(new Date('2026-12-10T12:00:00'), getMoments())).toBeNull();
    markRecapSeen('2026-11');
    expect(recapToOffer(new Date('2026-12-03T12:00:00'), getMoments())).toBeNull();
  });

  it('folds months led by the same star into one season', () => {
    addLight({ stars: ['provider'], source: 'reading', label: 'a', at: '2026-10-05T12:00:00Z' });
    addLight({ stars: ['provider'], source: 'reading', label: 'b', at: '2026-11-05T12:00:00Z' });
    addLight({ stars: ['hope'], source: 'reading', label: 'c', at: '2026-12-05T12:00:00Z' });
    const t = seasonsTimeline(getMoments());
    expect(t).toEqual([
      { star: 'provider', from: '2026-10', to: '2026-11' },
      { star: 'hope', from: '2026-12', to: '2026-12' },
    ]);
    expect(spanLabel(t[0], new Date('2026-12-14T12:00:00'))).toBe('Oct–Nov');
  });
});
