import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useOnboarding } from '@/hooks/useOnboarding';
import { useNavigate } from 'react-router-dom';
import {
  markQuizCompleted,
  markQuizStarted,
  getQuizData,
  saveQuizProgress,
  getQuizProgress,
  setQuizName,
} from '@/lib/onboardingState';
import {
  SpiritualBackground,
  LearningStyle,
  CommunityPreference,
  CurrentSeason,
  DEFAULT_ONBOARDING_DATA,
} from '@/types/onboarding';
import { getPersonaName } from '@/lib/personaNames';
import { Sprout, Heart, Users, GraduationCap, HelpCircle, BookOpen, Eye, MessageCircle, Hand, GitBranch, User, Crown, Search, Blend, CloudRain, Compass, TrendingUp, ChevronLeft, ArrowRight, LucideIcon } from 'lucide-react';
import sophiaOrb from "@/assets/sophia-orb-brown.svg";
import { Brain, Coins, HeartHandshake, Leaf } from 'lucide-react';
import { ALL_AREAS, AREAS, type AreaId } from '@/lib/wholeness/areas';
import { setWholenessProfile } from '@/lib/wholeness/weekly';

// ============ Quiz Data ============

interface QuizQuestion {
  id: number;
  question: string;
  subtext?: string;
  /** A short typed answer instead of choices (their name) */
  kind?: 'name';
  options: Array<{
    value: string;
    icon: LucideIcon;
    title: string;
  }>;
}

const AREA_ICONS: Record<AreaId, LucideIcon> = { god: Heart, mind: Brain, heart: HeartHandshake, body: Leaf, money: Coins, relationships: Users };

const quizQuestions: QuizQuestion[] = [
  // Optional: with no name, Home and Sophia simply don't use one
  {
    id: 0,
    kind: 'name',
    question: 'What should I call you?',
    options: [],
  },
  {
    id: 1,
    question: "Where are you in your spiritual journey?",
    options: [
      { value: 'new_to_faith', icon: Sprout, title: "I'm new to faith and the Bible" },
      { value: 'believer_going_deeper', icon: Heart, title: "I've been a believer for years but want to go deeper" },
      { value: 'pastor_leader', icon: Users, title: "I'm a pastor or ministry leader" },
      { value: 'seminary_student', icon: GraduationCap, title: "I'm studying theology or in seminary" },
      { value: 'exploring_faith', icon: HelpCircle, title: "I'm exploring faith and have questions" },
    ],
  },
  {
    id: 2,
    question: "How do you learn best?",
    options: [
      { value: 'reading_reflection', icon: BookOpen, title: "Reading and reflection" },
      { value: 'visual_learner', icon: Eye, title: "Maps, images and diagrams" },
      { value: 'conversation_discussion', icon: MessageCircle, title: "Conversation and discussion" },
      { value: 'hands_on_interactive', icon: Hand, title: "Hands-on, interactive experiences" },
      { value: 'connections_patterns', icon: GitBranch, title: "Discovering connections and patterns" },
    ],
  },
  {
    id: 3,
    question: "How do you usually grow in your faith?",
    options: [
      { value: 'individual_study', icon: User, title: "Mostly on my own" },
      { value: 'small_group', icon: Users, title: "In a small group or Bible study" },
      { value: 'group_leader', icon: Crown, title: "I lead a group or study" },
      { value: 'seeking_community', icon: Search, title: "I'm looking for a community" },
      { value: 'both_personal_group', icon: Blend, title: "A mix of both" },
    ],
  },
  {
    id: 4,
    // For growing believers; someone new to faith or exploring sees SEASON_FOR_NEWCOMERS instead
    question: "What draws you to go deeper with God right now?",
    options: [
      { value: 'deeper_relationship', icon: Heart, title: "Seeking a deeper relationship with God" },
      { value: 'questions_doubts', icon: HelpCircle, title: "Working through questions or doubts" },
      { value: 'difficult_situation', icon: CloudRain, title: "Dealing with a difficult life situation" },
      { value: 'ministry_preparation', icon: Compass, title: "Preparing for ministry or leadership" },
      { value: 'understand_bible', icon: BookOpen, title: "Wanting to understand the Bible better" },
      { value: 'spiritual_growth', icon: TrendingUp, title: "Looking for spiritual growth and formation" },
    ],
  },
  // Living whole (src/lib/wholeness): after their walk with God, so knowing Him still comes first
  {
    id: 5,
    question: "As you grow in knowing Him, which part of your life would you most like God's help with right now?",
    subtext: '“Jesus grew in wisdom and stature, and in favor with God and man.” Luke 2:52',
    options: ALL_AREAS.map(id => ({ value: id, icon: AREA_ICONS[id], title: AREAS[id].choice })),
  },
];

