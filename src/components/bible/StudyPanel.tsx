import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ScholarsPanel, ScholarsIcon } from '@/components/scholars/ScholarQuestions';
import { ThreadsPanel } from '@/components/patterns/ThreadsPanel';
import { NotebookText, Link2, Asterisk, Map as MapIcon, Sparkles, ChevronDown, ChevronLeft, ChevronRight, ArrowRight, ArrowUpRight, Loader2, X, BookOpenCheck, Languages, History, Waypoints } from 'lucide-react';
import { SettingPanel } from '@/components/timewalk/SettingPanel';
import { OriginalPanel } from '@/components/original/OriginalPanel';
import type { OriginalWord } from '@/lib/originalLanguage';
import { ChapterMap } from './ChapterMap';
import { BIBLE_BOOKS, fetchPassage, type BibleReference } from '@/lib/bibleApi';
import {
  type ChapterNotes,
  type CommentarySource,
  type CrossRef,
  type Footnote,
  type VerseCrossRefs,
  COMMENTARY_SOURCES,
  crossRefToReference,
  fetchBookIntroduction,
  fetchChapterNotes,
  fetchCrossRefs,
  fetchFootnotes,
} from '@/lib/studyResources';

/** 'tools' is the list of study tools; the others are one tool open, or Sophia */
export type StudyTab = 'tools' | 'guided' | 'teaching' | 'scholars' | 'threads' | 'notes' | 'crossrefs' | 'footnotes' | 'original' | 'places' | 'setting' | 'sophia';
type ToolId = Exclude<StudyTab, 'tools' | 'guided' | 'teaching' | 'sophia'>;

interface StudyPanelProps {
  book: string;
  chapter: number;
  /** Verse the reader last tapped; notes and cross-refs scroll to it */
  focusVerse: number | null;
  tab: StudyTab;
  onTabChange: (tab: StudyTab) => void;
  /** Open a reference in the reader */
  onGoToReference: (ref: BibleReference) => void;
  /** Start a guided study of this chapter (the Study page; used where `guided` isn't given) */
  onStartStudy?: () => void;
  /** The guided study, worked through in this pane */
  guided?: ReactNode;
  /** Let Sophia walk you through this passage (notes alongside the text) */
  onWalkthrough?: () => void;
  /** A walkthrough is open now (its passage, e.g. "Romans 8:28–30") */
  walkthroughLabel?: string | null;
  /** Behind the Text with Sophia, taught in this pane */
  teaching?: ReactNode;
  /** Rendered in the Sophia tab (omit to hide the tab, e.g. on mobile) */
  sophia?: ReactNode;
  /** Ask Sophia a question (e.g. "Why do these translations differ?") */
  onAskSophia?: (prompt: string) => void;
  /** Start a word study of an original-language word */
  onStudyWord?: (word: OriginalWord, verse: number) => void;
  onClose?: () => void;
}

const TOOLS: { id: ToolId; label: string; icon: typeof NotebookText }[] = [
  { id: 'crossrefs', label: 'Cross-references', icon: Link2 },
  { id: 'threads', label: 'Threads', icon: Waypoints },
  { id: 'original', label: 'Original words', icon: Languages },
  { id: 'notes', label: 'Study notes', icon: NotebookText },
  { id: 'footnotes', label: 'Footnotes', icon: Asterisk },
  { id: 'setting', label: 'Setting', icon: History },
  { id: 'places', label: 'Places', icon: MapIcon },
  { id: 'scholars', label: 'Where scholars differ', icon: ScholarsIcon },
];

