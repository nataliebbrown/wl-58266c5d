import { useState, useEffect, useCallback, useRef, lazy, Suspense } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { SophiaBubble } from './SophiaBubble';
import { TypewriterText } from './TypewriterText';
import { getGreeting, getStepMessage, getFinale, TOUR_STEP_ORDER } from './tourContent';
import type { TourStepId } from './tourContent';
import { useVoiceOutput } from '@/hooks/useVoiceOutput';
import { useDarkMode } from '@/components/layout/DarkModeContext';

/** Sophia reads the welcome aloud. Off for now; set to true to bring it back. */
const SPEAK_GREETING = false;
import { WELCOME_BACKDROP } from '@/components/home/homeTheme';
import { getQuizData } from '@/lib/onboardingState';
import { answeredAll, answersFrom } from '@/lib/home/startingPoints';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

// ============ Types ============

interface DashboardTourProps {
  userName: string;
  spiritualBackground: string;
  onComplete: (action: string) => void;
  onSkip: () => void;
  onClosing?: () => void;
  /** Start at the first card, without Sophia's intro (the first-discovery welcome replaced it) */
  skipIntro?: boolean;
  /** After Sophia's intro: where they'd like to begin (in place of "Show me around / I'll explore on my own") */
  chooser?: React.ReactNode;
  /** The chooser is showing the persona view: it takes the whole screen */
  chooserFull?: boolean;
  /** The cards to visit, in order (cards not on the page are skipped) */
  order?: readonly TourStepId[];
  /** Sophia's words for a card, in place of its usual ones */
  messages?: Partial<Record<TourStepId, string>>;
  /** How it ends: Sophia asking what's next (all choices as equal outline buttons), beside a card, or centered under the header when `at` is left out */
  ending?: { at?: TourStepId; text: string; choices: { label: string; action: string }[] };
}

// step: -1 = welcome overlay, 0–2 = tour steps, 3 = closing
/** -1 = welcome, 0…n-1 = the card steps, n = closing */
type TourStep = number;

// ============ Helpers ============

function getElementRect(selector: string): DOMRect | null {
  const el = document.querySelector(`[data-tour="${selector}"]`);
  return el ? el.getBoundingClientRect() : null;
}

type ArrowSide = 'left' | 'right' | 'top' | null;

// Map finale action to the data-tour selector for positioning
const ACTION_TO_SELECTOR: Record<string, TourStepId> = {
  sophia: 'sophia-panel',
  scripture: 'scripture-card',
  curriculum: 'curriculum-card',
};

/** Where each card's bubble sits on Home's layout: beside Sophia's panel (right column),
 *  beside the center column, and beside the curriculum card (left column). */
const PREFERRED_SIDE: Partial<Record<TourStepId, 'left' | 'right' | 'below'>> = {
  'sophia-panel': 'left',
  'scripture-card': 'left',
  'curriculum-card': 'right',
  'rhythm-card': 'right',
  'constellation-card': 'left',
};

/** Centred just under the page header, with no pointer (an ending that isn't about one card) */
function topCenterPosition(): { x: number; y: number; arrow: ArrowSide } {
  const header = document.querySelector('header')?.getBoundingClientRect();
  return { x: Math.max(16, window.innerWidth / 2 - 170), y: (header?.bottom ?? 96) + 16, arrow: null };
}

