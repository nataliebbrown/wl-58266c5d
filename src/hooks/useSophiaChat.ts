import { checkInNotes } from '@/lib/checkin/checkin';
import { noticeNotes } from '@/lib/checkin/overTime';
import { noticeWriting } from '@/lib/constellation/notice';
import { appContextNotes } from '@/lib/sophia/appContext';
import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Message, UserPersona } from '@/types/chat';
import { detectCrisis, needsHelp, type CrisisResult } from '@/lib/crisisDetection';
import { reportCrisis } from '@/lib/safety/crisisEvents';
import { toast } from 'sonner';
import { markAskedSophia } from '@/lib/home/beginner';
import { getExperience } from '@/lib/experience';
import { getQuizData } from '@/lib/onboardingState';

/** The quiz answers, when the panel didn't pass them itself */
function personaFromQuiz(): UserPersona | null {
  const q = getQuizData();
  if (!q.spiritualBackground) return null;
  return { spiritualBackground: q.spiritualBackground ?? '', learningStyle: q.learningStyle ?? '', communityPreference: q.communityPreference ?? '', currentSeason: q.currentSeason ?? '' };
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-sophia`;

// ============ Auth Helper ============

async function getAuthUserId(): Promise<string | null> {
  try {
    const { data: { user } } = await supabase.auth.getUser();
    return user?.id ?? null;
  } catch {
    return null;
  }
}

// ============ localStorage Message Helpers ============

function loadLocalMessages(convId: string): Message[] {
  try {
    const raw = localStorage.getItem(`wl_messages_${convId}`);
    if (!raw) return [];
    return JSON.parse(raw).map((m: Record<string, unknown>) => ({
      ...m,
      createdAt: new Date(m.createdAt as string),
    }));
  } catch {
    return [];
  }
}

function saveLocalMessages(convId: string, msgs: Message[]) {
  localStorage.setItem(`wl_messages_${convId}`, JSON.stringify(msgs));
}

function updateLocalConversationCount(convId: string, count: number) {
  try {
    const raw = localStorage.getItem('wl_conversations');
    if (!raw) return;
    const convs = JSON.parse(raw);
    const updated = convs.map((c: Record<string, unknown>) =>
      c.id === convId ? { ...c, messageCount: count, updatedAt: new Date().toISOString() } : c
    );
    localStorage.setItem('wl_conversations', JSON.stringify(updated));
  } catch {
    // Ignore localStorage errors
  }
}

/** Save one message to a conversation (their account when signed in, this browser otherwise) */
export async function persistMessage(convId: string, msg: Message) {
  const userId = await getAuthUserId();
  if (userId) {
    await supabase.from('messages').insert({ id: msg.id, conversation_id: convId, user_id: userId, role: msg.role, content: msg.content });
  } else {
    const existing = loadLocalMessages(convId);
    existing.push({ id: msg.id, role: msg.role, content: msg.content, createdAt: msg.createdAt });
    saveLocalMessages(convId, existing);
    updateLocalConversationCount(convId, existing.length);
  }
}

// ============ Hook ============

interface UseSophiaChatOptions {
  userPersona?: UserPersona | null;
  conversationId?: string | null;
  systemContext?: string;
  /** Show help yourself; without it, the app's one crisis pop-up (CrisisHost) shows it */
  onCrisisDetected?: (result: CrisisResult) => void;
}

export function useSophiaChat({
  userPersona,
  conversationId,
  systemContext,
  onCrisisDetected
}: UseSophiaChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Keep a ref so the save logic always reads the latest conversationId,
  // even when it was set mid-request via lazy conversation creation.
  const conversationIdRef = useRef(conversationId);
  conversationIdRef.current = conversationId;

  const loadMessages = useCallback(async (convId: string) => {
    try {
      const userId = await getAuthUserId();

      if (!userId) {
        // Fallback: load from localStorage
        const local = loadLocalMessages(convId);
        setMessages(local);
        return;
      }

      const { data, error: fetchError } = await supabase
        .from('messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true });

      if (fetchError) throw fetchError;

      const loadedMessages: Message[] = (data || []).map(msg => ({
        id: msg.id,
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
        createdAt: new Date(msg.created_at),
        isSavedInsight: msg.is_saved_insight
      }));

      setMessages(loadedMessages);
    } catch (err) {
      console.error('Failed to load messages:', err);
      // Fall back to localStorage on error
      const local = loadLocalMessages(convId);
      if (local.length > 0) {
        setMessages(local);
      } else {
        toast.error('Failed to load conversation history');
      }
    }
  }, []);

  const sendMessage = useCallback(async (content: string, conversationIdOverride?: string | null): Promise<boolean> => {
    if (!content.trim() || isTyping) return false;
    markAskedSophia();
    window.dispatchEvent(new Event('home:progress'));

    setError(null);

    // In danger? Help comes first, wherever they're talking with Sophia
    const crisis = detectCrisis(content);
    if (needsHelp(crisis)) {
      if (onCrisisDetected) onCrisisDetected(crisis);
      else reportCrisis(crisis);
    }

    // Create user message
    const userMessage: Message = {
      id: crypto.randomUUID(),
      role: 'user',
      content: content.trim(),
      createdAt: new Date()
    };

    // Add user message immediately
    setMessages(prev => [...prev, userMessage]);
    setIsTyping(true);
    // With their permission, Sophia notices what their words reach toward (a conversation, per day)
    noticeWriting(userMessage.content, { source: 'chat', label: 'Talking with Sophia', refId: `chat:${conversationIdOverride ?? conversationIdRef.current ?? 'new'}:${new Date().toISOString().slice(0, 10)}`, gather: true });

    // Save their message now, not with the reply: if they leave mid-answer, what they wrote is kept
    const savingConvId = conversationIdOverride ?? conversationIdRef.current;
    const saveMessage = persistMessage;
    if (savingConvId) await saveMessage(savingConvId, userMessage).catch(e => console.error('Failed to save message:', e));

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      // Build message history for API
      const apiMessages = [
        ...(systemContext ? [{ role: 'system' as const, content: systemContext }] : []),
        ...[...messages, userMessage].map(m => ({
          role: m.role,
          content: m.content
        })),
      ];

      const response = await fetch(CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({
          messages: apiMessages,
          // Every Sophia knows who she's talking with (the quiz answers, and how to speak with them)
          userPersona: userPersona ?? personaFromQuiz(),
          // How to speak with them: from their answers, and how they are today (the daily check-in)
          tone: [...getExperience().sophiaNotes, ...checkInNotes(), ...noticeNotes()],
          // What's happening for them in the app (today's reading, their lesson, their intention…), if they allow it
          app: appContextNotes(),
        }),
        signal: abortControllerRef.current.signal
      });

      if (!response.ok || !response.body) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to get response');
      }

      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';
      let textBuffer = '';

      // Create assistant message placeholder
      const assistantMessage: Message = {
        id: crypto.randomUUID(),
        role: 'assistant',
        content: '',
        createdAt: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        textBuffer += decoder.decode(value, { stream: true });

        // Process line by line
        let newlineIndex: number;
        while ((newlineIndex = textBuffer.indexOf('\n')) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);

          if (line.endsWith('\r')) line = line.slice(0, -1);
          if (line.startsWith(':') || line.trim() === '') continue;
          if (!line.startsWith('data: ')) continue;

          const jsonStr = line.slice(6).trim();
          if (jsonStr === '[DONE]') break;

          try {
            const parsed = JSON.parse(jsonStr);
            // At the end: Sophia's signature on the reply (to read it aloud in her voice)
            if (typeof parsed.wl_sig === 'string') {
              const sig = parsed.wl_sig;
              setMessages(prev => prev.map((m, i) => (i === prev.length - 1 ? { ...m, sig } : m)));
              continue;
            }
            const deltaContent = parsed.choices?.[0]?.delta?.content;
            if (deltaContent) {
              assistantContent += deltaContent;
              // Update the assistant message with new content
              setMessages(prev =>
                prev.map((m, i) =>
                  i === prev.length - 1
                    ? { ...m, content: assistantContent }
                    : m
                )
              );
            }
          } catch {
            // Incomplete JSON, put it back
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }

      // Save the reply (their message was saved when they sent it)
      const activeConvId = savingConvId ?? conversationIdRef.current;
      if (activeConvId) {
        if (!savingConvId) await saveMessage(activeConvId, userMessage);
        await saveMessage(activeConvId, { ...assistantMessage, content: assistantContent });
        if (await getAuthUserId()) {
          await supabase
            .from('conversations')
            .update({
              message_count: messages.length + 2,
              updated_at: new Date().toISOString()
            })
            .eq('id', activeConvId);
        }
      }

      return true;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return false;
      }

      console.error('Send message error:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      toast.error(errorMessage);

      // Remove the empty assistant placeholder on error (if it was added), never their own message
      setMessages(prev => {
        const last = prev[prev.length - 1];
        return last && last.role === 'assistant' && !last.content ? prev.slice(0, -1) : prev;
      });
      return false;
    } finally {
      setIsTyping(false);
      abortControllerRef.current = null;
    }
  }, [messages, isTyping, userPersona, conversationId, systemContext, onCrisisDetected]);

  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      setIsTyping(false);
    }
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
  }, []);

  return {
    messages,
    isTyping,
    error,
    sendMessage,
    cancelRequest,
    clearMessages,
    loadMessages,
    setMessages
  };
}
