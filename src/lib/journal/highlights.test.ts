import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/constellation/light', () => ({ lightPassage: vi.fn() }));
import { groupHighlights, highlightRef, searchHighlights } from './highlights';
import type { VerseHighlight } from '@/lib/highlights';

const h = (book: string, chapter: number, verse: number, createdAt: string, note?: string): VerseHighlight => ({ id: `${book}${chapter}${verse}`, book, chapter, verse, color: 'gold', note, createdAt });

describe('highlights in the journal', () => {
  const all = [h('John', 3, 16, '2026-12-01'), h('Psalms', 23, 1, '2026-12-10', 'The Lord is my shepherd'), h('John', 3, 3, '2026-12-05')];

  it('groups by chapter, most recent first, verses in order', () => {
    const g = groupHighlights(all);
    expect(g.map(x => x.label)).toEqual(['Psalm 23', 'John 3']);
    expect(g[1].highlights.map(x => x.verse)).toEqual([3, 16]);
    expect(highlightRef(all[1])).toBe('Psalm 23:1');
  });

  it('searches the reference, note and verse words', () => {
    expect(searchHighlights(all, 'shepherd').map(x => x.verse)).toEqual([1]);
    expect(searchHighlights(all, 'john 3:16').map(x => x.verse)).toEqual([16]);
    expect(searchHighlights(all, 'born again', x => (x.verse === 3 ? 'unless one is born again' : undefined)).map(x => x.verse)).toEqual([3]);
  });
});
