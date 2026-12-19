// ============ Talk with Sophia: a first conversation ============
//
// Where "Talk with Sophia" leads. A quiet space where Sophia speaks first, with a question shaped by
// their answers, with the words on screen (read aloud in its voice too, once they turn it on). They
// answer with a tap, by typing or by speaking; it replies, and after a couple of exchanges offers where to go next:
// a passage it mentioned, the full Chat with this conversation, or Home. Anything it says can be
// kept as a star in their Constellation, a moment inside the conversation, not an ending.

import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, ArrowUp, BookOpen, Bookmark, Home, Mic, MicOff, Star, Volume2, VolumeX } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import { useSophiaChat, persistMessage } from '@/hooks/useSophiaChat';
import { AppAwareAsk } from '@/components/sophia/AppAwareAsk';
import { useConversations } from '@/hooks/useConversations';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { getQuizData } from '@/lib/onboardingState';
import { renderSophiaMarkdown } from '@/lib/sophiaMarkdown';
import { getInsightCount, saveInsight } from '@/lib/insights';
import type { Message } from '@/types/chat';
import { findPassage, openingFor, queueTalkTour, setVoiceOn, sophiaVoice, voiceOn } from '@/lib/sophia/firstConversation';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

/** After this many of its replies, it offers where to go next */
const NEXT_AFTER = 2;