/** "Why now?" for someone new to faith or exploring: no assumption that they're already walking deep */
const SEASON_QUESTION = 4;
const SEASON_FOR_NEWCOMERS: Pick<QuizQuestion, 'question' | 'options'> = {
  question: 'What brings you here right now?',
  options: [
    { value: 'deeper_relationship', icon: Heart, title: 'I want to know God' },
    { value: 'questions_doubts', icon: HelpCircle, title: 'I have questions about faith' },
    { value: 'difficult_situation', icon: CloudRain, title: "I'm going through something hard" },
    { value: 'understand_bible', icon: BookOpen, title: 'I want to understand the Bible' },
    { value: 'spiritual_growth', icon: TrendingUp, title: 'I want to grow in faith' },
  ],
};

type Answers = Record<number, { value: string; title: string } | 'skipped'>;

/** A question as Sophia asks it, shaped by what they've already told it */
function askedQuestion(index: number, answers: Answers): Pick<QuizQuestion, 'question' | 'options'> {
  const q = quizQuestions[index];
  if (index === SEASON_QUESTION) {
    const bg = answers[1];
    if (bg && bg !== 'skipped' && (bg.value === 'new_to_faith' || bg.value === 'exploring_faith')) return SEASON_FOR_NEWCOMERS;
  }
  return q;
}

// ============ Sophia Acknowledgments ============

// Keyed by question index (the name question, 0, is answered in handleSelectOption)
const acknowledgments: Record<number, Record<string, string>> = {
  1: {
    new_to_faith: "I'm glad you're here. You don't need to know anything yet. We'll start at the beginning, together.",
    believer_going_deeper: "There's always more of God to know. Let's go deeper together.",
    pastor_leader: "Thank you for caring for His people. I'm here for your own walk with Him, too, not only your ministry.",
    seminary_student: "Then let's keep your study and your worship together.",
    exploring_faith: "Honest questions are welcome here. Take all the time you need.",
  },
  2: {
    reading_reflection: "Then we'll make room to read slowly and reflect.",
    visual_learner: "Then I'll show you maps, timelines and pictures along the way.",
    conversation_discussion: "Then let's talk things through as we go.",
    hands_on_interactive: "Then we'll learn by doing, with practices and things to try.",
    connections_patterns: "Scripture is full of threads that connect. We'll trace them together.",
  },
  3: {
    individual_study: "Time alone with God is a good place to grow. I'll help you make the most of it.",
    small_group: "Growing alongside others is a gift. What you learn here can go with you to your group.",
    group_leader: "I can help you prepare to lead, and help you stay fed yourself.",
    seeking_community: "You're not meant to walk this alone. I hope you find people to walk with, and I'll be here in the meantime.",
    both_personal_group: "Both matter. We'll make room for time alone with God and time with others.",
  },
};

// ============ Helpers ============

/** The focus area goes to their wholeness profile (src/lib/wholeness/weekly.ts). The weekly
 *  check-in day is asked later, on Home, so onboarding stays short */
