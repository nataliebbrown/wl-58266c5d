import { useState, useEffect, useCallback, useRef, useLayoutEffect } from 'react';
import { getConnections, strongVerses } from '@/lib/patterns/data';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ChevronDown, Type, Sparkles, NotebookText, NotebookPen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { VerseText } from './VerseText';
import { SectionHeading } from './SectionHeading';
import { HighlightBar } from './HighlightBar';
import {
  type BibleReference,
  type BiblePassage,
  type BibleVerse,
  fetchPassage,
  getBook,
  addToReadingHistory,
  OT_BOOKS,
  NT_BOOKS,
} from '@/lib/bibleApi';
import { getHighlightsForChapter, type VerseHighlight } from '@/lib/highlights';
import { PortraitCaptureForm } from '@/components/portraits/PortraitCaptureForm';
import { useNavigate } from 'react-router-dom';
import type { MeditateLocationState } from '@/lib/meditation/storage';
import type { Discovery } from '@/lib/home/discoveries';
import { markChapterRead } from '@/lib/today/readChapter';
import { PrayingHands } from '@/components/icons/PrayingHands';
import {
  AnnotationOverlay,
  DiscoveryGuide,
  focusRange,
  marksFor,
  type MarkId,
  type ReaderAnnotation,
} from '@/components/discovery/Annotations';

// ============ Types ============

interface ReadingViewProps {
  reference: BibleReference;
  onNavigate: (ref: BibleReference) => void;
  onAskSophia: (verse: BibleVerse, reference: BibleReference) => void;
  /** When provided, each chapter ends with a "What does this reveal about God?" reflection card. */
  onReflectOnChapter?: (book: string, chapter: number) => void;
  /** Read vs. study mode toggle (shown when provided) */
  mode?: BibleMode;
  onModeChange?: (mode: BibleMode) => void;
  /** Tapped verse (null when deselected) — study mode follows it */
  onVerseFocus?: (chapter: number, verse: number | null) => void;
  /** Chapter currently at the top of the reader */
  onVisibleChapterChange?: (chapter: number) => void;
  /** A guided study's chosen verse: marked in the text for as long as the study is open */
  studyVerse?: { chapter: number; verse: number } | null;
  /** Bump to clear the selected verse from outside */
  clearSelection?: number;
  /** Mobile: open the study panel */
  onOpenStudyPanel?: () => void;
  /** Pause to pray before reading */
  onPray?: () => void;
  /** Notes on this chapter, floating over the page (study mode) */
  onToggleNotes?: () => void;
  notesOpen?: boolean;
  /** Study mode: open the Threads tool on a verse (from the reader's "connects to" hint) */
  onShowThreads?: (chapter: number, verse: number) => void;
  compact?: boolean;
  /** First discovery: drawn on top of this chapter (read in the BSB) */
  annotation?: ReaderAnnotation;
  /** Highlight menu's Discovery button */
  onDiscover?: (ref: { book: string; chapter: number; verse: number }) => void;
  /** While Sophia writes a discovery: keep these verses clear and blur the rest */
  pendingFocus?: { chapter: number; start: number; end: number } | null;
}

export type BibleMode = 'read' | 'study';

/** A chapter in view this long counts as reading Scripture for the day */
/** Shown when the chapter can’t be fetched (never the raw server error) */
const CHAPTER_LOAD_ERROR = 'We couldn’t load this chapter just now. Check your connection and try again.';
const READ_COUNTS_AFTER_MS = 60_000;

interface LoadedChapter {
  book: string;
  chapter: number;
  passage: BiblePassage;
  highlights: VerseHighlight[];
}

interface SelectedVerse {
  chapter: number;
  verseNumber: number;
}

type FontSize = 'sm' | 'base' | 'lg' | 'xl';

const FONT_SIZES: Record<FontSize, string> = {
  sm: 'text-sm leading-7',
  base: 'text-base leading-8',
  lg: 'text-lg leading-9',
  xl: 'text-xl leading-10',
};

const FONT_SIZE_ORDER: FontSize[] = ['sm', 'base', 'lg', 'xl'];

// ============ Chapter Block ============

/** First discovery on this chapter: which verses stay clear, and the marks on them */
interface ChapterAnnotation {
  discovery: Discovery;
  focus: { start: number; end: number };
  active: MarkId | null;
  onToggle: (id: MarkId) => void;
}

