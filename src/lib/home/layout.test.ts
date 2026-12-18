import { describe, expect, it } from 'vitest';
import { adaptOrder, baseCenter, presetLayout, resolveLayout, usageScores, type CenterId } from './layout';

const now = new Date('2026-12-17T12:00:00');
const daysAgo = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
const base: CenterId[] = ['path', 'intention', 'study', 'continue', 'journal', 'constellation', 'timewalk'];


describe('the suggested order', () => {
  it('leaves week out, and breathe out when it comes first on its own', () => {
    expect(baseCenter(['study', 'week', 'breathe'], { breatheFirst: false })).toEqual(['path', 'intention', 'study', 'breathe', 'word', 'wholeness']);
    expect(baseCenter(['breathe', 'study'], { breatheFirst: true })).toEqual(['path', 'intention', 'study', 'word', 'wholeness']);
  });

  it('keeps the profile order with no use', () => {
    expect(adaptOrder(base, new Map())).toEqual(base);
  });

  it('lets a card they use climb, by at most three places', () => {
    const taps = Array.from({ length: 10 }, () => ({ id: 'timewalk' as const, at: daysAgo(0) }));
    const order = adaptOrder(base, usageScores(taps, [], now));
    expect(order.indexOf('timewalk')).toBe(base.indexOf('timewalk') - 3);
  });

  it('needs more than a single old tap to move anything', () => {
    const order = adaptOrder(base, usageScores([{ id: 'timewalk', at: daysAgo(10) }], [], now));
    expect(order).toEqual(base);
  });

  it('forgets use older than three weeks', () => {
    const taps = Array.from({ length: 10 }, () => ({ id: 'timewalk' as const, at: daysAgo(30) }));
    expect(usageScores(taps, [], now).size).toBe(0);
  });

  it('counts studying elsewhere toward Continue your study', () => {
    const events = Array.from({ length: 4 }, (_, i) => ({ id: `${i}`, type: 'study' as const, label: 'Study', at: daysAgo(0) }));
    expect(usageScores([], events, now).get('study')).toBeCloseTo(2);
  });
});

describe('their own arrangement', () => {
  it('uses the suggested order until they arrange it', () => {
    expect(resolveLayout({ hidden: [], preset: 'balanced' }, base, base).center).toEqual(base);
  });

  it('keeps their order, and slots a new card in after the one it follows', () => {
    const own: CenterId[] = ['timewalk', 'path', 'intention', 'study', 'journal', 'constellation'];
    const r = resolveLayout({ center: own, hidden: [], preset: 'custom', known: [...own, 'today', 'rhythm', 'week'] }, base, base);
    expect(r.center).toEqual(['timewalk', 'path', 'intention', 'study', 'continue', 'journal', 'constellation']);
    expect([...r.fresh]).toEqual(['continue']);
  });

  it('Simple keeps the path and two cards, hiding the rest and This week', () => {
    const l = presetLayout('simple', base, base);
    const r = resolveLayout(l, base, base);
    expect(r.center.filter(c => !r.hidden.has(c))).toEqual(['path', 'study', 'continue']);
    expect(r.hidden.has('week')).toBe(true);
  });

  it('Simple keeps the cards they use most', () => {
    const r = resolveLayout(presetLayout('simple', base, base, new Map([['timewalk', 3]])), base, base);
    expect(r.center.filter(c => !r.hidden.has(c))).toEqual(['path', 'study', 'timewalk']);
  });

  it('Everything offers every card (not Prepare to lead unless they lead)', () => {
    const r = resolveLayout(presetLayout('everything', base, base), base, base);
    expect(r.center).toEqual(expect.arrayContaining(['breathe', 'deeper', 'community']));
    expect(r.center).not.toContain('lead');
  });
});

describe('cards that start hidden', () => {
  it('keeps Your intention hidden until they choose to show it', () => {
    expect(resolveLayout({ hidden: [], preset: 'balanced' }, base, base).hidden.has('intention')).toBe(true);
    expect(resolveLayout({ hidden: [], shown: ['intention'], preset: 'custom' }, base, base).hidden.has('intention')).toBe(false);
  });
  it('shows it with Everything, and not with Simple', () => {
    const every = presetLayout('everything', base, base);
    expect(resolveLayout(every, base, base).hidden.has('intention')).toBe(false);
    expect(resolveLayout(presetLayout('simple', base, base), base, base).hidden.has('intention')).toBe(true);
  });
});