function saveWholenessAnswer(index: number, value: string) {
  if (index === FOCUS_QUESTION && (ALL_AREAS as string[]).includes(value)) setWholenessProfile({ focus: value as AreaId });
}

const NAME_QUESTION = 0;
/** The four profile questions come right after the name */
const FIELD_KEYS = ['spiritualBackground', 'learningStyle', 'communityPreference', 'currentSeason'] as const;
const FIRST_FIELD = 1;
/** The Living whole question comes after the four profile questions */
const FOCUS_QUESTION = 5;

const fieldKey = (index: number) => {
  const i = index - FIRST_FIELD;
  return i >= 0 && i < FIELD_KEYS.length ? FIELD_KEYS[i] : undefined;
};

/** Name questions answer with whatever they typed */
function findOptionTitle(questionIndex: number, value: string): string {
  const option = quizQuestions[questionIndex]?.options.find(o => o.value === value);
  return option?.title ?? value;
}

// ============ Chat Message Type ============

interface ChatMessage {
  id: string;
  type: 'sophia' | 'user';
  content: string;
  questionId?: number;
  showOptions?: boolean;
  personaTitle?: string;
}

// ============ Sophia Avatar ============

function SophiaAvatar() {
  return (
    <div className="w-10 h-10 rounded-full flex-shrink-0 overflow-hidden">
      <img
        src={sophiaOrb}
        alt="Sophia"
        className="w-full h-full object-contain"
      />
    </div>
  );
}

// ============ Main Component ============

interface ChatOnboardingPanelProps {
  onComplete?: () => void;
}

