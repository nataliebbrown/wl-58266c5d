import { describe, expect, it } from 'vitest';
import { dailyPrompt, nextPrompt, notePromptPlace, todaysPrompt } from './prompts';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, String(v)), removeItem: (k: string) => void store.delete(k) },
});

describe('the daily journal prompt', () => {
  it('turns to their intention about every third day, in their words', () => {
    const days = Array.from({ length: 9 }, (_, i) => dailyPrompt('John 1', 0, new Date(2026, 11, 1 + i), 'To trust God with what I can’t control.'));
    const about = days.filter(p => p.includes('“To trust God with what I can’t control”'));
    expect(about.length).toBe(3);
  });
  it('never mentions an intention they have not set', () => {
    for (let i = 0; i < 9; i++) expect(dailyPrompt('John 1', 0, new Date(2026, 11, 1 + i))).not.toMatch(/intention/);
  });
  it('is the same on Home and in the Journal, and "Another prompt" moves both on', () => {
    store.clear();
    const day = new Date(2026, 11, 3);
    notePromptPlace('John 1', day);
    expect(todaysPrompt(undefined, day)).toBe(dailyPrompt('John 1', 0, day));
    nextPrompt(day);
    expect(todaysPrompt(undefined, day)).toBe(dailyPrompt('John 1', 1, day));
    // A new day starts fresh
    expect(todaysPrompt(undefined, new Date(2026, 11, 4))).toBe(dailyPrompt(undefined, 0, new Date(2026, 11, 4)));
  });
});
