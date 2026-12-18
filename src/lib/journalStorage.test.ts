import { beforeEach, describe, expect, it, vi } from 'vitest';

// A plain in-memory store (one that can be made "full")
const store = new Map<string, string>();
let full = false;
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (full) throw new DOMException('QuotaExceededError', 'QuotaExceededError');
      store.set(k, String(v));
    },
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  },
});
vi.mock('@/lib/constellation/notice', () => ({ noticeWriting: vi.fn(), takeBackLight: vi.fn(() => []) }));

const j = await import('./journalStorage');

describe('lesson notes and reflection answers', () => {
  beforeEach(() => {
    store.clear();
    full = false;
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('keeps them apart: answering a question never touches the notes', () => {
    j.saveJournalEntry('l1', 'My own notes');
    j.saveReflectionAnswer('l1', 0, 'An answer');
    j.saveReflectionAnswer('l1', 1, 'Another');
    expect(j.getJournalEntry('l1')).toBe('My own notes');
    expect(j.getReflectionAnswers('l1')).toEqual({ 0: 'An answer', 1: 'Another' });
  });

  it('cleans copied answers out of older notes, keeping everything they typed (before and after)', () => {
    store.set('wholelicity-reflections', JSON.stringify({ l1: { 0: 'Grace first', 1: 'Line one\nline two' } }));
    store.set(
      'wholelicity-journal',
      JSON.stringify({
        l1: { text: 'Before notes\n\n--- Reflection Answers ---\nQ: What is grace?\nA: Grace first\n\nQ: Two lines?\nA: Line one\nline two\n\nTyped after the block', updatedAt: '2026-12-01T00:00:00Z' },
      })
    );
    expect(j.getJournalEntry('l1')).toBe('Before notes\n\nTyped after the block');
    // Saved back once
    expect(JSON.parse(store.get('wholelicity-journal')!).l1.text).toBe('Before notes\n\nTyped after the block');
    expect(j.getReflectionAnswers('l1')).toEqual({ 0: 'Grace first', 1: 'Line one\nline two' });
  });

  it('keeps a copied answer that isn’t saved anywhere else (nothing is lost)', () => {
    expect(j.removeCopiedReflections('--- Reflection Answers ---\nQ: Old?\nA: Cleared since\n\nMy note', [])).toBe('--- Reflection Answers ---\nQ: Old?\nA: Cleared since\n\nMy note');
    expect(j.removeCopiedReflections('--- Reflection Answers ---\nQ: Kept?\nA: Yes\n', ['Yes'])).toBe('');
    expect(j.removeCopiedReflections('No block here', ['x'])).toBe('No block here');
  });

  it('says so when the browser won’t save (storage full) instead of failing silently', () => {
    full = true;
    expect(j.saveJournalEntry('l1', 'Notes')).toBe(false);
    expect(j.saveReflectionAnswer('l1', 0, 'Answer')).toBe(false);
    expect(j.saveGeneralJournalEntry({ id: 'a', title: 'A', text: 'x', createdAt: '', updatedAt: '' })).toBe(false);
    full = false;
    expect(j.saveJournalEntry('l1', 'Notes')).toBe(true);
    expect(j.getJournalEntry('l1')).toBe('Notes');
  });
});
