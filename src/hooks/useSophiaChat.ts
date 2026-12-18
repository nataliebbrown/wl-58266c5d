import { noticeWriting } from '@/lib/constellation/notice';
import { appContextNotes, toneNotes } from '@/lib/sophia/appContext';
import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Message, UserPersona } from '@/types/chat';
import { detectCrisis, needsHelp, type CrisisResult } from '@/lib/crisisDetection';
import { reportCrisis } from '@/lib/safety/crisisEvents';
import { toast } from 'sonner';
import { markAskedSophia } from '@/lib/home/beginner';
import { getQuizData } from '@/lib/onboardingState';

/** The quiz answers, when the panel didn't pass them itself */
function personaFromQuiz(): UserPersona | null {
  const q = getQuizData();
  if (!q.spiritualBackground) return null;
  return { spiritualBackground: q.spiritualBackground ?? '', learningStyle: q.learningStyle ?? '', communityPreference: q.communityPreference ?? '', currentSeason: q.currentSeason ?? '' };
}

const CHAT_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/chat-sophia`;

/** Stop waiting when Sophia hasn't said anything for this long (before her reply starts, or mid-reply) */
export const REPLY_TIMEOUT_MS = 45_000;
/** What they see when a reply doesn't come (inline, with a way to try again) */
export const COULDNT_REPLY = 'Sophia couldn’t reply. Try again.';

/** A reply that didn't come: their message stays, with a way to try again */
export interface ReplyFailure {
  /** The message of theirs she didn't answer */
  messageId: string;
  /** Why, in plain words */
  reason: 'error' | 'timeout' | 'empty' | 'cancelled';
  message: string;
}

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
  /** The surface shows `failure` itself (with a retry), so no toast as well */
  inlineErrors?: boolean;
}

export function useSophiaChat({
  userPersona,
  conversationId,
  systemContext,
  onCrisisDetected,
  inlineErrors,
}: UseSophiaChatOptions = {}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [failure, setFailure] = useState<ReplyFailure | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  /** Why the current request was stopped (they cancelled, or it took too long) */
  const stopReasonRef = useRef<'timeout' | 'cancelled' | null>(null);

  // Keep a ref so the save logic always reads the latest conversationId,
  // even when it was set mid-request via lazy conversation creation.
  const conversationIdRef = useRef(conversationId);
  conversationIdRef.current = conversationId;

  const loadMessages = useCallback(async (convId: string) => {
    setFailure(null);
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

  /** Ask Sophia to answer `userMessage`, given the conversation before it. Their message is already shown (and saved, when it can be). */
  const requestReply = useCallback(async (userMessage: Message, history: Message[], savingConvId: string | null | undefined): Promise<boolean> => {
    setError(null);
    setFailure(null);
    setIsTyping(true);

    // Cancel any ongoing request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;
    stopReasonRef.current = null;
    // No word from Sophia for a while: stop waiting (reset whenever part of her reply arrives)
    let timer: ReturnType<typeof setTimeout> | undefined;
    const wait = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        stopReasonRef.current = 'timeout';
        controller.abort();
      }, REPLY_TIMEOUT_MS);
    };
    wait();
    const assistantId = crypto.randomUUID();

    try {
      // Build message history for API
      const apiMessages = [
        ...(systemContext ? [{ role: 'system' as const, content: systemContext }] : []),
        ...[...history, userMessage].map(m => ({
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
          // How to speak with them: from their answers, and (only if they've let Sophia see what they're doing) today's check-in
          tone: toneNotes(),
          // What's happening for them in the app (today's reading, their lesson, their intention…), only if they've said yes
          app: appContextNotes(),
        }),
        signal: controller.signal
      });

      if (!response.ok || !response.body) {
        const errorData = await response.json().catch(() => ({}));
        // Busy: her own words for it ("try again in a moment"); anything else is simply that she couldn't reply
        throw new Error(response.status === 429 && errorData.error ? errorData.error : COULDNT_REPLY);
      }

      // Stream the response
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantContent = '';
      let textBuffer = '';
      let finished = false;
      let sig: string | undefined;

      // Create assistant message placeholder
      const assistantMessage: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: new Date()
      };

      setMessages(prev => [...prev, assistantMessage]);

      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;
        wait();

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
          if (jsonStr === '[DONE]') {
            finished = true;
            break;
          }

          try {
            const parsed = JSON.parse(jsonStr);
            // At the end: Sophia's signature on the reply (to read it aloud in her voice)
            if (typeof parsed.wl_sig === 'string') {
              sig = parsed.wl_sig;
              continue;
            }
            const deltaContent = parsed.choices?.[0]?.delta?.content;
            if (deltaContent) {
              assistantContent += deltaContent;
              // Update the assistant message with new content
              setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, content: assistantContent } : m)));
            }
          } catch {
            // Incomplete JSON, put it back
            textBuffer = line + '\n' + textBuffer;
            break;
          }
        }
      }
      clearTimeout(timer);

      // An empty reply, or one cut off before the end, isn't kept: it's a reply that didn't come
      if (!finished || !assistantContent.trim()) {
        const err = new Error(COULDNT_REPLY);
        err.name = 'EmptyReply';
        throw err;
      }
      if (sig) setMessages(prev => prev.map(m => (m.id === assistantId ? { ...m, sig } : m)));

      // Save the reply (their message was saved when they sent it)
      const activeConvId = savingConvId ?? conversationIdRef.current;
      if (activeConvId) {
        if (!savingConvId) await persistMessage(activeConvId, userMessage);
        await persistMessage(activeConvId, { ...assistantMessage, content: assistantContent });
        if (await getAuthUserId()) {
          await supabase
            .from('conversations')
            .update({
              message_count: history.length + 2,
              updated_at: new Date().toISOString()
            })
            .eq('id', activeConvId);
        }
      }

      return true;
    } catch (err) {
      clearTimeout(timer);
      // A newer request took over: leave everything to it
      if (abortControllerRef.current !== controller) return false;
      const stopped = err instanceof Error && err.name === 'AbortError';
      const reason: ReplyFailure['reason'] = stopped ? (stopReasonRef.current === 'timeout' ? 'timeout' : 'cancelled') : err instanceof Error && err.name === 'EmptyReply' ? 'empty' : 'error';
      const errorMessage =
        reason === 'timeout'
          ? 'Sophia is taking too long to reply. Try again.'
          : reason === 'cancelled'
            ? 'You stopped waiting for Sophia. Try again when you’re ready.'
            : reason === 'empty'
              ? COULDNT_REPLY
              : err instanceof Error && err.message && err.message !== 'Failed to fetch'
                ? err.message
                : COULDNT_REPLY;
      if (reason !== 'cancelled') console.error('Send message error:', err);
      setError(errorMessage);
      setFailure({ messageId: userMessage.id, reason, message: errorMessage });
      if (!inlineErrors && reason !== 'cancelled') toast.error(errorMessage);

      // Never keep an empty or unfinished reply; their own message always stays
      setMessages(prev => prev.filter(m => m.id !== assistantId));
      return false;
    } finally {
      if (abortControllerRef.current === controller) {
        setIsTyping(false);
        abortControllerRef.current = null;
      }
    }
  }, [userPersona, systemContext, inlineErrors]);

  const sendMessage = useCallback(async (content: string, conversationIdOverride?: string | null): Promise<boolean> => {
    if (!content.trim() || isTyping) return false;
    markAskedSophia();
    window.dispatchEvent(new Event('home:progress'));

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
    setFailure(null);
    setIsTyping(true);
    // With their permission, Sophia notices what their words reach toward (a conversation, per day)
    noticeWriting(userMessage.content, { source: 'chat', label: 'Talking with Sophia', refId: `chat:${conversationIdOverride ?? conversationIdRef.current ?? 'new'}:${new Date().toISOString().slice(0, 10)}`, gather: true });

    // Save their message now, not with the reply: if they leave mid-answer (or she can't reply), what they wrote is kept
    const savingConvId = conversationIdOverride ?? conversationIdRef.current;
    if (savingConvId) await persistMessage(savingConvId, userMessage).catch(e => console.error('Failed to save message:', e));

    return requestReply(userMessage, messages, savingConvId);
  }, [messages, isTyping, onCrisisDetected, requestReply]);

  /** Ask again for a reply to the message she couldn't answer (their message isn't sent twice) */
  const retry = useCallback(async (): Promise<boolean> => {
    if (!failure || isTyping) return false;
    const i = messages.findIndex(m => m.id === failure.messageId);
    if (i < 0) return false;
    const history = messages.slice(0, i);
    // Anything after their message (there shouldn't be) is set aside
    if (i < messages.length - 1) setMessages(messages.slice(0, i + 1));
    // Their message was saved when they sent it
    return requestReply(messages[i], history, conversationIdRef.current);
  }, [failure, isTyping, messages, requestReply]);

  const cancelRequest = useCallback(() => {
    if (abortControllerRef.current) {
      stopReasonRef.current = 'cancelled';
      abortControllerRef.current.abort();
    }
  }, []);

  const clearMessages = useCallback(() => {
    setMessages([]);
    setError(null);
    setFailure(null);
  }, []);

  return {
    messages,
    isTyping,
    error,
    failure,
    sendMessage,
    retry,
    cancelRequest,
    clearMessages,
    loadMessages,
    setMessages
  };
}
