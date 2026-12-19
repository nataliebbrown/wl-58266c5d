import { describe, expect, it } from 'vitest';
import { readingStats } from './readingStats';
import type { ActivityEvent } from './activityLog';

const ev = (refId: string, at: string, type: ActivityEvent['type'] = 'reading'): ActivityEvent => ({ id: refId, type, label: 'x', refId, at });

describe('reading stats', () => {
  it('counts different chapters read, past the reader’s short recent list', () => {
    const events = [
      ...Array.from({ length: 30 }, (_, i) => ev(`read:Genesis:${i + 1}:2026-12-${String((i % 9) + 1).padStart(2, '0')}`, `2026-12-${String((i % 9) + 1).padStart(2, '0')}T12:00:00`)),
      ev('read:Genesis:1:2026-12-10', '2026-12-10T12:00:00'),
      ev('prayer:1', '2026-12-11T12:00:00', 'prayer'),
    ];
    const s = readingStats(events, [{ book: 'John', chapter: 3 }, { book: 'Genesis', chapter: 2 }], () => undefined);
    expect(s.chapters).toBe(31);
    expect(s.days).toBe(10);
  });

  it('counts a finished plan day’s chapters', () => {
    const s = readingStats([ev('reading:canonical:1', '2026-12-01T12:00:00')], [], (plan, day) => (plan === 'canonical' && day === 1 ? [{ book: 'Genesis', chapter: 1 }, { book: 'Genesis', chapter: 2 }] : undefined));
    expect(s).toEqual({ chapters: 2, days: 1 });
  });
});
