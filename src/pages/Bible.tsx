import { FirstReadingGuide } from '@/components/bible/FirstReadingGuide';
import { guideById } from '@/lib/home/firstSteps';
import { MODULE_CARD_STYLE } from '@/lib/moduleAmbient';
import { useState, useCallback, useEffect, useRef, lazy, Suspense, useMemo } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowLeft, BookOpen, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BibleNavigator } from '@/components/bible/BibleNavigator';
import { ReadingView, type BibleMode } from '@/components/bible/ReadingView';
import { StudyPanel, type StudyTab } from '@/components/bible/StudyPanel';
import { getExperience } from '@/lib/experience';
import { PageTour, usePageTour } from '@/components/onboarding-tour/PageTour';
import { PlanStartChoice, type StartGuide } from '@/components/bible/PlanStartChoice';
import { TOURS, type TourStepDef } from '@/lib/tours';
import { PrayerPause } from '@/components/bible/PrayerPause';
import { FloatingPassageJournal, useFloatingJournal } from '@/components/journal/FloatingJournal';
import { prayerDue } from '@/lib/prayerPause';
import { peekTour } from '@/lib/tours';
import { lightPassage } from '@/lib/constellation/light';
import { BehindTheText, type ReaderFocus, type StudyToolId } from '@/components/teaching/BehindTheText';
import { WideTip } from '@/components/teaching/WideTip';
import { TeachingError, blockFor, requestTeaching, teachingId } from '@/lib/teaching/generate';
import { chapterProgress } from '@/lib/teaching/session';
import type { Teaching, TeachingRequest } from '@/lib/teaching/types';
import { GuidedStudyPane, activeGuidedStudyContext, activeGuidedStudyVerse, type GuidedLaunch, type StudyVerseRef } from '@/components/study/GuidedStudyPane';
import { StepIntoMoment } from '@/components/timewalk/StepIntoMoment';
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
import { DiscoveryGuide, DiscoveryLoading } from '@/components/discovery/Annotations';
import { DiscoveryError, discoveryContext, nextRequest, requestDiscovery, requestRange, starterFor, starterInChapter, type DiscoveryRequest } from '@/lib/discovery/generate';
import { fetchPassage, getReadingHistory } from '@/lib/bibleApi';

const ContextualSophiaPane = lazy(() =>
  import('@/components/sophia/ContextualSophiaPane').then(m => ({ default: m.ContextualSophiaPane }))
);

interface BibleProps {
  embedded?: boolean;
  initialReference?: BibleReference;
}

/** Right pane: its usual widths, how wide it can go, and when the book list folds away */
const RIGHT_MIN_READ = 380;
const RIGHT_MIN_STUDY = 420;
const RIGHT_MAX = 760;
const AUTO_COLLAPSE_AT = 540;
/** The Bible always keeps at least this much width to read in */
const READER_MIN = 560;
const NAV_OPEN = 288;
const NAV_RAIL = 56;
const RIGHT_WIDTH_KEY = 'wl-bible-right-width';

