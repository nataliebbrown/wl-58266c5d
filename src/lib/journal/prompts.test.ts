import { describe, expect, it } from 'vitest';
import { dailyPrompt } from './prompts';

describe('the daily journal prompt', () => {
  it('turns to their intention about every third day, in their words', () => {
    const days = Array.from({ length: 9 }, (_, i) => dailyPrompt('John 1', 0, new Date(2026, 11, 1 + i), 'To trust God with what I can’t control.'));
    const about = days.filter(p => p.includes('“To trust God with what I can’t control”'));
    expect(about.length).toBe(3);
  });
  it('never mentions an intention they have not set', () => {
    for (let i = 0; i < 9; i++) expect(dailyPrompt('John 1', 0, new Date(2026, 11, 1 + i))).not.toMatch(/intention/);
  });
});
