import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Mic, MicOff, X, SquarePen, BookOpen, Compass, Heart, Sparkles, HelpCircle, BookMarked, GraduationCap, Link2, MessageCircleQuestion } from 'lucide-react';
import { useSophiaChat } from '@/hooks/useSophiaChat';
import { AppAwareAsk } from '@/components/sophia/AppAwareAsk';
import { useConversations } from '@/hooks/useConversations';
import { useUserProfile } from '@/hooks/useUserProfile';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { useTimePeriod } from '@/lib/timeAwareness';
import { getQuizData } from '@/lib/onboardingState';
import type { Message } from '@/types/chat';
import type { BibleReference } from '@/lib/bibleApi';
import type { LucideIcon } from 'lucide-react';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { renderSophiaMarkdown } from '@/lib/sophiaMarkdown';
import { parseReference } from '@/lib/bibleApi';
import { GOD_CENTERED_LENS } from '@/lib/sophiaHermeneutics';
import { constellationContext } from '@/lib/constellation/light';
import { passageInView, type PassageInView } from '@/lib/sophia/passageInView';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

// ============ Types ============

interface ContextualSophiaPaneProps {
  onDismiss: () => void;
  initialPrompt?: string;
  context?: 'bible' | 'learn';
  bibleReference?: BibleReference | null;
  existingConversationId?: string | null;
  onNavigateToPassage?: (ref: BibleReference) => void;
  /** Extra background for Sophia, e.g. the discovery the user is in */
  extraContext?: string;
  /** Called once the initial prompt has gone out, so the page can let it go (and not send it again) */
  onInitialPromptSent?: () => void;
  /** What the reader is looking at ("Psalm 51:17"), shown as a chip so they know what Sophia sees */
  focusLabel?: string;
  /** Dismissing the chip: the page narrows it (a verse back to its chapter) instead of taking it off */
  onDismissFocus?: () => void;
  /** The page already has a close control (e.g. the study pane) */
  hideClose?: boolean;
}

interface StarterCard {
  icon: LucideIcon;
  label: string;
  description: string;
  prompt: string;
}

// ============ Persona-Aware Starters (same as DashboardSophiaPanel) ============

const STARTERS: Record<string, StarterCard[]> = {
  new_to_faith: [
    { icon: BookOpen, label: 'Where do I start reading?', description: 'Find a beginner-friendly place to start exploring Scripture.', prompt: 'Where should I start reading the Bible as someone new to faith?' },
    { icon: Compass, label: 'Who is Jesus?', description: 'Learn about who Jesus is and why He matters.', prompt: 'Can you help me understand who Jesus is and why He matters?' },
    { icon: Heart, label: 'What does faith mean?', description: 'Understand what it means to believe and trust God.', prompt: 'What does it actually mean to have faith? I\'m just starting out.' },
    { icon: Sparkles, label: 'How do I pray?', description: 'A gentle introduction to talking with God.', prompt: 'How do I pray? I\'ve never really done it before.' },
  ],
  believer_going_deeper: [
    { icon: BookOpen, label: 'Study a passage deeply', description: 'Dive into a passage with context, meaning, and reflection.', prompt: 'Can you help me study a passage of Scripture more deeply today?' },
    { icon: Compass, label: 'Explore a biblical theme', description: 'Trace a thread like grace, covenant, or redemption across Scripture.', prompt: 'I\'d like to explore a biblical theme \u2014 what themes are worth going deeper on?' },
    { icon: Heart, label: 'Grow spiritually', description: 'Practical steps to deepen your relationship with God.', prompt: 'What are practical ways I can grow deeper in my relationship with God?' },
    { icon: Sparkles, label: 'Old & New Testament connections', description: 'See how the full biblical narrative fits together.', prompt: 'How does the Old Testament connect to the New Testament? Help me see the big picture.' },
  ],
  pastor_leader: [
    { icon: BookOpen, label: 'Prepare a teaching', description: 'Explore a passage for your next sermon or lesson.', prompt: 'I\'m preparing a teaching \u2014 can you help me explore a passage for my sermon or lesson?' },
    { icon: Compass, label: 'Leadership in Scripture', description: 'What the Bible teaches about leading with integrity.', prompt: 'What does Scripture teach about leading with integrity and humility?' },
    { icon: Heart, label: 'Care for my own soul', description: 'Nurture your own spiritual health while serving others.', prompt: 'As a leader, how do I take care of my own spiritual health while serving others?' },
    { icon: Sparkles, label: 'Difficult texts', description: 'Work through a challenging or controversial passage.', prompt: 'Can you help me work through a difficult or controversial passage in Scripture?' },
  ],
  seminary_student: [
    { icon: BookOpen, label: 'Exegete a passage', description: 'Walk through observation, context, and meaning.', prompt: 'Can you help me do an exegetical study of a passage I\'m working on?' },
    { icon: Compass, label: 'Trace a theological theme', description: 'Follow a thread like covenant or kingdom across Scripture.', prompt: 'Help me trace a theological theme across Scripture \u2014 like covenant, redemption, or kingdom.' },
    { icon: Heart, label: 'From study to devotion', description: 'Keep your devotional life alive during intense study.', prompt: 'How do I keep my personal devotional life alive while doing intense academic study?' },
    { icon: Sparkles, label: 'Historical context deep dive', description: 'Uncover the world behind the text.', prompt: 'Can you give me the historical and cultural context behind a passage I\'m studying?' },
  ],
  exploring_faith: [
    { icon: BookOpen, label: 'What is the Bible about?', description: 'Get the big picture of what Scripture is and why it matters.', prompt: 'What is the Bible actually about? Give me the big picture.' },
    { icon: Compass, label: 'I have questions', description: 'Bring your honest questions \u2014 no judgment here.', prompt: 'I have some honest questions about faith. Can we talk through them?' },
    { icon: Heart, label: 'Does God care about me?', description: 'What the Bible says about God\u2019s love for you personally.', prompt: 'Does God actually care about individual people? What does the Bible say?' },
    { icon: Sparkles, label: 'Tell me a story', description: 'Hear an interesting story from the Bible you might not know.', prompt: 'Tell me an interesting story from the Bible that I might not have heard before.' },
  ],
};