export default function Bible({ embedded, initialReference }: BibleProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = !embedded
    ? (location.state as { initialReference?: BibleReference; conversationId?: string; planDay?: PlanDayState; walkthrough?: string; discover?: DiscoveryRequest; guided?: GuidedLaunch; teach?: { book: string; chapter: number; start: number; end: number }; studyTool?: StudyTab; firstSteps?: string; planStart?: boolean; startWith?: StartGuide } | null)
    : null;
  const stateRef = locationState?.initialReference;
  const incomingConversationId = locationState?.conversationId ?? null;
  const [reference, setReference] = useState<BibleReference | null>(() => {
    if (initialReference ?? stateRef) return initialReference ?? stateRef ?? null;
    // Otherwise the Bible opens where they left off: the chapter they last read
    // (kept as they scroll, in reading history). A guided study needs a passage: John 1 if there's none yet.
    const last = !embedded ? getReadingHistory()[0] : undefined;
    if (last) return { book: last.book, chapter: last.chapter };
    return locationState?.guided ? { book: 'John', chapter: 1 } : null;
  });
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
  // The pane steps aside for a discovery and comes back when it ends
  useEffect(() => {
    if (!walkthrough) setStudyPaneOpen(true);
  }, [walkthrough]);
  // A discovery lights its passage's stars (once a day each)
  useEffect(() => {
    if (!walkthrough) return;
    const wt = walkthrough.walkthrough;
    lightPassage(wt.book, wt.chapter, 'discovery', { refId: `discovery:${walkthrough.id}:${new Date().toISOString().slice(0, 10)}`, label: `Discovery · ${wt.label}` });
  }, [walkthrough]);

  // ---- Read / study mode ----
  const [mode, setMode] = useState<BibleMode>(() => {
    if (walkthrough || locationState?.guided || locationState?.studyTool) return 'study';
    try {
      return localStorage.getItem('wl-bible-mode') === 'study' ? 'study' : 'read';
    } catch {
      return 'read';
    }
  });
  // The study pane opens on its overview, unless they arrive with a guided study to open (from Home, a reading plan, the dictionary…): the study pane opens on it
  // Or with a study tool to open (e.g. Threads, from Home's "see where it goes")
  const [studyTab, setStudyTab] = useState<StudyTab>(() => (locationState?.guided ? 'guided' : locationState?.studyTool ?? 'tools'));
  const [guidedLaunch, setGuidedLaunch] = useState<GuidedLaunch | null>(() => locationState?.guided ?? null);
  const [studySheetOpen, setStudySheetOpen] = useState(() => !!(locationState?.guided || locationState?.studyTool) && !window.matchMedia('(min-width: 1024px)').matches);
  const [focusVerse, setFocusVerse] = useState<{ chapter: number; verse: number } | null>(() =>
    locationState?.studyTool && locationState.initialReference?.verse ? { chapter: locationState.initialReference.chapter, verse: locationState.initialReference.verse } : null
  );
  const [visibleChapter, setVisibleChapter] = useState<number | null>(reference?.chapter ?? null);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  /** On desktop the navigator and right pane are floating card columns */
  const cards = isDesktop && !embedded;
  const isDarkMode = useDarkMode();

  const handleModeChange = useCallback((next: BibleMode) => {
    setMode(next);
    // Study mode always shows its pane on desktop (it has no separate open/close button there), on its overview
    if (next === 'study') {
      setStudyPaneOpen(true);
      setStudyTab('tools');
    }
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
    // Study on desktop: Sophia has her own tab in the pane, and the orb would cover its buttons
    setHideOrb(sophiaVisible || (mode === 'study' && isDesktop));
  }, [embedded, sophiaVisible, mode, isDesktop, setHideOrb]);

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
    if (mode === 'study') setStudyTab('tools');
  }, [mode]);

  // Handle passage navigation from within the Sophia pane (in-page, no route change)
  const handlePassageNavigate = useCallback((ref: BibleReference) => {
    setReference(ref);
  }, []);

  // Arriving on a verse for a study tool (Home's "see where it goes"): the reader's first "nothing selected" keeps it
  const keepArrivalFocus = useRef(!!(locationState?.studyTool && locationState.initialReference?.verse));
  const handleVerseFocus = useCallback((chapter: number, verse: number | null) => {
    if (!verse && keepArrivalFocus.current) {
      keepArrivalFocus.current = false;
      return;
    }
    keepArrivalFocus.current = false;
    setFocusVerse(verse ? { chapter, verse } : null);
  }, []);

  const handleVisibleChapter = useCallback((chapter: number) => {
    setVisibleChapter(chapter);
    // Leaving the chapter lets go of its verse: coming back grounds Sophia in the chapter, not the old verse
    setFocusVerse(f => (f && f.chapter !== chapter ? null : f));
  }, []);
  /** Bumped to clear the reader's selected verse (the verse chip was dismissed) */
  const [clearSelection, setClearSelection] = useState(0);
  const dropFocusVerse = useCallback(() => {
    setFocusVerse(null);
    setClearSelection(n => n + 1);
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
    // Closed on purpose: back to the plain chapter, with nothing to go back to
    setReturnTo(null);
    setWalkthrough(null);
    setReference({ book: walkthrough.walkthrough.book, chapter: walkthrough.walkthrough.chapter });
  }, [walkthrough]);
  // ---- Discovery on any passage (highlight menu → Discovery) ----
  /** Sophia is writing one: the passage, and the error if she couldn't */
  const [pending, setPending] = useState<{ req: DiscoveryRequest; label: string; error?: string } | null>(null);
  // A walkthrough belongs to Study: Read mode hides it (kept, and back when they return to Study)
  const shownWalk = mode === 'study' ? walkthrough : null;
  const shownPending = mode === 'study' ? pending : null;
  const discoveryAbort = useRef<AbortController | null>(null);
  const startDiscovery = useCallback(async (req: DiscoveryRequest) => {
    // It lives in Study
    setMode('study');
    // A hand-written starter covers this verse: open it straight away
    if ('verse' in req) {
      const starter = starterFor(req.book, req.chapter, req.verse);
      if (starter) {
        setPending(null);
        setReturnTo(null);
        // The notes need the margin: Sophia's pane closes (asking her reopens it)
        setIsSophiaOpen(false);
        setWalkthrough(starter);
        return;
      }
    }
    discoveryAbort.current?.abort();
    const ctrl = new AbortController();
    discoveryAbort.current = ctrl;
    const { start, end } = requestRange(req);
    const label = `${req.book === 'Psalms' ? 'Psalm' : req.book} ${req.chapter}:${start}–${end}`;
    setWalkthrough(null);
    setReturnTo(null);
    setReference({ book: req.book, chapter: req.chapter });
    setPending({ req, label });
    try {
      const d = await requestDiscovery(req, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setPending(null);
      // The notes need the margin: Sophia's pane closes (asking her reopens it)
      setIsSophiaOpen(false);
      setWalkthrough(d);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setPending({ req, label, error: e instanceof DiscoveryError ? e.message : 'Something went wrong with this walkthrough. Please try again.' });
    }
  }, []);
  // Arriving with a discovery to write (e.g. Home's "Continue in Romans 8")
  const startedFromLink = useRef(false);
  useEffect(() => {
    if (startedFromLink.current || embedded) return;
    const d = locationState?.discover;
    const tch = locationState?.teach;
    if (!d && !tch) return;
    startedFromLink.current = true;
    // Behind the Text with Sophia: a journal page's teaching, or the passage a link asked for
    if (tch) startTeaching(tch);
    else if (d) startDiscovery(d);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [locationState?.discover, locationState?.teach, embedded]);

  const cancelDiscovery = useCallback(() => {
    discoveryAbort.current?.abort();
    setPending(null);
  }, []);

  // ---- Study: "Let Sophia walk you through it" (from the verse they tapped, else the top of the chapter) ----
  const walkThrough = useCallback(() => {
    if (!reference) return;
    const tapped = focusVerse && focusVerse.chapter === studyChapter ? focusVerse.verse : null;
    // From the verse they tapped, else the top of the chapter
    startTeachingAt(reference.book, studyChapter, tapped ?? 1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reference, studyChapter, focusVerse]);

  // ---- Behind the Text with Sophia ----
  const [teaching, setTeaching] = useState<Teaching | null>(null);
  const [teachPending, setTeachPending] = useState<{ req: TeachingRequest; label: string; error?: string } | null>(null);
  const [teachFocus, setTeachFocus] = useState<ReaderFocus>(null);
  // While Sophia reads aloud: the verses she's talking about, lit softly in the reader
  const [spokenVerses, setSpokenVerses] = useState<{ verses: number[]; reading: boolean } | null>(null);
  const onSpeaking = useCallback((verses: number[] | null, reading = false) => setSpokenVerses(verses?.length ? { verses, reading } : null), []);
  useEffect(() => {
    if (!spokenVerses || !teaching) return;
    const els = spokenVerses.verses.flatMap(v => [...document.querySelectorAll<HTMLElement>(`[data-chapter="${teaching.chapter}"] [data-verse="${v}"]`)]);
    // Being read aloud: a stronger light; being taught on: a soft one
    els.forEach(el => (el.dataset.spokenVerse = spokenVerses.reading ? 'read' : '1'));
    return () => els.forEach(el => delete el.dataset.spokenVerse);
  }, [spokenVerses, teaching]);
  /** Behind the Text's notes: laid out open around the passage, or one at a time on tap (remembered) */
  const [notesOpen, setNotesOpen] = useState(() => {
    try {
      return localStorage.getItem('wl-btt-notes') !== 'collapsed';
    } catch {
      return true;
    }
  });
  const toggleNotes = useCallback(() => {
    setNotesOpen(o => {
      try {
        localStorage.setItem('wl-btt-notes', o ? 'collapsed' : 'open');
      } catch {
        /* ignore */
      }
      return !o;
    });
  }, []);
  /** Behind the Text opens wide (book list folded, pane at its widest); set up once the widths exist below */
  const widenForTeaching = useRef<() => void>(() => {});
  const restoreAfterTeaching = useRef<() => void>(() => {});
  /** Last verse of each chapter taught (for blocks, "keep going" and the chapter recap) */
  const [lastVerses, setLastVerses] = useState<Record<string, number>>({});
  const [teachVersion, setTeachVersion] = useState(0);
  const teachAbort = useRef<AbortController | null>(null);
  const lastVerseOf = useCallback(async (book: string, chapter: number) => {
    const key = `${book}:${chapter}`;
    if (lastVerses[key]) return lastVerses[key];
    const p = await fetchPassage({ book, chapter }, { translation: 'BSB' }).catch(() => null);
    const n = p?.verses.length ? p.verses[p.verses.length - 1].number : 0;
    if (n) setLastVerses(v => ({ ...v, [key]: n }));
    return n;
  }, [lastVerses]);
  const startTeaching = useCallback(async (req: TeachingRequest) => {
    // It lives in Study: any Discovery steps aside
    discoveryAbort.current?.abort();
    setPending(null);
    setWalkthrough(null);
    setReturnTo(null);
    setMode('study');
    setStudyPaneOpen(true);
    setStudyTab('teaching');
    setStudySheetOpen(true);
    widenForTeaching.current();
    setReference(r => (r && r.book === req.book && r.chapter === req.chapter ? r : { book: req.book, chapter: req.chapter }));
    teachAbort.current?.abort();
    const ctrl = new AbortController();
    teachAbort.current = ctrl;
    const label = `${req.book === 'Psalms' ? 'Psalm' : req.book} ${req.chapter}:${req.start}–${req.end}`;
    setTeaching(null);
    setTeachPending({ req, label });
    lastVerseOf(req.book, req.chapter);
    try {
      const t = await requestTeaching(req, ctrl.signal);
      if (ctrl.signal.aborted) return;
      setTeachPending(null);
      setTeaching(t);
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setTeachPending({ req, label, error: e instanceof TeachingError ? e.message : 'Something went wrong with this teaching. Please try again.' });
    }
  }, [lastVerseOf]);
  const startTeachingAt = useCallback(async (book: string, chapter: number, verse: number) => {
    const last = await lastVerseOf(book, chapter);
    startTeaching({ book, chapter, ...blockFor(verse, last || undefined) });
  }, [lastVerseOf, startTeaching]);
  const endTeaching = useCallback(() => {
    teachAbort.current?.abort();
    setTeaching(null);
    setTeachPending(null);
    setTeachFocus(null);
    setStudyTab('tools');
    restoreAfterTeaching.current();
  }, []);
  const teachLast = teaching ? lastVerses[`${teaching.book}:${teaching.chapter}`] ?? null : null;
  const teachNext =
    teaching && teachLast && teaching.end < teachLast
      ? (() => {
          const b = blockFor(teaching.end + 1, teachLast);
          return { label: `${teaching.book === 'Psalms' ? 'Psalm' : teaching.book} ${teaching.chapter}:${b.start}–${b.end}`, go: () => startTeaching({ book: teaching.book, chapter: teaching.chapter, ...b }) };
        })()
      : null;
  const teachChapterComplete = useMemo(
    () => (teaching && teachLast ? chapterProgress(teaching.book, teaching.chapter, teachLast).complete : false),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [teaching, teachLast, teachFocus, teachVersion]
  );
  /** From a Discovery: Behind the Text with Sophia on that passage */
  const goDeeper = useCallback(() => {
    const wt = walkthrough?.walkthrough;
    if (!wt) return;
    const first = wt.verses.find(v => !v.context)?.n ?? wt.verses[0]?.n ?? 1;
    startTeachingAt(wt.book, wt.chapter, first);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [walkthrough]);

  // "Keep going": the verses after this discovery, if the chapter has more
  const [chapterLength, setChapterLength] = useState<number | null>(null);
  useEffect(() => {
    if (!walkthrough) return;
    let live = true;
    fetchPassage({ book: walkthrough.walkthrough.book, chapter: walkthrough.walkthrough.chapter }, { translation: 'BSB' })
      .then(p => live && setChapterLength(p.verses.length ? p.verses[p.verses.length - 1].number : null))
      .catch(() => live && setChapterLength(null));
    return () => {
      live = false;
    };
  }, [walkthrough]);
  const nextReq = walkthrough && chapterLength ? nextRequest(walkthrough, chapterLength) : null;
  const next = nextReq && 'start' in nextReq
    ? { label: `${nextReq.book === 'Psalms' ? 'Psalm' : nextReq.book} ${nextReq.chapter}:${nextReq.start}–${nextReq.end}`, go: () => startDiscovery(nextReq) }
    : null;

  /** On desktop the discovery's heading and context float over the (blurred) left pane */
  const introOnPane = (!!shownWalk || !!shownPending) && !embedded && cards && showNav;

  // The card runs from the left edge to just short of the reading column, below the chapter title
  const bodyRef = useRef<HTMLDivElement>(null);

  // ---- Right pane width (desktop): drag its edge to widen it ----
  // From its usual size up to RIGHT_MAX, always leaving the Bible READER_MIN to read in.
  // Past AUTO_COLLAPSE_AT the book list folds to its rail, and it comes back when the pane narrows again.
  // If they open the book list themselves while the pane is wide, it stays open and the pane makes room.
  const [bodyWidth, setBodyWidth] = useState(0);
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBodyWidth(el.clientWidth));
    ro.observe(el);
    setBodyWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  const rightMin = mode === 'study' ? RIGHT_MIN_STUDY : RIGHT_MIN_READ;
  const [rightWanted, setRightWanted] = useState(() => {
    try {
      return Number(localStorage.getItem(RIGHT_WIDTH_KEY)) || 0;
    } catch {
      return 0;
    }
  });
  const [navAuto, setNavAuto] = useState(false); // folded by us, not by them
  const [navPinned, setNavPinned] = useState(false); // opened by them while the pane was wide
  const [dragging, setDragging] = useState(false);
  const rightMaxFor = (navOpen: boolean) =>
    Math.max(rightMin, Math.min(RIGHT_MAX, bodyWidth - 32 - (navOpen ? NAV_OPEN : NAV_RAIL) - 32 - READER_MIN));
  const rightWidth = bodyWidth ? Math.min(Math.max(rightWanted, rightMin), rightMaxFor(showNav)) : rightMin;
  // A discovery leans on the book list's space for its card: leave the list alone while one is open
  const discoveryOpen = !!shownWalk || !!shownPending;
  useEffect(() => {
    if (!cards || discoveryOpen) return;
    if (rightWanted >= AUTO_COLLAPSE_AT && showNav && !navPinned) {
      setShowNav(false);
      setNavAuto(true);
    } else if (rightWanted < AUTO_COLLAPSE_AT) {
      if (navAuto) {
        setShowNav(true);
        setNavAuto(false);
      }
      if (navPinned) setNavPinned(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rightWanted, cards, discoveryOpen]);
  const toggleNav = (open: boolean) => {
    setShowNav(open);
    setNavAuto(false);
    // Opening it while the pane is wide: their choice, keep it open (the pane narrows to fit)
    setNavPinned(open && rightWanted >= AUTO_COLLAPSE_AT);
  };
  const setRight = (w: number) => {
    setRightWanted(w);
    try {
      localStorage.setItem(RIGHT_WIDTH_KEY, String(Math.round(w)));
    } catch {
      /* fine: the width just isn't remembered */
    }
  };
  // ---- Behind the Text: room to study (desktop) ----
  /** What the layout was before it widened, to put back when it ends (unless they resized it themselves) */
  const beforeWide = useRef<number | null>(null);
  const [wideTip, setWideTip] = useState(false);
  widenForTeaching.current = () => {
    if (!cards) return;
    if (beforeWide.current === null) beforeWide.current = rightWanted;
    // The width animates (and the book list folds itself away once the pane is this wide)
    setRightWanted(RIGHT_MAX);
    try {
      if (!localStorage.getItem('wl-btt-wide-tip')) {
        localStorage.setItem('wl-btt-wide-tip', '1');
        window.setTimeout(() => setWideTip(true), 450);
      }
    } catch {
      /* ignore */
    }
  };
  restoreAfterTeaching.current = () => {
    if (beforeWide.current !== null) setRightWanted(beforeWide.current);
    beforeWide.current = null;
    setWideTip(false);
  };
  const startResize = (e: React.PointerEvent) => {
    // They're choosing the width themselves now: keep it when the teaching ends
    beforeWide.current = null;
    setWideTip(false);
    e.preventDefault();
    const startX = e.clientX;
    const startW = rightWidth;
    // Dragging past what fits with the list open is how the list folds away
    const limit = () => rightMaxFor(false);
    setDragging(true);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    const move = (ev: PointerEvent) => setRight(Math.min(Math.max(startW + (startX - ev.clientX), rightMin), limit()));
    const up = () => {
      setDragging(false);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const resizeHandle = (
    <div
      role="separator"
      data-tour-id="bible-resize"
      aria-orientation="vertical"
      aria-label="Resize the side pane"
      aria-valuemin={rightMin}
      aria-valuemax={rightMaxFor(false)}
      aria-valuenow={Math.round(rightWidth)}
      tabIndex={0}
      onPointerDown={startResize}
      onDoubleClick={() => setRight(rightMin)}
      onKeyDown={e => {
        if (e.key === 'ArrowLeft') setRight(Math.min(rightWidth + 40, rightMaxFor(false)));
        if (e.key === 'ArrowRight') setRight(Math.max(rightWidth - 40, rightMin));
      }}
      title="Drag to resize · double-click to reset"
      className="group relative -mx-4 w-4 flex-shrink-0 cursor-col-resize self-stretch outline-none"
    >
      <span
        className={`absolute left-1/2 top-1/2 h-12 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors ${
          dragging ? 'bg-foreground/50' : wideTip ? 'bg-foreground/45' : 'bg-foreground/0 group-hover:bg-foreground/30 group-focus-visible:bg-foreground/40'
        }`}
      />
      {wideTip && <WideTip onDone={() => setWideTip(false)} />}
    </div>
  );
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

  // A word study of a word from the dictionary: right here, in the study pane
  const studyWord = useCallback((word: OriginalWord, verse: number) => {
    setGuidedLaunch({ methodId: 'word', word: { strong: word.strong, original: word.original, translit: word.translit, gloss: word.gloss, verse } });
    setStudyTab('guided');
  }, []);
  const studyFocus = focusVerse && focusVerse.chapter === studyChapter ? focusVerse.verse : null;

  // What Sophia sees: the discovery's passage, else the verse they tapped, else the chapter in view
  const sophiaFocusLabel = !reference
    ? undefined
    : shownWalk
      ? shownWalk.walkthrough.label
      : focusVerse && focusVerse.chapter === studyChapter
        ? `${reference.book === 'Psalms' ? 'Psalm' : reference.book} ${focusVerse.chapter}:${focusVerse.verse}`
        : `${reference.book === 'Psalms' ? 'Psalm' : reference.book} ${studyChapter}`;

  // A guided study open in the study pane: Sophia knows the step and what they've written
  const [guidedContext, setGuidedContext] = useState<string | undefined>(() => activeGuidedStudyContext());
  // Its chosen verse stays marked in the reader (study mode, that book), its menu closed once used
  const [studyVerse, setStudyVerse] = useState<StudyVerseRef | null>(() => activeGuidedStudyVerse());
  const clearReaderSelection = useCallback(() => setClearSelection(n => n + 1), []);
  const consumeGuidedLaunch = useCallback(() => {
    setGuidedLaunch(null);
    // Once: a refresh or Back shouldn't start it again
    if (locationState?.guided) navigate(location.pathname, { replace: true, state: { ...locationState, guided: undefined } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const guidedPane = reference ? (
    <GuidedStudyPane
      book={reference.book}
      chapter={studyChapter}
      focusVerse={focusVerse}
      onAskSophia={prompt => {
        // Phones: the study sheet steps aside for Sophia
        if (!isDesktop) setStudySheetOpen(false);
        openSophia(prompt);
      }}
      onContext={setGuidedContext}
      onGoTo={handleStudyNavigate}
      onDone={() => setStudyTab('tools')}
      onStudyVerse={setStudyVerse}
      onClearSelection={clearReaderSelection}
      launch={guidedLaunch}
      onLaunched={consumeGuidedLaunch}
    />
  ) : null;

  // A tour queued by "where to begin" (a guided study, or a first discovery): once the page has settled
  const pageTour = usePageTour(['guided-study', 'deep-dive'], 1600);
  // Day 1 of a new reading plan: Sophia asks read or study, then shows the page from that angle
  // …or a passage they chose in "Start wherever you like", with why it's a good one
  const [startChoice, setStartChoice] = useState(() => (!!locationState?.planStart && !!locationState?.planDay) || !!locationState?.startWith);
  const [startGuide] = useState(() => locationState?.startWith ?? null);
  const [startTour, setStartTour] = useState<TourStepDef[] | null>(null);

  // A pause to pray before opening the Word (once a day by default; they choose how often). Not over a
  // tour that's about to show the page, and not when the Bible is shown inside another page.
  const [firstGuide, setFirstGuide] = useState(() => (locationState?.firstSteps ? guideById(locationState.firstSteps) : null));
  const [praying, setPraying] = useState(() => !embedded && prayerDue() && !peekTour(['guided-study', 'deep-dive']));
  // Notes on the chapter, floating over the page while studying
  const [notesFloating, setNotesFloating] = useFloatingJournal('bible');

  // Behind the Text draws on the page like a Discovery: this stop's verses in focus, its phrases marked
  const teachAnnotation = useMemo<Discovery | null>(() => {
    if (mode !== 'study' || !teaching?.verses || !teachFocus || reference?.book !== teaching.book || reference?.chapter !== teaching.chapter) return null;
    const [a, b] = teachFocus.verses;
    return {
      id: `${teaching.id}:${a}-${b}:${teachFocus.marks.length}`,
      walkthrough: {
        book: teaching.book,
        chapter: teaching.chapter,
        label: teaching.label,
        minutes: 8,
        heading: teaching.title,
        intro: teaching.intro,
        context: { heading: '', paragraphs: [], cites: [] },
        verses: teaching.verses.map(v => ({
          n: v.n,
          text: v.text,
          context: v.n < a || v.n > b,
          marks: teachFocus.marks.filter(m => m.verse === v.n).map(m => ({ phrase: m.phrase, style: m.style, note: m.note })),
        })),
        threadTitle: '',
        threadSub: '',
        finale: '',
      },
      thread: { title: '', sub: '', rows: [], end: { title: '', cites: [] } },
      generated: { model: '', createdAt: '', cached: true },
    } as unknown as Discovery;
  }, [mode, teaching, teachFocus, reference?.book, reference?.chapter]);

  const teachingPane = teaching || teachPending ? (
    <BehindTheText
      teaching={teaching}
      pending={teachPending}
      onRetry={() => teachPending && startTeaching(teachPending.req)}
      onClose={endTeaching}
      onFocus={setTeachFocus}
      onSpeaking={onSpeaking}
      onGoTo={ref => {
        setReference(ref);
        if (!isDesktop) setStudySheetOpen(false);
      }}
      onOpenTool={(tool: StudyToolId, verse?: number) => {
        if (teaching && verse) setFocusVerse({ chapter: teaching.chapter, verse });
        setStudyTab(tool);
      }}
      next={teachNext}
      chapterLastVerse={teachLast}
      chapterComplete={teachChapterComplete}
      onOpenJournal={id => navigate('/journal', { state: { entryId: `teaching-${id}` } })}
      onProgress={() => setTeachVersion(v => v + 1)}
      notesOpen={notesOpen}
      onToggleNotes={toggleNotes}
    />
  ) : null;

  const sophiaPane = (
    <Suspense fallback={<div className="flex items-center justify-center h-full text-foreground/40 text-sm">Loading...</div>}>
      <ContextualSophiaPane
        onDismiss={handleDismissSophia}
        initialPrompt={sophiaPrompt}
        context="bible"
        bibleReference={reference}
        existingConversationId={resumeConversationId}
        onNavigateToPassage={handlePassageNavigate}
        extraContext={shownWalk ? discoveryContext(shownWalk) : mode === 'study' ? guidedContext : undefined}
        // Sent once: the page lets go of it, so reopening the pane doesn't ask again
        onInitialPromptSent={() => setSophiaPrompt(undefined)}
        focusLabel={sophiaFocusLabel}
        // Dismissing a verse steps back to its chapter; dismissing the chapter takes the passage off
        onDismissFocus={!shownWalk && focusVerse && focusVerse.chapter === studyChapter ? dropFocusVerse : undefined}
        hideClose={mode === 'study' && isDesktop}
      />
    </Suspense>
  );

  return (
    <div className="h-full flex flex-col relative overflow-hidden">
      {/* Arrived from "where to begin": Sophia's tour of the page */}
      {pageTour}
      {praying && <PrayerPause onClose={() => setPraying(false)} />}
      {startChoice && !praying && (planDay || startGuide) && (
        <PlanStartChoice
          planDay={startGuide ? null : planDay}
          guide={startGuide}
          onSkip={() => setStartChoice(false)}
          onPick={m => {
            handleModeChange(m);
            // Studying: open on the Study overview (two ways to study, then Look closer), whatever tab their profile prefers
            if (m === 'study') setStudyTab('tools');
            setStartChoice(false);
            // Give the page a moment to open its panes, then show it from that angle
            window.setTimeout(() => setStartTour(TOURS[m === 'read' ? 'bible-read' : 'bible-study']), 500);
          }}
        />
      )}
      {startTour && <PageTour steps={startTour} onDone={() => setStartTour(null)} />}
      {/* A first reading (new to faith, or exploring): a guide beside the passage, after the prayer pause */}
      {firstGuide && !praying && reference?.book === firstGuide.book && reference?.chapter === firstGuide.chapter && <FirstReadingGuide guide={firstGuide} onClose={() => setFirstGuide(null)} />}
      {notesFloating && mode === 'study' && !embedded && reference && <FloatingPassageJournal book={reference.book} chapter={reference.chapter} onClose={() => setNotesFloating(false)} />}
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
          data-tour-id="bible-books"
          className={`overflow-hidden ${cards ? 'neutral-card' : 'border-r border-border/30 bg-card/30'} ${
            showNav ? 'w-72' : cards ? 'w-14' : 'w-0'
          } transition-all duration-300 flex-shrink-0 relative`}
          style={cards ? MODULE_CARD_STYLE : undefined}
        >
          {/* Folded (desktop): a slim rail to open it again */}
          {cards && !showNav && (
            <div className="absolute inset-0 z-10 flex flex-col items-center gap-2 pt-3">
              <button
                type="button"
                onClick={() => toggleNav(true)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground"
                aria-label="Open the book list"
                title="Open the book list"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
              {reference && (
                <span className="mt-2 text-[11px] font-medium tracking-wide text-foreground/45 [writing-mode:vertical-rl] rotate-180">
                  {reference.book === 'Psalms' ? 'Psalm' : reference.book} {reference.chapter}
                </span>
              )}
            </div>
          )}
          <div className={`w-72 h-full transition-[opacity,filter] duration-300 ${cards && !showNav ? 'invisible' : ''} ${introOnPane ? 'pointer-events-none opacity-[0.28] blur-[1.6px]' : ''}`} aria-hidden={introOnPane || undefined}>
            <BibleNavigator onSelect={handleSelect} currentRef={reference} onCollapse={cards ? () => toggleNav(false) : undefined} />
          </div>
        </motion.div>

        {/* The discovery's heading and context: over the blurred pane and across the empty space up to the reading column */}
        {introOnPane && (shownWalk || shownPending) && introBox && (
          <div
            data-tour-id="discovery-card"
            // Lifted above the pane behind it: a soft drop shadow (deeper in dark mode, where it has to read on near-black)
            className="absolute z-20 flex flex-col overflow-hidden px-6 py-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.22),0_6px_16px_-6px_rgba(0,0,0,0.12)] dark:shadow-[0_28px_70px_-6px_rgba(0,0,0,0.95),0_10px_28px_-4px_rgba(0,0,0,0.8),0_0_0_1px_rgba(255,255,255,0.05)]"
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
            {shownPending ? (
              <DiscoveryLoading label={shownPending.label} error={shownPending.error} onRetry={() => startDiscovery(shownPending.req)} onCancel={cancelDiscovery} />
            ) : (
              shownWalk && <DiscoveryGuide discovery={shownWalk} onGoTo={leaveDiscoveryTo} onAskSophia={openSophia} onExit={clearDiscovery} next={next} onGoDeeper={goDeeper} />
            )}
          </div>
        )}

        {/* Reading area */}
        <div className="relative flex-1 min-w-0 flex flex-col">
          {/* Phones (no left pane): the writing-in-progress card floats over the reader */}
          {shownPending && !introOnPane && !embedded && (
            <div
              className="absolute inset-x-3 bottom-3 z-30 max-h-[72%] overflow-y-auto rounded-[22px] border p-5"
              style={{ ...MODULE_CARD_STYLE, background: 'hsl(var(--background) / 0.95)' }}
            >
              <DiscoveryLoading label={shownPending.label} error={shownPending.error} onRetry={() => startDiscovery(shownPending.req)} onCancel={cancelDiscovery} />
            </div>
          )}
          {planDay && !embedded && (
            <PlanDayBar
              planDay={planDay}
              currentBook={reference?.book}
              currentChapter={visibleChapter ?? reference?.chapter}
              onGoTo={setReference}
              onDismiss={() => setPlanDay(null)}
            />
          )}
          {reference && !embedded && (
            <StepIntoMoment
              book={reference.book}
              chapter={visibleChapter ?? reference.chapter}
              label="Step into this moment in TimeWalk"
              className="mx-4 mt-2 self-start rounded-full border border-border/40 px-3 py-1 text-xs text-foreground/65 transition-colors hover:bg-foreground/[0.04] hover:text-foreground sm:mx-6"
            />
          )}
          <div className="flex-1 min-h-0">
          {reference ? (
            <div className="flex h-full flex-col">
            {returnTo && mode === 'study' && !embedded && (
              <button
                type="button"
                onClick={() => {
                  setWalkthrough(returnTo);
                  setReference({ book: returnTo.walkthrough.book, chapter: returnTo.walkthrough.chapter });
                  setReturnTo(null);
                }}
                className="flex flex-shrink-0 items-center gap-2 border-b border-border/20 px-5 py-2.5 text-left text-sm text-foreground/70 hover:text-foreground"
              >
                <ArrowLeft className="h-4 w-4" /> Back to your discovery · {returnTo.walkthrough.label}
              </button>
            )}
            <div className="min-h-0 flex-1">
            <ReadingView
              // A discovery opens on the whole chapter (it scrolls itself to the passage)
              reference={shownWalk && !embedded ? { book: shownWalk.walkthrough.book, chapter: shownWalk.walkthrough.chapter } : reference}
              annotation={
                shownWalk && !embedded
                  ? { discovery: shownWalk, introInReader: !introOnPane, onGoTo: leaveDiscoveryTo, onAskSophia: openSophia, onExit: clearDiscovery, next, onGoDeeper: goDeeper }
                  : teachAnnotation
                    ? { discovery: teachAnnotation, introInReader: false, onGoTo: setReference, onAskSophia: openSophia, onExit: endTeaching, next: null, notesExpanded: notesOpen }
                    : undefined
              }
              onNavigate={setReference}
              onAskSophia={handleAskSophia}
              onReflectOnChapter={embedded ? undefined : handleReflectOnChapter}
              mode={embedded ? undefined : mode}
              onModeChange={embedded ? undefined : handleModeChange}
              onVerseFocus={handleVerseFocus}
              clearSelection={clearSelection}
              studyVerse={mode === 'study' && studyVerse && reference && studyVerse.book === reference.book ? studyVerse : null}
              onVisibleChapterChange={handleVisibleChapter}
              // Phones only: the study sheet's way in (on desktop the pane is always there in study mode)
              onOpenStudyPanel={!isDesktop ? () => setStudySheetOpen(true) : undefined}
              onPray={embedded ? undefined : () => setPraying(true)}
              onToggleNotes={embedded ? undefined : () => setNotesFloating(!notesFloating)}
              notesOpen={notesFloating}
              // The "connects to" hint on a verse: where it reaches, in the Threads tool
              onShowThreads={(chapter, verse) => {
                setFocusVerse({ chapter, verse });
                setStudyTab('threads');
                if (!isDesktop) setStudySheetOpen(true);
              }}
              onDiscover={embedded ? undefined : startDiscovery}
              pendingFocus={
                shownPending
                  ? { chapter: shownPending.req.chapter, ...requestRange(shownPending.req) }
                  : !teachAnnotation && mode === 'study' && teaching && teachFocus && reference?.book === teaching.book && reference?.chapter === teaching.chapter
                    ? { chapter: teaching.chapter, start: teachFocus.verses[0], end: teachFocus.verses[1] }
                    : null
              }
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
        {!embedded && isDesktop && mode === 'study' && reference && studyPaneOpen && resizeHandle}
        {!embedded && isDesktop && mode === 'study' && reference && studyPaneOpen && (
          <div
            className={`neutral-card flex-shrink-0 overflow-hidden ${dragging ? '' : 'transition-[width] duration-300'}`}
            style={{ ...MODULE_CARD_STYLE, width: rightWidth }}
          >
            <StudyPanel
              book={reference.book}
              chapter={studyChapter}
              focusVerse={studyFocus}
              tab={studyTab}
              onTabChange={setStudyTab}
              onGoToReference={handleStudyNavigate}
              guided={guidedPane}
              onWalkthrough={walkThrough}
              walkthroughLabel={teaching?.label ?? teachPending?.label ?? null}
              teaching={teachingPane}
              sophia={sophiaPane}
              onAskSophia={openSophia}
              onStudyWord={studyWord}
            />
          </div>
        )}
        {!embedded && isDesktop && mode === 'read' && isSophiaOpen && resizeHandle}
        {!embedded && isDesktop && mode === 'read' && (
          <AnimatePresence>
            {isSophiaOpen && (
              <motion.div
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: rightWidth, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={dragging ? { duration: 0 } : { duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                className="neutral-card flex-shrink-0 overflow-hidden"
                style={MODULE_CARD_STYLE}
              >
                <div data-tour-id="bible-sophia" className="h-full [&>*]:!border-l-0" style={{ width: rightWidth }}>{sophiaPane}</div>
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
              tab={studyTab === 'sophia' ? 'tools' : studyTab}
              onTabChange={setStudyTab}
              onGoToReference={handleStudyNavigate}
              guided={guidedPane}
              onWalkthrough={() => {
                setStudySheetOpen(false);
                walkThrough();
              }}
              walkthroughLabel={teaching?.label ?? teachPending?.label ?? null}
              teaching={teachingPane}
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