function getBubblePosition(stepId: TourStepId): { x: number; y: number; arrow: ArrowSide } {
  const rect = getElementRect(stepId);
  if (!rect) return { x: window.innerWidth / 2 - 170, y: window.innerHeight / 2, arrow: null };

  const bubbleWidth = 340;
  const bubbleHeight = 300;
  const gap = 16;
  const margin = 16;
  const clampY = (y: number) => Math.max(80, Math.min(y, window.innerHeight - bubbleHeight - 80));
  const clampX = (x: number) => Math.max(margin, Math.min(x, window.innerWidth - bubbleWidth - margin));

  const fitsRight = window.innerWidth - rect.right > bubbleWidth + gap + margin;
  const fitsLeft = rect.left > bubbleWidth + gap + margin;
  const fitsBelow = window.innerHeight - rect.bottom > 220;

  const right = { x: rect.right + gap, y: clampY(rect.top + 20), arrow: 'left' as ArrowSide };
  const left = { x: rect.left - bubbleWidth - gap, y: clampY(rect.top + 20), arrow: 'right' as ArrowSide };
  const below = { x: clampX(rect.left + rect.width / 2 - bubbleWidth / 2), y: rect.bottom + gap, arrow: 'top' as ArrowSide };

  const preferred = PREFERRED_SIDE[stepId];
  if (preferred === 'left' && fitsLeft) return left;
  if (preferred === 'right' && fitsRight) return right;
  if (preferred === 'below' && fitsBelow) return below;

  if (fitsRight) return right;
  if (fitsLeft) return left;
  if (fitsBelow) return below;
  return { x: clampX(rect.left - bubbleWidth - gap), y: clampY(rect.top + 20), arrow: 'right' };
}

// ============ Tour Card CSS Management ============

function applyCardClasses(activeSelector: string | null) {
  // Drop any stale highlight first (e.g. from an element that's no longer a step)
  document.querySelectorAll('.tour-active, .tour-dimmed').forEach((el) => {
    if (!el.hasAttribute('data-tour')) el.classList.remove('tour-active', 'tour-dimmed');
  });
  document.querySelectorAll('.tour-lift').forEach((el) => el.classList.remove('tour-lift'));
  const active = activeSelector ? document.querySelector(`[data-tour="${activeSelector}"]`) : null;
  document.querySelectorAll('[data-tour]').forEach((el) => {
    const id = el.getAttribute('data-tour');
    if (activeSelector === null) {
      // Closing or inactive — remove all tour classes
      el.classList.remove('tour-active', 'tour-dimmed');
    } else {
      el.classList.toggle('tour-active', id === activeSelector);
      // A card that holds the active one (the center column holds the learning path) isn't dimmed,
      // or the active card would fade and blur with it
      el.classList.toggle('tour-dimmed', id !== activeSelector && !(active && el.contains(active)));
    }
  });
  // A card inside a layer of its own (Sophia's column sits at z-index 2) can't rise above the
  // blur by itself: lift each such layer it sits in
  for (let a = active?.parentElement; a && a !== document.body; a = a.parentElement) {
    const s = getComputedStyle(a);
    const ownLayer = (s.position !== 'static' && s.zIndex !== 'auto') || s.transform !== 'none' || s.filter !== 'none' || s.isolation === 'isolate' || Number(s.opacity) < 1;
    if (ownLayer) a.classList.add('tour-lift');
  }
}

function clearCardClasses() {
  // Clear from anything carrying a tour class, not just current targets, so no
  // highlight is ever left behind on an element that's no longer a tour step
  document.querySelectorAll('[data-tour], .tour-active, .tour-dimmed, .tour-lift').forEach((el) => {
    el.classList.remove('tour-active', 'tour-dimmed', 'tour-lift');
  });
}

// ============ Progress Dots ============

