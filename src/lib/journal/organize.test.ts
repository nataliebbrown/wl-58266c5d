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
vi.mock('@/lib/constellation/notice', async importOriginal => ({ ...(await importOriginal<typeof import('@/lib/constellation/notice')>()), noticeWriting: vi.fn() }));

const { saveGeneralJournalEntry, getGeneralJournalEntry } = await import('@/lib/journalStorage');
const o = await import('./organize');
const { addLight, getMoments, getRemovedIds } = await import('@/lib/constellation/light');
const { addPortraitEntry, deletePortraitEntry, updatePortraitEntry } = await import('@/lib/portraits');

const note = (id: string) => saveGeneralJournalEntry({ id, title: id, text: 'x', createdAt: '2026-12-01T00:00:00Z', updatedAt: '2026-12-01T00:00:00Z' });

describe('organizing the journal', () => {
  beforeEach(() => store.clear());

  it('pins and files entries without changing them', () => {
    note('a');
    const f = o.createFolder('Romans study');
    const sub = o.createFolder('Chapter 8', f.id);
    o.setPinned('note:a', true);
    o.moveToFolder('note:a', sub.id);
    expect(o.getMeta()['note:a']).toEqual({ pinned: true, folder: sub.id });
    expect(o.folderAndChildren(f.id)).toEqual([f.id, sub.id]);
    expect(o.folderTree().map(x => [x.name, x.depth])).toEqual([['Romans study', 0], ['Chapter 8', 1]]);
    o.deleteFolder(f.id);
    expect(o.getFolders()).toEqual([]);
    expect(o.getMeta()['note:a']).toEqual({ pinned: true });
    expect(getGeneralJournalEntry('a')?.text).toBe('x');
  });

  it('keeps deleted entries for 30 days and restores them where they were', () => {
    note('b');
    o.setPinned('note:b', true);
    expect(o.trashItem('note:b', 'b')).toBe(true);
    expect(getGeneralJournalEntry('b')).toBeNull();
    expect(o.getTrash().map(t => t.key)).toEqual(['note:b']);
    o.restoreItem('note:b');
    expect(getGeneralJournalEntry('b')?.title).toBe('b');
    expect(o.getMeta()['note:b']).toEqual({ pinned: true });
    o.trashItem('note:b', 'b');
    expect(o.getTrash(Date.now() + 31 * 86_400_000)).toEqual([]);
  });

  it('takes a deleted entry’s light out of the constellation, and puts it back on restore', () => {
    note('c');
    addLight({ stars: ['shepherd'], source: 'journal', label: 'Journal · c', refId: 'journal:c' });
    addLight({ stars: ['shepherd'], source: 'journal', label: 'Journal · other', refId: 'journal:other' });
    const before = getMoments().find(m => m.refId === 'journal:c')!;
    expect(before).toBeTruthy();
    o.trashItem('note:c', 'c');
    expect(getMoments().map(m => m.refId)).toEqual(['journal:other']);
    // Remembered, so syncing never brings it back
    expect(getRemovedIds().has(before.id)).toBe(true);
    o.restoreItem('note:c');
    const back = getMoments().find(m => m.refId === 'journal:c');
    expect(back?.stars).toEqual(['shepherd']);
    expect(back?.at).toBe(before.at);
  });

  it('a portrait’s light follows it: edited attributes relight it, deleting removes it', () => {
    const p = addPortraitEntry({ attributeIds: ['faithful'], text: 'He kept His word.', source: 'journal' })!;
    const lit = () => getMoments().filter(m => m.refId === `portrait:${p.id}`);
    expect(lit()).toHaveLength(1);
    updatePortraitEntry(p.id, { attributeIds: ['faithful', 'merciful'], reference: 'Psalm 103' });
    expect(lit()).toHaveLength(1);
    expect(lit()[0].label).toBe('Portraits of God · Psalm 103');
    deletePortraitEntry(p.id);
    expect(lit()).toHaveLength(0);
  });
});