function ChapterBlock({
  chapter,
  isFirst,
  selectedVerse,
  highlightedRange,
  onVerseSelect,
  onReflectOnChapter,
  annot,
  dimAll,
  pending,
  studyVerse,
  onShowThreads,
}: {
  /** Study mode: verses that link strongly elsewhere get a quiet hint that opens where they reach */
  onShowThreads?: (chapter: number, verse: number) => void;
  /** A guided study's chosen verse in this chapter: stays marked after its menu closes */
  studyVerse?: number | null;
  annot?: ChapterAnnotation;
  /** Sophia is writing a discovery on these verses: they stay clear, the rest blurs */
  pending?: { start: number; end: number };
  /** A discovery is open on another chapter: this one fades entirely */
  dimAll?: boolean;
  chapter: LoadedChapter;
  isFirst: boolean;
  selectedVerse: SelectedVerse | null;
  highlightedRange: { chapter: number; startVerse: number; endVerse: number } | null;
  onVerseSelect: (chapter: number, verseNumber: number) => void;
  onReflectOnChapter?: (book: string, chapter: number) => void;
}) {
  const { passage } = chapter;

  // The few verses here that reach furthest (only fetched in Study mode)
  const [linked, setLinked] = useState<Map<number, number>>(new Map());
  const wantLinks = !!onShowThreads;
  useEffect(() => {
    if (!wantLinks) return setLinked(new Map());
    let live = true;
    getConnections(chapter.book, chapter.chapter).then(c => live && setLinked(strongVerses(c)));
    return () => {
      live = false;
    };
  }, [wantLinks, chapter.book, chapter.chapter]);
  const linkProps = (n: number) => (onShowThreads && linked.has(n) ? { links: linked.get(n), onLinks: () => onShowThreads(chapter.chapter, n) } : {});

  const getHighlight = (verseNumber: number) =>
    chapter.highlights.find(h => h.verse === verseNumber);

  const isSelected = (verseNumber: number) =>
    studyVerse === verseNumber ||
    (selectedVerse !== null &&
    selectedVerse.chapter === chapter.chapter &&
    selectedVerse.verseNumber === verseNumber);

  const isInHighlightedRange = (verseNumber: number) =>
    highlightedRange !== null &&
    highlightedRange.chapter === chapter.chapter &&
    verseNumber >= highlightedRange.startVerse &&
    verseNumber <= highlightedRange.endVerse;

  const hasBlocks = passage.blocks && passage.blocks.length > 0;

  // Keyboard: one Tab stop per chapter (the verse last focused, else the chosen one, else the first); arrow keys move between verses
  const [focusVerse, setFocusVerse] = useState<number | null>(null);
  const chosen = selectedVerse?.chapter === chapter.chapter ? selectedVerse.verseNumber : null;
  const firstVerse = hasBlocks
    ? passage.blocks!.flatMap(b => (b.type === 'paragraph' ? b.verses : []))[0]?.number
    : passage.verses[0]?.number;
  const stopVerse = focusVerse ?? chosen ?? firstVerse;
  const keyProps = (n: number) => ({ tabStop: n === stopVerse, onFocusVerse: setFocusVerse });

  return (
    <div data-chapter={chapter.chapter}>
      {/* Book title for chapter 1 */}
      {chapter.chapter === 1 && (
        <h2 className="text-center uppercase tracking-[0.2em] text-sm font-medium text-foreground/50 mb-8 mt-2 font-sans">
          {chapter.book}
        </h2>
      )}

      {/* Chapter divider for chapters after the first loaded */}
      {!isFirst && chapter.chapter > 1 && (
        <div className="flex items-center gap-4 my-10">
          <div className="flex-1 h-px bg-border/20" />
          <span className="text-xs text-foreground/30 font-sans uppercase tracking-widest">
            Chapter {chapter.chapter}
          </span>
          <div className="flex-1 h-px bg-border/20" />
        </div>
      )}

      {hasBlocks ? (
        passage.blocks!.map((block, blockIndex) => {
          if (block.type === 'heading') {
            // A heading that opens the passage stays clear with it
            const next = passage.blocks![blockIndex + 1];
            const first = next?.type === 'paragraph' ? next.verses[0]?.number : undefined;
            const opensFocus = !!annot && first !== undefined && first >= annot.focus.start && first <= annot.focus.end;
            const dim = dimAll || (annot && !opensFocus);
            return (
              <div key={`${chapter.chapter}-h-${blockIndex}`} data-focus-heading={opensFocus || undefined} className={`transition-[opacity,filter] duration-300 ${dim ? 'opacity-[0.28] blur-[1.6px]' : ''}`}>
                <SectionHeading text={block.text} />
              </div>
            );
          }

          return (
            <p
              key={`${chapter.chapter}-p-${blockIndex}`}
              className={`bible-paragraph ${block.startsChapter ? 'bible-paragraph-first' : ''}`}
            >
              {block.verses.map((verse, verseIndex) => {
                const isDropCap = block.startsChapter && verseIndex === 0;
                const inFocus = !!annot && verse.number >= annot.focus.start && verse.number <= annot.focus.end;
                const pendingOut = !!pending && (verse.number < pending.start || verse.number > pending.end);
                return (
                  <VerseText
                    key={`${chapter.chapter}-${verse.number}`}
                    verse={verse}
                    highlight={getHighlight(verse.number)}
                    isSelected={isSelected(verse.number)}
                    isHighlighted={isInHighlightedRange(verse.number)}
                    onSelect={() => onVerseSelect(chapter.chapter, verse.number)}
                    isDropCap={isDropCap}
                    marks={inFocus ? marksFor(annot!.discovery, verse.number) : undefined}
                    activeMark={annot?.active}
                    onMarkToggle={annot?.onToggle}
                    dimmed={dimAll || (!!annot && !inFocus) || pendingOut}
                    {...(annot || dimAll ? {} : linkProps(verse.number))}
                    {...keyProps(verse.number)}
                  />
                );
              })}
            </p>
          );
        })
      ) : (
        passage.verses.map(verse => (
          <VerseText
            key={`${chapter.chapter}-${verse.number}`}
            verse={verse}
            highlight={getHighlight(verse.number)}
            isSelected={isSelected(verse.number)}
            isHighlighted={isInHighlightedRange(verse.number)}
            onSelect={() => onVerseSelect(chapter.chapter, verse.number)}
            dimmed={dimAll}
            {...(dimAll ? {} : linkProps(verse.number))}
            {...keyProps(verse.number)}
          />
        ))
      )}

      {onReflectOnChapter && !annot && !dimAll && (
        <RevealsGodCard
          book={chapter.book}
          chapter={chapter.chapter}
          onReflect={() => onReflectOnChapter(chapter.book, chapter.chapter)}
        />
      )}
    </div>
  );
}

// ============ "What does this reveal about God?" ============

