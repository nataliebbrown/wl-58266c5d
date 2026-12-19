// ============ A backup of everything on this device ============
//
// Everything a person keeps in Wholelicity (journal, highlights, notes, check-ins, progress…) lives
// only in this browser's storage. A backup is one JSON file with every key the app keeps, so they can
// put it all back after clearing their browser, or bring it to another device.

export const BACKUP_APP = 'wholelicity';
export const BACKUP_VERSION = 1;

export interface Backup {
  app: typeof BACKUP_APP;
  version: number;
  /** When the backup was made (ISO) */
  createdAt: string;
  /** Every key and its stored value, exactly as kept */
  data: Record<string, string>;
}

/** Kept out of a backup: sign-in sessions (they belong to this browser, not to the person's writing) */
const SKIP = [/^sb-.*-auth-token/];

type StorageLike = Pick<Storage, 'length' | 'key' | 'getItem' | 'setItem' | 'removeItem'>;

/** Remove every key a backup would hold (sign-in sessions stay) */
function clearAppKeys(storage: StorageLike) {
  for (const k of Object.keys(buildBackup(storage).data)) storage.removeItem(k);
}

/** Everything this app keeps on this device, as a backup */
export function buildBackup(storage: StorageLike = localStorage, now = new Date()): Backup {
  const data: Record<string, string> = {};
  for (let i = 0; i < storage.length; i++) {
    const k = storage.key(i);
    if (k === null || SKIP.some(re => re.test(k))) continue;
    const v = storage.getItem(k);
    if (v !== null) data[k] = v;
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, createdAt: now.toISOString(), data };
}

/** e.g. wholelicity-backup-2026-12-18.json (the local date) */
export function backupFileName(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `wholelicity-backup-${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}.json`;
}

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; message: string };

/** Read a backup file's text. Anything that isn't a Wholelicity backup gets a kind explanation. */
export function parseBackup(text: string): ParsedBackup {
  let v: unknown;
  try {
    v = JSON.parse(text);
  } catch {
    return { ok: false, message: 'This file couldn’t be read. Please choose a Wholelicity backup file (it ends in .json).' };
  }
  const b = v as Partial<Backup> | null;
  if (!b || typeof b !== 'object' || b.app !== BACKUP_APP || typeof b.data !== 'object' || b.data === null || Array.isArray(b.data)) {
    return { ok: false, message: 'This doesn’t look like a Wholelicity backup. Please choose the file you downloaded from Settings.' };
  }
  if (typeof b.version !== 'number' || b.version > BACKUP_VERSION) {
    return { ok: false, message: 'This backup was made by a newer version of Wholelicity. Please refresh the app and try again.' };
  }
  const data: Record<string, string> = {};
  for (const [k, val] of Object.entries(b.data)) if (typeof val === 'string') data[k] = val;
  if (!Object.keys(data).length) return { ok: false, message: 'This backup is empty, so there’s nothing to restore.' };
  const created = typeof b.createdAt === 'string' && Number.isFinite(new Date(b.createdAt).getTime()) ? b.createdAt : new Date(0).toISOString();
  return { ok: true, backup: { app: BACKUP_APP, version: b.version, createdAt: created, data } };
}

/** The date a backup was made, for the confirmation ("December 18, 2026") */
export function backupDate(b: Backup): string {
  const d = new Date(b.createdAt);
  return d.getTime() > 0 ? d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }) : 'an earlier date';
}

/**
 * Replace what's on this device with the backup. If the browser refuses part way (storage full),
 * what was here before is put back, and it returns false.
 */
export function restoreBackup(b: Backup, storage: StorageLike = localStorage): boolean {
  const before = buildBackup(storage);
  try {
    clearAppKeys(storage);
    for (const [k, v] of Object.entries(b.data)) storage.setItem(k, v);
    return true;
  } catch {
    try {
      clearAppKeys(storage);
      for (const [k, v] of Object.entries(before.data)) storage.setItem(k, v);
    } catch {
      /* nothing more we can do */
    }
    return false;
  }
}