const DEFAULT_STARTERS: StarterCard[] = [
  { icon: BookOpen, label: 'Explore Scripture', description: 'Find a meaningful passage to read and reflect on today.', prompt: 'Can you help me explore a passage of Scripture today?' },
  { icon: Compass, label: 'What should I read next?', description: 'Get a personalized suggestion based on your journey.', prompt: 'What should I read next in the Bible based on where I am in my journey?' },
  { icon: Heart, label: 'I need encouragement', description: 'Let Scripture speak hope and comfort into your day.', prompt: 'I could use some encouragement today. What does Scripture say about hope?' },
  { icon: Sparkles, label: 'Teach me something new', description: 'Discover something surprising or beautiful from the Bible.', prompt: 'Teach me something surprising or beautiful from the Bible that I might not know.' },
];

// ============ Context-Specific Starters ============

const GENERIC_BIBLE_STARTERS: StarterCard[] = [
  { icon: BookOpen, label: 'Where should I start?', description: 'Get a suggested passage to begin reading today.', prompt: 'I\'m not sure where to start reading the Bible today. Can you suggest a passage?' },
  { icon: BookMarked, label: 'Explore a theme', description: 'Trace a meaningful thread across Scripture.', prompt: 'Can you help me explore a meaningful theme across Scripture?' },
  { icon: Link2, label: 'Walk me through a book', description: 'Get an overview of a book and why it matters.', prompt: 'Can you give me an overview of a book of the Bible and why it matters?' },
];

/** Starters for the passage in view (they follow the reader as it scrolls on to the next chapter) */
function getPassageStarters(view: PassageInView): StarterCard[] {
  const passage = view.label;
  const unit = view.isChapter ? 'chapter' : 'passage';
  return [
    { icon: BookOpen, label: view.isChapter ? `What is ${passage} about?` : `What does ${passage} mean?`, description: `Understand the key themes and message of this ${unit}.`, prompt: `What is ${passage} about? Help me understand the key themes and message of this ${unit}.` },
    { icon: BookMarked, label: 'Historical context', description: `Who wrote it, when, and what was happening at the time.`, prompt: `What is the historical and cultural context behind ${passage}? Who wrote it, when, and what was happening at the time?` },
    { icon: Sparkles, label: 'What it reveals about God', description: 'See His character and what He is doing here.', prompt: `What does ${passage} reveal about God? Help me see His character and what He is doing in this ${unit}.` },
    { icon: Heart, label: 'How should I respond?', description: `How ${passage} calls us to respond to God.`, prompt: `In light of what ${passage} shows about God, how should I respond to Him — in trust, worship, or obedience?` },
  ];
}

