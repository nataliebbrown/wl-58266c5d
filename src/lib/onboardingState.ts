// Unified onboarding state management
// This file consolidates all onboarding-related localStorage operations

const KEYS = {
  QUIZ_DATA: 'wholelicity-quiz-data',
  ONBOARDING_STATE: 'wholelicity-onboarding-state',
  USER_JOURNEY: 'wholelicity-user-journey',
  DARK_MODE: 'wholelicity-dark-mode',
} as const;

// Onboarding phases in order
export type OnboardingPhase =
  | 'not-started'      // Never visited
  | 'intro-seen'       // Saw cinematic intro
  | 'quiz-started'     // Started quiz but hasn't finished
  | 'quiz-completed'   // Completed the quiz
  | 'fully-onboarded'; // Completed everything, is now a "returning user"

export interface OnboardingState {
  phase: OnboardingPhase;
  quizCompletedAt?: string;
  firstActionAt?: string;
  chatGreetingSeen?: boolean;
  lastVisitAt: string;
  visitCount: number;
  quizProgress?: {
    currentQuestionIndex: number;
    answers: Record<number, string>; // questionIndex -> answer value
    /** 2 once "What should I call you?" became question 0; older progress counts from the first profile question */
    version?: number;
  };
}

export interface QuizData {
  name: string | null;
  spiritualBackground: string | null;
  learningStyle: string | null;
  communityPreference: string | null;
  currentSeason: string | null;
}

const defaultState: OnboardingState = {
  phase: 'not-started',
  lastVisitAt: new Date().toISOString(),
  visitCount: 0,
};

const defaultQuizData: QuizData = {
  name: null,
  spiritualBackground: null,
  learningStyle: null,
  communityPreference: null,
  currentSeason: null,
};

// ============ State Management ============

export function getOnboardingState(): OnboardingState {
  try {
    const stored = localStorage.getItem(KEYS.ONBOARDING_STATE);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Error reading onboarding state:', e);
  }
  return { ...defaultState };
}

export function setOnboardingState(updates: Partial<OnboardingState>): OnboardingState {
  const current = getOnboardingState();
  const updated: OnboardingState = {
    ...current,
    ...updates,
    lastVisitAt: new Date().toISOString(),
  };
  localStorage.setItem(KEYS.ONBOARDING_STATE, JSON.stringify(updated));
  return updated;
}

export function incrementVisitCount(): OnboardingState {
  const current = getOnboardingState();
  return setOnboardingState({
    visitCount: current.visitCount + 1,
  });
}

// ============ Quiz Data ============

export function getQuizData(): QuizData {
  try {
    const stored = localStorage.getItem(KEYS.QUIZ_DATA);
    if (stored) {
      return { ...defaultQuizData, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error('Error reading quiz data:', e);
  }
  return { ...defaultQuizData };
}

export function setQuizData(data: QuizData): void {
  localStorage.setItem(KEYS.QUIZ_DATA, JSON.stringify(data));
  // The app adapts to the answers (src/lib/experience.ts)
  window.dispatchEvent(new Event('quiz:changed'));
}

export function clearQuizData(): void {
  localStorage.removeItem(KEYS.QUIZ_DATA);
}

// ============ Phase Transitions ============

export function markIntroSeen(): OnboardingState {
  return setOnboardingState({ phase: 'intro-seen' });
}

export function markQuizStarted(): OnboardingState {
  return setOnboardingState({ phase: 'quiz-started' });
}

const QUIZ_PROGRESS_VERSION = 2;

export function saveQuizProgress(currentQuestionIndex: number, answers: Record<number, string>): void {
  setOnboardingState({
    phase: 'quiz-started',
    quizProgress: { currentQuestionIndex, answers, version: QUIZ_PROGRESS_VERSION },
  });
}

export function getQuizProgress(): { currentQuestionIndex: number; answers: Record<number, string> } | null {
  const progress = getOnboardingState().quizProgress;
  if (!progress) return null;
  if (progress.version === QUIZ_PROGRESS_VERSION) return { currentQuestionIndex: progress.currentQuestionIndex, answers: progress.answers };
  // Saved before the name question was added: everything moves down one (the name counts as skipped)
  const answers: Record<number, string> = {};
  for (const [i, v] of Object.entries(progress.answers)) answers[Number(i) + 1] = v;
  return { currentQuestionIndex: progress.currentQuestionIndex + 1, answers };
}

/** The name they'd like to be called (onboarding or Settings); empty means no name */
export function setQuizName(name: string | null): void {
  setQuizData({ ...getQuizData(), name: name?.trim() || null });
}

export function markQuizCompleted(quizData: QuizData): OnboardingState {
  setQuizData(quizData);
  return setOnboardingState({
    phase: 'quiz-completed',
    quizCompletedAt: new Date().toISOString(),
  });
}

export function markFullyOnboarded(): OnboardingState {
  return setOnboardingState({
    phase: 'fully-onboarded',
    firstActionAt: new Date().toISOString(),
  });
}

// ============ Status Checks ============

export function isFirstTimeUser(): boolean {
  const state = getOnboardingState();
  return state.phase === 'not-started' ||
         state.phase === 'intro-seen' ||
         state.phase === 'quiz-started' ||
         state.phase === 'quiz-completed';
}

export function hasCompletedQuiz(): boolean {
  const state = getOnboardingState();
  const completedPhases: OnboardingPhase[] = [
    'quiz-completed', 
    'fully-onboarded'
  ];
  return completedPhases.includes(state.phase);
}

export function isReturningUser(): boolean {
  const state = getOnboardingState();
  return state.phase === 'fully-onboarded';
}

export function hasChatGreetingBeenSeen(): boolean {
  return getOnboardingState().chatGreetingSeen === true;
}

export function markChatGreetingSeen(): void {
  setOnboardingState({ chatGreetingSeen: true });
}

export function shouldShowWelcomeDashboard(): boolean {
  const state = getOnboardingState();
  // Show welcome dashboard if quiz completed but first action not taken
  return state.phase === 'quiz-completed' && !state.firstActionAt;
}

// ============ Reset (for testing) ============

export function resetOnboarding(): void {
  localStorage.removeItem(KEYS.ONBOARDING_STATE);
  localStorage.removeItem(KEYS.QUIZ_DATA);
  localStorage.removeItem(KEYS.USER_JOURNEY);
}

// ============ Migration from old keys ============

export function migrateFromLegacyStorage(): void {
  // Check if we have old data and new data doesn't exist
  const newState = localStorage.getItem(KEYS.ONBOARDING_STATE);
  if (newState) return; // Already migrated

  // Check for legacy quiz data
  const legacyQuiz = localStorage.getItem('wl-onboarding');
  const legacyFirstAction = localStorage.getItem('wl-first-action-taken');

  if (legacyQuiz || legacyFirstAction) {
    let phase: OnboardingPhase = 'not-started';
    let quizData: QuizData = { ...defaultQuizData };

    // Parse legacy quiz data
    if (legacyQuiz) {
      try {
        const parsed = JSON.parse(legacyQuiz);
        if (parsed.data) {
          quizData = parsed.data;
          phase = 'quiz-completed';
        }
      } catch (e) {
        console.error('Error parsing legacy quiz data:', e);
      }
    }

    // Check for first action
    if (legacyFirstAction === 'true') {
      phase = 'fully-onboarded';
    }

    // Save migrated data
    setOnboardingState({ phase, visitCount: 1 });
    if (quizData.spiritualBackground) {
      setQuizData(quizData);
    }

    console.log('[Migration] Migrated legacy onboarding data to new format');
  }
}
