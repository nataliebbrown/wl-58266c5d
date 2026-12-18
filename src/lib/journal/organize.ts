// ============ Organizing the journal: pins, folders, Recently deleted ============
//
// Kept beside the entries (keyed by the journal item key), so organizing never changes
// what was written. Deleting moves a copy to Recently deleted for 30 days, and
// restoring puts it back exactly where it came from.

import { restoreLight, type LightMoment } from '@/lib/constellation/light';
import { takeBackLight } from '@/lib/constellation/notice';

const META_KEY = 'wl-journal-meta';
const FOLDERS_KEY = 'wl-journal-folders';
const TRASH_KEY = 'wl-journal-trash';
const KEEP_DAYS = 30;

/** Where each kind of deletable entry is stored */
const STORES = {
  note: 'wholelicity-general-journal',
  portrait: 'wl-portraits-of-god',
  insight: 'wholelicity-insights',
} as const;
const SESSIONS_KEY = 'wl-teaching-sessions';

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full */
  }
  try {
    window.dispatchEvent(new Event('journal:changed'));
  } catch {
    /* not in a browser */
  }
};

// ---- Pins and folders ----

export interface ItemMeta {
  pinned?: boolean;
  folder?: string;
}
export function getMeta(): Record<string, ItemMeta> {
  return read(META_KEY, {});
}
function setMeta(key: string, change: ItemMeta) {
  const all = getMeta();
  const next = { ...all[key], ...change };
  if (!next.pinned) delete next.pinned;
  if (!next.folder) delete next.folder;
  if (Object.keys(next).length) all[key] = next;
  else delete all[key];
  write(META_KEY, all);
}
export const setPinned = (key: string, pinned: boolean) => setMeta(key, { pinned });
export const moveToFolder = (key: string, folder: string | null) => setMeta(key, { folder: folder ?? undefined });

export interface Folder {
  id: string;
  name: string;
  parentId?: string;
}
export function getFolders(): Folder[] {
  return read<Folder[]>(FOLDERS_KEY, []);
}
export function createFolder(name: string, parentId?: string): Folder {
  const f: Folder = { id: `f-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, name: name.trim() || 'New folder', ...(parentId ? { parentId } : {}) };
  write(FOLDERS_KEY, [...getFolders(), f]);
  return f;
}
export function renameFolder(id: string, name: string) {
  write(FOLDERS_KEY, getFolders().map(f => (f.id === id ? { ...f, name: name.trim() || f.name } : f)));
}
/** A folder and everything under it */
export function folderAndChildren(id: string, folders = getFolders()): string[] {
  const out = [id];
  for (const f of folders) if (f.parentId === id) out.push(...folderAndChildren(f.id, folders));
  return out;
}
/** Deleting a folder keeps its entries (they just leave the folder) */
export function deleteFolder(id: string) {
  const gone = new Set(folderAndChildren(id));
  write(FOLDERS_KEY, getFolders().filter(f => !gone.has(f.id)));
  const meta = getMeta();
  for (const [k, m] of Object.entries(meta)) if (m.folder && gone.has(m.folder)) delete m.folder, Object.keys(m).length || delete meta[k];
  write(META_KEY, meta);
}
/** Folders as a tree, in display order (with depth for indenting) */
export function folderTree(folders = getFolders()): (Folder & { depth: number })[] {
  const out: (Folder & { depth: number })[] = [];
  const walk = (parent: string | undefined, depth: number) => {
    for (const f of folders.filter(x => x.parentId === parent).sort((a, b) => a.name.localeCompare(b.name))) {
      out.push({ ...f, depth });
      walk(f.id, depth + 1);
    }
  };
  walk(undefined, 0);
  return out;
}

// ---- Recently deleted ----

export interface TrashItem {
  /** The journal item key, e.g. "note:abc" */
  key: string;
  title: string;
  deletedAt: string;
  /** The stored record, exactly as it was */
  record: unknown;
  meta?: ItemMeta;
  /** Its light in the constellation, taken out while it's deleted (put back on restore) */
  light?: LightMoment[];
}

/** The constellation light that belongs to a journal item */
export function lightRefIds(key: string): string[] {
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  if (kind === 'note') return [`journal:${id}`];
  if (kind === 'portrait') return [`portrait:${id}`];
  if (kind === 'insight') return [`insight:${id}`];
  if (kind === 'teaching') return [`teaching:${id}`, `teaching-writing:${id}`];
  return [];
}

export function getTrash(now = Date.now()): TrashItem[] {
  const all = read<TrashItem[]>(TRASH_KEY, []);
  const kept = all.filter(t => now - new Date(t.deletedAt).getTime() < KEEP_DAYS * 86_400_000);
  if (kept.length !== all.length) write(TRASH_KEY, kept);
  return kept.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
}

/** Move an entry to Recently deleted (removing it from its store). Returns false for kinds that can't be deleted here. */
export function trashItem(key: string, title: string): boolean {
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  let record: unknown = null;
  if (kind === 'note' || kind === 'portrait' || kind === 'insight') {
    const store = STORES[kind];
    const list = read<{ id: string }[]>(store, []);
    record = list.find(r => r.id === id) ?? null;
    if (!record) return false;
    write(store, list.filter(r => r.id !== id));
  } else if (kind === 'teaching') {
    const all = read<Record<string, unknown>>(SESSIONS_KEY, {});
    record = all[id] ?? null;
    if (!record) return false;
    delete all[id];
    write(SESSIONS_KEY, all);
  } else return false;
  const meta = getMeta()[key];
  // Its light leaves the sky with it
  const light = takeBackLight(lightRefIds(key));
  write(TRASH_KEY, [{ key, title, deletedAt: new Date().toISOString(), record, ...(meta ? { meta } : {}), ...(light.length ? { light } : {}) }, ...getTrash()]);
  return true;
}

/** Put it back exactly where it was */
export function restoreItem(key: string) {
  const trash = getTrash();
  const t = trash.find(x => x.key === key);
  if (!t) return;
  const [kind, ...rest] = key.split(':');
  const id = rest.join(':');
  if (kind === 'note' || kind === 'portrait' || kind === 'insight') {
    const store = STORES[kind];
    write(store, [t.record, ...read<{ id: string }[]>(store, []).filter(r => r.id !== id)]);
  } else if (kind === 'teaching') {
    write(SESSIONS_KEY, { ...read<Record<string, unknown>>(SESSIONS_KEY, {}), [id]: t.record });
  }
  if (t.light?.length) restoreLight(t.light);
  if (t.meta) {
    const folderStillThere = !t.meta.folder || getFolders().some(f => f.id === t.meta!.folder);
    setMeta(key, { pinned: t.meta.pinned, folder: folderStillThere ? t.meta.folder : undefined });
  }
  write(TRASH_KEY, trash.filter(x => x.key !== key));
}

export function deleteForever(key: string) {
  write(TRASH_KEY, getTrash().filter(x => x.key !== key));
  const meta = getMeta();
  if (meta[key]) {
    delete meta[key];
    write(META_KEY, meta);
  }
}
