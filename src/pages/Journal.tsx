// ============ Your Journal ============
//
// Three columns, like a notebook app: collections on the left, the entries in the one
// you're in (grouped by when, with search) in the middle, and the page on the right,
// saved as you type. Everything a person writes across the app is here, read from
// where it's stored. On phones it's one column at a time.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  CalendarDays,
  ChevronLeft,
  GraduationCap,
  Library,
  CalendarHeart,
  Users,
  Trash2,
  CalendarRange,
  HandHeart,
  Hash,
  Highlighter,
  Inbox,
  Lightbulb,
  NotebookPen,
  Pin,
  Plus,
  Search,
  Sparkles,
  Sun,
  X,
  type LucideIcon,
  LayoutTemplate,
} from 'lucide-react';
import { getCurriculumForUser } from '@/lib/curriculum';
import { getQuizData } from '@/lib/onboardingState';
import { getExperience } from '@/lib/experience';
import { TEMPLATES, newFromTemplate } from '@/lib/journal/templates';
import { MODULE_CARD_STYLE } from '@/lib/moduleAmbient';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { COLLECTIONS, KIND_LABEL, allTags, getJournalItems, groupByDate, inCollection, keyFromLink, search, todayPageId, type CollectionId, type JournalItem, type JournalKind } from '@/lib/journal/items';
import { JournalPage, NewPortrait, NoteEditor } from '@/components/journal/JournalPages';
import { JournalPrompt } from '@/components/journal/JournalPrompt';
import { BookPicker, CalendarStrip, FoldersSection, PageToolbar, TrashList } from '@/components/journal/JournalOrganize';
import { CheckInDetail, CheckInsList } from '@/components/wholeness/JournalCheckIns';
import { PeopleList, PersonDetail } from '@/components/wholeness/JournalPeople';
import { WholenessCheckIn } from '@/components/wholeness/WholenessCheckIn';
import { CheckInMonth } from '@/components/checkin/CheckInMonth';
import { HighlightDetail, HighlightsList, useHighlights } from '@/components/journal/JournalHighlights';
import { DEEPER_WALK_LOADED, deeperWalkContentLoaded, loadDeeperWalkContent } from '@/lib/curriculum/deeperWalkContent';
import { folderAndChildren, getFolders, getMeta, getTrash } from '@/lib/journal/organize';
import { dateKey } from '@/lib/activityLog';
import { JournalLinksContext } from '@/components/journal/editor/links';
import type { Curriculum, Lesson } from '@/types/curriculum';

/** The journal's one-time note about backups, once dismissed */
const BACKUP_NOTE_KEY = 'wl-journal-backup-note';

const COLLECTION_ICON: Record<CollectionId, LucideIcon> = {
  all: Inbox,
  today: Sun,
  daily: CalendarDays,
  notes: NotebookPen,
  prayers: HandHeart,
  studies: BookMarked,
  lessons: GraduationCap,
  insights: Lightbulb,
  portraits: Sparkles,
};
const KIND_ICON: Record<JournalKind, LucideIcon> = {
  note: NotebookPen,
  daily: CalendarDays,
  study: BookMarked,
  teaching: Sparkles,
  lesson: GraduationCap,
  reflection: GraduationCap,
  insight: Lightbulb,
  portrait: Sparkles,
};

function buildLessonMap(curriculum: Curriculum): Map<string, Lesson> {
  const map = new Map<string, Lesson>();
  for (const phase of curriculum.phases) for (const mod of phase.modules) for (const section of mod.sections) for (const lesson of section.lessons) map.set(lesson.id, lesson);
  return map;
}

const listTime = (iso: string) => {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime()) || d.getTime() < 86_400_000) return '';
  const today = new Date();
  return d.toDateString() === today.toDateString()
    ? d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
    : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: d.getFullYear() === today.getFullYear() ? undefined : 'numeric' });
};

/** What's open on the right: an entry, today's page, a new note, or a new portrait */
type Open = { type: 'item'; key: string } | { type: 'today'; prompt?: string } | { type: 'new-note'; id: string } | { type: 'new-portrait' } | null;

