import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ChatMessage } from '@/components/chat/ChatMessage';
import { ChatInput } from '@/components/chat/ChatInput';
import { ChatSidebar } from '@/components/chat/ChatSidebar';
import { TypingIndicator } from '@/components/chat/TypingIndicator';
import { WelcomeScreen } from '@/components/chat/WelcomeScreen';
import { CrisisModal } from '@/components/chat/CrisisModal';
import { SaveInsightModal } from '@/components/chat/SaveInsightModal';
import { usePageTour } from '@/components/onboarding-tour/PageTour';
import { constellationContext } from '@/lib/constellation/light';
import { useSophiaChat } from '@/hooks/useSophiaChat';
import { AppAwareAsk } from '@/components/sophia/AppAwareAsk';
import { ReplyFailed, StopWaiting } from '@/components/sophia/ReplyFailed';
import { useConversations } from '@/hooks/useConversations';
import { useUserProfile } from '@/hooks/useUserProfile';
import { Message, SuggestedTopic, UserPersona } from '@/types/chat';
import { appStarters, chatStarters } from '@/lib/sophia/appContext';
import type { BibleReference } from '@/lib/bibleApi';
import { Insight } from '@/types/dashboard';
import { toast } from 'sonner';
import { hasCompletedQuiz, hasChatGreetingBeenSeen, markChatGreetingSeen, markFullyOnboarded } from '@/lib/onboardingState';
import { getPersonaGreeting, getPersonaTopics } from '@/lib/sophiaMessages';
import { saveInsight as saveToConstellation } from '@/lib/insights';

// ============ First Visit Greeting (uses persona-specific messages) ============

