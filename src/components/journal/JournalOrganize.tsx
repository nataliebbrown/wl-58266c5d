// ============ Organizing pieces for the journal ============
//   Folders (sidebar), the By book picker, Recently deleted, the calendar, and the page toolbar

import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Folder as FolderIcon, FolderPlus, MoreHorizontal, Pencil, Pin, PinOff, RotateCcw, Trash2, X } from 'lucide-react';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { dateKey } from '@/lib/activityLog';
import { createFolder, deleteFolder, deleteForever, folderTree, moveToFolder, renameFolder, restoreItem, setPinned, type Folder, type TrashItem } from '@/lib/journal/organize';
import type { JournalItem } from '@/lib/journal/items';

const row = (on: boolean) =>
  `flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-[13px] transition-colors ${on ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-foreground/70 hover:bg-foreground/[0.04]'}`;

// ---- Folders ----

export function FoldersSection({ folders, counts, current, onOpen }: { folders: Folder[]; counts: Record<string, number>; current: string | null; onOpen: (id: string) => void }) {
  const tree = useMemo(() => folderTree(folders), [folders]);
  const [adding, setAdding] = useState<{ parentId?: string } | null>(null);
  const [name, setName] = useState('');
  const [renaming, setRenaming] = useState<string | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const submit = () => {
    if (name.trim()) {
      const f = createFolder(name, adding?.parentId);
      onOpen(f.id);
    }
    setAdding(null);
    setName('');
  };
  const input = (onDone: () => void, indent = 0) => (
    <input
      autoFocus
      value={name}
      onChange={e => setName(e.target.value)}
      onKeyDown={e => {
        if (e.key === 'Enter') onDone();
        if (e.key === 'Escape') {
          setAdding(null);
          setRenaming(null);
          setName('');
        }
      }}
      onBlur={onDone}
      placeholder="Folder name"
      className="mx-2 my-1 h-8 w-[calc(100%-16px)] rounded-lg border border-foreground/20 bg-transparent px-2 text-[13px] text-foreground outline-none"
      style={{ marginLeft: 8 + indent * 14 }}
    />
  );
  return (
    <div className="border-t border-foreground/10 px-2 pb-2 pt-2">
      <div className="flex items-center justify-between px-3 pb-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Folders</p>
        <button type="button" onClick={() => setAdding({})} aria-label="New folder" title="New folder" className="rounded-md p-1 text-foreground/50 hover:bg-foreground/[0.06] hover:text-foreground">
          <FolderPlus className="size-3.5" />
        </button>
      </div>
      <ul>
        {tree.map(f => (
          <li key={f.id} className="group relative">
            {renaming === f.id ? (
              input(() => {
                renameFolder(f.id, name);
                setRenaming(null);
                setName('');
              }, f.depth)
            ) : (
              <button type="button" onClick={() => onOpen(f.id)} aria-current={current === f.id ? 'page' : undefined} className={row(current === f.id)} style={{ paddingLeft: 12 + f.depth * 14 }}>
                <FolderIcon className="size-3.5 shrink-0 text-foreground/45" />
                <span className="flex-1 truncate">{f.name}</span>
                <span className="text-[12px] tabular-nums text-foreground/45 group-hover:opacity-0">{counts[f.id] || ''}</span>
              </button>
            )}
            {renaming !== f.id && (
              <button
                type="button"
                onClick={() => setMenu(m => (m === f.id ? null : f.id))}
                aria-label={`${f.name} options`}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-foreground/50 opacity-0 hover:bg-foreground/[0.08] hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100"
              >
                <MoreHorizontal className="size-3.5" />
              </button>
            )}
            {menu === f.id && (
              <div className="absolute right-1 top-8 z-30 w-44 rounded-xl border border-foreground/15 bg-background/95 py-1 text-[13px] shadow-2xl backdrop-blur" onMouseLeave={() => setMenu(null)}>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-foreground/[0.06]" onClick={() => (setMenu(null), setAdding({ parentId: f.id }))}>
                  <FolderPlus className="size-3.5" /> New folder inside
                </button>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-foreground/[0.06]" onClick={() => (setMenu(null), setName(f.name), setRenaming(f.id))}>
                  <Pencil className="size-3.5" /> Rename
                </button>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 text-left hover:bg-foreground/[0.06]" onClick={() => (setMenu(null), deleteFolder(f.id))}>
                  <Trash2 className="size-3.5" /> Delete folder
                  <span className="sr-only">(its entries stay in your journal)</span>
                </button>
              </div>
            )}
            {adding?.parentId === f.id && input(submit, f.depth + 1)}
          </li>
        ))}
      </ul>
      {adding && !adding.parentId && input(submit)}
      {!tree.length && !adding && <p className="px-3 pb-1 text-[12px] text-foreground/40">Make folders for a study, a season, or a group.</p>}
    </div>
  );
}