export default function Journal() {
  const location = useLocation();
  const desktop = useMediaQuery('(min-width: 1024px)');
  const state = location.state as { entryId?: string; tab?: string } | null;

  // Deeper Walk lessons load on demand: load them when the journal has lessons in it, so their
  // reflection questions show beside the answers
  const [contentVersion, setContentVersion] = useState(0);
  const curriculum = useMemo(() => getCurriculumForUser(getQuizData()), [contentVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const lessonMap = useMemo(() => buildLessonMap(curriculum), [curriculum]);
  const lessonData = useCallback((id: string) => {
    const l = lessonMap.get(id);
    return { lessonTitle: l?.title, reflectionQuestions: l?.reflectionQuestions };
  }, [lessonMap]);

  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  const items = useMemo(() => getJournalItems(id => lessonMap.get(id)?.title, id => lessonMap.get(id)?.reflectionQuestions), [lessonMap, version]); // eslint-disable-line react-hooks/exhaustive-deps
  const hasLessons = items.some(i => i.kind === 'lesson' || i.kind === 'reflection');
  useEffect(() => {
    if (!hasLessons || deeperWalkContentLoaded()) return;
    const on = () => setContentVersion(v => v + 1);
    window.addEventListener(DEEPER_WALK_LOADED, on);
    loadDeeperWalkContent().catch(() => {});
    return () => window.removeEventListener(DEEPER_WALK_LOADED, on);
  }, [hasLessons]);
  const highlights = useHighlights();
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const navigate = useNavigate();
  // A one-time note: everything lives on this device, so a backup now and then keeps it safe
  const [backupNote, setBackupNote] = useState(() => {
    try {
      return localStorage.getItem(BACKUP_NOTE_KEY) !== '1';
    } catch {
      return false;
    }
  });
  const dismissBackupNote = () => {
    setBackupNote(false);
    try {
      localStorage.setItem(BACKUP_NOTE_KEY, '1');
    } catch {
      /* storage unavailable */
    }
  };
  useEffect(() => {
    window.addEventListener('journal:changed', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('journal:changed', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [refresh]);

  const [collection, setCollection] = useState<CollectionId>(() => (state?.tab === 'portraits' ? 'portraits' : 'all'));
  const [query, setQuery] = useState('');
  /** A sidebar choice beyond the collections: a #tag, a folder, a book, the book list, or Recently deleted */
  type Filter = { kind: 'tag'; tag: string } | { kind: 'folder'; id: string } | { kind: 'book'; book: string } | { kind: 'books' } | { kind: 'trash' } | { kind: 'checkins' } | { kind: 'people' } | { kind: 'highlights' } | null;
  const [filter, setFilter] = useState<Filter>(() =>
    state?.tab === 'checkins' ? { kind: 'checkins' } : state?.tab === 'people' ? { kind: 'people' } : state?.tab === 'highlights' ? { kind: 'highlights' } : null,
  );
  const [personId, setPersonId] = useState<string | null>(null);
  /** Check-ins: the week open, the month view, and the weekly check-in */
  const [checkWeek, setCheckWeek] = useState<string | null>(null);
  const [monthOpen, setMonthOpen] = useState(false);
  const [weeklyOpen, setWeeklyOpen] = useState(false);
  const tag = filter?.kind === 'tag' ? filter.tag : null;
  const setTag = (t: string | null) => setFilter(t ? { kind: 'tag', tag: t } : null);
  /** A day picked on the calendar */
  const [day, setDay] = useState<string | null>(null);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const meta = useMemo(() => getMeta(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const folders = useMemo(() => getFolders(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const trash = useMemo(() => getTrash(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  /** In Prayers: still praying, answered, or both */
  const [prayerFilter, setPrayerFilter] = useState<'all' | 'praying' | 'answered'>('all');
  const [open, setOpen] = useState<Open>(() => {
    const k = keyFromLink(state?.entryId);
    return k ? { type: 'item', key: k } : null;
  });
  /** Phones: which column is showing */
  const [pane, setPane] = useState<'collections' | 'list' | 'page'>(() => (state?.entryId ? 'page' : 'list'));

  const shown = useMemo(() => {
    let list =
      filter?.kind === 'tag'
        ? items.filter(i => i.tags.includes(filter.tag))
        : filter?.kind === 'folder'
          ? (() => {
              const ids = new Set(folderAndChildren(filter.id, folders));
              return items.filter(i => meta[i.key]?.folder && ids.has(meta[i.key].folder!));
            })()
          : filter?.kind === 'book'
            ? items.filter(i => i.books?.includes(filter.book))
            : filter
              ? []
              : inCollection(items, collection);
    if (!filter && collection === 'prayers' && prayerFilter !== 'all') list = list.filter(i => (prayerFilter === 'answered' ? i.prayers.answered > 0 : i.prayers.praying > 0));
    if (day) list = list.filter(i => Number.isFinite(new Date(i.updatedAt).getTime()) && dateKey(new Date(i.updatedAt)) === day);
    return search(list, query);
  }, [items, collection, query, filter, prayerFilter, day, meta, folders]);
  const folderCounts = useMemo(() => {
    const n: Record<string, number> = {};
    for (const f of folders) {
      const ids = new Set(folderAndChildren(f.id, folders));
      n[f.id] = items.filter(i => meta[i.key]?.folder && ids.has(meta[i.key].folder!)).length;
    }
    return n;
  }, [items, folders, meta]);
  const tags = useMemo(() => allTags(items), [items]);
  const prayerCounts = useMemo(() => items.reduce((n, i) => ({ praying: n.praying + i.prayers.praying, answered: n.answered + i.prayers.answered }), { praying: 0, answered: 0 }), [items]);
  const heading =
    filter?.kind === 'tag'
      ? `#${filter.tag}`
      : filter?.kind === 'folder'
        ? folders.find(f => f.id === filter.id)?.name ?? 'Folder'
        : filter?.kind === 'book'
          ? filter.book
          : filter?.kind === 'books'
            ? 'By book'
            : filter?.kind === 'trash'
              ? 'Recently deleted'
              : filter?.kind === 'checkins'
                ? 'Check-ins'
                : filter?.kind === 'people'
                  ? 'People'
                  : filter?.kind === 'highlights'
                    ? 'Highlights'
                : COLLECTIONS.find(c => c.id === collection)?.label;
  // Pinned entries first, then by when
  const groups = useMemo(() => {
    const pinned = shown.filter(i => meta[i.key]?.pinned);
    const rest = shown.filter(i => !meta[i.key]?.pinned);
    return [...(pinned.length ? [{ label: 'Pinned', items: pinned }] : []), ...groupByDate(rest)];
  }, [shown, meta]);
  const special = filter?.kind === 'books' || filter?.kind === 'trash' || filter?.kind === 'checkins' || filter?.kind === 'people' || filter?.kind === 'highlights';
  const chooseFilter = (f: Filter) => {
    setFilter(f);
    setQuery('');
    setDay(null);
    setOpen(null);
    setPane('list');
  };
  const counts = useMemo(() => Object.fromEntries(COLLECTIONS.map(c => [c.id, inCollection(items, c.id).length])) as Record<CollectionId, number>, [items]);

  // Desktop: something is always open (the newest entry in the collection)
  useEffect(() => {
    if (!desktop || special) return;
    if (open?.type === 'item' && items.some(i => i.key === open.key)) return;
    if (open && open.type !== 'item') return;
    if (collection === 'today') setOpen({ type: 'today' });
    else setOpen(shown[0] ? { type: 'item', key: shown[0].key } : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [desktop, collection, shown.length, items]);

  const chooseCollection = (c: CollectionId) => {
    setCollection(c);
    setFilter(null);
    setDay(null);
    setPrayerFilter('all');
    setQuery('');
    setOpen(c === 'today' ? { type: 'today' } : null);
    setPane('list');
  };
  const openItem = (key: string) => {
    setOpen({ type: 'item', key });
    setPane('page');
  };
  const templates = getExperience().journal.templates;
  const [templateMenu, setTemplateMenu] = useState(false);
  const newEntry = () => {
    if (collection === 'portraits') setOpen({ type: 'new-portrait' });
    else {
      // Created on the first keystroke (an empty new note leaves nothing behind)
      setOpen({ type: 'new-note', id: crypto.randomUUID() });
    }
    setPane('page');
  };

  const openItemObj = open?.type === 'item' ? items.find(i => i.key === open.key) : undefined;
  const afterDelete = () => {
    refresh();
    setOpen(null);
    setPane('list');
  };

  const card = 'neutral-card overflow-hidden';

  // ---- Columns ----
  const sidebar = (
    <nav className={`${card} flex h-full flex-col`} style={MODULE_CARD_STYLE} aria-label="Journal collections">
      <div className="flex items-center justify-between px-4 pt-4 pb-2">
        <h1 className="font-playfair text-[22px] text-foreground">Journal</h1>
      </div>
      <ul className="home-scroll flex-1 overflow-y-auto px-2 pb-3">
        {COLLECTIONS.map(c => {
          const Icon = COLLECTION_ICON[c.id];
          const on = !filter && collection === c.id;
          return (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => chooseCollection(c.id)}
                aria-current={on ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] transition-colors ${on ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-foreground/75 hover:bg-foreground/[0.04]'}`}
              >
                <Icon className={`size-4 shrink-0 ${on ? 'text-[#3977C4] dark:text-[#79A4D8]' : 'text-foreground/50'}`} />
                <span className="flex-1 truncate">{c.label}</span>
                {c.id !== 'today' && counts[c.id] > 0 && <span className="text-[12px] tabular-nums text-foreground/45">{counts[c.id]}</span>}
              </button>
            </li>
          );
        })}
        {(
          [
            ['people', 'People', Users],
            ['checkins', 'Check-ins', CalendarHeart],
            ['highlights', 'Highlights', Highlighter],
            ['books', 'By book', Library],
            ['trash', 'Recently deleted', Trash2],
          ] as const
        ).map(([kind, label, Icon]) => {
          const on = filter?.kind === kind || (kind === 'books' && filter?.kind === 'book');
          return (
            <li key={kind}>
              <button
                type="button"
                onClick={() => chooseFilter({ kind })}
                aria-current={on ? 'page' : undefined}
                className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[14px] transition-colors ${on ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-foreground/75 hover:bg-foreground/[0.04]'}`}
              >
                <Icon className={`size-4 shrink-0 ${on ? 'text-[#3977C4] dark:text-[#79A4D8]' : 'text-foreground/50'}`} />
                <span className="flex-1 truncate">{label}</span>
                {kind === 'trash' && trash.length > 0 && <span className="text-[12px] tabular-nums text-foreground/45">{trash.length}</span>}
                {kind === 'highlights' && highlights.length > 0 && <span className="text-[12px] tabular-nums text-foreground/45">{highlights.length}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <FoldersSection folders={folders} counts={folderCounts} current={filter?.kind === 'folder' ? filter.id : null} onOpen={id => chooseFilter({ kind: 'folder', id })} />
      {tags.length > 0 && (
        <div className="border-t border-foreground/10 px-2 pb-3 pt-2">
          <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Tags</p>
          <ul className="max-h-[30vh] overflow-y-auto">
            {tags.map(t => (
              <li key={t.tag}>
                <button
                  type="button"
                  onClick={() => chooseFilter({ kind: 'tag', tag: t.tag })}
                  aria-current={tag === t.tag ? 'page' : undefined}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-1.5 text-left text-[13px] transition-colors ${tag === t.tag ? 'bg-foreground/[0.08] font-medium text-foreground' : 'text-foreground/70 hover:bg-foreground/[0.04]'}`}
                >
                  <Hash className="size-3.5 text-foreground/45" />
                  <span className="flex-1 truncate">{t.tag}</span>
                  <span className="text-[12px] tabular-nums text-foreground/45">{t.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </nav>
  );

  const list = (
    <section className={`${card} flex h-full flex-col`} style={MODULE_CARD_STYLE} aria-label="Entries">
      <div className="flex items-center gap-2 px-4 pt-4 pb-3">
        {!desktop && (
          <button type="button" onClick={() => setPane('collections')} className="-ml-1 flex items-center gap-0.5 text-[13px] text-foreground/60 hover:text-foreground" aria-label="Collections">
            <ChevronLeft className="size-4" />
          </button>
        )}
        <h2 className="flex-1 truncate text-[16px] font-semibold text-foreground">{heading}</h2>
        {!special && (
        <button
          type="button"
          onClick={newEntry}
          className="flex h-8 items-center gap-1 rounded-full bg-foreground px-3 text-[12px] font-medium text-background hover:opacity-90"
        >
          <Plus className="size-3.5" /> {collection === 'portraits' ? 'New portrait' : 'New'}
        </button>
        )}
        {/* For those who lead: a page laid out for sermon notes or a pastoral conversation */}
        {!special && collection !== 'portraits' && templates.length > 0 && (
          <div className="relative">
            <button type="button" onClick={() => setTemplateMenu(m => !m)} aria-expanded={templateMenu} aria-label="New from a template" title="New from a template" className="flex h-8 items-center gap-1 rounded-full border border-foreground/15 px-2.5 text-[12px] text-foreground/70 hover:bg-foreground/[0.05]">
              <LayoutTemplate className="size-3.5" />
            </button>
            {templateMenu && (
              <div className="absolute right-0 top-full z-30 mt-2 w-64 rounded-2xl border border-foreground/10 bg-background p-1.5 shadow-2xl">
                {templates.map(id => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      const entryId = newFromTemplate(id);
                      setTemplateMenu(false);
                      refresh();
                      openItem(`note:${entryId}`);
                    }}
                    className="block w-full rounded-xl px-3 py-2 text-left hover:bg-foreground/[0.05]"
                  >
                    <span className="block text-[13px] font-medium text-foreground">{TEMPLATES[id].label}</span>
                    <span className="block text-[11px] text-foreground/50">{TEMPLATES[id].hint}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      {!special && (
      <div className="flex items-center gap-2 px-4 pb-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-foreground/35" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Search ${!filter && collection === 'all' ? 'your journal' : heading}`}
            aria-label="Search"
            className="h-9 w-full rounded-full border border-foreground/12 bg-foreground/[0.04] pl-9 pr-8 text-[13px] text-foreground outline-none placeholder:text-foreground/40 focus:border-foreground/30"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-foreground/40 hover:text-foreground" aria-label="Clear search">
              <X className="size-3.5" />
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => setCalendarOpen(o => !o)}
          aria-pressed={calendarOpen || !!day}
          aria-label="Calendar"
          title="Calendar: the days you wrote"
          className={`flex size-9 shrink-0 items-center justify-center rounded-full border transition-colors ${calendarOpen || day ? 'border-transparent bg-foreground text-background' : 'border-foreground/12 text-foreground/60 hover:text-foreground'}`}
        >
          <CalendarRange className="size-4" />
        </button>
      </div>
      )}
      {!special && calendarOpen && <CalendarStrip items={filter ? items : inCollection(items, collection)} day={day} onDay={setDay} />}
      {!filter && collection === 'prayers' && (
        <div className="flex gap-1 px-4 pb-3" role="tablist" aria-label="Prayers">
          {(
            [
              ['all', 'All'],
              ['praying', `Still praying · ${prayerCounts.praying}`],
              ['answered', `Answered · ${prayerCounts.answered}`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={prayerFilter === id}
              onClick={() => setPrayerFilter(id)}
              className={`rounded-full px-3 py-1 text-[12px] transition-colors ${prayerFilter === id ? 'bg-foreground text-background' : 'text-foreground/65 hover:bg-foreground/[0.06]'}`}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {backupNote && items.length > 0 && (
        <div role="note" className="mx-4 mb-3 flex items-start gap-2 rounded-xl border border-foreground/10 bg-foreground/[0.03] px-3 py-2.5">
          <p className="flex-1 text-[12.5px] leading-snug text-foreground/70">
            Your journal is kept on this device. Download a backup from{' '}
            <button type="button" onClick={() => navigate('/settings')} className="font-medium text-foreground underline underline-offset-2">
              Settings
            </button>{' '}
            now and then, so nothing is lost if you clear your browser or change devices.
          </p>
          <button type="button" onClick={dismissBackupNote} aria-label="Dismiss" className="-mr-1 rounded-full p-0.5 text-foreground/45 hover:text-foreground">
            <X className="size-3.5" />
          </button>
        </div>
      )}
      <div className="home-scroll flex-1 overflow-y-auto px-2 pb-3">
        {filter?.kind === 'books' ? (
          <BookPicker items={items} onPick={book => chooseFilter({ kind: 'book', book })} />
        ) : filter?.kind === 'trash' ? (
          <TrashList trash={trash} />
        ) : filter?.kind === 'highlights' ? (
          <HighlightsList
            selected={highlightId}
            onSelect={id => {
              setHighlightId(id);
              setPane('page');
            }}
          />
        ) : filter?.kind === 'people' ? (
          <PeopleList
            selected={personId}
            onSelect={id => {
              setPersonId(id);
              setPane('page');
            }}
          />
        ) : filter?.kind === 'checkins' ? (
          <CheckInsList
            selected={checkWeek}
            onSelect={id => {
              setCheckWeek(id);
              setPane('page');
            }}
            onMonth={() => setMonthOpen(true)}
            onCheckIn={() => setWeeklyOpen(true)}
          />
        ) : null}
        {!special && collection === 'today' && !filter && (
          <button
            type="button"
            onClick={() => {
              setOpen({ type: 'today' });
              setPane('page');
            }}
            className={`mb-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors ${open?.type === 'today' ? 'bg-foreground/[0.08]' : 'hover:bg-foreground/[0.04]'}`}
          >
            <Sun className="size-4 text-[#3977C4] dark:text-[#79A4D8]" />
            <span className="text-[14px] font-medium text-foreground">Today’s page</span>
          </button>
        )}
        {special ? null : shown.length === 0 ? (
          <>
          <p className="px-3 py-6 text-center text-[13px] leading-relaxed text-foreground/50">
            {query
              ? 'Nothing matches your search.'
              : day
                ? 'Nothing written on that day here.'
                : filter?.kind === 'folder'
                  ? 'Move entries here from the folder menu at the top of any page.'
              : collection === 'portraits'
                ? 'When a passage shows you something about who God is, write it here.'
                : collection === 'prayers'
                  ? 'Type “/” in any entry and choose Prayer. Mark it answered when God answers, and it gathers here.'
                  : open?.type === 'today'
                    ? 'Nothing else written today yet.'
                    : 'Nothing here yet. Today’s prompt is a good place to start.'}
          </p>
          {/* Somewhere to begin: today's prompt (unless today's page, which has it, is already open) */}
          {!query && !day && !filter && collection !== 'portraits' && collection !== 'prayers' && open?.type !== 'today' && (
            <JournalPrompt
              className="mx-2"
              onWrite={prompt => {
                setOpen({ type: 'today', prompt });
                setPane('page');
              }}
            />
          )}
          </>
        ) : (
          groups.map(g => (
            <div key={g.label} className="mb-2">
              <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">{g.label}</p>
              <ul>
                {g.items.map(item => (
                  <li key={item.key}>
                    <EntryRow item={item} on={open?.type === 'item' && open.key === item.key} onOpen={() => openItem(item.key)} showKind={!!filter || collection === 'all' || collection === 'today'} pinned={!!meta[item.key]?.pinned} />
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  );

  const page = (
    <section className={`${card} flex h-full flex-col`} style={MODULE_CARD_STYLE} aria-label="Page">
      {!desktop && (
        <div className="flex items-center px-3 pt-3">
          <button type="button" onClick={() => setPane('list')} className="flex items-center gap-1 text-[13px] text-foreground/60 hover:text-foreground">
            <ChevronLeft className="size-4" /> {heading}
          </button>
        </div>
      )}
      <div className="home-scroll flex-1 overflow-y-auto">
        {(() => {
          const k = open?.type === 'item' ? open.key : open?.type === 'today' ? `note:${todayPageId()}` : open?.type === 'new-note' ? `note:${open.id}` : null;
          return k && (open?.type !== 'item' || openItemObj) ? <PageToolbar itemKey={k} pinned={!!meta[k]?.pinned} folder={meta[k]?.folder} folders={folders} /> : null;
        })()}
        {filter?.kind === 'highlights' ? (
          <HighlightDetail
            id={highlightId}
            onRemoved={() => {
              setHighlightId(null);
              setPane('list');
            }}
          />
        ) : filter?.kind === 'people' ? (
          <PersonDetail id={personId} onRemoved={() => setPersonId(null)} />
        ) : filter?.kind === 'checkins' ? (
          <CheckInDetail id={checkWeek} />
        ) : open?.type === 'today' ? (
          <NoteEditor
            key={`${todayPageId()}${open.prompt ? `:${open.prompt}` : ''}`}
            id={todayPageId()}
            defaultTitle={new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            onChanged={refresh}
            onDeleted={afterDelete}
            autoFocus
            showPrompt
            startPrompt={open.prompt}
          />
        ) : open?.type === 'new-note' ? (
          <NoteEditor key={open.id} id={open.id} onChanged={refresh} onDeleted={afterDelete} autoFocus />
        ) : open?.type === 'new-portrait' ? (
          <NewPortrait
            onSaved={id => {
              refresh();
              setOpen({ type: 'item', key: `portrait:${id}` });
            }}
            onCancel={() => setOpen(null)}
          />
        ) : openItemObj ? (
          <JournalPage item={openItemObj} lessonData={lessonData} onChanged={refresh} onDeleted={afterDelete} />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-8 text-center">
            <BookOpen className="size-8 text-foreground/25" />
            <p className="text-[14px] text-foreground/55">Choose an entry, or start a new one.</p>
            <button type="button" onClick={newEntry} className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background">
              {collection === 'portraits' ? 'New portrait' : 'New entry'}
            </button>
          </div>
        )}
      </div>
    </section>
  );

  const linkCtx = { entries: items.map(i => ({ key: i.key, title: i.title })), open: openItem };
  const overlays = (
    <>
      {monthOpen && <CheckInMonth onClose={() => setMonthOpen(false)} />}
      {weeklyOpen && <WholenessCheckIn onClose={() => setWeeklyOpen(false)} />}
    </>
  );
  if (!desktop) {
    return (
      <JournalLinksContext.Provider value={linkCtx}>
        <div className="h-full p-3 pb-20">{pane === 'collections' ? sidebar : pane === 'list' ? list : page}</div>
        {overlays}
      </JournalLinksContext.Provider>
    );
  }
  return (
    <JournalLinksContext.Provider value={linkCtx}>
      <div className="flex h-full gap-4 px-4 pb-4 pt-3">
        <div className="w-[230px] shrink-0">{sidebar}</div>
        <div className="w-[340px] shrink-0">{list}</div>
        <div className="min-w-0 flex-1">{page}</div>
      </div>
      {overlays}
    </JournalLinksContext.Provider>
  );
}

function EntryRow({ item, on, onOpen, showKind, pinned }: { item: JournalItem; on: boolean; onOpen: () => void; showKind: boolean; pinned?: boolean }) {
  const Icon = KIND_ICON[item.kind];
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-current={on ? 'true' : undefined}
      className={`relative flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left transition-colors ${on ? 'bg-foreground/[0.08]' : 'hover:bg-foreground/[0.04]'}`}
    >
      {on && <span aria-hidden className="absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-r-full bg-[#3977C4] dark:bg-[#79A4D8]" />}
      <span className="flex items-baseline justify-between gap-2">
        <span className="flex min-w-0 items-center gap-1.5">
          {pinned && <Pin className="size-3 shrink-0 text-foreground/50" aria-label="Pinned" />}
          <span className="truncate text-[14px] font-medium text-foreground">{item.title}</span>
        </span>
        <span className="shrink-0 text-[11px] tabular-nums text-foreground/45">{listTime(item.updatedAt)}</span>
      </span>
      {item.preview && <span className="line-clamp-2 text-[12.5px] leading-snug text-foreground/60">{item.preview}</span>}
      {(showKind || item.passage || item.prayers.praying + item.prayers.answered > 0) && (
        <span className="mt-1 flex flex-wrap items-center gap-1.5">
          {showKind && (
            <span className="flex items-center gap-1 text-[11px] text-foreground/50">
              <Icon className="size-3" /> {KIND_LABEL[item.kind]}
            </span>
          )}
          {item.passage && <span className="rounded-full border border-foreground/12 px-2 py-0.5 text-[11px] text-foreground/65">{item.passage}</span>}
          {item.prayers.praying + item.prayers.answered > 0 && (
            <span className="flex items-center gap-1 text-[11px] text-foreground/55">
              <HandHeart className="size-3" />
              {[item.prayers.praying && `${item.prayers.praying} praying`, item.prayers.answered && `${item.prayers.answered} answered`].filter(Boolean).join(' · ')}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