const LEARN_STARTERS: StarterCard[] = [
  { icon: GraduationCap, label: 'What should I study next?', description: 'Get a suggestion based on your progress so far.', prompt: 'Based on my progress, what should I study next in my curriculum?' },
  { icon: MessageCircleQuestion, label: 'Understand a concept', description: 'Go deeper on something from your current lesson.', prompt: 'Can you help me understand a concept from my current lesson more deeply?' },
  { icon: Link2, label: 'Connect to Scripture', description: 'See how your studies relate to specific passages.', prompt: 'How does what I\'m learning connect to specific passages in Scripture?' },
  { icon: HelpCircle, label: 'I have a question', description: 'Work through something you\u2019re stuck on.', prompt: 'I have a question about what I\'m learning. Can you help me work through it?' },
];

// ============ Mini Chat Bubble ============

function MiniChatBubble({ message, onPassageClick }: { message: Message; onPassageClick?: (ref: BibleReference, rawText: string) => void }) {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
    >
      <div
        className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed ${
          isUser
            ? 'bg-wl-olive/20 dark:bg-white/[0.09] text-foreground'
            : 'bg-white/60 dark:bg-white/[0.05] text-foreground'
        }`}
        style={{ backdropFilter: 'blur(4px)' }}
      >
        {isUser ? message.content : renderSophiaMarkdown(message.content, { onPassageClick })}
      </div>
    </motion.div>
  );
}

// ============ Pill Chat Input ============

function PillChatInput({
  onSend,
  isLoading,
  isDarkMode,
  top,
}: {
  onSend: (msg: string) => void;
  isLoading: boolean;
  isDarkMode: boolean;
  /** Shown inside the box, above the text (the passage chip) */
  top?: React.ReactNode;
}) {
  const [value, setValue] = useState('');
  const [isFocused, setIsFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const { isListening, toggleVoice, hasVoiceSupport } = useVoiceInput(
    (transcript) => setValue(transcript),
  );

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setValue('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div
      className={`flex flex-col gap-2 transition-all duration-200 cursor-text ${top ? 'rounded-[24px] pl-3 pr-5 pt-3 pb-3' : 'rounded-full px-5 py-3'}`}
      onClick={() => inputRef.current?.focus()}
      style={{
        background: isFocused
          ? (isDarkMode ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.95)')
          : (isDarkMode ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.85)'),
        boxShadow: isFocused
          ? (isDarkMode
              ? '0 0 0 1px rgba(255,255,255,0.16)'
              : '0 0 0 2px rgba(57, 119, 196,0.15), 0 2px 12px rgba(0,0,0,0.06), inset 0 1px 0 rgba(255,255,255,0.9)')
          : (isDarkMode
              ? 'none'
              : '0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.8)'),
      }}
      onMouseEnter={(e) => {
        if (!isFocused) {
          e.currentTarget.style.boxShadow = isDarkMode
            ? '0 0 0 1px rgba(255,255,255,0.12)'
            : '0 0 0 1px rgba(57, 119, 196,0.1), 0 2px 10px rgba(0,0,0,0.05), inset 0 1px 0 rgba(255,255,255,0.8)';
        }
      }}
      onMouseLeave={(e) => {
        if (!isFocused) {
          e.currentTarget.style.boxShadow = isDarkMode
            ? 'none'
            : '0 2px 8px rgba(0,0,0,0.04), inset 0 1px 0 rgba(255,255,255,0.8)';
        }
      }}
    >
      {top && <div className="flex" onClick={e => e.stopPropagation()}>{top}</div>}
      <div className={`flex items-center gap-2 ${top ? 'pl-2' : ''}`}>
      <label className="sr-only" htmlFor="sophia-contextual-input">Ask Sophia</label>
      <input
        id="sophia-contextual-input"
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder="Ask Anything..."
        className="flex-1 bg-transparent text-sm outline-none text-foreground placeholder:text-foreground/35"
      />
      {hasVoiceSupport && (
        <button
          onClick={(e) => { e.stopPropagation(); toggleVoice(); }}
          aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
          className={`flex-shrink-0 p-1 transition-opacity text-foreground ${
            isListening ? 'opacity-100 text-green-500 animate-pulse' : 'opacity-40 hover:opacity-70'
          }`}
        >
          {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>
      )}
      <button
        onClick={handleSubmit}
        disabled={!value.trim() || isLoading}
        aria-label="Send message"
        className="flex-shrink-0 p-1 transition-opacity text-foreground disabled:opacity-20 opacity-40 hover:opacity-70"
      >
        <Send className="w-5 h-5" />
      </button>
      </div>
    </div>
  );
}

// ============ The conversation each pane is in ============

function readActive(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeActive(key: string, id: string | null) {
  try {
    if (id) localStorage.setItem(key, id);
    else localStorage.removeItem(key);
  } catch {
    /* storage blocked: the pane just starts fresh next time */
  }
}

// ============ Main Component ============

export function ContextualSophiaPane({ onDismiss, initialPrompt, context, bibleReference, existingConversationId, onNavigateToPassage, extraContext, onInitialPromptSent, focusLabel, onDismissFocus, hideClose }: ContextualSophiaPaneProps) {
  const isDarkMode = useDarkMode();
  const { config } = useTimePeriod();
  const { getPersonaFromOnboarding } = useUserProfile();
  const personaData = getPersonaFromOnboarding();
  const userName = personaData?.name || null;
  const scrollRef = useRef<HTMLDivElement>(null);
  const initialPromptSentRef = useRef<string | null>(null);
  // The pane keeps its conversation: close it (or leave the page) and come back, and it's still there
  const activeKey = `wl-sophia-active-${context ?? 'general'}`;
  const [startId] = useState(() => existingConversationId ?? readActive(activeKey));
  const convIdRef = useRef<string | null>(startId);
  /** The conversation whose messages are on screen (so a new id from the page doesn't reload the one in progress) */
  const loadedIdRef = useRef<string | null>(null);
  const [isLoadingConversation, setIsLoadingConversation] = useState(!!startId);

  const quizData = getQuizData();
  const { createConversation } = useConversations();

  // The chapter in view (the reader scrolls on past the one it opened at), and the verse in focus
  const inView = context === 'bible' ? passageInView(bibleReference, focusLabel) : null;

  // Build system context so Sophia knows what the user is currently viewing
  const baseContext = (() => {
    if (context === 'bible' && inView) {
      const passage = inView.chapterLabel;
      return `The user is currently reading ${passage} in the Bible reader. When they ask about "this passage", "this chapter", or reference what they're reading, they are referring to ${passage}. Always reference ${passage} specifically in your responses. You can see they have this chapter open right now.\n\n${GOD_CENTERED_LENS}`;
    }
    if (context === 'bible') {
      return `The user is on the Bible page but has not opened a specific passage yet. Help them choose something to read or explore Scripture generally.\n\n${GOD_CENTERED_LENS}`;
    }
    return undefined;
  })();
  // The passage chip: on by default; the reader can take it off to ask something general
  const [grounded, setGrounded] = useState(true);
  useEffect(() => setGrounded(true), [focusLabel]);
  const focusLine = focusLabel
    ? `Right now they're looking at ${focusLabel}. When they say "this", "this verse" or "this passage", they mean ${focusLabel} unless they say otherwise.`
    : undefined;
  const systemContext =
    focusLabel && !grounded
      ? `The user has chosen not to tie this question to the passage they're reading. Answer it on its own terms.\n\n${GOD_CENTERED_LENS}`
      : [baseContext, focusLine, extraContext, constellationContext()].filter(Boolean).join('\n\n') || undefined;

  const { messages, isTyping, sendMessage, loadMessages, clearMessages } = useSophiaChat({
    systemContext,
    conversationId: convIdRef.current,
  });

  const handleSend = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    // Create conversation on first message
    if (!convIdRef.current) {
      const topic = context === 'bible' ? 'bible' : context === 'learn' ? 'learn' : 'general';
      const passage = inView?.chapterLabel ?? null;
      const title = passage ? `Bible: ${passage}` : trimmed.length > 60 ? trimmed.slice(0, 60) + '…' : trimmed;
      const conv = await createConversation(title, topic, quizData.spiritualBackground || undefined);
      if (conv) {
        convIdRef.current = conv.id;
        loadedIdRef.current = conv.id;
        writeActive(activeKey, conv.id);
      }
    }

    await sendMessage(trimmed, convIdRef.current);
  };

  // Auto-scroll on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  // Load the conversation to resume: one handed in by the page, or the one this pane last had
  useEffect(() => {
    const id = existingConversationId ?? startId;
    if (!id || loadedIdRef.current === id) return;
    loadedIdRef.current = id;
    convIdRef.current = id;
    writeActive(activeKey, id);
    loadMessages(id).then(() => setIsLoadingConversation(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existingConversationId]);

  /** Start over: a fresh conversation (the old one stays in Chat history) */
  const startNewChat = () => {
    if (isTyping) return;
    convIdRef.current = null;
    loadedIdRef.current = null;
    writeActive(activeKey, null);
    clearMessages();
    setIsLoadingConversation(false);
  };

  // Auto-send initialPrompt on mount, and any new one sent to the pane while it's open
  useEffect(() => {
    // After the saved conversation has loaded, so the new message joins it
    if (isLoadingConversation) return;
    // The page let go of the prompt: a new one (even the same words) sends again
    if (!initialPrompt) {
      initialPromptSentRef.current = null;
      return;
    }
    if (initialPromptSentRef.current !== initialPrompt) {
      initialPromptSentRef.current = initialPrompt;
      handleSend(initialPrompt);
      onInitialPromptSent?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt, isLoadingConversation]);

  // Time-based salutation
  const salutation = (() => {
    switch (config.period) {
      case 'dawn': return 'Good Morning';
      case 'morning': return 'Good Morning';
      case 'midday': return 'Good Afternoon';
      case 'evening': return 'Good Evening';
      case 'night': return 'Good Evening';
    }
  })();

  // Passage click handler: in-page navigation when available, otherwise no-op
  const handlePassageClick = onNavigateToPassage
    ? (ref: BibleReference) => { onNavigateToPassage(ref); }
    : undefined;

  const hasMessages = messages.length > 0 || isLoadingConversation;

  // Determine which starters to use based on context
  const starters = (() => {
    if (context === 'bible') {
      // Asking without the passage (its chip taken off): starters about Scripture in general
      return inView && (grounded || !focusLabel) ? getPassageStarters(inView) : GENERIC_BIBLE_STARTERS;
    }
    if (context === 'learn') return LEARN_STARTERS;
    // No context: fall back to persona-aware starters
    const quizData = getQuizData();
    return STARTERS[quizData.spiritualBackground ?? ''] ?? DEFAULT_STARTERS;
  })();

  // What Sophia is looking at, inside the input: tap × to narrow or drop it, or tap it back on
  const passageChip = !focusLabel ? undefined : grounded ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-foreground/[0.12] bg-foreground/[0.04] py-1 pl-2.5 pr-1 text-[12px] text-foreground/75">
                <BookOpen className="w-3.5 h-3.5 text-foreground/50" aria-hidden />
                {focusLabel}
                <button
                  type="button"
                  onClick={() => (onDismissFocus ? onDismissFocus() : setGrounded(false))}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-foreground/45 hover:bg-foreground/10 hover:text-foreground"
                  aria-label={onDismissFocus ? `Use the whole chapter instead of ${focusLabel}` : `Ask without ${focusLabel}`}
                  title={onDismissFocus ? 'Use the whole chapter' : 'Ask without this passage'}
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ) : (
              <button
                type="button"
                onClick={() => setGrounded(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-foreground/[0.18] py-1 px-2.5 text-[12px] text-foreground/50 hover:text-foreground/80"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden /> Add {focusLabel}
              </button>
            );

  return (
    <div className="h-full flex flex-col relative glass-card !rounded-none !border-0 !shadow-none border-l border-border/30 dark:!bg-transparent dark:![backdrop-filter:none]">
      {/* New chat (once there's a conversation to leave) */}
      {messages.length > 0 && (
        <button
          onClick={startNewChat}
          disabled={isTyping}
          className={`absolute top-3 z-10 ${hideClose ? 'right-4' : 'right-[3.25rem]'} h-7 rounded-full px-2.5 flex items-center gap-1.5 bg-foreground/10 hover:bg-foreground/20 transition-colors text-[12px] font-medium text-foreground/70 disabled:opacity-40`}
          aria-label="Start a new chat"
          title="Start a new chat"
        >
          <SquarePen className="w-3.5 h-3.5" /> New chat
        </button>
      )}
      {/* Dismiss button */}
      {!hideClose && (
      <button
        onClick={onDismiss}
        className="absolute top-4 right-4 z-10 w-7 h-7 rounded-full flex items-center justify-center bg-foreground/10 hover:bg-foreground/20 transition-colors"
        aria-label="Close"
      >
        <X className="w-4 h-4 text-foreground/60" />
      </button>
      )}

      {/* Default state: Orb + Greeting + Starters */}
      {!hasMessages && (
        <div className="flex-1 flex flex-col min-h-0">
          {/* Fixed header: Orb + Greeting */}
          <div className="flex flex-col items-center text-center px-5 pt-8 pb-4">
            {/* Animated Orb */}
            <div className="mb-3">
              <Suspense fallback={<div className="w-24 h-24 rounded-full bg-foreground/[0.04] animate-pulse" />}>
                <NoiseOrb
                  size={100}
                  preset="white"
                  noiseIntensity={0.3}
                  speed={0.6}
                />
              </Suspense>
            </div>

            {/* Greeting */}
            <div className="mb-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.35em] text-foreground/40 dark:text-white/45 mb-2">
                Chat with Sophia
              </p>
              <h2 className="text-2xl leading-snug text-foreground">
                {context === 'bible' && inView
                  ? <>Let's explore <span className="italic">{inView.chapterLabel}</span></>
                  : context === 'bible'
                  ? <>Let's explore <span className="italic">Scripture together</span></>
                  : context === 'learn'
                  ? <>Let's dive into <span className="italic">your studies</span></>
                  : <>What's on your <span className="italic">mind?</span></>}
              </h2>
              <p className="text-sm mt-1 text-foreground/40 italic max-w-[260px] leading-relaxed mx-auto">
                {context === 'bible'
                  ? "Ask me anything about this passage or explore Scripture together."
                  : context === 'learn'
                  ? "Ask me anything about your lessons or explore topics together."
                  : "Ask me anything — about Scripture, faith, or whatever you're thinking about."}
              </p>
            </div>
          </div>

          {/* Scrollable content -- starters */}
          <div className="flex-1 overflow-y-auto px-5 py-3">
            <div className="flex flex-col gap-2.5 w-full">
              {starters.map((starter) => (
                <button
                  key={starter.label}
                  onClick={() => handleSend(starter.prompt)}
                  className="flex items-start gap-3.5 rounded-xl px-4 py-3.5 border border-wl-olive/15 dark:border-white/[0.08] hover:border-wl-olive/35 dark:hover:border-white/[0.18] hover:bg-wl-olive/5 dark:bg-white/[0.025] dark:hover:bg-white/[0.05] hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-wl-olive/40 dark:focus:ring-white/25 transition-all duration-200 text-left"
                >
                  <div className="flex-shrink-0 w-8 h-8 rounded-full border border-wl-olive/20 dark:border-white/[0.12] flex items-center justify-center mt-0.5">
                    <starter.icon
                      className="w-4 h-4 text-wl-olive/50 dark:text-white/50"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="block text-[15px] leading-snug font-semibold text-foreground/85 dark:text-white/90">
                      {starter.label}
                    </span>
                    <span className="block text-[13px] leading-snug mt-0.5 text-foreground/45 dark:text-white/45">
                      {starter.description}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Chat messages (visible once conversation starts or loading existing) */}
      {/* A strip for New chat and Close, so they don't sit on top of the conversation */}
      {hasMessages && <div className={`${hideClose ? 'h-12' : 'h-14'} shrink-0 border-b border-foreground/[0.06]`} />}
      {hasMessages && (
        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto px-4 py-4 space-y-2"
          style={{ minHeight: 0 }}
        >
          {isLoadingConversation && (
            <div className="flex items-center justify-center py-8 text-foreground/40 text-sm">
              Loading conversation...
            </div>
          )}
          <AnimatePresence mode="popLayout">
            {messages.map((msg) => (
              <MiniChatBubble key={msg.id} message={msg} onPassageClick={handlePassageClick} />
            ))}
          </AnimatePresence>

          {/* Typing indicator */}
          {isTyping && (
            <motion.div
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="flex items-center gap-1.5 px-3 py-2"
            >
              {[0, 1, 2].map((i) => (
                <motion.div
                  key={i}
                  className="w-1.5 h-1.5 rounded-full bg-wl-olive dark:bg-white/60"
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{
                    duration: 1,
                    repeat: Infinity,
                    delay: i * 0.2,
                  }}
                />
              ))}
            </motion.div>
          )}
        </div>
      )}

      {/* Input (no "View full chat history" link) */}
      <div className="p-4 pt-2">
        {/* Asked once: may Sophia see what they're doing in the app? */}
        <AppAwareAsk compact onDark={isDarkMode} className="mb-2" />
        <PillChatInput
          top={passageChip}
          onSend={handleSend}
          isLoading={isTyping}
          isDarkMode={isDarkMode}
        />
      </div>
    </div>
  );
}