function ProgressDots({
  current,
  total,
  onPrev,
  onNext,
  onDotClick,
  onSkip,
}: {
  current: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onDotClick: (index: number) => void;
  onSkip: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 20 }}
      transition={{ duration: 0.3 }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 px-4 py-2.5 rounded-full border border-wl-olive/25 dark:border-wl-olive-300/25 tour-bubble-card"
      style={{
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
      }}
    >
      <button
        onClick={onPrev}
        disabled={current === 0}
        className="p-1 rounded-full text-foreground/60 dark:text-foreground/70 hover:text-foreground hover:bg-foreground/10 disabled:opacity-25 disabled:pointer-events-none transition-all"
        aria-label="Previous step"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
      <div className="flex items-center gap-2">
        {Array.from({ length: total }).map((_, i) => (
          <button
            key={i}
            onClick={() => onDotClick(i)}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === current
                ? 'w-8 bg-wl-stone dark:bg-wl-olive-300'
                : i < current
                ? 'w-2 bg-wl-olive/50 dark:bg-wl-olive-300/50'
                : 'w-2 bg-foreground/20'
            }`}
            aria-label={`Go to step ${i + 1}`}
          />
        ))}
      </div>
      <button
        onClick={onNext}
        className="p-1 rounded-full text-foreground/60 dark:text-foreground/70 hover:text-foreground hover:bg-foreground/10 transition-all"
        aria-label="Next step"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
      <div className="w-px h-4 bg-foreground/15" />
      <button
        onClick={onSkip}
        className="text-sm text-foreground/60 dark:text-foreground/70 hover:text-foreground/90 dark:hover:text-foreground/90 transition-colors"
      >
        Skip tour
      </button>
    </motion.div>
  );
}

// ============ Main Component ============

export function DashboardTour({
  userName,
  spiritualBackground,
  onComplete,
  onSkip,
  onClosing,
  skipIntro = false,
  chooser,
  chooserFull = false,
  order = TOUR_STEP_ORDER,
  messages,
  ending,
}: DashboardTourProps) {
  const [step, setStep] = useState<TourStep>(skipIntro ? 0 : -1);
  const [showActions, setShowActions] = useState(false);
  const [showWelcomeButtons, setShowWelcomeButtons] = useState(false);
  const [bubblePos, setBubblePos] = useState<{ x: number; y: number; arrow: ArrowSide }>({ x: 0, y: 0, arrow: null });
  const resizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { speak, stop: stopSpeaking, isSpeaking } = useVoiceOutput();
  const isDarkMode = useDarkMode();
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  // Ensure portal target is set after mount so document.body is available
  useEffect(() => {
    setPortalTarget(document.body);
  }, []);

  const greeting = getGreeting(spiritualBackground);
  const introText = `I'm Sophia. ${greeting.intro}`;
  // With a chooser, Sophia invites them to pick where to begin (the tour is offered on Home instead)
  // Only claim the places fit them when they told us about themselves (not after "I'll personalize later")
  const tourPromptText = chooser
    ? answeredAll(answersFrom(getQuizData()))
      ? 'I’ve picked a few places to begin that I think will fit you.'
      : 'Here are a few places you could begin.'
    : greeting.tourPrompt;
  const fullGreeting = `${introText} ${tourPromptText}`;
  const finale = getFinale(spiritualBackground);
  // The cards this tour visits: only those on the page (checked once Home has drawn them)
  const [steps, setSteps] = useState<TourStepId[]>(() => [...order]);
  useEffect(() => {
    const id = window.setTimeout(() => {
      const present = order.filter(s => document.querySelector(`[data-tour="${s}"]`));
      if (present.length && present.length !== order.length) setSteps(present);
    }, 50);
    return () => window.clearTimeout(id);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const CLOSING_STEP = steps.length;
  const isCardStep = useCallback((n: TourStep) => n >= 0 && n < CLOSING_STEP, [CLOSING_STEP]);

  const [showTourPrompt, setShowTourPrompt] = useState(false);
  const [clipWelcome, setClipWelcome] = useState(false);

  // Speak greeting — try auto-play, fall back to first click on overlay
  const hasSpokeRef = useRef(false);

  const triggerSpeech = useCallback(() => {
    if (SPEAK_GREETING && !hasSpokeRef.current) {
      speak(fullGreeting);
      hasSpokeRef.current = true;
    }
  }, [speak, fullGreeting]);

  // Attempt auto-play on mount (paused for now, with the click fallback: see SPEAK_GREETING)
  useEffect(() => {
    if (step === -1) {
      triggerSpeech();
    }
  }, [step, triggerSpeech]);

  // Stop speech when leaving welcome
  useEffect(() => {
    if (step !== -1) {
      stopSpeaking();
    }
  }, [step, stopSpeaking]);

  // ---- Card glow/dim management ----

  // Selector for the finale card (based on persona recommendation)
  const finaleSelector = ending?.at ?? ACTION_TO_SELECTOR[finale.action] ?? 'sophia-panel';
  const centredEnding = !!ending && !ending.at;

  useEffect(() => {
    if (isCardStep(step)) {
      const stepId = steps[step];
      applyCardClasses(stepId);
      // On smaller layouts a card can be below the fold; bring it into view first
      const el = document.querySelector(`[data-tour="${stepId}"]`);
      if (el) {
        const r = el.getBoundingClientRect();
        // Only when its top is out of view (a tall card like the center column stays put)
        if (r.top < 0 || r.top > window.innerHeight - 160) el.scrollIntoView({ block: r.height > window.innerHeight * 0.8 ? 'start' : 'center', behavior: 'auto' });
      }
      // Measure once the highlight has been applied, and again after the card's
      // 0.4s lift settles, so the bubble lines up with where the card really is
      const raf = requestAnimationFrame(() => setBubblePos(getBubblePosition(stepId)));
      const settle = window.setTimeout(() => setBubblePos(getBubblePosition(stepId)), 450);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(settle);
        clearCardClasses();
      };
    } else if (step === CLOSING_STEP) {
      // Closing: no dim/glow — full dashboard visible, bubble next to recommended card
      clearCardClasses();
      onClosing?.();
      // Ring the recommended card so it's clear what the closing bubble points to (unless it's centered, about no one card)
      const finaleEl = centredEnding ? null : document.querySelector(`[data-tour="${finaleSelector}"]`);
      finaleEl?.classList.add('tour-finale');
      // Defer position calculation so the orientation banner renders first and shifts layout
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setBubblePos(centredEnding ? topCenterPosition() : getBubblePosition(finaleSelector));
        });
      });
      return () => {
        finaleEl?.classList.remove('tour-finale');
        clearCardClasses();
      };
    } else {
      clearCardClasses();
    }

    return () => {
      clearCardClasses();
    };
  }, [step, finaleSelector, steps, isCardStep, CLOSING_STEP]); // eslint-disable-line react-hooks/exhaustive-deps

  // Reposition bubble on resize
  useEffect(() => {
    if (step < 0) return;

    const handleResize = () => {
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
      resizeTimerRef.current = setTimeout(() => {
        if (isCardStep(step)) {
          setBubblePos(getBubblePosition(steps[step]));
        } else if (step === CLOSING_STEP) {
          setBubblePos(centredEnding ? topCenterPosition() : getBubblePosition(finaleSelector));
        }
      }, 100);
    };

    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeTimerRef.current) clearTimeout(resizeTimerRef.current);
    };
  }, [step, finaleSelector, steps, isCardStep, CLOSING_STEP, centredEnding]);

  // Lock body scroll during tour (release during closing step)
  useEffect(() => {
    if (step === CLOSING_STEP) {
      document.body.style.overflow = '';
    } else {
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [step, CLOSING_STEP]);

  // ---- Handlers ----

  const handleTypingComplete = useCallback(() => {
    setShowActions(true);
  }, []);

  const handleStartTour = useCallback(() => {
    setStep(0);
    setShowActions(false);
    setShowWelcomeButtons(false);
    setShowTourPrompt(false);
  }, []);

  const handlePrev = useCallback(() => {
    if (step > 0) {
      setShowActions(false);
      setStep((prev) => (prev - 1) as TourStep);
    }
  }, [step]);

  const handleNext = useCallback(() => {
    setShowActions(false);
    if (step < CLOSING_STEP - 1) {
      setStep((prev) => prev + 1);
    } else {
      // Move to closing
      setStep(CLOSING_STEP);
    }
  }, [step, CLOSING_STEP]);

  const handleDotClick = useCallback((index: number) => {
    setShowActions(false);
    setStep(index as TourStep);
  }, []);

  const handleFinale = useCallback(
    (action: string) => {
      clearCardClasses();
      onComplete(action);
    },
    [onComplete]
  );

  const handleSkip = useCallback(() => {
    stopSpeaking();
    clearCardClasses();
    onSkip();
  }, [onSkip, stopSpeaking]);

  // ---- Current step message ----
  const currentMessage =
    isCardStep(step)
      ? (messages?.[steps[step]] ?? getStepMessage(spiritualBackground, steps[step]))
      : '';

  if (!portalTarget) return null;

  return createPortal(
    // Grayscale neutrals for all tour content (welcome, bubbles, step bar)
    <div className={`neutral-card ${isDarkMode ? 'dark' : ''}`}>
      {/* ========== Step -1: Welcome Overlay ========== */}
      <AnimatePresence>
        {step === -1 && (
          <motion.div
            key="welcome-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4 }}
            onClick={triggerSpeech}
            className={`fixed inset-0 z-50 flex flex-col items-center px-6 ${chooser ? 'overflow-y-auto py-14' : 'justify-center'}`}
            // Shared with the veteran's welcome letter, so the two match at every time of day
            style={WELCOME_BACKDROP}
          >
            {/* Sophia on the left, its welcome beside it */}
            {/* Slides up and away when the persona view takes the whole screen */}
            <motion.div
              // Clipped only while sliding, so Sophia's glow isn't cut off at rest
              className={`w-full max-w-[860px] ${clipWelcome || chooserFull ? 'overflow-hidden' : ''}`}
              onAnimationStart={() => setClipWelcome(true)}
              onAnimationComplete={() => setClipWelcome(false)}
              initial={false}
              animate={chooserFull ? { height: 0, opacity: 0, y: -60 } : { height: 'auto', opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden={chooserFull}
            >
            <div className="mb-12 flex w-full items-center gap-10 max-sm:flex-col max-sm:gap-4">
            {/* Large Orb with glow */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{
                opacity: 1,
                scale: isSpeaking ? [1, 1.06, 1] : 1,
              }}
              transition={isSpeaking
                ? { scale: { duration: 0.8, repeat: Infinity, ease: 'easeInOut' }, opacity: { delay: 0.2, type: 'spring', stiffness: 180, damping: 20 } }
                : { delay: 0.2, type: 'spring', stiffness: 180, damping: 20 }
              }
              className="relative shrink-0"
            >
              {/* Ambient glow behind orb */}
              <motion.div
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'radial-gradient(circle, rgba(212, 160, 48, 0.25) 0%, rgba(194, 112, 60, 0.15) 40%, transparent 70%)',
                  filter: 'blur(20px)',
                  transform: 'scale(1.5)',
                }}
                animate={isSpeaking ? {
                  opacity: [0.6, 1, 0.6],
                } : {
                  opacity: [0.4, 0.6, 0.4],
                }}
                transition={{
                  duration: isSpeaking ? 0.8 : 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              <Suspense
                fallback={
                  <div className="w-48 h-48 rounded-full bg-foreground/[0.04] animate-pulse" />
                }
              >
                <NoiseOrb
                  size={260}
                  preset="white"
                  noiseIntensity={isSpeaking ? 0.55 : 0.3}
                  speed={isSpeaking ? 1.2 : 0.6}
                />
              </Suspense>
            </motion.div>

            {/* Greeting */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4 }}
              className="min-w-0 flex-1 text-left max-sm:text-center"
            >
              <h2 className="text-4xl leading-relaxed text-foreground mb-3 font-playfair">
                Welcome{userName ? `, ${userName}` : ''}.
              </h2>
              <p className="text-base leading-relaxed text-foreground/60 dark:text-foreground/80 mb-4">
                <TypewriterText
                  text={introText}
                  speed={16}
                  onComplete={() => setShowTourPrompt(true)}
                />
              </p>
              {showTourPrompt && (
                <p className="text-base leading-relaxed text-foreground/60 dark:text-foreground/80">
                  <TypewriterText
                    text={tourPromptText}
                    speed={16}
                    onComplete={() => setShowWelcomeButtons(true)}
                  />
                </p>
              )}

              <AnimatePresence>
                {showWelcomeButtons && !chooser && (
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4 }}
                    className="flex flex-col items-start gap-3 max-sm:items-center"
                  >
                    <button
                      onClick={handleStartTour}
                      className="px-6 py-2.5 rounded-full text-sm font-medium bg-foreground text-background hover:bg-foreground/80 hover:scale-105 active:scale-95 transition-all duration-200 shadow-lg dark:shadow-[0_0_20px_rgba(241,237,233,0.15)]"
                    >
                      Show me around
                    </button>
                    <button
                      onClick={handleSkip}
                      className="text-sm text-foreground/50 dark:text-foreground/60 hover:text-foreground/70 dark:hover:text-foreground/80 transition-colors"
                    >
                      I'll explore on my own
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
            </div>
            {/* Between its welcome and where to begin */}
            {chooser && <div aria-hidden className={`mb-12 h-px w-full bg-foreground/15 transition-opacity duration-500 ${showWelcomeButtons ? 'opacity-100' : 'opacity-0'}`} />}
            </motion.div>
            {chooser && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: showWelcomeButtons ? 1 : 0, y: showWelcomeButtons ? 0 : 12 }}
                transition={{ duration: 0.5 }}
                className={`w-full max-w-[860px] ${showWelcomeButtons ? '' : 'pointer-events-none'}`}
                aria-hidden={!showWelcomeButtons}
                onClick={e => e.stopPropagation()}
              >
                {chooser}
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ========== Card steps: tour with floating bubble ========== */}
      <AnimatePresence>
        {isCardStep(step) && (
          <>
            {/* Blurred backdrop — blurs everything behind the active card */}
            <motion.div
              key="tour-shield"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[45]"
              style={{
                pointerEvents: 'auto',
                background: 'color-mix(in srgb, var(--background) 40%, transparent)',
                backdropFilter: 'blur(6px)',
                WebkitBackdropFilter: 'blur(6px)',
              }}
            />

            <SophiaBubble
              key="tour-bubble"
              message={currentMessage}
              position={bubblePos}
              arrow={bubblePos.arrow}
              showActions={showActions}
              onTypingComplete={handleTypingComplete}
              actions={[
                {
                  label: step < CLOSING_STEP - 1 ? 'Continue' : 'Finish',
                  onClick: handleNext,
                  variant: 'primary',
                },
              ]}
            />

            <ProgressDots
              current={step}
              total={steps.length}
              onPrev={handlePrev}
              onNext={handleNext}
              onDotClick={handleDotClick}
              onSkip={handleSkip}
            />
          </>
        )}
      </AnimatePresence>

      {/* ========== Step 3: Closing — no overlay, bubble next to recommended card ========== */}
      <AnimatePresence>
        {step === CLOSING_STEP && (
          <div className="fixed z-50" style={{ pointerEvents: 'none' }}>
            <div style={{ pointerEvents: 'auto' }}>
              <SophiaBubble
                key="closing-bubble"
                message={ending?.text ?? finale.text}
                position={bubblePos}
                arrow={bubblePos.arrow}
                showActions={showActions}
                onTypingComplete={handleTypingComplete}
                actions={
                  ending
                    ? ending.choices.map(c => ({ label: c.label, onClick: () => handleFinale(c.action), variant: 'outline' as const }))
                    : [
                        {
                          label: finale.cta,
                          onClick: () => handleFinale(finale.action),
                          variant: 'primary' as const,
                        },
                      ]
                }
                dismissButton={
                  <button
                    onClick={handleSkip}
                    className="absolute top-2 right-2 p-1 rounded-lg text-foreground/30 outline-none hover:text-foreground/60 hover:bg-foreground/[0.06] focus-visible:ring-2 focus-visible:ring-foreground/30 transition-colors"
                    aria-label="Dismiss"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                }
              />
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>,
    portalTarget
  );
}
