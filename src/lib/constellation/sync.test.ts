import { describe, expect, it, vi } from 'vitest';

vi.mock('@/integrations/supabase/client', () => ({ supabase: {} }));
const { mergeMoments } = await import('./sync');

const m = (id: string, at: string, refId?: string) => ({ id, at, stars: ['hope'], source: 'journal' as const, label: id, weight: 2, ...(refId ? { refId } : {}) });

describe('syncing the constellation', () => {
  it('keeps every moment once, from both devices, newest first', () => {
    const out = mergeMoments([m('l-1-a', '2026-12-01T00:00:00Z'), m('l-2-b', '2026-12-03T00:00:00Z')], [m('l-2-b', '2026-12-03T00:00:00Z'), m('l-3-c', '2026-12-02T00:00:00Z')]);
    expect(out.map(x => x.id)).toEqual(['l-2-b', 'l-3-c', 'l-1-a']);
  });

  it('keeps only the newest reading of an edited entry', () => {
    const out = mergeMoments([m('l-100-a', '2026-12-01T00:00:00Z', 'journal-7')], [m('l-200-b', '2026-12-01T00:00:00Z', 'journal-7')]);
    expect(out.map(x => x.id)).toEqual(['l-200-b']);
  });

  it('never brings back a moment that was taken back (its entry deleted), on either device', () => {
    const a = [m('l-1-a', '2026-12-01T00:00:00Z', 'journal:x'), m('l-2-b', '2026-12-02T00:00:00Z')];
    const b = [m('l-1-a', '2026-12-01T00:00:00Z', 'journal:x'), { id: 'l-2-b', at: '2026-12-02T00:00:00Z', removed: true } as never];
    expect(mergeMoments(a, b).map(x => x.id)).toEqual(['l-1-a']);
    expect(mergeMoments(a, [], new Set(['l-1-a'])).map(x => x.id)).toEqual(['l-2-b']);
  });
});

