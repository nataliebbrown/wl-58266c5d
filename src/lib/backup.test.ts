import { beforeEach, describe, expect, it } from 'vitest';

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
const { backupFileName, buildBackup, parseBackup, restoreBackup } = await import('./backup');

describe('backups', () => {
  beforeEach(() => localStorage.clear());

  it('holds every key the app keeps, with a version and date', () => {
    localStorage.setItem('wholelicity-general-journal', '[{"id":"a"}]');
    localStorage.setItem('wl-highlights', '[]');
    localStorage.setItem('wl_conversations', '{}');
    localStorage.setItem('sb-abc-auth-token', 'secret');
    const b = buildBackup(localStorage, new Date('2026-12-18T10:00:00Z'));
    expect(b.app).toBe('wholelicity');
    expect(b.version).toBe(1);
    expect(b.createdAt).toBe('2026-12-18T10:00:00.000Z');
    expect(Object.keys(b.data).sort()).toEqual(['wholelicity-general-journal', 'wl-highlights', 'wl_conversations']);
  });

  it('names the file by the day', () => {
    expect(backupFileName(new Date(2026, 0, 5))).toBe('wholelicity-backup-2026-01-05.json');
  });

  it('comes back exactly, replacing what was there', () => {
    localStorage.setItem('wholelicity-general-journal', 'mine');
    localStorage.setItem('wl-highlights', 'hl');
    const text = JSON.stringify(buildBackup());
    localStorage.clear();
    localStorage.setItem('wl-other', 'new device');
    const parsed = parseBackup(text);
    expect(parsed.ok).toBe(true);
    if (!('backup' in parsed)) throw new Error('not parsed');
    expect(restoreBackup(parsed.backup)).toBe(true);
    expect(localStorage.getItem('wholelicity-general-journal')).toBe('mine');
    expect(localStorage.getItem('wl-highlights')).toBe('hl');
    expect(localStorage.getItem('wl-other')).toBeNull();
  });

  it('explains kindly when a file is not a backup', () => {
    for (const bad of ['not json', '{"hello":1}', JSON.stringify({ app: 'wholelicity', version: 1, data: [] }), JSON.stringify({ app: 'wholelicity', version: 1, data: {} }), JSON.stringify({ app: 'wholelicity', version: 99, data: { a: 'b' } })]) {
      const p = parseBackup(bad);
      expect(p.ok).toBe(false);
      expect('message' in p && p.message.length > 10).toBe(true);
    }
  });

  it('puts things back as they were if the browser refuses part way', () => {
    localStorage.setItem('wl-a', 'before');
    const data = new Map([['wl-a', 'before']]);
    let writes = 0;
    const flaky = {
      get length() {
        return data.size;
      },
      key: (i: number) => [...data.keys()][i] ?? null,
      getItem: (k: string) => data.get(k) ?? null,
      removeItem: (k: string) => void data.delete(k),
      setItem: (k: string, v: string) => {
        if (++writes === 2) throw new Error('QuotaExceededError');
        data.set(k, v);
      },
    };
    expect(restoreBackup({ app: 'wholelicity', version: 1, createdAt: '2026-12-01T00:00:00Z', data: { 'wl-x': '1', 'wl-y': '2' } }, flaky)).toBe(false);
    expect([...data.entries()]).toEqual([['wl-a', 'before']]);
  });
});
