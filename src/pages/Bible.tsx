import { MODULE_CARD_STYLE } from '@/lib/moduleAmbient';
import { useState, useCallback, useEffect, useRef, lazy, Suspense } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookOpen, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BibleNavigator } from '@/components/bible/BibleNavigator';
import { ReadingView, type BibleMode } from '@/components/bible/ReadingView';
import { StudyPanel, type StudyTab } from '@/components/bible/StudyPanel';
import { PlanDayBar } from '@/components/bible/PlanDayBar';
import type { PlanDayState } from '@/lib/readingPlan';
import type { OriginalWord } from '@/lib/originalLanguage';
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { useMediaQuery } from '@/hooks/useMediaQuery';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { useSophiaOrbIntercept } from '@/components/sophia/SophiaOrbInterceptContext';
import type { BibleReference, BibleVerse } from '@/lib/bibleApi';
import { buildChapterRevealsGodPrompt } from '@/lib/sophiaHermeneutics';
import { discoveryById, type Discovery } from '@/lib/home/discoveries';
import { DiscoveryGuide } from '@/components/discovery/Annotations';

const ContextualSophiaPane = lazy(() =>
  import('@/components/sophia/ContextualSophiaPane').then(m => ({ default: m.ContextualSophiaPane }))
);

interface BibleProps {
  embedded?: boolean;
  initialReference?: BibleReference;
}

