import { useState, useEffect, useMemo, useRef, lazy, Suspense } from 'react';
import { MODULE_CARD_STYLE } from '@/lib/moduleAmbient';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronRight, GraduationCap, PlayCircle } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { JOURNEYS, allDays, progressOf } from '@/lib/wholeness/journeys';
import { getQuizData } from '@/lib/onboardingState';
import { getCurriculumForUser } from '@/lib/curriculum/composeCurriculum';
import { deeperWalkContentLoaded, loadDeeperWalkContent } from '@/lib/curriculum/deeperWalkContent';
import {
  getProgressPercentage,
  getCurrentOrFirstLessonId,
} from '@/lib/curriculum/curriculumProgress';
import { learnSearch, lessonPlace, parentPlace, readLearnPlace, type LearnPlace } from '@/lib/curriculum/learnUrl';
import { useSophiaOrbIntercept } from '@/components/sophia/SophiaOrbInterceptContext';
import { CurriculumProgressBar } from './CurriculumProgressBar';
import { PhaseSection } from './PhaseSection';
import { PhaseOverview } from './PhaseOverview';
import { ModuleOverview } from './ModuleOverview';
import { LessonView } from './LessonView';

const ContextualSophiaPane = lazy(() =>
  import('@/components/sophia/ContextualSophiaPane').then(m => ({ default: m.ContextualSophiaPane }))
);

