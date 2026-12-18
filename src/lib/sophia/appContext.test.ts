import { beforeEach, describe, expect, it } from 'vitest';

// Node 25's partial localStorage shadows jsdom's: an in-memory one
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
const { appAwareAnswer, appContextNotes, chatStarters, setAppAware, todaysReading, toneNotes } = await import('./appContext');
const { saveCheckIn, HEART_WORDS, GOD_WORDS } = await import('@/lib/checkin/checkin');
const { choosePlan } = await import('@/lib/readingPlan');
const { saveIntention } = await import('@/lib/today/practices');

beforeEach(() => {
  localStorage.clear();
  localStorage.setItem('wholelicity-quiz-data', JSON.stringify({ spiritualBackground: 'believer_going_deeper', learningStyle: 'reading_reflection', communityPreference: 'small_group', currentSeason: 'spiritual_growth' }));
  localStorage.setItem('wl-home-graduated', '1');
  setAppAware(true);
});

describe('what Sophia knows of the app', () => {
  it('knows today’s reading from their plan', () => {
    choosePlan('canonical');
    const r = todaysReading();
    expect(r?.kind).toBe('plan');
    expect(r?.passages).toMatch(/Genesis 1/);
    expect(appContextNotes().join('\n')).toMatch(/Today's reading \(day 1 of .*\): Genesis 1/);
  });
  it('knows their intention', () => {
    saveIntention({ text: 'To rest in God and stop striving', focus: 'rest', setAt: new Date().toISOString() });
    expect(appContextNotes().join('\n')).toMatch(/To rest in God and stop striving/);
  });
  it('knows nothing until they’ve been asked and said yes', () => {
    choosePlan('canonical');
    localStorage.removeItem('wl-sophia-app-aware');
    expect(appAwareAnswer()).toBeNull();
    expect(appContextNotes()).toEqual([]);
    expect(chatStarters().some(t => t.id === 'reading')).toBe(false);
  });
  it('sends no check-in words or note in the tone when it’s off', () => {
    saveCheckIn({ heart: { id: HEART_WORDS[0].id, x: 0, y: 0 }, god: { id: GOD_WORDS[0].id, x: 0, y: 0 }, note: 'my private note' });
    expect(toneNotes().join('\n')).toMatch(/my private note/);
    setAppAware(false);
    const off = toneNotes().join('\n');
    expect(off).not.toMatch(/my private note/);
    expect(off).not.toMatch(/Today their heart feels/);
  });
  it('knows nothing when they turn it off', () => {
    choosePlan('canonical');
    setAppAware(false);
    expect(appContextNotes()).toEqual([]);
  });
});

describe('chat’s starting points', () => {
  it('start with what they are doing: today’s reading, then their intention', () => {
    choosePlan('canonical');
    saveIntention({ text: 'To grow in prayer', focus: 'prayer', setAt: new Date().toISOString() });
    const s = chatStarters();
    expect(s[0].title).toMatch(/^Today’s reading: Genesis 1/);
    expect(s[0].prompt).toMatch(/Genesis 1/);
    expect(s.some(t => t.id === 'intention' && t.prompt.includes('To grow in prayer'))).toBe(true);
    expect(s).toHaveLength(4);
  });
  it('fill in with ones for who they are', () => {
    localStorage.setItem('wholelicity-quiz-data', JSON.stringify({ spiritualBackground: 'pastor_leader' }));
    expect(chatStarters().map(t => t.id)).toContain('sermon');
  });
});