function FirstVisitGreeting({
  greetingTyping,
  showGreeting,
  spiritualBackground,
  onSelectTopic,
}: {
  greetingTyping: boolean;
  showGreeting: boolean;
  spiritualBackground?: string;
  onSelectTopic: (topic: SuggestedTopic) => void;
}) {
  const greeting = getPersonaGreeting(spiritualBackground);
  // What they're doing in the app first (today's reading, their intention…), then ones for who they are
  const topics = useMemo(() => [...appStarters(), ...getPersonaTopics(spiritualBackground)], [spiritualBackground]);

  return (
    <div className="py-6">
      <AnimatePresence>
        {greetingTyping && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex justify-start mb-4"
          >
            <div
              className="rounded-2xl px-3 py-2 text-sm leading-relaxed bg-white/60 dark:bg-wl-olive-300/15 text-foreground max-w-[85%]"
              style={{ backdropFilter: 'blur(4px)' }}
            >
              <TypingIndicator />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showGreeting && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <div className="flex justify-start mb-8">
              <div
                className="rounded-2xl px-3 py-2 text-sm leading-relaxed bg-white/60 dark:bg-wl-olive-300/15 text-foreground max-w-[85%]"
                style={{ backdropFilter: 'blur(4px)' }}
              >
                {greeting.paragraphs.map((paragraph, i) => (
                  <p key={i} className={`text-[15px] leading-relaxed ${i > 0 ? 'mt-2' : ''}`}>
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="flex flex-wrap gap-2 mb-4"
            >
              {topics.slice(0, 4).map((topic, index) => (
                <motion.button
                  key={topic.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.2, delay: 0.3 + index * 0.08 }}
                  onClick={() => onSelectTopic({
                    id: topic.id,
                    title: topic.title,
                    prompt: topic.prompt,
                    category: 'exploration',
                  })}
                  className="px-4 py-2 rounded-full text-sm border border-wl-olive/15 dark:border-wl-olive-300/15 hover:border-wl-olive/35 dark:hover:border-wl-olive-300/35 hover:bg-wl-olive/5 dark:hover:bg-wl-olive-300/5 transition-all duration-200 text-foreground/80 hover:text-foreground"
                >
                  {topic.title}
                </motion.button>
              ))}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ============ Main Chat Component ============

export default function Chat() {
  const navigate = useNavigate();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // State
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [crisisModal, setCrisisModal] = useState<{ open: boolean; level: 'low' | 'medium' | 'high'; abuse?: boolean }>({
    open: false,
    level: 'low'
  });
  const [saveInsightModal, setSaveInsightModal] = useState<{ open: boolean; message: Message | null }>({
    open: false,
    message: null
  });
  const [savedMessageIds, setSavedMessageIds] = useState<Set<string>>(new Set());
  const [isFirstVisit, setIsFirstVisit] = useState(false);
  const [showGreeting, setShowGreeting] = useState(false);
  const [greetingTyping, setGreetingTyping] = useState(false);

  // Hooks
  const { hasCompletedOnboarding, getPersonaFromOnboarding, addInsight } = useUserProfile();
  const {
    conversations,
    currentConversation,
    isLoading: conversationsLoading,
    createConversation,
    updateConversationTitle,
    deleteConversation,
    selectConversation,
    refreshConversations
  } = useConversations();

  // Get user persona from onboarding
  const personaData = getPersonaFromOnboarding();
  const userPersona: UserPersona | null = personaData ? {
    spiritualBackground: personaData.spiritualBackground || '',
    learningStyle: personaData.learningStyle || '',
    communityPreference: personaData.communityPreference || '',
    currentSeason: personaData.currentSeason || ''
  } : null;

  const {
    messages,
    isTyping,
    failure,
    sendMessage,
    retry,
    cancelRequest,
    clearMessages,
    loadMessages
  } = useSophiaChat({
    userPersona,
    // A reply that doesn't come shows right under their message, with Try again
    inlineErrors: true,
    conversationId: currentConversation?.id,
    // What their constellation suggests, so Sophia can lean in (gently)
    systemContext: constellationContext() || undefined,
    onCrisisDetected: (c) => {
      setCrisisModal({ open: true, level: c.level === 'high' ? 'high' : 'medium', abuse: c.abuse });
    }
  });

  // Get suggested topics based on persona
  // Starting points from what they're doing in the app (today's reading, their lesson, intention…), then who they are
  const suggestedTopics = useMemo(() => chatStarters(userPersona), [userPersona?.spiritualBackground]); // eslint-disable-line react-hooks/exhaustive-deps

  // Redirect to onboarding if not completed
  useEffect(() => {
    if (!hasCompletedOnboarding()) {
      navigate('/');
    }
  }, [hasCompletedOnboarding, navigate]);

  // Detect first visit after quiz — show persona greeting once
  useEffect(() => {
    if (hasCompletedQuiz() && !hasChatGreetingBeenSeen()) {
      markChatGreetingSeen();
      // Also mark fully onboarded if not already (e.g. user came here before the tour)
      markFullyOnboarded();
      setIsFirstVisit(true);
      setGreetingTyping(true);
      const timer = setTimeout(() => {
        setGreetingTyping(false);
        setShowGreeting(true);
      }, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  // Expanded from Home's Sophia panel: open that same conversation here
  const location = useLocation();
  const carriedId = (location.state as { conversationId?: string } | null)?.conversationId;
  const carried = useRef(false);
  useEffect(() => {
    if (!carriedId || carried.current || conversationsLoading) return;
    carried.current = true;
    const found = conversations.find(c => c.id === carriedId);
    selectConversation(found ?? { id: carriedId, title: 'Conversation with Sophia', createdAt: new Date(), updatedAt: new Date(), messageCount: 0 });
    // Once: a refresh shouldn't reopen it over a newer choice
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carriedId, conversationsLoading, conversations]);

  // A prompt to send once a just-created conversation has loaded (so loading it can't wipe the message)
  const pendingPrompt = useRef<string | null>(null);

  // Load messages when conversation changes
  useEffect(() => {
    if (currentConversation) {
      loadMessages(currentConversation.id).then(() => {
        const prompt = pendingPrompt.current;
        if (prompt) {
          pendingPrompt.current = null;
          // The sidebar's count follows (their message is saved even if Sophia can't reply)
          sendMessage(prompt).finally(refreshConversations);
        }
      });
    } else {
      clearMessages();
    }
  }, [currentConversation, loadMessages, clearMessages]);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Handle sending a message
  const handleSendMessage = useCallback(async (content: string) => {
    // Clear first-visit greeting when user sends a message
    if (isFirstVisit) {
      setIsFirstVisit(false);
    }

    // A new conversation: create it, then send once it has loaded, so their message is saved in it
    // (and stays, with Try again, if Sophia can't reply)
    if (!currentConversation) {
      pendingPrompt.current = content;
      const conv = await createConversation(
        content.slice(0, 50) + (content.length > 50 ? '...' : ''),
        undefined,
        userPersona?.spiritualBackground
      );
      if (!conv) pendingPrompt.current = null;
      return;
    }

    await sendMessage(content);
    refreshConversations();
  }, [currentConversation, createConversation, sendMessage, refreshConversations, userPersona, isFirstVisit]);

  // Sent here with something to talk about (e.g. a thread from Pattern Explorer): start a fresh conversation with it, once
  const carriedPrompt = (location.state as { prompt?: string } | null)?.prompt;
  const promptSent = useRef(false);
  useEffect(() => {
    if (!carriedPrompt || promptSent.current || carriedId || conversationsLoading) return;
    promptSent.current = true;
    navigate(location.pathname, { replace: true, state: null });
    setIsFirstVisit(false);
    pendingPrompt.current = carriedPrompt;
    createConversation(carriedPrompt.slice(0, 50) + (carriedPrompt.length > 50 ? '...' : ''), undefined, userPersona?.spiritualBackground).then(conv => {
      if (!conv) pendingPrompt.current = null;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carriedPrompt, conversationsLoading]);

  // Handle topic selection
  const handleSelectTopic = useCallback(async (topic: SuggestedTopic) => {
    pendingPrompt.current = topic.prompt;
    const conv = await createConversation(topic.title, topic.category, userPersona?.spiritualBackground);
    if (conv) setSidebarOpen(false);
    else pendingPrompt.current = null;
  }, [createConversation, sendMessage, userPersona]);

  // Handle new conversation
  const handleNewConversation = useCallback(() => {
    selectConversation(null);
    clearMessages();
    setSidebarOpen(false);
  }, [selectConversation, clearMessages]);

  // Handle save insight
  const handleSaveInsight = useCallback((message: Message) => {
    setSaveInsightModal({ open: true, message });
  }, []);

  const handleConfirmSaveInsight = useCallback((insight: Omit<Insight, 'id'>) => {
    addInsight(insight);

    // Also save to the constellation data layer
    saveToConstellation({
      title: insight.title,
      content: insight.fullContent || insight.preview,
      theme: insight.title,
      tags: [insight.category],
      source: {
        type: 'chat',
        reference: currentConversation?.title,
      },
      conversationId: currentConversation?.id,
    });

    if (saveInsightModal.message) {
      setSavedMessageIds(prev => new Set([...prev, saveInsightModal.message!.id]));
    }
    toast.success('Insight saved to your constellation');
  }, [addInsight, saveInsightModal.message, currentConversation]);

  // Handle clicking a Bible passage reference in Sophia's response
  const handlePassageClick = useCallback((ref: BibleReference) => {
    navigate('/bible', {
      state: { initialReference: ref, conversationId: currentConversation?.id },
    });
  }, [navigate, currentConversation]);

  // Get user name from persona
  const userName = personaData?.name || undefined;

  const showWelcome = messages.length === 0 && !isTyping && !isFirstVisit;
  const showFirstVisitGreeting = messages.length === 0 && isFirstVisit;

  // Arrived from "where to begin": Sophia's tour of Chat
  const pageTour = usePageTour(['chat']);

  return (
    <div className="h-full flex transition-colors duration-300">
      {pageTour}
      {/* Sidebar */}
      <ChatSidebar
        // Never an empty conversation in the list (one whose first message never went through)
        conversations={conversations.filter(c => c.messageCount > 0 || c.id === currentConversation?.id)}
        currentConversation={currentConversation}
        suggestedTopics={suggestedTopics}
        isLoading={conversationsLoading}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onNewConversation={handleNewConversation}
        onSelectConversation={(conv) => {
          selectConversation(conv);
          setSidebarOpen(false);
        }}
        onDeleteConversation={deleteConversation}
        onRenameConversation={updateConversationTitle}
        onSelectTopic={handleSelectTopic}
      />

      {/* Main chat area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sidebar toggle (mobile) */}
        <div className="flex items-center gap-3 px-4 py-2 md:hidden flex-shrink-0">
          <Button
            variant="ghost"
            size="icon"
            className="text-foreground/70 hover:text-foreground hover:bg-foreground/5"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open chat history"
          >
            <Menu className="h-5 w-5" />
          </Button>
          {currentConversation && (
            <p className="text-sm font-medium text-foreground/60 truncate">
              {currentConversation.title}
            </p>
          )}
        </div>

        {/* Chat content */}
        <div className="flex-1 flex flex-col min-h-0">
          <div data-tour-id="chat-main" className="flex-1 flex flex-col overflow-hidden">
            {/* Messages area */}
            <ScrollArea ref={scrollAreaRef} className="flex-1 px-4 md:px-8 pt-10 pb-6">
              {/* One column for the conversation and the composer below it */}
              <div className="mx-auto w-full max-w-[860px]">
                {showFirstVisitGreeting ? (
                  <FirstVisitGreeting
                    greetingTyping={greetingTyping}
                    showGreeting={showGreeting}
                    spiritualBackground={userPersona?.spiritualBackground}
                    onSelectTopic={(topic) => {
                      setIsFirstVisit(false);
                      handleSelectTopic(topic);
                    }}
                  />
                ) : showWelcome ? (
                  <WelcomeScreen
                    userName={userName}
                    suggestedTopics={suggestedTopics}
                    onSelectTopic={handleSelectTopic}
                  />
                ) : (
                  <>
                    {/* Never an empty bubble (her reply shows as it arrives) */}
                    {messages.filter(m => m.role === 'user' || m.content.trim()).map((message, index) => (
                      <ChatMessage
                        key={message.id}
                        message={message}
                        onSaveInsight={message.role === 'assistant' ? handleSaveInsight : undefined}
                        isSaved={savedMessageIds.has(message.id)}
                        index={index}
                        onPassageClick={handlePassageClick}
                      />
                    ))}

                    {failure && !isTyping && messages[messages.length - 1]?.id === failure.messageId && (
                      <ReplyFailed failure={failure} onRetry={() => retry().finally(refreshConversations)} className="justify-end" />
                    )}

                    <AnimatePresence>
                      {isTyping && (
                        <div className="flex items-center gap-2">
                          <TypingIndicator />
                          <StopWaiting onCancel={cancelRequest} className="mb-4" />
                        </div>
                      )}
                    </AnimatePresence>
                  </>
                )}
                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            {/* Input area */}
            <div data-tour-id="chat-input">
            {/* Asked once: may Sophia see what they're doing in the app? */}
            <div className="mx-auto w-full max-w-[860px] px-4 md:px-8">
              <AppAwareAsk className="mb-1" />
            </div>
            <ChatInput
              onSend={handleSendMessage}
              isLoading={isTyping}
            />
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <CrisisModal
        open={crisisModal.open}
        onOpenChange={(open) => setCrisisModal(prev => ({ ...prev, open }))}
        level={crisisModal.level}
        abuse={crisisModal.abuse}
      />

      <SaveInsightModal
        open={saveInsightModal.open}
        onOpenChange={(open) => setSaveInsightModal(prev => ({ ...prev, open }))}
        message={saveInsightModal.message}
        onSave={handleConfirmSaveInsight}
      />
    </div>
  );
}