function RevealsGodCard({
  book,
  chapter,
  onReflect,
}: {
  book: string;
  chapter: number;
  onReflect: () => void;
}) {
  const [capturing, setCapturing] = useState(false);
  return (
    <div className="mt-10 mb-2 rounded-2xl border border-border/30 bg-foreground/[0.025] px-5 py-5 font-sans">
      <p className="text-[11px] uppercase tracking-[0.18em] text-foreground/40 mb-2">
        Before you move on
      </p>
      <p className="font-serif text-lg text-foreground/85 leading-snug mb-1.5">
        What does {book} {chapter} reveal about God?
      </p>
      <p className="text-sm text-foreground/55 leading-relaxed mb-4">
        Look back over the chapter. What did you see of His character, His promises, or what He is doing?
      </p>
      {capturing ? (
        <PortraitCaptureForm
          source="reflection"
          reference={`${book === 'Psalms' ? 'Psalm' : book} ${chapter}`}
          placeholder={`In ${book} ${chapter}, I saw that God…`}
          onCancel={() => setCapturing(false)}
          compact
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onReflect}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/50 px-3.5 py-1.5 text-sm text-foreground/70 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Reflect with Sophia
          </button>
          <button
            type="button"
            onClick={() => setCapturing(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/50 px-3.5 py-1.5 text-sm text-foreground/70 hover:text-foreground hover:bg-foreground/[0.04] transition-colors"
          >
            Write what you saw
          </button>
        </div>
      )}
    </div>
  );
}

// ============ Compact Navigator ============

function CompactNavigator({
  reference,
  onSelect,
}: {
  reference: BibleReference;
  onSelect: (ref: BibleReference) => void;
}) {
  const currentBook = getBook(reference.book);
  const [activeTab, setActiveTab] = useState<'OT' | 'NT'>(
    () => currentBook?.testament ?? 'OT'
  );
  const [expandedBook, setExpandedBook] = useState<string | null>(null);

  const books = activeTab === 'OT' ? OT_BOOKS : NT_BOOKS;

  const handleBookClick = (bookName: string, chapters: number) => {
    if (chapters === 1) {
      onSelect({ book: bookName, chapter: 1 });
      return;
    }
    setExpandedBook(prev => (prev === bookName ? null : bookName));
  };

  const handleChapterClick = (bookName: string, chapter: number) => {
    onSelect({ book: bookName, chapter });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-30 bg-background/95 backdrop-blur-sm flex flex-col border-b border-border/30"
    >
      {/* OT / NT tabs */}
      <div className="flex border-b border-border/20">
        <button
          onClick={() => { setActiveTab('OT'); setExpandedBook(null); }}
          className={`flex-1 py-2.5 text-sm font-medium text-center transition-colors ${
            activeTab === 'OT'
              ? 'text-foreground border-b-2 border-foreground/60'
              : 'text-foreground/40 hover:text-foreground/60'
          }`}
        >
          Old Testament
        </button>
        <button
          onClick={() => { setActiveTab('NT'); setExpandedBook(null); }}
          className={`flex-1 py-2.5 text-sm font-medium text-center transition-colors ${
            activeTab === 'NT'
              ? 'text-foreground border-b-2 border-foreground/60'
              : 'text-foreground/40 hover:text-foreground/60'
          }`}
        >
          New Testament
        </button>
      </div>

      {/* Book list */}
      <div className="flex-1 min-h-0 overflow-y-auto">
        {books.map(b => {
          const isExpanded = expandedBook === b.name;
          const isCurrent = b.name === reference.book;

          return (
            <div key={b.name}>
              <button
                onClick={() => handleBookClick(b.name, b.chapters)}
                className={`w-full text-left px-5 py-3 text-sm transition-colors ${
                  isCurrent
                    ? 'text-foreground font-medium'
                    : 'text-foreground/60 hover:text-foreground/80 hover:bg-foreground/[0.02]'
                }`}
              >
                {b.name}
              </button>

              {/* Chapter grid */}
              <AnimatePresence>
                {isExpanded && b.chapters > 1 && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="overflow-hidden"
                  >
                    <div className="grid grid-cols-6 gap-1 px-5 pb-3">
                      {Array.from({ length: b.chapters }, (_, i) => i + 1).map(ch => {
                        const isCurrentChapter = isCurrent && ch === reference.chapter;
                        return (
                          <button
                            key={ch}
                            onClick={() => handleChapterClick(b.name, ch)}
                            className={`py-1.5 text-sm rounded-md transition-colors ${
                              isCurrentChapter
                                ? 'bg-hl-green/15 text-hl-green font-medium'
                                : 'text-foreground/50 hover:bg-foreground/[0.04] hover:text-foreground/70'
                            }`}
                          >
                            {ch}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </motion.div>
  );
}

// ============ Main Component ============

export function ReadingView({
  reference,
  onNavigate,
  onAskSophia,
  onReflectOnChapter,
  mode,
  onModeChange,
  onVerseFocus,
  onVisibleChapterChange,
  onOpenStudyPanel,
  onPray,
  onToggleNotes,
  notesOpen,
  onShowThreads,
  clearSelection,
  studyVerse,
  compact,
  annotation,
  onDiscover,
  pendingFocus,
}: ReadingViewProps) {
  const [chapters, setChapters] = useState<LoadedChapter[]>([]);
  const [visibleChapter, setVisibleChapter] = useState(reference.chapter);
  const [initialLoading, setInitialLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedVerse, setSelectedVerse] = useState<SelectedVerse | null>(null);
  const [highlightedRange, setHighlightedRange] = useState<{
    chapter: number;
    startVerse: number;
    endVerse: number;
  } | null>(null);
  const [showNavigator, setShowNavigator] = useState(false);
  const [barTop, setBarTopState] = useState<number | null>(null);
  // Only set the bar's position when it moves. A no-op set inside the layout effect below
  // still re-renders, and while chapters are reloading (a discovery closing) that loops.
  const barTopRef = useRef<number | null>(null);
  const setBarTop = useCallback((v: number | null) => {
    if (barTopRef.current === v) return;
    barTopRef.current = v;
    setBarTopState(v);
  }, []);

  const scrollRef = useRef<HTMLDivElement>(null);
  const topSentinelRef = useRef<HTMLDivElement>(null);
  const bottomSentinelRef = useRef<HTMLDivElement>(null);
  const loadingRef = useRef({ above: false, below: false });
  const scrollRestoreRef = useRef<{ scrollHeight: number; scrollTop: number } | null>(null);
  const lastReferenceRef = useRef(reference);

  const [fontSize, setFontSize] = useState<FontSize>(() => {
    return (localStorage.getItem('wl-bible-fontsize') as FontSize) || 'base';
  });

  const bookData = getBook(reference.book);
  const totalChapters = bookData?.chapters ?? 1;

  // ---- Helpers ----

  // A discovery's marks fit the BSB wording, so the reader uses the BSB while one is open,
  // and while Sophia is writing one (so the text doesn't change when it arrives)
  const annotationId = annotation?.discovery.id;
  const useBSB = !!annotationId || !!pendingFocus;
  const loadChapter = useCallback(async (book: string, chapter: number): Promise<LoadedChapter> => {
    const passage = await fetchPassage({ book, chapter }, useBSB ? { translation: 'BSB' } : undefined);
    const highlights = getHighlightsForChapter(book, chapter);
    return { book, chapter, passage, highlights };
  }, [useBSB]);
  /** The translation the loaded chapters are in; a change means reloading them */
  const loadedBSB = useRef(useBSB);

  // ---- First discovery ----
  const [activeMark, setActiveMark] = useState<MarkId | null>(null);
  const toggleMark = useCallback((id: MarkId) => setActiveMark(a => (a === id ? null : id)), []);
  const [textBox, setTextBox] = useState<HTMLDivElement | null>(null);
  const [readerWidth, setReaderWidth] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setReaderWidth(el.clientWidth - 48));
    ro.observe(el);
    setReaderWidth(el.clientWidth - 48);
    return () => ro.disconnect();
  }, []);
  const annotFor = (ch: LoadedChapter) =>
    annotation && ch.book === annotation.discovery.walkthrough.book && ch.chapter === annotation.discovery.walkthrough.chapter ? annotation : undefined;

  // ---- Initial load / reference change ----

  useEffect(() => {
    let cancelled = false;

    const currentBook = chapters[0]?.book;
    // Same book, but in the wrong translation for now (a discovery opened or closed): reload
    const translationChanged = loadedBSB.current !== useBSB;
    loadedBSB.current = useBSB;
    const isSameBook = reference.book === currentBook && !translationChanged;

    // Same book, chapter already loaded → scroll to it
    if (isSameBook) {
      const existing = chapters.find(c => c.chapter === reference.chapter);
      if (existing) {
        requestAnimationFrame(() => {
          if (reference.verse) {
            const verseEl = scrollRef.current?.querySelector(
              `[data-chapter="${reference.chapter}"] [data-verse="${reference.verse}"]`
            );
            if (verseEl) verseEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          } else {
            const el = scrollRef.current?.querySelector(`[data-chapter="${reference.chapter}"]`);
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
        if (reference.verse) {
          setHighlightedRange({
            chapter: reference.chapter,
            startVerse: reference.verse,
            endVerse: reference.endVerse || reference.verse,
          });
        }
        lastReferenceRef.current = reference;
        return;
      }
    }

    // Different book or chapter not loaded → full reset
    setChapters([]);
    setInitialLoading(true);
    setError(null);
    setSelectedVerse(null);
    setVisibleChapter(reference.chapter);

    loadChapter(reference.book, reference.chapter)
      .then(loaded => {
        if (cancelled) return;
        setChapters([loaded]);
        setInitialLoading(false);
        addToReadingHistory(reference.book, reference.chapter);
        lastReferenceRef.current = reference;
      })
      .catch(err => {
        if (cancelled) return;
        console.error('Chapter failed to load:', err);
        setError(CHAPTER_LOAD_ERROR);
        setInitialLoading(false);
      });

    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference.book, reference.chapter, reference.verse, reference.endVerse, loadChapter]);

  // Open on the discovery's passage, not the top of the chapter. Chapters load above and
  // below it for a few seconds (and the reader holds its place when they do), so the
  // passage stays pinned in view until the reader scrolls for themselves.
  const discoveryPinned = useRef(false);
  const showDiscovery = useCallback(() => {
    const box = scrollRef.current;
    if (!box || !annotation) return false;
    const intro = annotation.introInReader ? box.querySelector<HTMLElement>('[data-discovery-intro]') : null;
    if (intro && intro.style.visibility !== 'hidden') {
      box.scrollTop += intro.getBoundingClientRect().top - box.getBoundingClientRect().top - 24;
      return true;
    }
    const { start, end } = focusRange(annotation.discovery);
    const ch = box.querySelector(`[data-chapter="${annotation.discovery.walkthrough.chapter}"]`);
    // Centre the passage (its notes sit above and below it)
    const first = ch?.querySelector<HTMLElement>('[data-focus-heading]') ?? ch?.querySelector<HTMLElement>(`[data-verse="${start}"]`);
    const last = ch?.querySelector<HTMLElement>(`[data-verse="${end}"]`);
    if (!first || !last) return false;
    const view = box.getBoundingClientRect();
    // Near the top of a chapter (the heading and the passage fit on screen together), show it from its heading:
    // centring would bring the end of the previous chapter into view
    const chTop = (ch as HTMLElement | null)?.getBoundingClientRect().top;
    if (chTop !== undefined && last.getBoundingClientRect().bottom - chTop < view.height * 0.85) {
      box.scrollTop += chTop - view.top - 8;
      return true;
    }
    const mid = (first.getBoundingClientRect().top + last.getBoundingClientRect().bottom) / 2;
    box.scrollTop += mid - (view.top + view.height / 2);
    return true;
  }, [annotation]);

  useEffect(() => {
    if (!annotationId) {
      discoveryPinned.current = false;
      return;
    }
    discoveryPinned.current = true;
    const box = scrollRef.current;
    // The reader takes over as soon as they scroll themselves
    const release = () => (discoveryPinned.current = false);
    box?.addEventListener('wheel', release, { passive: true });
    box?.addEventListener('touchstart', release, { passive: true });
    box?.addEventListener('keydown', release);
    // Keep it in view while chapters and fonts settle
    const ids = [150, 400, 800, 1400, 2200, 3200, 4500].map(ms => window.setTimeout(() => discoveryPinned.current && showDiscovery(), ms));
    const stop = window.setTimeout(release, 6000);
    return () => {
      ids.forEach(id => window.clearTimeout(id));
      window.clearTimeout(stop);
      box?.removeEventListener('wheel', release);
      box?.removeEventListener('touchstart', release);
      box?.removeEventListener('keydown', release);
    };
  }, [annotationId, showDiscovery]);

  // A chapter loading above shifts everything down; put the passage back
  useLayoutEffect(() => {
    if (!discoveryPinned.current || initialLoading) return;
    // After the reader's own scroll-holding for the new chapter has run
    const id = requestAnimationFrame(() => discoveryPinned.current && showDiscovery());
    return () => cancelAnimationFrame(id);
  }, [chapters, initialLoading, showDiscovery]);

  // While Sophia writes, keep the passage it's writing about in view
  const pendingKey = pendingFocus ? `${pendingFocus.chapter}:${pendingFocus.start}` : '';
  useEffect(() => {
    if (!pendingKey || initialLoading) return;
    const [ch, v] = pendingKey.split(':');
    const box = scrollRef.current;
    // From verse 1, show the chapter's heading too; otherwise the verse sits near the top
    const el = v === '1' ? box?.querySelector(`[data-chapter="${ch}"]`) : box?.querySelector(`[data-chapter="${ch}"] [data-verse="${v}"]`);
    if (!box || !el) return;
    // Scroll the reader only (scrollIntoView would also shift the page under the header)
    const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - (v === '1' ? 8 : 96);
    box.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }, [pendingKey, initialLoading, chapters.length]);

  // ---- Pre-fetch next chapter after initial load ----

  useEffect(() => {
    if (chapters.length !== 1 || initialLoading) return;
    const ch = chapters[0];
    if (ch.chapter < totalChapters) {
      loadChapter(ch.book, ch.chapter + 1).then(next => {
        setChapters(prev => {
          if (prev.find(c => c.chapter === next.chapter)) return prev;
          return [...prev, next];
        });
      }).catch(() => {
        /* the next chapter loads again as they scroll */
      });
    }
  }, [chapters.length, initialLoading, totalChapters, loadChapter, chapters]);

  // ---- Auto-scroll to verse after initial load ----

  useEffect(() => {
    if (initialLoading || !reference.verse || !scrollRef.current || chapters.length === 0) return;
    const timer = setTimeout(() => {
      const verseEl = scrollRef.current?.querySelector(
        `[data-chapter="${reference.chapter}"] [data-verse="${reference.verse}"]`
      );
      if (verseEl) verseEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setHighlightedRange({
        chapter: reference.chapter,
        startVerse: reference.verse!,
        endVerse: reference.endVerse || reference.verse!,
      });
    }, 150);
    return () => clearTimeout(timer);
  }, [initialLoading, reference.chapter, reference.verse, reference.endVerse, chapters.length]);

  // ---- Auto-clear highlighted range ----

  useEffect(() => {
    if (!highlightedRange) return;
    const timer = setTimeout(() => setHighlightedRange(null), 4000);
    return () => clearTimeout(timer);
  }, [highlightedRange]);

  // ---- Load next chapter (scroll down) ----

  const loadNextChapter = useCallback(async () => {
    if (loadingRef.current.below || chapters.length === 0) return;
    const last = chapters[chapters.length - 1];
    if (last.chapter >= totalChapters) return;

    loadingRef.current.below = true;
    try {
      const next = await loadChapter(last.book, last.chapter + 1);
      setChapters(prev => {
        if (prev.find(c => c.chapter === next.chapter)) return prev;
        return [...prev, next];
      });
    } finally {
      loadingRef.current.below = false;
    }
  }, [chapters, totalChapters, loadChapter]);

  // ---- Load previous chapter (scroll up) ----

  const loadPreviousChapter = useCallback(async () => {
    if (loadingRef.current.above || chapters.length === 0) return;
    const first = chapters[0];
    if (first.chapter <= 1) return;

    loadingRef.current.above = true;
    try {
      const prev = await loadChapter(first.book, first.chapter - 1);

      // Store scroll position before prepend
      if (scrollRef.current) {
        scrollRestoreRef.current = {
          scrollHeight: scrollRef.current.scrollHeight,
          scrollTop: scrollRef.current.scrollTop,
        };
      }

      setChapters(prevChs => {
        if (prevChs.find(c => c.chapter === prev.chapter)) return prevChs;
        return [prev, ...prevChs];
      });
    } finally {
      loadingRef.current.above = false;
    }
  }, [chapters, loadChapter]);

  // ---- Scroll position restoration after prepend ----

  useLayoutEffect(() => {
    if (scrollRestoreRef.current && scrollRef.current) {
      const { scrollHeight: before, scrollTop } = scrollRestoreRef.current;
      const after = scrollRef.current.scrollHeight;
      scrollRef.current.scrollTop = scrollTop + (after - before);
      scrollRestoreRef.current = null;
    }
  }, [chapters]);

  // ---- Sentinel IntersectionObserver (load more on scroll) ----

  useEffect(() => {
    const container = scrollRef.current;
    const topEl = topSentinelRef.current;
    const bottomEl = bottomSentinelRef.current;
    if (!container || !topEl || !bottomEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          if (entry.target === topEl) {
            loadPreviousChapter().catch(() => {});
          } else if (entry.target === bottomEl) {
            loadNextChapter().catch(() => {});
          }
        }
      },
      { root: container, rootMargin: '300px 0px' }
    );

    observer.observe(topEl);
    observer.observe(bottomEl);
    return () => observer.disconnect();
  }, [loadNextChapter, loadPreviousChapter]);

  // ---- Chapter visibility observer (header tracking) ----

  useEffect(() => {
    const container = scrollRef.current;
    if (!container || chapters.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        // Find topmost intersecting chapter
        let topChapter: number | null = null;
        let topY = Infinity;
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const y = entry.boundingClientRect.top;
            if (y < topY) {
              topY = y;
              topChapter = parseInt((entry.target as HTMLElement).dataset.chapter!, 10);
            }
          }
        }
        if (topChapter !== null) {
          setVisibleChapter(topChapter);
        }
      },
      { root: container, rootMargin: '0px 0px -85% 0px', threshold: 0 }
    );

    const chapterDivs = container.querySelectorAll('[data-chapter]');
    chapterDivs.forEach(div => observer.observe(div));

    return () => observer.disconnect();
  }, [chapters]);

  // ---- Track reading history on visible chapter change ----

  useEffect(() => {
    if (chapters.length > 0) {
      addToReadingHistory(reference.book, visibleChapter);
    }
  }, [visibleChapter, reference.book, chapters.length]);

  // ---- A chapter really read counts as reading Scripture today (Home's rhythm, a plan's day) ----
  // Read means a minute with the chapter in front of them (not hidden behind a tour, a question or any
  // other dialog, and not in another tab) and its last verse reached. Opening it isn't reading it.
  useEffect(() => {
    if (chapters.length === 0) return;
    const book = reference.book;
    const chapter = visibleChapter;
    let engaged = 0;
    let endSeen = false;
    const id = window.setInterval(() => {
      if (document.visibilityState !== 'visible' || document.querySelector('[role="dialog"]')) return;
      engaged += 1000;
      if (!endSeen) {
        const box = scrollRef.current;
        const verses = box?.querySelectorAll<HTMLElement>(`[data-chapter="${chapter}"] [data-verse]`);
        const lastVerse = verses?.[verses.length - 1];
        if (box && lastVerse) endSeen = lastVerse.getBoundingClientRect().top < box.getBoundingClientRect().bottom - 24;
      }
      if (endSeen && engaged >= READ_COUNTS_AFTER_MS) {
        markChapterRead(book, chapter);
        window.clearInterval(id);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [visibleChapter, reference.book, chapters.length]);

  // ---- Font size ----

  const cycleFontSize = () => {
    const idx = FONT_SIZE_ORDER.indexOf(fontSize);
    const next = FONT_SIZE_ORDER[(idx + 1) % FONT_SIZE_ORDER.length];
    setFontSize(next);
    localStorage.setItem('wl-bible-fontsize', next);
  };

  // ---- Navigation (header buttons) ----

  const canGoPrev = visibleChapter > 1;
  const canGoNext = visibleChapter < totalChapters;

  const goPrev = useCallback(() => {
    if (!canGoPrev) return;
    const target = visibleChapter - 1;
    const existing = chapters.find(c => c.chapter === target);
    if (existing && scrollRef.current) {
      const el = scrollRef.current.querySelector(`[data-chapter="${target}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate({ book: reference.book, chapter: target });
    }
  }, [canGoPrev, visibleChapter, chapters, reference.book, onNavigate]);

  const goNext = useCallback(() => {
    if (!canGoNext) return;
    const target = visibleChapter + 1;
    const existing = chapters.find(c => c.chapter === target);
    if (existing && scrollRef.current) {
      const el = scrollRef.current.querySelector(`[data-chapter="${target}"]`);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      onNavigate({ book: reference.book, chapter: target });
    }
  }, [canGoNext, visibleChapter, chapters, reference.book, onNavigate]);

  const handleCompactNavigate = (ref: BibleReference) => {
    setShowNavigator(false);
    onNavigate(ref);
  };

  // ---- Verse selection ----

  const handleVerseSelect = useCallback((chapter: number, verseNumber: number) => {
    setHighlightedRange(null);
    setSelectedVerse(prev => {
      if (prev && prev.chapter === chapter && prev.verseNumber === verseNumber) {
        return null;
      }
      return { chapter, verseNumber };
    });
  }, []);

  // ---- Report verse focus & visible chapter (study mode follows these) ----

  const visibleChapterRef = useRef(visibleChapter);
  visibleChapterRef.current = visibleChapter;
  // The page let go of the verse (e.g. its chip was dismissed): let go of it here too
  useEffect(() => {
    if (clearSelection) setSelectedVerse(null);
  }, [clearSelection]);
  const onVerseFocusRef = useRef(onVerseFocus);
  onVerseFocusRef.current = onVerseFocus;
  const onVisibleChapterRef = useRef(onVisibleChapterChange);
  onVisibleChapterRef.current = onVisibleChapterChange;

  useEffect(() => {
    // A verse let go of reports null, so whatever followed it (Sophia's chip) can go back to the chapter
    if (selectedVerse) onVerseFocusRef.current?.(selectedVerse.chapter, selectedVerse.verseNumber);
    else onVerseFocusRef.current?.(visibleChapterRef.current, null);
  }, [selectedVerse]);

  useEffect(() => {
    onVisibleChapterRef.current?.(visibleChapter);
  }, [visibleChapter]);

  // ---- Highlight bar positioning ----

  useLayoutEffect(() => {
    if (!selectedVerse || !scrollRef.current) {
      setBarTop(null);
      return;
    }
    const container = scrollRef.current;
    const verseEl = container.querySelector(
      `[data-chapter="${selectedVerse.chapter}"] [data-verse="${selectedVerse.verseNumber}"]`
    );
    if (!verseEl) {
      setBarTop(null);
      return;
    }
    const containerRect = container.getBoundingClientRect();
    const verseRect = verseEl.getBoundingClientRect();
    setBarTop(verseRect.bottom - containerRect.top + container.scrollTop + 8);
  }, [selectedVerse, chapters]);

  // ---- Selected verse data lookup ----

  const selectedChapterData = selectedVerse
    ? chapters.find(c => c.chapter === selectedVerse.chapter)
    : null;

  const selectedVerseData = selectedChapterData
    ? selectedChapterData.passage.verses.find(v => v.number === selectedVerse!.verseNumber)
    : null;

  // ---- Open a verse in the Meditate tab ----

  const navigate = useNavigate();
  const handleMeditate = useCallback(
    (verse: BibleVerse, chapter: number) => {
      const chapterData = chapters.find(c => c.chapter === chapter);
      const translation = chapterData?.passage.copyright.replace(/[()]/g, '').trim() || undefined;
      const state: MeditateLocationState = {
        verse: { book: reference.book, chapter, verse: verse.number, text: verse.text, translation },
      };
      navigate('/meditate', { state });
    },
    [chapters, reference.book, navigate]
  );

  // ---- Refresh highlights for a specific chapter ----

  const refreshHighlightsForChapter = useCallback((chapter: number) => {
    setChapters(prev => prev.map(ch => {
      if (ch.chapter === chapter) {
        return { ...ch, highlights: getHighlightsForChapter(ch.book, ch.chapter) };
      }
      return ch;
    }));
  }, []);

  // ---- End of book detection ----

  const lastLoadedChapter = chapters[chapters.length - 1]?.chapter ?? 0;
  const isEndOfBook = lastLoadedChapter >= totalChapters;
  const firstLoadedChapter = chapters[0]?.chapter ?? 1;

  // ---- Copyright (from first loaded chapter) ----

  const copyright = chapters[0]?.passage.copyright;

  return (
    <div className="flex flex-col h-full">
      {/* Chapter header */}
      {compact ? (
        <button
          onClick={() => setShowNavigator(prev => !prev)}
          className="flex items-center justify-center gap-1.5 px-6 py-3 border-b border-border/30 hover:bg-foreground/[0.02] transition-colors"
        >
          <h2 className="font-serif text-base font-semibold text-foreground/70">
            {reference.book} {visibleChapter}
          </h2>
          <ChevronDown
            className={`w-4 h-4 text-foreground/40 transition-transform duration-200 ${
              showNavigator ? 'rotate-180' : ''
            }`}
          />
        </button>
      ) : (
        <div data-reader-toolbar className="flex items-center justify-between px-6 py-3 border-b border-border/30">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={goPrev}
              disabled={!canGoPrev}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>

            <h2 className="font-serif text-lg font-semibold text-foreground">
              {reference.book} {visibleChapter}
            </h2>

            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={goNext}
              disabled={!canGoNext}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>

          <div className="flex items-center gap-1">
            {mode && onModeChange && (
              <div data-tour-id="bible-mode" className="inline-flex rounded-full border border-border/50 p-0.5 text-xs mr-1" role="group" aria-label="Reading mode">
                {(['read', 'study'] as BibleMode[]).map(m => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => onModeChange(m)}
                    aria-pressed={mode === m}
                    className={`rounded-full px-2.5 py-1 transition-colors ${
                      mode === m ? 'bg-foreground/[0.08] text-foreground' : 'text-foreground/50 hover:text-foreground/80'
                    }`}
                  >
                    {m === 'read' ? 'Read' : 'Study'}
                  </button>
                ))}
              </div>
            )}
            {mode === 'study' && onOpenStudyPanel && (
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 text-muted-foreground"
                onClick={onOpenStudyPanel}
                title="Study notes"
                aria-label="Open study notes"
              >
                <NotebookText className="w-4 h-4" />
              </Button>
            )}
            {mode === 'study' && onToggleNotes && (
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 ${notesOpen ? 'bg-foreground/[0.08] text-foreground' : 'text-muted-foreground'}`}
                onClick={onToggleNotes}
                title={notesOpen ? 'Close your notes' : 'Take notes on this chapter'}
                aria-label="Notes on this chapter"
                aria-pressed={!!notesOpen}
              >
                <NotebookPen className="w-4 h-4" />
              </Button>
            )}
            {onPray && (
              <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={onPray} title="Pause to pray" aria-label="Pause to pray">
                <PrayingHands className="w-4 h-4" />
              </Button>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground"
              onClick={cycleFontSize}
              data-tour-id="bible-text-size"
              title="Change text size"
            >
              <Type className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}


      {/* Content */}
      <div className="flex-1 min-h-0 relative">
        {/* Compact navigator dropdown — overlays content */}
        <AnimatePresence>
          {compact && showNavigator && (
            <CompactNavigator
              reference={{ book: reference.book, chapter: visibleChapter }}
              onSelect={handleCompactNavigate}
            />
          )}
        </AnimatePresence>

        <div ref={scrollRef} className="h-full overflow-y-auto px-6 py-6 relative">
          {initialLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="w-6 h-6 border-2 border-hl-green/30 border-t-hl-green rounded-full animate-spin" />
            </div>
          ) : error ? (
            <div className="text-center py-20 px-4" role="alert">
              <p className="text-sm text-foreground/70 max-w-sm mx-auto leading-relaxed">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => {
                  setInitialLoading(true);
                  setError(null);
                  loadChapter(reference.book, reference.chapter)
                    .then(loaded => {
                      setChapters([loaded]);
                      setInitialLoading(false);
                      addToReadingHistory(reference.book, reference.chapter);
                      lastReferenceRef.current = reference;
                    })
                    .catch(err => {
                      console.error('Chapter failed to load:', err);
                      setError(CHAPTER_LOAD_ERROR);
                      setInitialLoading(false);
                    });
                }}
              >
                Try again
              </Button>
            </div>
          ) : (
            <div
              ref={setTextBox}
              data-reader-column
              className={`relative max-w-[680px] mx-auto font-scripture ${FONT_SIZES[fontSize]}`}
            >
              {annotation && (
                <AnnotationOverlay
                  container={textBox}
                  discovery={annotation.discovery}
                  readerWidth={readerWidth}
                  active={activeMark}
                  onToggle={toggleMark}
                  onGoTo={annotation.onGoTo}
                  layoutKey={`${fontSize}-${chapters.map(c => c.chapter).join(',')}`}
                  expanded={!!annotation.notesExpanded}
                  intro={
                    annotation.introInReader ? (
                      <DiscoveryGuide discovery={annotation.discovery} onGoTo={annotation.onGoTo} onAskSophia={annotation.onAskSophia} onExit={annotation.onExit} next={annotation.next} onGoDeeper={annotation.onGoDeeper} />
                    ) : undefined
                  }
                />
              )}
              {/* Top sentinel */}
              <div ref={topSentinelRef} className="h-px" />

              {/* Beginning of book indicator */}
              {firstLoadedChapter <= 1 && chapters.length > 0 && (
                <div className="h-0" />
              )}

              {/* Chapters */}
              {chapters.map((ch, idx) => (
                <ChapterBlock
                  key={`${ch.book}-${ch.chapter}`}
                  annot={
                    annotFor(ch)
                      ? { discovery: annotation!.discovery, focus: focusRange(annotation!.discovery), active: activeMark, onToggle: toggleMark }
                      : undefined
                  }
                  dimAll={(!!annotation && !annotFor(ch)) || (!!pendingFocus && pendingFocus.chapter !== ch.chapter)}
                  pending={pendingFocus && pendingFocus.chapter === ch.chapter ? pendingFocus : undefined}
                  chapter={ch}
                  isFirst={idx === 0}
                  selectedVerse={selectedVerse}
                  studyVerse={studyVerse && studyVerse.chapter === ch.chapter ? studyVerse.verse : null}
                  highlightedRange={highlightedRange}
                  onVerseSelect={handleVerseSelect}
                  onReflectOnChapter={onReflectOnChapter}
                  onShowThreads={mode === 'study' && !annotation && !pendingFocus ? onShowThreads : undefined}
                />
              ))}

              {/* End of book indicator */}
              {isEndOfBook && chapters.length > 0 && (
                <div className="text-center py-12 text-foreground/25 text-sm font-sans italic">
                  End of {reference.book}
                </div>
              )}

              {/* Copyright */}
              {copyright && (
                <p className="mt-4 mb-8 text-xs text-muted-foreground/40 font-sans text-center">
                  {copyright}
                </p>
              )}

              {/* Bottom sentinel */}
              <div ref={bottomSentinelRef} className="h-px" />
            </div>
          )}

          {/* Highlight bar — positioned below selected verse */}
          <AnimatePresence>
            {selectedVerseData && selectedVerse && barTop !== null && (
              <div
                className="absolute left-1/2 -translate-x-1/2 z-50"
                style={{ top: barTop }}
              >
                <HighlightBar
                  book={reference.book}
                  chapter={selectedVerse.chapter}
                  selectedVerse={selectedVerseData}
                  translation={selectedChapterData?.passage.copyright.replace(/[()]/g, '').trim() || undefined}
                  onClose={() => setSelectedVerse(null)}
                  onAskSophia={(verse) => onAskSophia(verse, { book: reference.book, chapter: selectedVerse.chapter })}
                  onMeditate={(verse) => handleMeditate(verse, selectedVerse.chapter)}
                  onDiscover={onDiscover ? verse => onDiscover({ book: reference.book, chapter: selectedVerse.chapter, verse: verse.number }) : undefined}
                  onHighlightChange={() => refreshHighlightsForChapter(selectedVerse.chapter)}
                />
              </div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