export default function Bible({ embedded, initialReference }: BibleProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = !embedded
    ? (location.state as { initialReference?: BibleReference; conversationId?: string; planDay?: PlanDayState; walkthrough?: string } | null)
    : null;
  const stateRef = locationState?.initialReference;
  const incomingConversationId = locationState?.conversationId ?? null;
  const [reference, setReference] = useState<BibleReference | null>(
    initialReference ?? stateRef ?? null
  );
  // On phones the book list would squeeze the walkthrough, so it starts closed there
  const [showNav, setShowNav] = useState(() => !(locationState?.walkthrough && window.innerWidth < 768));
  const [planDay, setPlanDay] = useState<PlanDayState | null>(locationState?.planDay ?? null);
  // Sophia waits to be asked during the first-discovery walkthrough
  const [isSophiaOpen, setIsSophiaOpen] = useState(() => !locationState?.walkthrough);
  const [sophiaPrompt, setSophiaPrompt] = useState<string | undefined>();
  const [resumeConversationId, setResumeConversationId] = useState<string | null>(incomingConversationId);

  // ---- First-discovery walkthrough: an annotated passage, opened from the welcome ----
  const [walkthrough, setWalkthrough] = useState<Discovery | null>(() => discoveryById(locationState?.walkthrough) ?? null);
  /** After following a reference out of the walkthrough, a way back to it */
  const [returnTo, setReturnTo] = useState<Discovery | null>(null);
  /** Desktop study pane: collapsed during the walkthrough, open otherwise */
  const [studyPaneOpen, setStudyPaneOpen] = useState(() => !walkthrough);

  // ---- Read / study mode ----
  const [mode, setMode] = useState<BibleMode>(() => {
    if (walkthrough) return 'study';
    try {
      return localStorage.getItem('wl-bible-mode') === 'study' ? 'study' : 'read';
    } catch {
      return 'read';
    }
  });
  const [studyTab, setStudyTab] = useState<StudyTab>('notes');
  const [studySheetOpen, setStudySheetOpen] = useState(false);
  const [focusVerse, setFocusVerse] = useState<{ chapter: number; verse: number } | null>(null);
  const [visibleChapter, setVisibleChapter] = useState<number | null>(reference?.chapter ?? null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  /** On desktop the navigator and right pane are floating card columns */
  const cards = isDesktop && !embedded;
  const isDarkMode = useDarkMode();

  const handleModeChange = useCallback((next: BibleMode) => {
    setMode(next);
    try {
      localStorage.setItem('wl-bible-mode', next);
    } catch {
      /* ignore */
    }
  }, []);

  // Open Sophia wherever she lives in the current layout
  const openSophia = useCallback((prompt?: string) => {
    setIsSophiaOpen(true);
    if (mode === 'study') {
      setStudyTab('sophia');
      setStudyPaneOpen(true);
    }
    if (prompt) setSophiaPrompt(prompt);
  }, [mode]);

  // Register orb intercept (only when not embedded)
  const { register, unregister, setHideOrb, setContextLabel } = useSophiaOrbIntercept();

  useEffect(() => {
    if (embedded) return;
    register((prompt?: string) => openSophia(prompt));
    return () => unregister();
  }, [embedded, register, unregister, openSophia]);

  // Hide the floating orb whenever a Sophia chat is already on screen
  const sophiaVisible = mode === 'study' && isDesktop ? studyTab === 'sophia' : isSophiaOpen;
  useEffect(() => {
    if (embedded) return;
    setHideOrb(sophiaVisible);
  }, [embedded, sophiaVisible, setHideOrb]);

  // Broadcast current passage to the orb so hover prompts are passage-aware
  useEffect(() => {
    if (embedded) return;
    setContextLabel(reference ? `${reference.book} ${reference.chapter}` : null);
  }, [embedded, reference, setContextLabel]);

  // Auto-open Sophia pane when arriving with a conversation to resume
  useEffect(() => {
    if (incomingConversationId) {
      setIsSophiaOpen(true);
      // Clear location state to prevent re-opening on back/forward
      navigate(location.pathname, { replace: true, state: {} });
    }
  }, [incomingConversationId, navigate, location.pathname]);

  // Update reference when initialReference prop changes (for embedded usage)
  useEffect(() => {
    if (initialReference) {
      setReference(initialReference);
    }
  }, [initialReference]);

  const handleSelect = useCallback((ref: BibleReference) => {
    setReference(ref);
    // On mobile, auto-close nav when selecting a chapter
    if (window.innerWidth < 768) {
      setShowNav(false);
    }
  }, []);

  const handleAskSophia = useCallback(
    (verse: BibleVerse, ref: BibleReference) => {
      if (embedded) return;
      openSophia(`Help me understand ${ref.book} ${ref.chapter}:${verse.number} — "${verse.text}"`);
    },
    [embedded, openSophia]
  );

  const handleReflectOnChapter = useCallback(
    (book: string, chapter: number) => {
      if (embedded) return;
      openSophia(buildChapterRevealsGodPrompt(book, chapter));
    },
    [embedded, openSophia]
  );

  const handleDismissSophia = useCallback(() => {
    setIsSophiaOpen(false);
    setSophiaPrompt(undefined);
    setResumeConversationId(null);
    if (mode === 'study') setStudyTab('notes');
  }, [mode]);

  // Handle passage navigation from within the Sophia pane (in-page, no route change)
  const handlePassageNavigate = useCallback((ref: BibleReference) => {
    setReference(ref);
  }, []);

  const handleVerseFocus = useCallback((chapter: number, verse: number | null) => {
    setFocusVerse(verse ? { chapter, verse } : null);
  }, []);

  const handleVisibleChapter = useCallback((chapter: number) => {
    setVisibleChapter(chapter);
  }, []);

  // Navigating from the study panel (cross-refs, map) — close the mobile sheet
  const handleStudyNavigate = useCallback((ref: BibleReference) => {
    setReference(ref);
    setStudySheetOpen(false);
  }, []);

  const studyChapter = visibleChapter ?? reference?.chapter ?? 1;

  // First discovery: follow a reference out of it, or clear it, keeping a way back
  const leaveDiscoveryTo = useCallback(
    (ref: BibleReference) => {
      setReturnTo(walkthrough);
      setWalkthrough(null);
      setReference(ref);
    },
    [walkthrough]
  );
  const clearDiscovery = useCallback(() => {
    if (!walkthrough) return;
    setReturnTo(walkthrough);
    setWalkthrough(null);
    setReference({ book: walkthrough.walkthrough.book, chapter: walkthrough.walkthrough.chapter });
  }, [walkthrough]);
  /** On desktop the discovery's heading and context float over the (blurred) left pane */
  const introOnPane = !!walkthrough && !embedded && cards && showNav;

  // The card runs from the left edge to just short of the reading column, below the chapter title
  const bodyRef = useRef<HTMLDivElement>(null);
  const [introBox, setIntroBox] = useState<{ top: number; width: number } | null>(null);
  useEffect(() => {
    if (!introOnPane) {
      setIntroBox(null);
      return;
    }
    const body = bodyRef.current;
    if (!body) return;
    const measure = () => {
      const column = body.querySelector<HTMLElement>('[data-reader-column]');
      const toolbar = body.querySelector<HTMLElement>('[data-reader-toolbar]');
      if (!column || !toolbar) return false;
      const b = body.getBoundingClientRect();
      const top = Math.round(toolbar.getBoundingClientRect().bottom - b.top + 4);
      const width = Math.round(Math.min(620, Math.max(288, column.getBoundingClientRect().left - b.left - 16 - 40)));
      setIntroBox(prev => (prev && prev.top === top && prev.width === width ? prev : { top, width }));
      return true;
    };
    // The reader's column appears once the chapter has loaded
    let tries = 0;
    const id = window.setInterval(() => {
      if (measure() || ++tries > 40) window.clearInterval(id);
    }, 150);
    const ro = new ResizeObserver(() => measure());
    ro.observe(body);
    window.addEventListener('resize', measure);
    return () => {
      window.clearInterval(id);
      ro.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [introOnPane, studyPaneOpen, reference]);

  const studyWord = useCallback(
    (word: OriginalWord, verse: number) => {
      if (!reference) return;
      navigate('/study', {
        state: {
          passage: { book: reference.book, chapter: studyChapter },
          methodId: 'word',
          word: { strong: word.strong, original: word.original, translit: word.translit, gloss: word.gloss, verse },
        },
      });
    },
    [navigate, reference, studyChapter]
  );

  const startStudy = useCallback(() => {
    if (!reference) return;
    navigate('/study', { state: { passage: { book: reference.book, chapter: studyChapter } } });
  }, [navigate, reference, studyChapter]);
  const studyFocus = focusVerse && focusVerse.chapter === studyChapter ? focusVerse.verse : null;

  const sophiaPane = (
    <Suspense fallback={<div className="flex items-center justify-center h-full text-foreground/40 text-sm">Loading...</div>}>
      <ContextualSophiaPane
        onDismiss={handleDismissSophia}
        initialPrompt={sophiaPrompt}
        context="bible"
        bibleReference={reference}
        existingConversationId={resumeConversationId}
        onNavigateToPassage={handlePassageNavigate}
      />
    </Suspense>
  );

  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      {/* Mobile navigator toggle (hidden when embedded) */}
      {!embedded && (
        <div className="flex items-center gap-2 px-4 py-2 md:hidden flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground"
            onClick={() => setShowNav(!showNav)}
          >
            {showNav ? (
              <PanelLeftClose className="w-4 h-4" />
            ) : (
              <PanelLeftOpen className="w-4 h-4" />
            )}
          </Button>
        </div>
      )}

      {/* Body */}
      <div ref={bodyRef} className={`relative flex-1 flex min-h-0 ${cards ? 'gap-4 px-4 pb-4 pt-3' : ''}`}>
        {/* Navigator sidebar (a card column on desktop) */}
        {/* During a first discovery this pane fades and blurs; the discovery's card sits over it (below) */}
        <motion.div
          className={`overflow-hidden ${cards ? 'neutral-card' : 'border-r border-border/30 bg-card/30'} ${
            showNav ? 'w-72' : cards ? 'w-0 -mr-4' : 'w-0'
          } transition-all duration-300 flex-shrink-0`}
          style={cards && showNav ? MODULE_CARD_STYLE : undefined}
        >
          <div className={`w-72 h-full transition-[opacity,filter] duration-300 ${introOnPane ? 'pointer-events-none opacity-[0.28] blur-[1.6px]' : ''}`} aria-hidden={introOnPane || undefined}>
            <BibleNavigator onSelect={handleSelect} currentRef={reference} />
          </div>
        </motion.div>

        {/* The discovery's heading and context: over the blurred pane and across the empty space up to the reading column */}
        {introOnPane && walkthrough && introBox && (
          <div
            className="absolute z-20 flex flex-col overflow-hidden px-6 py-6"
            style={{
              ...MODULE_CARD_STYLE,
              left: 16,
              top: introBox.top,
              bottom: 16,
              width: introBox.width,
              background: 'hsl(var(--background) / 0.86)',
              backdropFilter: 'blur(14px)',
              WebkitBackdropFilter: 'blur(14px)',
            }}
          >
            <DiscoveryGuide discovery={walkthrough} onGoTo={leaveDiscoveryTo} onAskSophia={openSophia} onExit={clearDiscovery} />
          </div>
        )}

        {/* Reading area */}
        <div className="flex-1 min-w-0 flex flex-col">
          {planDay && !embedded && (
            <PlanDayBar
              planDay={planDay}
              currentBook={reference?.book}
              currentChapter={visibleChapter ?? reference?.chapter}
              onGoTo={setReference}
              onDismiss={() => setPlanDay(null)}
            />
          )}
          <div className="flex-1 min-h-0">
          {reference ? (
            <div className="flex h-full flex-col">
            {returnTo && !embedded && (
              <button
                type="button"
                onClick={() => {
                  setWalkthrough(returnTo);
                  setReference({ book: returnTo.walkthrough.book, chapter: returnTo.walkthrough.chapter });
                  setReturnTo(null);
                }}
                className="flex flex-shrink-0 items-center gap-2 border-b border-border/20 px-5 py-2.5 text-left text-sm text-foreground/70 hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back to your first discovery · {returnTo.walkthrough.label}
              </button>
            )}
            <div className="min-h-0 flex-1">
            <ReadingView
              // A discovery opens on the whole chapter (it scrolls itself to the passage)
              reference={walkthrough && !embedded ? { book: walkthrough.walkthrough.book, chapter: walkthrough.walkthrough.chapter } : reference}
              annotation={
                walkthrough && !embedded
                  ? { discovery: walkthrough, introInReader: !introOnPane, onGoTo: leaveDiscoveryTo, onAskSophia: openSophia, onExit: clearDiscovery }
                  : undefined
              }
              onNavigate={setReference}
              onAskSophia={handleAskSophia}
              onReflectOnChapter={embedded ? undefined : handleReflectOnChapter}
              mode={embedded ? undefined : mode}
              onModeChange={embedded ? undefined : handleModeChange}
              onVerseFocus={handleVerseFocus}
              onVisibleChapterChange={handleVisibleChapter}
              onOpenStudyPanel={!isDesktop ? () => setStudySheetOpen(true) : () => setStudyPaneOpen(o => !o)}
            />
            </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center px-6">
              <BookOpen className="w-12 h-12 text-muted-foreground/20 mb-4" />
              <h2 className="text-lg font-semibold text-foreground/60 mb-2">
                Select a Book and Chapter
              </h2>
              <p className="text-sm text-muted-foreground/50 max-w-[300px]">
                Choose from the navigator on the left to begin reading Scripture.
              </p>
            </div>
          )}
          </div>
        </div>

        {/* Desktop right column: study panel (study mode) or Sophia pane (read mode) */}
        {!embedded && isDesktop && mode === 'study' && reference && studyPaneOpen && (
          <div className="neutral-card w-[420px] flex-shrink-0 overflow-hidden" style={MODULE_CARD_STYLE}>
            <StudyPanel
              book={reference.book}
              chapter={studyChapter}
              focusVerse={studyFocus}
              tab={studyTab}
              onTabChange={setStudyTab}
              onGoToReference={handleStudyNavigate}
              onStartStudy={startStudy}
              sophia={sophiaPane}
              onAskSophia={openSophia}
              onStudyWord={studyWord}
            />
          </div>
        )}
        {!embedded && isDesktop && mode === 'read' && (
          <AnimatePresence>
            {isSophiaOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 380, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                className="neutral-card flex-shrink-0 overflow-hidden"
                style={MODULE_CARD_STYLE}
              >
                <div className="w-[380px] h-full [&>*]:!border-l-0">{sophiaPane}</div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Contextual Sophia chat pane — mobile overlay within page bounds */}
      {!embedded && !isDesktop && (
        <AnimatePresence>
          {isSophiaOpen && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
              className="absolute inset-0 z-20 bg-background"
            >
              {sophiaPane}
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Mobile study panel */}
      {!embedded && !isDesktop && mode === 'study' && reference && (
        <Sheet open={studySheetOpen} onOpenChange={setStudySheetOpen}>
          {/* The sheet portals outside AppShell's `.dark` wrapper, so re-apply the theme */}
          <SheetContent side="bottom" className={`h-[88vh] p-0 rounded-t-2xl overflow-hidden [&>button]:hidden${isDarkMode ? ' dark' : ''}`}>
            <SheetTitle className="sr-only">Study {reference.book} {studyChapter}</SheetTitle>
            <StudyPanel
              book={reference.book}
              chapter={studyChapter}
              focusVerse={studyFocus}
              tab={studyTab === 'sophia' ? 'notes' : studyTab}
              onTabChange={setStudyTab}
              onGoToReference={handleStudyNavigate}
              onStartStudy={startStudy}
              onAskSophia={prompt => {
                setStudySheetOpen(false);
                openSophia(prompt);
              }}
              onStudyWord={studyWord}
              onClose={() => setStudySheetOpen(false)}
            />
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}