export function CurriculumOverview() {
  const [isSophiaOpen, setIsSophiaOpen] = useState(false);
  const [sophiaPrompt, setSophiaPrompt] = useState<string | undefined>();

  const quizData = getQuizData();
  // The Deeper Walk's lessons load on demand (they're large); the outline shows until they arrive
  const [contentVersion, setContentVersion] = useState(() => (deeperWalkContentLoaded() ? 1 : 0));
  useEffect(() => {
    if (quizData?.spiritualBackground !== 'believer_going_deeper' || deeperWalkContentLoaded()) return;
    let live = true;
    loadDeeperWalkContent().then(() => live && setContentVersion(v => v + 1)).catch(() => {});
    return () => {
      live = false;
    };
  }, [quizData]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const curriculum = useMemo(() => getCurriculumForUser(quizData), [quizData, contentVersion]);
  const percentage = getProgressPercentage(curriculum);
  const currentLessonId = getCurrentOrFirstLessonId(curriculum);
  // Where they are (phase, module, lesson) lives in the address, so Back steps up and a refresh keeps their place
  const location = useLocation();
  const navigate = useNavigate();
  const place = readLearnPlace(location.search, curriculum);
  const activePhaseId = place.phase;
  const activeModuleId = place.module;
  const activeLessonId = place.lesson;
  const navState = location.state as { continueLesson?: boolean; openLesson?: string; parent?: string } | null;

  /** Go one step deeper (a new history entry that remembers where it came from) */
  const goDeeper = (next: LearnPlace) =>
    navigate({ pathname: '/learn', search: learnSearch(next) }, { state: { parent: location.search } });

  /** Step up: back through history when that's where they came from, otherwise in place */
  const goUp = (to: LearnPlace) => {
    const target = learnSearch(to);
    if (navState?.parent !== undefined && navState.parent === target) navigate(-1);
    else navigate({ pathname: '/learn', search: target }, { replace: true });
  };

  /** Open a lesson with the overview and its module behind it, so Back steps lesson → module → overview */
  const openLessonFresh = (lessonId: string) => {
    const lp = lessonPlace(curriculum, lessonId);
    const moduleSearch = learnSearch({ phase: lp.phase, module: lp.module });
    navigate({ pathname: '/learn', search: '' }, { replace: true });
    if (moduleSearch) navigate({ pathname: '/learn', search: moduleSearch }, { state: { parent: '' } });
    navigate({ pathname: '/learn', search: learnSearch(lp) }, { state: { parent: moduleSearch } });
  };

  // From elsewhere: Home's "Start"/"Continue" (continueLesson), or a specific lesson (openLesson: lessonId)
  const openFromState = navState?.openLesson ?? (navState?.continueLesson ? currentLessonId : null);
  const handledKey = useRef<string | null>(null);
  useEffect(() => {
    if (!openFromState || handledKey.current === location.key) return;
    handledKey.current = location.key;
    openLessonFresh(openFromState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openFromState, location.key]);

  // Register orb intercept when on overview (not in a lesson)
  const { register, unregister, setHideOrb } = useSophiaOrbIntercept();

  useEffect(() => {
    if (activeLessonId) return; // LessonView handles its own intercept
    if (activePhaseId) {
      // Phase overview — show orb but don't auto-open Sophia
      setHideOrb(false);
      register((prompt?: string) => {
        setIsSophiaOpen(true);
        setHideOrb(true);
        if (prompt) setSophiaPrompt(prompt);
      });
      return () => unregister();
    }
    // Main overview — show orb so user can open Sophia if they want
    setHideOrb(false);
    register((prompt?: string) => {
      setIsSophiaOpen(true);
      setHideOrb(true);
      if (prompt) setSophiaPrompt(prompt);
    });
    return () => unregister();
  }, [activeLessonId, activePhaseId, register, unregister, setHideOrb]);

  const handlePhaseClick = (phaseId: string) => {
    goDeeper({ phase: phaseId });
  };

  const handleModuleClick = (moduleId: string) => {
    goDeeper({ phase: activePhaseId, module: moduleId });
  };

  const handleLessonClick = (lessonId: string) => {
    // From a phase page (no module open yet), the lesson's module goes behind it
    if (!activeModuleId) {
      const lp = lessonPlace(curriculum, lessonId);
      if (lp.module) {
        const moduleSearch = learnSearch({ phase: lp.phase, module: lp.module });
        navigate({ pathname: '/learn', search: moduleSearch }, { state: { parent: location.search } });
        navigate({ pathname: '/learn', search: learnSearch(lp) }, { state: { parent: moduleSearch } });
        return;
      }
    }
    goDeeper(lessonPlace(curriculum, lessonId));
  };

  /** Next/previous lesson: the same step, so Back still goes to the module */
  const handleLessonNavigate = (lessonId: string) => {
    const lp = lessonPlace(curriculum, lessonId);
    const moduleSearch = learnSearch({ phase: lp.phase, module: lp.module });
    navigate({ pathname: '/learn', search: learnSearch(lp) }, { replace: true, state: { parent: moduleSearch } });
  };

  const handleBackFromLesson = () => goUp(parentPlace(place));

  const handleBackFromModule = () => goUp({ phase: activePhaseId });

  const handleBackFromPhase = () => goUp({});

  const handleContinue = () => {
    if (!currentLessonId) return;
    const lp = lessonPlace(curriculum, currentLessonId);
    const moduleSearch = learnSearch({ phase: lp.phase, module: lp.module });
    if (moduleSearch) navigate({ pathname: '/learn', search: moduleSearch }, { state: { parent: location.search } });
    navigate({ pathname: '/learn', search: learnSearch(lp) }, { state: { parent: moduleSearch || location.search } });
  };

  const handleDismissSophia = () => {
    setIsSophiaOpen(false);
    setSophiaPrompt(undefined);
    setHideOrb(false);
  };

  // Lesson view mode
  if (activeLessonId) {
    return (
      <LessonView
        curriculum={curriculum}
        lessonId={activeLessonId}
        onBack={handleBackFromLesson}
        onBackToOverview={() => navigate({ pathname: '/learn', search: '' })}
        onBackToPhase={() => navigate({ pathname: '/learn', search: learnSearch({ phase: activePhaseId }) })}
        onNavigate={handleLessonNavigate}
      />
    );
  }

  // Module detail mode
  if (activeModuleId && activePhaseId) {
    const phaseIndex = curriculum.phases.findIndex(p => p.id === activePhaseId);
    const phase = curriculum.phases[phaseIndex];
    if (phase) {
      const moduleIndex = phase.modules.findIndex(m => m.id === activeModuleId);
      const mod = phase.modules[moduleIndex];
      if (mod) {
        return (
          <ModuleOverview
            module={mod}
            moduleIndex={moduleIndex}
            phaseId={phase.id}
            phaseTitle={phase.title}
            phaseIndex={phaseIndex}
            curriculum={curriculum}
            currentLessonId={currentLessonId}
            onBack={handleBackFromModule}
            onBackToOverview={handleBackFromPhase}
            onLessonClick={handleLessonClick}
          />
        );
      }
    }
  }

  // Phase detail mode
  if (activePhaseId) {
    const phaseIndex = curriculum.phases.findIndex(p => p.id === activePhaseId);
    const phase = curriculum.phases[phaseIndex];
    if (phase) {
      return (
        <PhaseOverview
          phase={phase}
          phaseIndex={phaseIndex}
          curriculum={curriculum}
          currentLessonId={currentLessonId}
          onBack={handleBackFromPhase}
          onModuleClick={handleModuleClick}
          onLessonClick={handleLessonClick}
        />
      );
    }
  }

  // Overview mode
  return (
    <div className="h-full flex">
      {/* Overview content */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
          {/* Hero section */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
            className="module-glow mb-8 rounded-[28px] border border-border/30 p-6 sm:p-8"
          >
            <div className="flex items-center gap-2 mb-3">
              <GraduationCap className="w-5 h-5 text-hl-green" />
              <span className="text-xs font-medium uppercase tracking-wider text-foreground/40">
                Your Learning Path
              </span>
            </div>

            <h1 className="text-3xl font-bold text-foreground mb-3 leading-tight">
              {curriculum.title}
            </h1>

            <p className="text-base text-foreground/60 leading-relaxed mb-4">
              {curriculum.personaIntro}
            </p>

            <p className="text-sm text-foreground/40 leading-relaxed mb-6 italic">
              {curriculum.learningApproach}
            </p>

            {/* Progress + CTA */}
            <div className="flex items-center gap-4">
              <CurriculumProgressBar
                percentage={percentage}
                showLabel
                height={8}
                className="flex-1"
              />
              <button
                onClick={handleContinue}
                className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-foreground text-background text-sm font-medium hover:opacity-90 transition-opacity flex-shrink-0"
              >
                <PlayCircle className="w-4 h-4" />
                {percentage > 0 ? 'Continue' : 'Start'}
              </button>
            </div>
          </motion.div>

          {/* Short paths: a few days on one subject (from Practices' journeys) */}
          <ShortPaths />

          {/* Phase list */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="space-y-4 pb-24"
          >
            {curriculum.phases.map((phase, i) => (
              <PhaseSection
                key={phase.id}
                phase={phase}
                phaseIndex={i}
                curriculum={curriculum}
                onPhaseClick={handlePhaseClick}
              />
            ))}
          </motion.div>
        </div>
      </div>

      {/* Contextual Sophia chat pane — hidden on small screens, side panel on lg+ */}
      <AnimatePresence>
        {isSophiaOpen && (
          <>
            {/* Mobile/tablet: full-screen overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="lg:hidden fixed inset-0 z-40 bg-background"
            >
              <Suspense fallback={<div className="flex items-center justify-center h-full text-foreground/40 text-sm">Loading...</div>}>
                <ContextualSophiaPane
                  onDismiss={handleDismissSophia}
                  initialPrompt={sophiaPrompt}
                  onInitialPromptSent={() => setSophiaPrompt(undefined)}
                  context="learn"
                />
              </Suspense>
            </motion.div>

            {/* Desktop: side panel */}
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 396, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
              // A floating card, like the Bible page's side pane
              className="hidden lg:block flex-shrink-0 overflow-hidden pt-3 pb-4 pr-4"
            >
              <div className="neutral-card w-[380px] h-full overflow-hidden [&>*]:!border-l-0" style={MODULE_CARD_STYLE}>
                <Suspense fallback={<div className="flex items-center justify-center h-full text-foreground/40 text-sm">Loading...</div>}>
                  <ContextualSophiaPane
                    onDismiss={handleDismissSophia}
                    initialPrompt={sophiaPrompt}
                    onInitialPromptSent={() => setSophiaPrompt(undefined)}
                    context="learn"
                  />
                </Suspense>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ Short paths ============

function ShortPaths() {
  const navigate = useNavigate();
  const paths = JOURNEYS.filter(j => j.learnPath);
  if (!paths.length) return null;
  return (
    <div className="mb-8" data-testid="learn-short-paths">
      <p className="text-xs font-medium uppercase tracking-wider text-foreground/40 mb-3">Short paths</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {paths.map(j => {
          const p = progressOf(j.id);
          return (
            <button
              key={j.id}
              type="button"
              onClick={() => navigate(`/practices/journey/${j.id}`, { state: { from: '/learn' } })}
              className="flex items-center gap-3 text-left rounded-2xl border border-border/30 bg-foreground/[0.02] px-4 py-4 hover:bg-foreground/[0.045] hover:border-border/50 transition-colors"
            >
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium text-foreground/85">{j.name}</span>
                <span className="text-xs text-foreground/50 leading-relaxed mt-1">{j.description}</span>
                <span className="text-xs text-foreground/40 mt-1">
                  {allDays(j).length} lessons{p ? (p.finishedAt ? ' · Finished' : ` · ${p.done.length} done`) : ''}
                </span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-foreground/40" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
