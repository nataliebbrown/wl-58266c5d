import { beforeEach, describe, expect, it, vi } from 'vitest';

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
vi.mock('@/lib/constellation/notice', () => ({ noticeWriting: vi.fn(), takeBackLight: vi.fn(() => []) }));

const { saveGeneralJournalEntry, saveJournalEntry, saveReflectionAnswer } = await import('@/lib/journalStorage');
const { addPortraitEntry } = await import('@/lib/portraits');
const { getJournalItems, inCollection, search, groupByDate, keyFromLink, todayPageId } = await import('./items');

const NOW = new Date('2026-12-16T15:00:00');
const at = (daysAgo: number) => new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString();

describe('the journal', () => {
  beforeEach(() => store.clear());

  it('gathers every kind of entry from where it is already stored', () => {
    saveGeneralJournalEntry({ id: todayPageId(NOW), title: 'Wednesday', text: 'Thankful today.', createdAt: at(0), updatedAt: at(0) });
    saveGeneralJournalEntry({ id: 'n1', title: '', text: 'Romans 8:28 has been on my mind\nGod works for good.', createdAt: at(3), updatedAt: at(3) });
    saveGeneralJournalEntry({ id: 'study-s1', title: 'SOAP · John 3', text: 'Observation…', createdAt: at(40), updatedAt: at(40) });
    saveJournalEntry('lesson-a', 'What I learned');
    saveReflectionAnswer('lesson-a', 0, 'An answer');
    addPortraitEntry({ attributeIds: ['faithful'], text: 'He kept His word to Abraham.', reference: 'Genesis 15', source: 'journal' });
    const items = getJournalItems(id => (id === 'lesson-a' ? 'The Attributes of God' : undefined));
    expect(items.map(i => i.kind).sort()).toEqual(['daily', 'lesson', 'note', 'portrait', 'reflection', 'study']);
    const note = items.find(i => i.id === 'n1')!;
    expect(note.title).toBe('Romans 8:28 has been on my mind');
    expect(note.passage).toBe('Romans 8:28');
    expect(items.find(i => i.kind === 'lesson')!.title).toBe('The Attributes of God');
    expect(inCollection(items, 'studies', NOW).map(i => i.id)).toEqual(['study-s1']);
    expect(inCollection(items, 'portraits', NOW)).toHaveLength(1);
    expect(inCollection(items, 'today', NOW).some(i => i.kind === 'daily')).toBe(true);
  });

  it('reads prayers as words, and finds #tags in the title too', () => {
    saveGeneralJournalEntry({ id: 'p1', title: 'Prayers #family', text: ':::prayer\n\nBabe’s healing\n\n:::', createdAt: at(0), updatedAt: at(0), format: 'md' });
    // A plain page holding a prayer block is read as words too
    saveGeneralJournalEntry({ id: 'p2', title: 'Old', text: 'Hello\n:::prayer\nRest for Mom\n:::', createdAt: at(1), updatedAt: at(1) });
    const items = getJournalItems();
    const p1 = items.find(i => i.id === 'p1')!;
    expect(p1.preview).toBe('Babe’s healing');
    expect(p1.tags).toEqual(['family']);
    expect(p1.prayers).toEqual({ answered: 0, praying: 1 });
    expect(items.find(i => i.id === 'p2')!.preview).not.toContain(':::');
  });

  it('searches every word, and groups by when', () => {
    saveGeneralJournalEntry({ id: 'a', title: 'Grace', text: 'Ephesians 2 and grace', createdAt: at(0), updatedAt: at(0) });
    saveGeneralJournalEntry({ id: 'b', title: 'Waiting', text: 'Psalm 27 on waiting', createdAt: at(1), updatedAt: at(1) });
    saveGeneralJournalEntry({ id: 'c', title: 'Old', text: 'Long ago', createdAt: at(60), updatedAt: at(60) });
    const items = getJournalItems();
    expect(search(items, 'psalm waiting').map(i => i.id)).toEqual(['b']);
    expect(groupByDate(items, NOW).map(g => g.label)).toEqual(['Today', 'Yesterday', 'October']);
  });

  it('shows notes in a lesson’s text under the lesson, searchable', () => {
    const now = new Date().toISOString();
    store.set('wl-lesson-annotations', JSON.stringify([
      { id: 'a1', lessonId: 'lesson-b', quote: 'grace upon grace', prefix: '', suffix: '', colour: 'yellow', kind: 'comment', text: 'This undoes me', createdAt: now, updatedAt: now },
    ]));
    const items = getJournalItems(id => (id === 'lesson-b' ? 'Grace' : undefined));
    const lesson = items.find(i => i.key === 'lesson:lesson-b')!;
    expect(lesson.title).toBe('Grace');
    expect(lesson.preview).toContain('1 note in the text');
    expect(search(items, 'undoes').map(i => i.key)).toEqual(['lesson:lesson-b']);
    expect(search(items, 'upon grace').map(i => i.key)).toEqual(['lesson:lesson-b']);
  });

  it('reads reflections with their questions, and never shows an old copied block raw', () => {
    store.set('wholelicity-journal', JSON.stringify({ 'lesson-c': { text: 'Notes first\n\n--- Reflection Answers ---\nQ: Old question?\nA: Old answer kept', updatedAt: at(0) } }));
    saveReflectionAnswer('lesson-c', 1, 'A newer answer');
    const items = getJournalItems(undefined, id => (id === 'lesson-c' ? ['First?', 'Where is God in this?'] : undefined));
    const lesson = items.find(i => i.key === 'lesson:lesson-c')!;
    expect(lesson.text).not.toContain('---');
    expect(lesson.text).toContain('Old answer kept');
    const refl = items.find(i => i.key === 'reflection:lesson-c')!;
    expect(refl.text).toContain('Where is God in this?');
    expect(search(items, 'where is god').map(i => i.key)).toEqual(['reflection:lesson-c']);
  });

  it('understands the links other pages already use', () => {
    expect(keyFromLink('teaching-teaching:Romans:8:1-6')).toBe('teaching:teaching:Romans:8:1-6');
    expect(keyFromLink('home-2026-12-16')).toBe('note:home-2026-12-16');
    expect(keyFromLink('study-x')).toBe('note:study-x');
  });
});