export default function FirstConversation() {
  const navigate = useNavigate();
  const location = useLocation();
  // Arriving with a question already asked ("Start wherever you like"): Sophia answers it, no opening line
  const [ask] = useState(() => (location.state as { ask?: string } | null)?.ask?.trim().slice(0, 500) || null);
  const reduce = useReducedMotion();
  const quiz = useMemo(() => getQuizData(), []);
  const opening = useMemo(() => openingFor(quiz?.spiritualBackground, quiz?.currentSeason), [quiz]);

  // ---- The conversation (kept in their Chat history) ----
  const [convId, setConvId] = useState<string | null>(null);
  const { createConversation } = useConversations();
  const { messages, isTyping, sendMessage, setMessages } = useSophiaChat({ conversationId: convId });
  const openingMsg = useRef<Message>({ id: crypto.randomUUID(), role: 'assistant', content: opening.text, createdAt: new Date() });
  const asked = useRef(false);
  useEffect(() => {
    if (ask) {
      if (asked.current) return;
      asked.current = true;
      send(ask);
      return;
    }
    setMessages([openingMsg.current]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [setMessages]);

  const send = async (text: string) => {
    const t = text.trim();
    if (!t || isTyping) return;
    setDraft('');
    // The conversation begins with their first answer: saved with Sophia's opening line first
    let id = convId;
    if (!id) {
      const conv = await createConversation(ask ? ask.slice(0, 60) : 'Your first conversation with Sophia', 'first-conversation');
      id = conv?.id ?? null;
      if (id) {
        setConvId(id);
        if (!ask) await persistMessage(id, openingMsg.current).catch(() => undefined);
      }
    }
    await sendMessage(t, id);
  };

  // ---- Its voice: off until they turn it on; the words are always on screen ----
  const [voice, setVoice] = useState(() => voiceOn());
  const [speaking, setSpeaking] = useState<string | null>(null);
  const [preparing, setPreparing] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const spokenIds = useRef(new Set<string>());
  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setSpeaking(null);
  }, []);
  useEffect(() => stop, [stop]);
  const say = useCallback(
    async (m: Message) => {
      const what = m.id === openingMsg.current.id ? { opening: opening.key } : m.sig ? { reply: m.content, sig: m.sig } : null;
      if (!what) return;
      stop();
      setPreparing(m.id);
      try {
        const url = await sophiaVoice(what);
        const a = new Audio(url);
        audio.current = a;
        a.onended = () => setSpeaking(s => (s === m.id ? null : s));
        setPreparing(p => (p === m.id ? null : p));
        setSpeaking(m.id);
        await a.play();
      } catch {
        // No voice right now (or the browser wouldn't play): the words are on screen
        setPreparing(p => (p === m.id ? null : p));
        setSpeaking(null);
      }
    },
    [opening.key, stop]
  );
  // With its voice on, each of its messages is read once, as soon as it can be (the opening on arrival,
  // replies once signed). With it off, nothing plays unless they tap "Hear Sophia".
  useEffect(() => {
    if (!voice) return;
    const last = messages[messages.length - 1];
    if (!last || last.role !== 'assistant' || spokenIds.current.has(last.id)) return;
    if (last.id !== openingMsg.current.id && (!last.sig || isTyping)) return;
    spokenIds.current.add(last.id);
    say(last);
  }, [messages, isTyping, voice, say]);

  // ---- Keeping something it said: a star, right here ----
  const [kept, setKept] = useState<Record<string, boolean>>({});
  const [firstStar, setFirstStar] = useState<string | null>(null);
  const keep = (m: Message) => {
    if (kept[m.id]) return;
    const wasFirst = getInsightCount() === 0;
    const firstLine = m.content.replace(/[*_>#`]/g, '').split(/(?<=[.!?])\s/)[0].trim();
    saveInsight({ title: firstLine.length > 70 ? `${firstLine.slice(0, 67)}…` : firstLine, content: m.content, theme: 'Talking with Sophia', tags: ['conversation'], source: { type: 'chat', reference: 'Your first conversation with Sophia' }, conversationId: convId ?? undefined });
    setKept(k => ({ ...k, [m.id]: true }));
    if (wasFirst) setFirstStar(m.id);
  };

  // ---- Answering ----
  const [draft, setDraft] = useState('');
  const { isListening, toggleVoice, hasVoiceSupport } = useVoiceInput(t => setDraft(d => (d ? `${d} ${t}` : t)));
  const replies = messages.filter(m => m.role === 'assistant' && m.id !== openingMsg.current.id && m.content);
  const answered = messages.some(m => m.role === 'user');
  const showNext = replies.length >= NEXT_AFTER && !isTyping;
  const passage = useMemo(() => {
    for (const r of [...replies].reverse()) {
      const p = findPassage(r.content);
      if (p) return p;
    }
    return null;
  }, [replies]);

  const goHome = () => {
    stop();
    queueTalkTour({ conversationId: convId, kept: Object.values(kept).some(Boolean) });
    navigate('/dashboard');
  };
  const bottom = useRef<HTMLDivElement>(null);
  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'end' });
  }, [messages.length, isTyping, showNext, reduce]);

  const orbBusy = !!speaking || isTyping || !!preparing;

  return (
    <DarkModeContext.Provider value>
      {/* Dark, so Sophia's formatted words (bold, quotes, verse links) use their light colors */}
      <div className="dark fixed inset-0 overflow-y-auto text-white" style={{ background: 'radial-gradient(ellipse at 50% 18%, #3a2f45 0%, #221c2e 45%, #120f19 100%)' }}>
        <div className="mx-auto flex min-h-full max-w-[720px] flex-col px-5 pb-6 pt-6 sm:px-8">
          <header className="flex items-center justify-between gap-3">
            <p className={`${TYPE.label} text-white/70`}>{ask ? 'A question for Sophia' : 'Talk with Sophia'}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !voice;
                  setVoice(next);
                  setVoiceOn(next);
                  if (!next) stop();
                }}
                className={`flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}
                aria-pressed={voice}
                title={voice ? 'Sophia’s replies are read aloud. Tap to turn its voice off.' : 'Turn on to hear Sophia’s replies read aloud.'}
              >
                {voice ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />} {voice ? 'Sophia’s voice is on' : 'Hear Sophia’s voice'}
              </button>
              <button type="button" onClick={goHome} className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}>
                Not now
              </button>
            </div>
          </header>

          {/* Sophia */}
          <div className="flex justify-center pt-8">
            <motion.div animate={reduce ? undefined : { scale: orbBusy ? [1, 1.06, 1] : 1 }} transition={{ duration: 1.6, repeat: orbBusy ? Infinity : 0 }}>
              <Suspense fallback={<div className="size-[120px] rounded-full bg-white/10" />}>
                <NoiseOrb size={answered ? 84 : 120} preset="white" noiseIntensity={orbBusy ? 0.55 : 0.3} speed={orbBusy ? 1.2 : 0.6} />
              </Suspense>
            </motion.div>
          </div>

          {/* The conversation */}
          <div className="mt-6 flex flex-1 flex-col gap-6">
            {messages.map((m, i) =>
              m.role === 'assistant' ? (
                <motion.div key={m.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className={m.id === openingMsg.current.id ? 'text-center' : ''}>
                  {m.id === openingMsg.current.id ? (
                    <p className={`font-playfair leading-snug ${answered ? 'text-[22px]' : 'text-[28px] sm:text-[32px]'}`}>{m.content}</p>
                  ) : (
                    <div className={`${TYPE.bodyL} leading-relaxed text-white/90 [&_a]:underline [&_blockquote]:border-l-2 [&_blockquote]:border-white/30 [&_blockquote]:pl-4 [&_blockquote]:italic`}>
                      {m.content ? renderSophiaMarkdown(m.content, { onPassageClick: ref => navigate('/bible', { state: { initialReference: ref } }) }) : null}
                    </div>
                  )}
                  {/* Hear it again, and (its replies) keep it */}
                  {m.content && !(isTyping && i === messages.length - 1) && (
                    <div className={`mt-2 flex items-center gap-4 ${m.id === openingMsg.current.id ? 'justify-center' : ''}`}>
                      {(m.id === openingMsg.current.id || m.sig) && (
                        <button type="button" onClick={() => (speaking === m.id ? stop() : say(m))} className={`flex items-center gap-1.5 text-white/55 hover:text-white ${TYPE.small}`}>
                          <Volume2 className="size-3.5" />
                          {preparing === m.id ? 'Getting ready to speak…' : speaking === m.id ? 'Stop' : 'Hear Sophia'}
                        </button>
                      )}
                      {m.id !== openingMsg.current.id && (
                        <button type="button" onClick={() => keep(m)} disabled={kept[m.id]} className={`flex items-center gap-1.5 ${kept[m.id] ? 'text-amber-200' : 'text-white/55 hover:text-white'} ${TYPE.small}`}>
                          {kept[m.id] ? <Star className="size-3.5 fill-current" /> : <Bookmark className="size-3.5" />}
                          {kept[m.id] ? 'Kept' : 'Keep this'}
                        </button>
                      )}
                    </div>
                  )}
                  {/* The first star: a moment, then back to the conversation */}
                  <AnimatePresence>
                    {firstStar === m.id && (
                      <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3">
                        <motion.span
                          className="flex size-8 shrink-0 items-center justify-center rounded-full"
                          style={{ background: 'radial-gradient(circle, #fff7df, #f3cf7a 55%, rgba(243,207,122,0))' }}
                          animate={reduce ? undefined : { scale: [0.4, 1.25, 1], opacity: [0, 1, 1] }}
                          transition={{ duration: 1.1 }}
                        >
                          <Star className="size-3.5 fill-[#5a4320] text-[#5a4320]" />
                        </motion.span>
                        <p className={`${TYPE.small} text-white/85`}>
                          <span className="font-medium text-white">Your first star.</span> It’s in your Constellation, where what you learn about God gathers.
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              ) : (
                <motion.p key={m.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className={`self-end max-w-[85%] rounded-[20px] bg-white/[0.12] px-4 py-2.5 ${TYPE.bodyL}`}>
                  {m.content}
                </motion.p>
              )
            )}
            {isTyping && !messages[messages.length - 1]?.content && <p className={`${TYPE.small} text-white/55`}>Sophia is thinking…</p>}

            {/* Where to go from here, once they've talked a little */}
            {showNext && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="rounded-[22px] border border-white/12 bg-white/[0.05] p-5">
                <p className={`${TYPE.body} text-white/80`}>Whenever you’re ready, we can go on from here.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {passage && (
                    <button type="button" onClick={() => (stop(), queueTalkTour({ conversationId: convId, kept: Object.values(kept).some(Boolean) }), navigate('/bible', { state: { initialReference: passage.ref } }))} className={`flex items-center gap-1.5 rounded-full bg-white px-4 py-2 font-medium text-[#111] hover:opacity-90 ${TYPE.body}`}>
                      <BookOpen className="size-4" /> Read {passage.label}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => (stop(), queueTalkTour({ conversationId: convId, kept: Object.values(kept).some(Boolean) }), navigate('/chat', { state: { conversationId: convId } }))}
                    className={`flex items-center gap-1.5 rounded-full px-4 py-2 font-medium ${passage ? 'border border-white/30 text-white hover:bg-white/10' : 'bg-white text-[#111] hover:opacity-90'} ${TYPE.body}`}
                  >
                    Keep talking <ArrowRight className="size-4" />
                  </button>
                  <button type="button" onClick={goHome} className={`flex items-center gap-1.5 rounded-full border border-white/30 px-4 py-2 font-medium text-white hover:bg-white/10 ${TYPE.body}`}>
                    <Home className="size-4" /> Take me Home
                  </button>
                </div>
              </motion.div>
            )}
            <div ref={bottom} />
          </div>

          {/* Answering: a tap, typing, or speaking */}
          <div className="sticky bottom-0 mt-6 bg-gradient-to-t from-[#120f19] via-[#120f19]/95 to-transparent pb-2 pt-6">
            {!answered && (
              <div className="mb-3 flex flex-wrap justify-center gap-2">
                {opening.replies.map(r => (
                  <button key={r} type="button" onClick={() => send(r)} className={`rounded-full border border-white/25 px-3.5 py-1.5 text-white/90 transition-colors hover:border-white/60 hover:bg-white/10 ${TYPE.body}`}>
                    {r}
                  </button>
                ))}
              </div>
            )}
            {/* Asked once: may Sophia see what they're doing in the app? */}
            <AppAwareAsk onDark className="mb-3" />
            <form
              onSubmit={e => {
                e.preventDefault();
                send(draft);
              }}
              className="flex items-end gap-2 rounded-[24px] border border-white/15 bg-white/[0.07] p-2 pl-4"
            >
              <textarea
                value={draft}
                onChange={e => setDraft(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    send(draft);
                  }
                }}
                rows={1}
                placeholder={answered ? 'Say more…' : 'Or answer in your own words…'}
                aria-label="Your answer"
                className={`max-h-32 min-h-[40px] flex-1 resize-none bg-transparent py-2 text-white outline-none placeholder:text-white/40 ${TYPE.bodyL}`}
              />
              {hasVoiceSupport && (
                <button type="button" onClick={toggleVoice} className={`flex size-10 shrink-0 items-center justify-center rounded-full ${isListening ? 'bg-white text-[#111]' : 'text-white/70 hover:bg-white/10'}`} aria-label={isListening ? 'Stop listening' : 'Speak your answer'}>
                  {isListening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
                </button>
              )}
              <button type="submit" disabled={!draft.trim() || isTyping} className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-[#111] disabled:opacity-30" aria-label="Send">
                <ArrowUp className="size-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </DarkModeContext.Provider>
  );
}