export function ChatOnboardingPanel({ onComplete }: ChatOnboardingPanelProps) {
  const navigate = useNavigate();
  const { data, updateData, processResults } = useOnboarding();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);
  const [showContinueButton, setShowContinueButton] = useState(false);
  const [answers, setAnswers] = useState<Record<number, { value: string; title: string } | 'skipped'>>({});
  const [nameDraft, setNameDraft] = useState(() => getQuizData().name ?? '');
  const chatContainerRef = useRef<HTMLDivElement>(null);
  const hasStartedRef = useRef(false);

  /** Store one answer where it belongs: their name, the profile, or the wholeness profile */
  const applyAnswer = (index: number, value: string) => {
    if (index === NAME_QUESTION) return setQuizName(value);
    const key = fieldKey(index);
    if (key) updateData(key, value as SpiritualBackground & LearningStyle & CommunityPreference & CurrentSeason);
    else saveWholenessAnswer(index, value);
  };

  // Auto-scroll to bottom when messages change
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTo({
        top: chatContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages, isTyping]);

  // Start the conversation on mount (or resume from saved progress)
  useEffect(() => {
    if (hasStartedRef.current) return;
    hasStartedRef.current = true;

    // Check for saved progress
    const progress = getQuizProgress();

    if (progress && progress.currentQuestionIndex > 0) {
      // Resume: restore hook data from saved answers
      for (const [indexStr, value] of Object.entries(progress.answers)) {
        const idx = parseInt(indexStr);
        if (idx !== NAME_QUESTION) applyAnswer(idx, value);
      }

      // Rebuild answers state
      const restored: Record<number, { value: string; title: string } | 'skipped'> = {};
      for (const [indexStr, value] of Object.entries(progress.answers)) {
        const idx = parseInt(indexStr);
        restored[idx] = { value, title: findOptionTitle(idx, value) };
      }
      setAnswers(restored);

      // Saved partway through an older, longer quiz: pick up at its last question
      const savedIndex = Math.min(progress.currentQuestionIndex, quizQuestions.length - 1);
      setCurrentQuestionIndex(savedIndex);

      // Show "welcome back" then current question
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages([{
          id: 'sophia-welcome',
          type: 'sophia',
          content: "Welcome back. Let's pick up where we left off.",
        }]);

        setTimeout(() => {
          setIsTyping(true);
          setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              id: `sophia-q${savedIndex}`,
              type: 'sophia',
              content: askedQuestion(savedIndex, restored).question,
              questionId: savedIndex,
              showOptions: true,
            }]);
          }, 700);
        }, 300);
      }, 800);

      return;
    }

    // First visit: mark quiz started and show welcome
    markQuizStarted();
    setIsTyping(true);

    const welcomeTimer = setTimeout(() => {
      setIsTyping(false);
      setMessages([{
        id: 'sophia-welcome',
        type: 'sophia',
        content: `Welcome! I'm Sophia. I'd like to get to know you a little first. There are ${['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight'][quizQuestions.length] ?? quizQuestions.length} quick questions, and you can skip any of them.`,
      }]);

      const typingTimer = setTimeout(() => {
        setIsTyping(true);

        const questionTimer = setTimeout(() => {
          setIsTyping(false);
          setMessages(prev => [...prev, {
            id: 'sophia-q0',
            type: 'sophia',
            content: askedQuestion(0, {}).question,
            questionId: 0,
            showOptions: true,
          }]);
        }, 800);

        return () => clearTimeout(questionTimer);
      }, 400);

      return () => clearTimeout(typingTimer);
    }, 800);

    return () => clearTimeout(welcomeTimer);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ============ Answer Selection ============

  const handleSelectOption = (questionIndex: number, value: string, title: string) => {
    // Record the answer
    const newAnswers = { ...answers, [questionIndex]: { value, title } };
    setAnswers(newAnswers);

    // Add user response as a message, hide options on the question
    setMessages(prev => {
      const updated = prev.map(msg =>
        msg.questionId === questionIndex ? { ...msg, showOptions: false } : msg
      );
      return [...updated, {
        id: `user-q${questionIndex}`,
        type: 'user' as const,
        content: title,
      }];
    });

    // Update their name, the onboarding hook data, or (for the Living whole questions) their wholeness profile
    applyAnswer(questionIndex, value);

    // Save progress
    const rawAnswers: Record<number, string> = {};
    for (const [idx, ans] of Object.entries(newAnswers)) {
      if (ans !== 'skipped') rawAnswers[Number(idx)] = ans.value;
    }

    const nextIndex = questionIndex + 1;

    if (nextIndex < quizQuestions.length) {
      setCurrentQuestionIndex(nextIndex);
      saveQuizProgress(nextIndex, rawAnswers);

      // Show acknowledgment, then next question
      const ack = questionIndex === NAME_QUESTION ? `It’s lovely to meet you, ${title}.` : acknowledgments[questionIndex]?.[value];

      if (ack) {
        // Typing → acknowledgment → typing → next question
        setTimeout(() => {
          setIsTyping(true);
          setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              id: `sophia-ack-${questionIndex}`,
              type: 'sophia',
              content: ack,
            }]);

            setTimeout(() => {
              setIsTyping(true);
              setTimeout(() => {
                setIsTyping(false);
                setMessages(prev => [...prev, {
                  id: `sophia-q${nextIndex}`,
                  type: 'sophia',
                  content: askedQuestion(nextIndex, newAnswers).question,
                  questionId: nextIndex,
                  showOptions: true,
                }]);
              }, 700);
            }, 300);
          }, 700);
        }, 400);
      } else {
        // No acknowledgment for this question — just show next
        setTimeout(() => {
          setIsTyping(true);
          setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              id: `sophia-q${nextIndex}`,
              type: 'sophia',
              content: askedQuestion(nextIndex, newAnswers).question,
              questionId: nextIndex,
              showOptions: true,
            }]);
          }, 800);
        }, 600);
      }
    } else {
      // Last question — show results
      saveQuizProgress(nextIndex, rawAnswers);
      showQuizResults(value as SpiritualBackground);
    }
  };

  // ============ Skip Question ============

  const handleSkipQuestion = (questionIndex: number) => {
    // No name is fine: Home and Sophia simply won't use one
    if (questionIndex === NAME_QUESTION) setQuizName(null);

    // Record skip
    const newAnswers = { ...answers, [questionIndex]: 'skipped' as const };
    setAnswers(newAnswers);

    // Hide options on current question
    setMessages(prev => prev.map(msg =>
      msg.questionId === questionIndex ? { ...msg, showOptions: false } : msg
    ));

    // Save progress (skipped questions not included in answers)
    const rawAnswers: Record<number, string> = {};
    for (const [idx, ans] of Object.entries(newAnswers)) {
      if (ans !== 'skipped') rawAnswers[Number(idx)] = ans.value;
    }

    const nextIndex = questionIndex + 1;

    if (nextIndex < quizQuestions.length) {
      setCurrentQuestionIndex(nextIndex);
      saveQuizProgress(nextIndex, rawAnswers);

      // Brief Sophia message, then next question
      setTimeout(() => {
        setIsTyping(true);
        setTimeout(() => {
          setIsTyping(false);
          setMessages(prev => [...prev, {
            id: `sophia-skip-${questionIndex}`,
            type: 'sophia',
            content: questionIndex === NAME_QUESTION
              ? "That's perfectly fine. You can add a name any time in Settings."
              : "That’s fine. We can come back to it later.",
          }]);

          setTimeout(() => {
            setIsTyping(true);
            setTimeout(() => {
              setIsTyping(false);
              setMessages(prev => [...prev, {
                id: `sophia-q${nextIndex}`,
                type: 'sophia',
                content: askedQuestion(nextIndex, newAnswers).question,
                questionId: nextIndex,
                showOptions: true,
              }]);
            }, 700);
          }, 300);
        }, 600);
      }, 300);
    } else {
      // Last question was skipped — show results with defaults
      saveQuizProgress(nextIndex, rawAnswers);
      const bg = (data.spiritualBackground ?? DEFAULT_ONBOARDING_DATA.spiritualBackground) as SpiritualBackground;
      showQuizResults(bg);
    }
  };

  // ============ Skip Entire Quiz ============

  const handleSkipQuiz = () => {
    markQuizCompleted({
      name: getQuizData().name,
      spiritualBackground: DEFAULT_ONBOARDING_DATA.spiritualBackground,
      learningStyle: DEFAULT_ONBOARDING_DATA.learningStyle,
      communityPreference: DEFAULT_ONBOARDING_DATA.communityPreference,
      currentSeason: DEFAULT_ONBOARDING_DATA.currentSeason,
    });

    if (onComplete) {
      onComplete();
    } else {
      navigate('/dashboard');
    }
  };

  // ============ Back Navigation ============

  const handleGoBack = () => {
    if (currentQuestionIndex === 0) return;

    const prevIndex = currentQuestionIndex - 1;
    const prevAnswer = answers[prevIndex];

    // Remove messages related to going forward from prevIndex
    setMessages(prev => {
      const filtered = prev.filter(msg => {
        // Remove current question
        if (msg.id === `sophia-q${currentQuestionIndex}`) return false;
        // Remove previous answer's follow-up messages
        if (prevAnswer === 'skipped') {
          if (msg.id === `sophia-skip-${prevIndex}`) return false;
        } else {
          if (msg.id === `user-q${prevIndex}`) return false;
          if (msg.id === `sophia-ack-${prevIndex}`) return false;
        }
        return true;
      });

      // Re-enable options on the previous question
      return filtered.map(msg =>
        msg.id === `sophia-q${prevIndex}` ? { ...msg, showOptions: true } : msg
      );
    });

    // Clear the previous answer from state
    setAnswers(prev => {
      const next = { ...prev };
      delete next[prevIndex];
      return next;
    });

    // Clear the data in the onboarding hook (their name stays in the box to edit)
    const prevKey = fieldKey(prevIndex);
    if (prevAnswer && prevAnswer !== 'skipped' && prevKey) {
      updateData(prevKey, null as unknown as SpiritualBackground & LearningStyle & CommunityPreference & CurrentSeason);
    }
    if (prevIndex === NAME_QUESTION) setNameDraft(getQuizData().name ?? '');

    setCurrentQuestionIndex(prevIndex);

    // Save updated progress
    const rawAnswers: Record<number, string> = {};
    for (const [idx, ans] of Object.entries(answers)) {
      if (Number(idx) !== prevIndex && ans !== 'skipped') {
        rawAnswers[Number(idx)] = ans.value;
      }
    }
    saveQuizProgress(prevIndex, rawAnswers);
  };

  // ============ Quiz Results ============

  const showQuizResults = (lastSpiritualValue: SpiritualBackground) => {
    processResults();

    setTimeout(() => {
      setIsTyping(true);
      setTimeout(() => {
        setIsTyping(false);
        setMessages(prev => [...prev, {
          id: 'sophia-analyzing',
          type: 'sophia',
          content: "Thank you. Let me put that together.",
        }]);

        setTimeout(() => {
          const selectedSpiritual = data.spiritualBackground || lastSpiritualValue;
          const learningStyle = data.learningStyle ?? DEFAULT_ONBOARDING_DATA.learningStyle!;
          const community = data.communityPreference ?? DEFAULT_ONBOARDING_DATA.communityPreference!;
          const season = data.currentSeason ?? DEFAULT_ONBOARDING_DATA.currentSeason!;

          const personaTitle = getPersonaName(
            selectedSpiritual,
            learningStyle,
            community,
            season,
          );

          const personaDescriptions: Record<SpiritualBackground, string> = {
            new_to_faith: "You're at the start of something good. We'll take it one step at a time as you get to know God through His word.",
            believer_going_deeper: "You've walked with God for years and want more of Him. I'll help you see Him afresh, even in passages you know well.",
            pastor_leader: "You care for God's people. I'll help you study and prepare, and help you keep your own soul close to Him.",
            seminary_student: "You're studying God's word closely. I'll bring the original languages and history alongside you, and keep your study pointed toward worship.",
            exploring_faith: "Your questions are welcome here. We'll explore at your pace, with no pressure.",
          };

          const description = personaDescriptions[selectedSpiritual];

          setIsTyping(true);
          setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
              id: 'sophia-persona',
              type: 'sophia',
              content: description,
              personaTitle,
            }]);

            setTimeout(() => {
              setShowContinueButton(true);
            }, 1000);
          }, 1200);
        }, 1500);
      }, 700);
    }, 600);
  };

  // ============ Continue (quiz complete) ============

  const handleContinue = () => {
    // Fill in defaults for any skipped questions
    const finalData = {
      name: getQuizData().name,
      spiritualBackground: data.spiritualBackground ?? DEFAULT_ONBOARDING_DATA.spiritualBackground,
      learningStyle: data.learningStyle ?? DEFAULT_ONBOARDING_DATA.learningStyle,
      communityPreference: data.communityPreference ?? DEFAULT_ONBOARDING_DATA.communityPreference,
      currentSeason: data.currentSeason ?? DEFAULT_ONBOARDING_DATA.currentSeason,
    };

    markQuizCompleted(finalData);

    if (onComplete) {
      onComplete();
    } else {
      navigate('/dashboard');
    }
  };

  // ============ Render ============

  return (
    <div className="h-full flex flex-col relative">
      {/* Top: back and how far along (below the logo on phones), and "I'll personalize later" */}
      <div className="absolute left-0 top-0 z-20 flex items-center gap-3 px-6 pt-4 max-sm:px-4 max-sm:pt-16">
        <button
          type="button"
          onClick={handleGoBack}
          aria-label="Go back"
          className={`flex size-8 shrink-0 items-center justify-center rounded-full bg-white/15 transition-colors hover:bg-white/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${currentQuestionIndex > 0 && !showContinueButton ? '' : 'invisible'}`}
        >
          <ChevronLeft className="size-4 text-white" aria-hidden="true" />
        </button>
        {!showContinueButton && (
          <div className="flex min-w-0 items-center gap-3" role="status" aria-live="polite">
            <span className="shrink-0 text-[13px] text-white/80 [text-shadow:0_0_10px_rgba(0,0,0,0.35)]">
              {currentQuestionIndex + 1} of {quizQuestions.length}
            </span>
            <span className="h-1 w-24 overflow-hidden rounded-full bg-white/20 max-sm:w-14" aria-hidden="true">
              <span className="block h-full rounded-full bg-white transition-all duration-500" style={{ width: `${((currentQuestionIndex + 1) / quizQuestions.length) * 100}%` }} />
            </span>
          </div>
        )}
      </div>
      {!showContinueButton && (
        <button
          onClick={handleSkipQuiz}
          className="absolute right-6 top-[22px] z-20 rounded-full px-1 text-sm text-white/80 transition-colors [text-shadow:0_0_10px_rgba(0,0,0,0.35)] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white max-sm:right-4"
        >
          I'll personalize later
        </button>
      )}

      {/* Chat container */}
      <div
        ref={chatContainerRef}
        className="flex-1 overflow-y-auto px-10 pb-28 pt-16 [mask-image:linear-gradient(to_bottom,transparent_40px,black_80px)] max-sm:px-4 max-sm:pt-28 max-sm:[mask-image:linear-gradient(to_bottom,transparent_96px,black_128px)]"
      >
        {/* Centered while the conversation is short; it grows down from there and scrolls */}
        <div className="mx-auto flex min-h-full w-full max-w-[640px] flex-col justify-center space-y-3">
          <AnimatePresence mode="popLayout">
            {messages.map((message, i) => {
              // One orb per turn: on Sophia's last bubble before the person answers
              const next = messages[i + 1];
              const showAvatar = message.type === 'sophia' && (next ? next.type !== 'sophia' : !isTyping);
              return (
              <motion.div
                key={message.id}
                initial={{ opacity: 0, y: 20, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className={`flex items-start gap-3 ${message.type === 'user' ? 'justify-end pt-3' : 'justify-start'} ${message.type === 'sophia' && messages[i - 1]?.type === 'user' ? 'pt-3' : ''}`}
              >
                {message.type === 'sophia' && (showAvatar ? <SophiaAvatar /> : <div className="w-10 shrink-0" aria-hidden="true" />)}

                <div className={`flex min-w-0 flex-col gap-3 ${message.type === 'user' ? 'items-end' : 'items-start'} max-w-[min(85%,560px)]`}>
                  {/* Message bubble */}
                  <div
                    className={`px-4 py-3 rounded-2xl ${
                      message.type === 'user'
                        ? 'bg-white/10 text-white rounded-tr-sm'
                        : 'bg-white/80 text-charcoal rounded-tl-sm shadow-sm'
                    }`}
                  >
                    {message.personaTitle ? (
                      <div className="text-[15px] leading-relaxed">
                        <p>Based on your responses, I see you as</p>
                        <p
                          className="text-2xl my-3"
                          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                        >
                          {message.personaTitle}
                        </p>
                        <p>{message.content}</p>
                        <p className="mt-3">I’m glad to walk with you.</p>
                      </div>
                    ) : (
                      <p className="text-[15px] leading-relaxed">{message.content}</p>
                    )}
                  </div>

                  {/* Options for Sophia questions */}
                  {message.type === 'sophia' && message.showOptions && message.questionId !== undefined && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.2 }}
                      className="w-full space-y-2 mt-1"
                    >
                      {quizQuestions[message.questionId].kind === 'name' && (
                        <div className="flex w-[min(440px,calc(100vw-160px))] flex-wrap items-center gap-x-3 gap-y-1">
                          <form
                            onSubmit={e => {
                              e.preventDefault();
                              const name = nameDraft.trim();
                              if (name) handleSelectOption(message.questionId!, name, name);
                            }}
                            className="flex min-w-0 flex-[1_1_200px] items-center gap-2 rounded-full border border-white/20 bg-black/30 py-1.5 pl-5 pr-1.5 backdrop-blur-md transition-colors focus-within:border-white/45"
                          >
                            <input
                              autoFocus
                              value={nameDraft}
                              maxLength={40}
                              onChange={e => setNameDraft(e.target.value)}
                              placeholder="Your first name or a nickname"
                              aria-label="What should I call you?"
                              autoComplete="given-name"
                              className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] text-white outline-none placeholder:text-white/75"
                            />
                            <button
                              type="submit"
                              disabled={!nameDraft.trim()}
                              aria-label="Continue"
                              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-charcoal transition-all hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black/40 disabled:scale-100 disabled:bg-white/25 disabled:text-white"
                            >
                              <ArrowRight className="size-4" strokeWidth={2} aria-hidden="true" />
                            </button>
                          </form>
                          <button
                            type="button"
                            onClick={() => handleSkipQuestion(message.questionId!)}
                            className="shrink-0 rounded-full px-2 py-2 text-[13px] text-white/80 [text-shadow:0_0_10px_rgba(0,0,0,0.35)] underline-offset-4 transition-colors hover:text-white hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            Skip for now
                          </button>
                        </div>
                      )}
                      {askedQuestion(message.questionId, answers).options.map((option, index) => {
                        const Icon = option.icon;
                        return (
                          <motion.button
                            key={option.value}
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 * index }}
                            onClick={() => handleSelectOption(message.questionId!, option.value, option.title)}
                            className="group flex w-full items-center gap-3 rounded-2xl border border-white/20 bg-black/30 px-4 py-3 text-left backdrop-blur-md transition-colors duration-200 hover:border-white/40 hover:bg-black/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                          >
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-white/12 transition-colors group-hover:bg-white/20">
                              <Icon className="size-4 text-white" aria-hidden="true" />
                            </div>
                            <span className="text-[15px] text-white">
                              {option.title}
                            </span>
                          </motion.button>
                        );
                      })}

                      {/* Skip this question link (the name step has its own, beside the field) */}
                      {quizQuestions[message.questionId].kind !== 'name' && <motion.button
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.5 }}
                        onClick={() => handleSkipQuestion(message.questionId!)}
                        className="w-full text-center text-white/80 hover:text-white text-[13px] py-2 transition-colors"
                      >
                        Skip this question
                      </motion.button>}
                    </motion.div>
                  )}
                </div>

              </motion.div>
              );
            })}

            {/* Typing indicator */}
            {isTyping && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="flex items-start gap-3 justify-start"
              >
                <SophiaAvatar />
                <div className="bg-white/80 px-4 py-3 rounded-2xl rounded-tl-sm shadow-sm">
                  <div className="flex gap-1">
                    <motion.div
                      className="w-2 h-2 rounded-full bg-charcoal/40"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0 }}
                    />
                    <motion.div
                      className="w-2 h-2 rounded-full bg-charcoal/40"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.2 }}
                    />
                    <motion.div
                      className="w-2 h-2 rounded-full bg-charcoal/40"
                      animate={{ y: [0, -4, 0] }}
                      transition={{ duration: 0.6, repeat: Infinity, delay: 0.4 }}
                    />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Continue button overlay */}
      {showContinueButton && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
          className="absolute bottom-6 left-16 right-16 z-20"
        >
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={handleContinue}
            className="w-full py-3 px-6 rounded-full text-white font-medium text-base shadow-lg hover:shadow-xl transition-all"
            style={{ backgroundColor: '#171717', outline: '7px solid rgba(23, 23, 23, 0.25)', outlineOffset: '0px' }}
          >
            Let’s begin
          </motion.button>
        </motion.div>
      )}
    </div>
  );
}