// ---- By book ----

export function BookPicker({ items, onPick }: { items: JournalItem[]; onPick: (book: string) => void }) {
  const counts = useMemo(() => {
    const n: Record<string, number> = {};
    for (const i of items) for (const b of i.books ?? []) n[b] = (n[b] ?? 0) + 1;
    return n;
  }, [items]);
  const used = BIBLE_BOOKS.filter(b => counts[b.name]);
  if (!used.length) return <p className="px-3 py-6 text-center text-[13px] leading-relaxed text-foreground/50">When you write about a passage, like “Romans 8:28”, it’s gathered here by book.</p>;
  return (
    <div className="flex flex-col gap-3">
      {(['OT', 'NT'] as const).map(t => {
        const books = used.filter(b => b.testament === t);
        return books.length ? (
          <div key={t}>
            <p className="px-3 pt-1 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">{t === 'OT' ? 'Old Testament' : 'New Testament'}</p>
            <ul>
              {books.map(b => (
                <li key={b.name}>
                  <button type="button" onClick={() => onPick(b.name)} className={row(false)}>
                    <span className="flex-1 truncate text-[14px]">{b.name}</span>
                    <span className="text-[12px] tabular-nums text-foreground/45">{counts[b.name]}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null;
      })}
    </div>
  );
}

// ---- Recently deleted ----

export function TrashList({ trash }: { trash: TrashItem[] }) {
  if (!trash.length) return <p className="px-3 py-6 text-center text-[13px] leading-relaxed text-foreground/50">Deleted entries stay here for 30 days, so you can bring them back.</p>;
  return (
    <ul>
      {trash.map(t => {
        const left = Math.max(1, 30 - Math.floor((Date.now() - new Date(t.deletedAt).getTime()) / 86_400_000));
        return (
          <li key={t.key} className="flex items-center gap-2 rounded-xl px-3 py-2.5 hover:bg-foreground/[0.03]">
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[14px] text-foreground">{t.title}</span>
              <span className="text-[12px] text-foreground/45">{left} day{left === 1 ? '' : 's'} left</span>
            </span>
            <button type="button" onClick={() => restoreItem(t.key)} className="flex items-center gap-1 rounded-full border border-foreground/15 px-2.5 py-1 text-[12px] text-foreground/80 hover:bg-foreground/[0.06]">
              <RotateCcw className="size-3" /> Restore
            </button>
            <button type="button" onClick={() => deleteForever(t.key)} aria-label={`Delete ${t.title} forever`} title="Delete forever" className="rounded-full p-1.5 text-foreground/45 hover:bg-foreground/[0.06] hover:text-foreground">
              <X className="size-3.5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}

// ---- Calendar: the days you wrote ----

export function CalendarStrip({ items, day, onDay }: { items: JournalItem[]; day: string | null; onDay: (d: string | null) => void }) {
  const [month, setMonth] = useState(() => {
    const d = day ? new Date(`${day}T12:00:00`) : new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const written = useMemo(() => new Set(items.map(i => (Number.isFinite(new Date(i.updatedAt).getTime()) ? dateKey(new Date(i.updatedAt)) : ''))), [items]);
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const today = dateKey(new Date());
  return (
    <div className="mx-4 mb-3 rounded-2xl border border-foreground/10 p-3">
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() - 1, 1))} className="rounded-md p-1 text-foreground/55 hover:text-foreground">
          <ChevronLeft className="size-4" />
        </button>
        <span className="text-[13px] font-medium text-foreground">{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</span>
        <button type="button" aria-label="Next month" onClick={() => setMonth(m => new Date(m.getFullYear(), m.getMonth() + 1, 1))} className="rounded-md p-1 text-foreground/55 hover:text-foreground">
          <ChevronRight className="size-4" />
        </button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px] text-foreground/40">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <span key={i}>{d}</span>
        ))}
        {Array.from({ length: first }).map((_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length: days }).map((_, i) => {
          const k = dateKey(new Date(month.getFullYear(), month.getMonth(), i + 1));
          const has = written.has(k);
          const on = day === k;
          return (
            <button
              key={k}
              type="button"
              disabled={!has}
              onClick={() => onDay(on ? null : k)}
              aria-pressed={on}
              aria-label={`${k}${has ? ', written' : ''}`}
              className={`relative mx-auto flex size-7 items-center justify-center rounded-full text-[12px] ${on ? 'bg-foreground text-background' : has ? 'text-foreground hover:bg-foreground/[0.08]' : 'text-foreground/30'} ${k === today && !on ? 'ring-1 ring-foreground/30' : ''}`}
            >
              {i + 1}
              {has && !on && <span className="absolute bottom-0.5 size-1 rounded-full bg-[#3977C4] dark:bg-[#79A4D8]" />}
            </button>
          );
        })}
      </div>
      {day && (
        <button type="button" onClick={() => onDay(null)} className="mt-2 text-[12px] text-foreground/55 hover:text-foreground">
          Show all days
        </button>
      )}
    </div>
  );
}

// ---- Page toolbar: pin, and which folder ----

export function PageToolbar({ itemKey, pinned, folder, folders }: { itemKey: string; pinned: boolean; folder?: string; folders: Folder[] }) {
  const tree = folderTree(folders);
  return (
    <div className="sticky top-0 z-20 flex items-center gap-2 bg-[var(--module-bg)] px-4 py-2.5 [background-attachment:fixed]">
      {/* The formatting bar (filled in by the editor, when the entry has one) */}
      <div id="journal-toolbar-slot" className="flex min-w-0 flex-1 items-center" />
      <label className="flex items-center gap-1.5 text-[12px] text-foreground/55">
        <FolderIcon className="size-3.5" />
        <select
          value={folder ?? ''}
          onChange={e => moveToFolder(itemKey, e.target.value || null)}
          aria-label="Folder"
          className="max-w-[180px] rounded-lg border border-foreground/12 bg-transparent px-2 py-1 text-[12px] text-foreground/80 outline-none hover:border-foreground/25"
        >
          <option value="">No folder</option>
          {tree.map(f => (
            <option key={f.id} value={f.id}>
              {'  '.repeat(f.depth)}
              {f.name}
            </option>
          ))}
        </select>
      </label>
      <button
        type="button"
        onClick={() => setPinned(itemKey, !pinned)}
        aria-pressed={pinned}
        className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] transition-colors ${pinned ? 'bg-foreground/[0.08] text-foreground' : 'text-foreground/55 hover:bg-foreground/[0.06] hover:text-foreground'}`}
      >
        {pinned ? <PinOff className="size-3.5" /> : <Pin className="size-3.5" />}
        {pinned ? 'Unpin' : 'Pin'}
      </button>
    </div>
  );
}