// Small hook: load async data keyed by deps, with loading + error state
function useAsync<T>(load: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: boolean }>({
    data: null,
    loading: true,
    error: false,
  });
  useEffect(() => {
    let cancelled = false;
    setState({ data: null, loading: true, error: false });
    load()
      .then(data => !cancelled && setState({ data, loading: false, error: false }))
      .catch(() => !cancelled && setState({ data: null, loading: false, error: true }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function StudyPanel({
  book,
  chapter,
  focusVerse,
  tab,
  onTabChange,
  onGoToReference,
  onStartStudy,
  guided,
  onWalkthrough,
  walkthroughLabel,
  teaching,
  sophia,
  onAskSophia,
  onStudyWord,
  onClose,
}: StudyPanelProps) {
  const inSophia = tab === 'sophia' && !!sophia;
  const inGuided = tab === 'guided' && !!guided;
  const inTeaching = tab === 'teaching' && !!teaching;
  // The Study side remembers where it was (a tool, or the guided study) for when they come back from Sophia
  const lastStudy = useRef<StudyTab>('tools');
  if (tab !== 'sophia') lastStudy.current = tab;
  const chapterName = `${one(book)} ${chapter}`;
  const tool = TOOLS.find(t => t.id === tab);

  return (
    <div className="h-full flex flex-col font-sans">
      {/* Header: where you are, and two modes (study it yourself, or talk it over with Sophia) */}
      <div className="px-4 pt-3 pb-3 border-b border-border/30">
        {/* The phone's study sheet has no toggle, so it names the chapter instead */}
        {!sophia && (
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate font-serif text-base text-foreground/90">
            {chapterName}
            {focusVerse ? <span className="text-foreground/45"> · v. {focusVerse}</span> : null}
          </p>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="h-8 w-8 shrink-0 rounded-full flex items-center justify-center text-foreground/50 hover:text-foreground hover:bg-foreground/[0.05]"
              aria-label="Close study panel"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        )}
        {sophia && (
          <div data-tour-id="study-toggle" className="grid grid-cols-2 rounded-full bg-foreground/[0.06] p-0.5 text-[13px]" role="tablist">
            {(
              [
                { id: 'study', label: 'Study', icon: BookOpenCheck, on: !inSophia, go: () => onTabChange(lastStudy.current) },
                { id: 'sophia', label: 'Sophia', icon: Sparkles, on: inSophia, go: () => onTabChange('sophia') },
              ] as const
            ).map(m => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={m.on}
                onClick={m.on && m.id === 'study' ? () => onTabChange('tools') : m.go}
                className={`flex h-8 items-center justify-center gap-1.5 rounded-full transition-colors ${
                  m.on ? 'bg-background text-foreground shadow-sm dark:bg-foreground/[0.12]' : 'text-foreground/55 hover:text-foreground/85'
                }`}
              >
                <m.icon className="w-3.5 h-3.5" aria-hidden />
                {m.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Body */}
      {inSophia ? (
        <div className="flex-1 min-h-0">{sophia}</div>
      ) : inTeaching ? (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Back to the tools (the teaching keeps your place; its card shows it's in progress) */}
          <div className="flex items-center px-2 py-1.5 border-b border-border/20">
            <button
              type="button"
              onClick={() => onTabChange('tools')}
              className="flex items-center gap-1 rounded-full px-2 h-8 text-[13px] text-foreground/60 hover:text-foreground hover:bg-foreground/[0.05]"
            >
              <ChevronLeft className="w-4 h-4" /> Study tools
            </button>
          </div>
          {teaching}
        </div>
      ) : inGuided ? (
        <div className="flex-1 min-h-0 flex flex-col">
          <div className="flex items-center px-2 py-1.5 border-b border-border/20">
            <button
              type="button"
              data-tour-id="study-tools-back"
              onClick={() => onTabChange('tools')}
              className="flex items-center gap-1 rounded-full px-2 h-8 text-[13px] text-foreground/60 hover:text-foreground hover:bg-foreground/[0.05]"
            >
              <ChevronLeft className="w-4 h-4" /> Study tools
            </button>
          </div>
          {guided}
        </div>
      ) : !tool ? (
        <ToolList
          book={book}
          chapter={chapter}
          focusVerse={focusVerse}
          onOpen={onTabChange}
          onStartStudy={guided ? () => onTabChange('guided') : onStartStudy}
          onWalkthrough={walkthroughLabel && teaching ? () => onTabChange('teaching') : onWalkthrough}
          walkthroughLabel={walkthroughLabel}
        />
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* One tool open: a way back to the list */}
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 border-b border-border/20">
            <button
              type="button"
              onClick={() => onTabChange('tools')}
              className="flex items-center gap-1 rounded-full px-2 h-8 text-[13px] text-foreground/60 hover:text-foreground hover:bg-foreground/[0.05]"
            >
              <ChevronLeft className="w-4 h-4" /> Study tools
            </button>
            <span className="flex items-center gap-1.5 pr-2 text-[13px] font-medium text-foreground/85">
              <tool.icon className="w-3.5 h-3.5 text-foreground/50" aria-hidden />
              {tool.label}
            </span>
          </div>
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-4">
            {tab === 'notes' && <NotesTab book={book} chapter={chapter} focusVerse={focusVerse} />}
            {tab === 'crossrefs' && (
              <CrossRefsTab book={book} chapter={chapter} focusVerse={focusVerse} onGoToReference={onGoToReference} />
            )}
            {tab === 'footnotes' && <FootnotesTab book={book} chapter={chapter} focusVerse={focusVerse} />}
            {tab === 'original' && (
              <OriginalPanel
                book={book}
                chapter={chapter}
                verse={focusVerse}
                onGoTo={onGoToReference}
                onAskSophia={onAskSophia}
                onStudyWord={onStudyWord}
              />
            )}
            {tab === 'setting' && (
              <SettingPanel book={book} chapter={chapter} onGoToReference={onGoToReference} onAskSophia={onAskSophia} />
            )}
            {tab === 'threads' && <ThreadsPanel book={book} chapter={chapter} focusVerse={focusVerse} onGoToReference={onGoToReference} />}
            {tab === 'scholars' && <ScholarsPanel book={book} chapter={chapter} focusVerse={focusVerse} />}
            {tab === 'places' && (
              <ChapterMap
                book={book}
                chapter={chapter}
                onGoToVerse={(ch, v) => onGoToReference({ book, chapter: ch, verse: v })}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ============ The tool list ============

/** One chapter of Psalms is a psalm */
const one = (book: string) => (book === 'Psalms' ? 'Psalm' : book);

/** Each study tool as a row that says what's in it for this verse, before you open it */
function ToolList({
  book,
  chapter,
  focusVerse,
  onOpen,
  onStartStudy,
  onWalkthrough,
  walkthroughLabel,
}: {
  book: string;
  chapter: number;
  focusVerse: number | null;
  onOpen: (tab: StudyTab) => void;
  onStartStudy?: () => void;
  onWalkthrough?: () => void;
  walkthroughLabel?: string | null;
}) {
  const refs = useAsync<VerseCrossRefs[]>(() => fetchCrossRefs(book, chapter), [book, chapter]);
  const notes = useAsync<Footnote[]>(() => fetchFootnotes(book, chapter), [book, chapter]);
  const greek = BIBLE_BOOKS.find(b => b.name === book)?.testament === 'NT';
  const v = focusVerse;

  const refCount = (() => {
    if (!refs.data) return null;
    const verses = v ? refs.data.filter(r => r.verse === v) : refs.data;
    return verses.reduce((n, r) => n + r.groups.reduce((m, g) => m + g.refs.length, 0), 0);
  })();
  const footCount = notes.data ? (v ? notes.data.filter(f => f.verse === v) : notes.data).length : null;
  const scope = v ? `v. ${v}` : `${one(book)} ${chapter}`;

  const preview: Record<ToolId, string> = {
    crossrefs: refCount === null ? 'Where else Scripture says this' : refCount ? `${refCount} passage${refCount === 1 ? '' : 's'} that echo ${scope}` : `None for ${scope}`,
    original: `The ${greek ? 'Greek' : 'Hebrew'} words behind ${scope}`,
    notes: `Commentary on ${scope}`,
    footnotes: footCount === null ? 'Translation notes' : footCount ? `${footCount} translation note${footCount === 1 ? '' : 's'} on ${scope}` : `None for ${scope}`,
    setting: `When and why ${book} was written`,
    places: `Where ${one(book)} ${chapter} happens, on a map`,
    threads: `Where ${scope} reaches across the whole story`,
    scholars: v ? `Open questions on v. ${v}, and in ${one(book)} ${chapter}` : `Open questions and debates in ${one(book)} ${chapter}`,
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2">
      {/* Two ways to study the passage: be walked through it, or work through it yourself */}
      {(onWalkthrough || onStartStudy) && (
        <div className="px-1 pt-1 pb-3">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Two ways to study {scope}</p>
          <div className="flex flex-col gap-2">
            {onWalkthrough && (
              <button
                type="button"
                data-tour-id="study-behind-the-text"
                onClick={onWalkthrough}
                aria-current={walkthroughLabel ? 'step' : undefined}
                className={`group flex w-full items-start gap-3 rounded-2xl border px-3.5 py-3.5 text-left transition-colors ${
                  walkthroughLabel ? 'border-[#3977C4]/60 bg-[#3977C4]/[0.08] hover:bg-[#3977C4]/[0.12]' : 'border-border/50 bg-foreground/[0.03] hover:bg-foreground/[0.06]'
                }`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.08] text-foreground/75">
                  <Sparkles className="w-4 h-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground/90">Behind the Text with Sophia</span>
                  {walkthroughLabel ? (
                    <span className="block text-xs leading-relaxed text-foreground/65">
                      <span className="font-semibold uppercase tracking-[0.1em] text-[#3977C4] dark:text-[#79A4D8]">In progress</span> · {walkthroughLabel}. Tap to continue.
                    </span>
                  ) : (
                    <span className="block text-xs leading-relaxed text-foreground/55">Sophia teaches you through the passage: the setting, the original words, the cross-references and the notes, then what it shows of God. Read or listen, about 8 minutes.</span>
                  )}
                </span>
                {!walkthroughLabel && <ArrowRight className="mt-2.5 w-4 h-4 shrink-0 text-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/70" />}
              </button>
            )}
            {onStartStudy && (
              <button
                data-tour-id="study-guided"
                type="button"
                onClick={onStartStudy}
                className="group flex w-full items-start gap-3 rounded-2xl border border-border/50 bg-foreground/[0.03] px-3.5 py-3.5 text-left transition-colors hover:bg-foreground/[0.06]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background">
                  <BookOpenCheck className="w-4 h-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium text-foreground/90">Study it yourself</span>
                  <span className="block text-xs leading-relaxed text-foreground/55">Pick a study method and go step by step, in your own words. 10–15 minutes.</span>
                </span>
                <ArrowRight className="mt-2.5 w-4 h-4 shrink-0 text-foreground/40 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/70" />
              </button>
            )}
          </div>
        </div>
      )}
      <p className="px-3 pt-2 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Look closer</p>
      {!v && <p className="px-3 pb-1 text-xs text-foreground/45">Tap a verse in the text to study it here.</p>}
      <ul data-tour-id="study-tools" className="flex flex-col">
        {TOOLS.map(t => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => onOpen(t.id)}
              className="group flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left hover:bg-foreground/[0.04] transition-colors"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-foreground/65">
                <t.icon className="w-4 h-4" aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium text-foreground/90">{t.label}</span>
                <span className="block truncate text-xs text-foreground/50">{preview[t.id]}</span>
              </span>
              <ChevronRight className="w-4 h-4 shrink-0 text-foreground/30 transition-transform group-hover:translate-x-0.5 group-hover:text-foreground/60" />
            </button>
          </li>
        ))}
      </ul>

    </div>
  );
}

// ============ Shared pieces ============

function Loading() {
  return (
    <div className="flex items-center gap-2 text-sm text-foreground/45 py-6 justify-center">
      <Loader2 className="w-4 h-4 animate-spin" /> Loading…
    </div>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="text-sm text-foreground/50 py-4">{children}</p>;
}

function ErrorNote() {
  return <p className="text-sm text-foreground/50 py-4">This couldn&rsquo;t be loaded. Check your connection and try again.</p>;
}

function Credit({ children }: { children: ReactNode }) {
  return <p className="mt-6 text-[11px] leading-relaxed text-foreground/35">{children}</p>;
}

/** Scroll the focused verse's block into view when it changes. */
function useScrollToVerse(focusVerse: number | null, ready: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ready || !focusVerse || !containerRef.current) return;
    // Find the last block that starts at or before the focused verse
    const blocks = Array.from(containerRef.current.querySelectorAll<HTMLElement>('[data-note-verse]'));
    const target = blocks.filter(b => Number(b.dataset.noteVerse) <= focusVerse).pop();
    target?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [focusVerse, ready]);
  return containerRef;
}

/** Which block "covers" the focused verse: the last one starting at or before it. */
function coveringVerse(starts: number[], focusVerse: number | null): number | null {
  if (!focusVerse) return null;
  const before = starts.filter(v => v <= focusVerse);
  return before.length ? before[before.length - 1] : null;
}

// ============ Notes ============

function NotesTab({ book, chapter, focusVerse }: { book: string; chapter: number; focusVerse: number | null }) {
  const [source, setSource] = useState<CommentarySource>('tyndale');
  const [introOpen, setIntroOpen] = useState(false);
  const notes = useAsync<ChapterNotes>(() => fetchChapterNotes(book, chapter, source), [book, chapter, source]);
  const intro = useAsync<string | undefined>(() => fetchBookIntroduction(book), [book]);
  const containerRef = useScrollToVerse(focusVerse, !notes.loading);
  const active = coveringVerse(notes.data?.notes.map(n => n.verse) ?? [], focusVerse);

  return (
    <div ref={containerRef}>
      <div className="inline-flex rounded-full border border-border/50 p-0.5 text-xs mb-4">
        {COMMENTARY_SOURCES.map(s => (
          <button
            key={s.id}
            type="button"
            onClick={() => setSource(s.id)}
            className={`rounded-full px-3 py-1 transition-colors ${
              source === s.id ? 'bg-foreground/[0.08] text-foreground' : 'text-foreground/50 hover:text-foreground/80'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {source === 'tyndale' && intro.data && (
        <div className="mb-5 rounded-xl border border-border/40 bg-foreground/[0.02]">
          <button
            type="button"
            onClick={() => setIntroOpen(o => !o)}
            className="w-full flex items-center justify-between px-3.5 py-2.5 text-sm text-foreground/75"
          >
            About {book}
            <ChevronDown className={`w-4 h-4 transition-transform ${introOpen ? 'rotate-180' : ''}`} />
          </button>
          {introOpen && (
            <p className="px-3.5 pb-3.5 text-sm leading-relaxed text-foreground/65 whitespace-pre-line">{intro.data}</p>
          )}
        </div>
      )}

      {notes.loading && <Loading />}
      {notes.error && <ErrorNote />}
      {notes.data && notes.data.introduction && (
        <p className="mb-5 text-sm leading-relaxed text-foreground/65 italic">{notes.data.introduction}</p>
      )}
      {notes.data && notes.data.notes.length === 0 && <Empty>No notes for this chapter.</Empty>}
      {notes.data && notes.data.notes.length > 0 && (
        <div className="space-y-4">
          {notes.data.notes.map(n => (
            <NoteBlock key={`${source}-${n.verse}`} verse={n.verse} paragraphs={n.paragraphs} active={active === n.verse} long={source === 'matthew-henry'} />
          ))}
        </div>
      )}
      <Credit>{COMMENTARY_SOURCES.find(s => s.id === source)?.credit} · via the Free Use Bible API</Credit>
    </div>
  );
}

function NoteBlock({ verse, paragraphs, active, long }: { verse: number; paragraphs: string[]; active: boolean; long: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const clamp = long && !expanded && paragraphs.join(' ').length > 600;
  const shown = clamp ? paragraphs.slice(0, 2) : paragraphs;
  return (
    <div
      data-note-verse={verse}
      className={`rounded-xl px-3 py-2.5 -mx-3 transition-colors scroll-mt-2 ${active ? 'bg-hl-green/10' : ''}`}
    >
      <p className="text-xs font-medium text-foreground/45 mb-1">v. {verse}</p>
      <div className="space-y-2">
        {shown.map((p, i) => {
          // Sub-notes start with their own reference, e.g. "3:16-21 might be…"
          const m = p.match(/^(\d+:\d+(?:-\d+)?)\s+(.*)$/s);
          return (
            <p key={i} className="text-sm leading-relaxed text-foreground/75">
              {m ? (
                <>
                  <span className="font-medium text-foreground/55">{m[1].replace('-', '–')}</span> {m[2]}
                </>
              ) : (
                p
              )}
            </p>
          );
        })}
      </div>
      {clamp && (
        <button type="button" onClick={() => setExpanded(true)} className="mt-1.5 text-xs text-foreground/50 hover:text-foreground/80 underline underline-offset-2">
          Read more
        </button>
      )}
    </div>
  );
}

// ============ Cross-references ============

function CrossRefsTab({
  book,
  chapter,
  focusVerse,
  onGoToReference,
}: {
  book: string;
  chapter: number;
  focusVerse: number | null;
  onGoToReference: (ref: BibleReference) => void;
}) {
  const refs = useAsync<VerseCrossRefs[]>(() => fetchCrossRefs(book, chapter), [book, chapter]);
  const containerRef = useScrollToVerse(focusVerse, !refs.loading);

  return (
    <div ref={containerRef}>
      {!focusVerse && <p className="text-xs text-foreground/45 mb-4">Tap a verse in the text to jump to its cross-references.</p>}
      {refs.loading && <Loading />}
      {refs.error && <ErrorNote />}
      {refs.data && refs.data.length === 0 && <Empty>No cross-references for this chapter.</Empty>}
      {refs.data && refs.data.length > 0 && (
        <div className="space-y-4">
          {refs.data.map(v => (
            <div
              key={v.verse}
              data-note-verse={v.verse}
              className={`rounded-xl px-3 py-2.5 -mx-3 transition-colors scroll-mt-2 ${focusVerse === v.verse ? 'bg-hl-green/10' : ''}`}
            >
              <p className="text-xs font-medium text-foreground/45 mb-1.5">v. {v.verse}</p>
              <div className="space-y-2">
                {v.groups.map((g, i) => (
                  <div key={i}>
                    {g.keyword && <p className="text-xs italic text-foreground/55 mb-1">{g.keyword}</p>}
                    <CrossRefChips refs={g.refs} onGoToReference={onGoToReference} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <Credit>Treasury of Scripture Knowledge (public domain) · via the Free Use Bible API</Credit>
    </div>
  );
}

function CrossRefChips({ refs, onGoToReference }: { refs: CrossRef[]; onGoToReference: (ref: BibleReference) => void }) {
  const [open, setOpen] = useState<CrossRef | null>(null);
  return (
    <div>
      <div className="flex flex-wrap gap-1">
        {refs.map((r, i) => {
          const isOpen = open === r;
          return (
            <button
              key={`${r.label}-${i}`}
              type="button"
              onClick={() => setOpen(isOpen ? null : r)}
              className={`rounded-full border px-2 py-0.5 text-[11px] transition-colors ${
                isOpen
                  ? 'border-foreground/40 bg-foreground/[0.06] text-foreground'
                  : 'border-border/50 text-foreground/65 hover:text-foreground hover:bg-foreground/[0.04]'
              }`}
            >
              {r.label}
            </button>
          );
        })}
      </div>
      {open && <RefPreview ref_={open} onOpen={() => onGoToReference(crossRefToReference(open))} />}
    </div>
  );
}

function RefPreview({ ref_, onOpen }: { ref_: CrossRef; onOpen: () => void }) {
  const passage = useAsync(() => fetchPassage({ book: ref_.book, chapter: ref_.chapter }, { translation: 'BSB' }), [ref_.book, ref_.chapter]);
  const verses = passage.data?.verses.filter(v =>
    ref_.verse === undefined ? v.number <= 3 : v.number >= ref_.verse && v.number <= (ref_.endVerse ?? ref_.verse)
  );
  return (
    <div className="mt-2 rounded-xl border border-border/40 bg-card/60 px-3 py-2.5">
      {passage.loading && <Loader2 className="w-3.5 h-3.5 animate-spin text-foreground/40" />}
      {passage.error && <p className="text-xs text-foreground/50">Couldn&rsquo;t load this passage.</p>}
      {verses && (
        <p className="font-serif text-sm leading-relaxed text-foreground/80">
          {verses.map(v => (
            <span key={v.number}>
              <sup className="text-[9px] text-foreground/40 mr-0.5">{v.number}</sup>
              {v.text}{' '}
            </span>
          ))}
          {ref_.verse === undefined && '…'}
          <span className="ml-1 text-[10px] text-foreground/35">BSB</span>
        </p>
      )}
      <button type="button" onClick={onOpen} className="mt-1.5 inline-flex items-center gap-1 text-xs text-foreground/55 hover:text-foreground">
        Open {ref_.label} <ArrowUpRight className="w-3 h-3" />
      </button>
    </div>
  );
}

// ============ Footnotes ============

function FootnotesTab({ book, chapter, focusVerse }: { book: string; chapter: number; focusVerse: number | null }) {
  const notes = useAsync<Footnote[]>(() => fetchFootnotes(book, chapter), [book, chapter]);
  const containerRef = useScrollToVerse(focusVerse, !notes.loading);
  return (
    <div ref={containerRef}>
      {notes.loading && <Loading />}
      {notes.error && <ErrorNote />}
      {notes.data && notes.data.length === 0 && <Empty>No footnotes for this chapter.</Empty>}
      {notes.data && notes.data.length > 0 && (
        <ul className="space-y-2.5">
          {notes.data.map((f, i) => (
            <li
              key={i}
              data-note-verse={f.verse}
              className={`rounded-lg px-3 py-2 -mx-3 text-sm leading-relaxed transition-colors scroll-mt-2 ${focusVerse === f.verse ? 'bg-hl-green/10' : ''}`}
            >
              <span className="text-xs font-medium text-foreground/45 mr-2">v. {f.verse}</span>
              <span className="text-foreground/75">{f.text}</span>
            </li>
          ))}
        </ul>
      )}
      <Credit>Translation footnotes from the Berean Standard Bible (public domain) · via the Free Use Bible API</Credit>
    </div>
  );
}
