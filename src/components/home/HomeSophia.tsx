import { useEffect, useRef, useState } from 'react';
import { useTimePeriod } from '@/lib/timeAwareness';
import { GOD_CENTERED_LENS } from '@/lib/sophiaHermeneutics';
import { constellationContext } from '@/lib/constellation/light';
import { useNavigate } from 'react-router-dom';
import { useSophiaChat } from '@/hooks/useSophiaChat';
import { AppAwareAsk, useAppAwareUnanswered } from '@/components/sophia/AppAwareAsk';
import { appAwareOn } from '@/lib/sophia/awareness';
import { useConversations } from '@/hooks/useConversations';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { getQuizData } from '@/lib/onboardingState';
import { saveInsight } from '@/lib/insights';
import { renderSophiaMarkdown } from '@/lib/sophiaMarkdown';
import { CitedArcs } from '@/components/patterns/CitedArcs';
import type { BibleReference } from '@/lib/bibleApi';
import sophiaOrb from '@/assets/home/sophia-orb.png';
import { ArrowUp, BookIcon, Bookmark, Expand, Mic, NewChat, Plus } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';
import { getIntention } from '@/lib/today/practices';

/** Where they are in their day, so Sophia can meet them there */
export interface SophiaDay {
  /** Today's passage, e.g. "Genesis 4–6" */
  place?: string;
  /** What it shows about God, e.g. "The God who hears blood cry out" */
  title?: string;
  /** Read any Scripture today */
  readToday: boolean;
  /** Finished today's plan day */
  planDone: boolean;
}

/** The Home conversation, so they can pick it back up */
const LAST_KEY = 'wl-home-sophia-conversation';

export interface SophiaReflection {
  /** "Exodus 14" */
  place: string;
  text: string;
  /** "Exodus 14:13–14" */
  ref: string;
  goTo: BibleReference | null;
  title: string;
}

/** Sophia's companion panel (Figma: "Sophia reflection", "suggested question", "composer") */
export function HomeSophia({
  theme,
  reflection,
  questions: personaQuestions,
  day,
  className = '',
  style,
}: {
  day?: SophiaDay;
  theme: HomeTheme;
  reflection: SophiaReflection | null;
  /** Questions chosen for this reader; the passage questions when empty */
  questions?: { label: string; prompt: string }[];
  className?: string;
  style?: React.CSSProperties;
}) {
  const navigate = useNavigate();
  const sp = theme.sophia;
  const convIdRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);
  const quizData = getQuizData();
  const { createConversation } = useConversations();
  const { period } = useTimePeriod();
  const evening = period === 'evening' || period === 'night';
  // Sophia knows their day: the time, today's passage, and whether they've read it
  const aware = !useAppAwareUnanswered() && appAwareOn();
  const systemContext = [
    `The user is on their Home page. It's ${period === 'dawn' || period === 'morning' ? 'morning' : period === 'midday' ? 'the afternoon' : 'evening'} for them.`,
    // What they're doing in the app, only once they've let Sophia see it
    aware && day?.place ? `Today's reading: ${day.place}${day.title ? ` ("${day.title}")` : ''}.` : '',
    aware ? (day?.readToday ? 'They have already read Scripture today.' : day?.place ? "They haven't read today's passage yet." : '') : '',
    constellationContext(),
    GOD_CENTERED_LENS,
  ]
    .filter(Boolean)
    .join('\n\n');
  const { messages, isTyping, sendMessage, loadMessages, clearMessages, cancelRequest } = useSophiaChat({ conversationId: convIdRef.current, systemContext });
  // Their last Home conversation (to pick back up)
  const [lastId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(LAST_KEY);
    } catch {
      return null;
    }
  });
  const pickUp = async () => {
    if (!lastId) return;
    convIdRef.current = lastId;
    await loadMessages(lastId);
  };
  const { isListening, toggleVoice, hasVoiceSupport } = useVoiceInput(t => setValue(t));

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setValue('');
    if (!convIdRef.current) {
      const conv = await createConversation(trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed, 'dashboard', quizData.spiritualBackground || undefined);
      if (conv) {
        convIdRef.current = conv.id;
        try {
          localStorage.setItem(LAST_KEY, conv.id);
        } catch {
          /* fine: it just can't be picked up later */
        }
      }
    }
    await sendMessage(trimmed);
  };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  const passage = day?.place ?? reflection?.place ?? 'this passage';
  // Questions that follow the day: before reading, after reading, and in the evening
  const dayQuestions = [
    evening && {
      label: 'Look back on today with God',
      prompt: 'Help me look back on today with God, like an evening examen: where I noticed Him, where I struggled, and what to give Him. One question at a time.',
    },
    day?.readToday
      ? { label: `Tell Sophia what stood out in ${passage}`, prompt: `I just read ${passage}. Ask me what stood out to me, then help me see what it shows about God.` }
      : { label: 'Help me understand this passage', prompt: `Help me understand ${passage}. What does it show us about God?` },
    !day?.readToday && { label: `Where do I see Jesus in ${passage}?`, prompt: `Where do I see Jesus in ${passage}? Show me from the text.` },
    day?.readToday && !evening && { label: 'Guide me through a SOAP study', prompt: `Guide me through a SOAP study of ${passage}.` },
  ].filter(Boolean) as { label: string; prompt: string }[];
  // Their intention, when they've set one, takes the last place
  const intention = getIntention();
  const intentionQuestion = intention && { label: 'A step toward my intention', prompt: `My intention this season is "${intention.text}". Help me take one step toward it today.` };
  const questions = personaQuestions?.length ? personaQuestions : intentionQuestion ? [...dayQuestions.slice(0, 2), intentionQuestion] : dayQuestions.slice(0, 3);

  // The Start here card can bring Sophia forward, or ask her something
  const sectionRef = useRef<HTMLElement>(null);
  const sendRef = useRef(send);
  sendRef.current = send;
  useEffect(() => {
    const bringForward = () => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      sectionRef.current?.animate([{ boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 0 3px rgba(255,255,255,0.35)' }, { boxShadow: '0 0 0 0 rgba(255,255,255,0)' }], { duration: 1400 });
    };
    const onFocus = () => {
      bringForward();
      inputRef.current?.focus({ preventScroll: true });
    };
    const onAsk = (e: Event) => {
      bringForward();
      const prompt = (e as CustomEvent<string>).detail;
      if (prompt) sendRef.current(prompt);
    };
    window.addEventListener('home:focus-sophia', onFocus);
    window.addEventListener('home:ask-sophia', onAsk);
    return () => {
      window.removeEventListener('home:focus-sophia', onFocus);
      window.removeEventListener('home:ask-sophia', onAsk);
    };
  }, []);

  const save = () => {
    if (!reflection || saved) return;
    saveInsight({ title: reflection.title, content: reflection.text, theme: 'Who God is', tags: [reflection.place], source: { type: 'reflection', reference: reflection.ref } });
    setSaved(true);
    window.dispatchEvent(new Event('home:progress'));
  };

  const hasMessages = messages.length > 0;

  return (
    <section
      ref={sectionRef}
      data-tour="sophia-panel"
      className={`flex flex-col gap-5 overflow-hidden rounded-[27px] border p-6 ${className}`}
      style={{ background: theme.sophia.panelBg, borderColor: theme.glass.border, backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)', ...style }}
    >
      {/* Heading */}
      <div className="flex shrink-0 flex-col gap-[21px]">
        <div className="flex w-full items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="relative size-[43px] shrink-0">
              <img src={sophiaOrb} alt="" className="absolute left-1/2 top-1/2 size-[57px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain" />
            </div>
            <div className="flex min-w-0 flex-col">
              <h3 className={TYPE.heading} style={{ color: theme.card.title }}>
                A space to wonder.
              </h3>
              <p className={TYPE.small} style={{ color: sp.soft }}>
                Bring your questions. Let’s turn toward God, together.
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-3">
          {/* A fresh conversation (the last one stays in Chat's history) */}
          <button
            type="button"
            onClick={() => {
              cancelRequest();
              convIdRef.current = null;
              clearMessages();
              setValue('');
              setSaved(false);
              inputRef.current?.focus();
            }}
            disabled={!hasMessages}
            aria-label="New chat"
            title="New chat"
            className="p-0.5 transition-opacity disabled:cursor-default disabled:opacity-40"
          >
            <NewChat color={sp.accent} />
          </button>
          <button
            type="button"
            title="Open in Chat"
            // The conversation so far carries over to the full Chat page
            onClick={() => navigate('/chat', convIdRef.current ? { state: { conversationId: convIdRef.current } } : undefined)}
            aria-label="Open the full conversation"
            className="p-0.5"
          >
            <Expand color={sp.accent} />
          </button>
          </div>
        </div>
      </div>

      {/* Middle */}
      {hasMessages ? (
        <div ref={scrollRef} className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1">
          {messages.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[88%] rounded-[18px] border px-3.5 py-2.5 text-white [&_a]:underline ${TYPE.small}`}
                style={{ background: m.role === 'user' ? sp.chipBg : sp.reflectionBg, borderColor: sp.border }}
              >
                {m.role === 'user'
                  ? m.content
                  : (
                    <>
                      {renderSophiaMarkdown(m.content, { onPassageClick: ref => navigate('/bible', { state: { initialReference: ref, conversationId: convIdRef.current } }) })}
                      <CitedArcs text={m.content} compact onOpen={ref => navigate('/bible', { state: { initialReference: ref, conversationId: convIdRef.current } })} />
                    </>
                  )}
              </div>
            </div>
          ))}
          {isTyping && (
            <p className={TYPE.small} style={{ color: sp.soft }}>
              Sophia is thinking…
            </p>
          )}
        </div>
      ) : (
        // Sophia's reflection sits under the heading; it scrolls if the window is short
        <div className="home-scroll flex min-h-0 flex-1 flex-col overflow-y-auto">
          {reflection && (
            <div className="flex flex-col gap-2.5 rounded-[18px] border px-4 py-3.5" style={{ background: sp.reflectionBg, borderColor: sp.border }}>
              <div className="flex items-center gap-2.5">
                <BookIcon size={18} strokeWidth={2.13} color={sp.accent} />
                <p className={TYPE.label} style={{ color: sp.soft }}>
                  {day?.readToday && day.planDone ? `You read ${reflection.place} today` : `With you in ${reflection.place}`}
                </p>
              </div>
              <div className="flex flex-col gap-[18px]">
                <div className="flex flex-col gap-[13px]">
                  <div className="flex flex-col gap-[5px]">
                    <p className={`${TYPE.small} text-white`}>{reflection.text}</p>
                    {reflection.goTo && (
                      <button
                        type="button"
                        onClick={() => navigate('/bible', { state: { initialReference: reflection.goTo } })}
                        className={`self-start font-medium underline ${TYPE.small}`}
                        style={{ color: sp.accent }}
                      >
                        {reflection.ref} ↗
                      </button>
                    )}
                  </div>
                  <p className={`font-medium text-white ${TYPE.small}`}>{day?.readToday && day.planDone ? 'What stood out to you about Him?' : 'What does this reveal to you about God?'}</p>
                </div>
                <button type="button" onClick={save} disabled={saved} className="flex items-center gap-2 self-start">
                  <Bookmark color={sp.accent} />
                  <span className={`font-medium ${TYPE.small}`} style={{ color: sp.accent }}>
                    {saved ? 'Saved to your insights' : 'Save as an insight'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Questions, right above the composer */}
      {!hasMessages && (
        <div className="flex flex-col gap-[11px]">
          <p className={TYPE.label} style={{ color: sp.soft }}>
            START WITH A QUESTION
          </p>
          <div className="flex flex-col gap-3">
            {lastId && (
              <button
                type="button"
                onClick={pickUp}
                className={`flex min-h-[33px] items-center rounded-[12px] border px-3 py-[7px] text-left transition-colors hover:bg-white/[0.06] ${TYPE.small}`}
                style={{ background: sp.chipBg, borderColor: sp.border, color: 'white' }}
              >
                Pick up our last conversation ↩
              </button>
            )}
            {questions.map(q => (
              <button
                key={q.label}
                type="button"
                onClick={() => send(q.prompt)}
                className={`flex min-h-[33px] items-center rounded-[12px] border px-3 py-[7px] text-left transition-colors hover:bg-white/[0.06] ${TYPE.small}`}
                style={{ background: sp.chipBg, borderColor: sp.border, color: sp.soft }}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Asked once, when they first talk with her here: may Sophia see what they're doing in the app? */}
      {messages.length > 0 && <AppAwareAsk onDark compact className="mb-3 shrink-0" />}

      {/* Composer */}
      <div className="flex shrink-0 flex-col gap-4 rounded-[18px] border px-4 pb-3 pt-4" style={{ background: sp.composerBg, borderColor: sp.border }} onClick={() => inputRef.current?.focus()}>
        <label htmlFor="home-sophia-input" className="sr-only">
          Message Sophia
        </label>
        <textarea
          id="home-sophia-input"
          ref={inputRef}
          rows={1}
          value={value}
          onChange={e => setValue(e.target.value)}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(value);
            }
          }}
          placeholder="What’s on your heart?"
          className={`home-sophia-input w-full resize-none bg-transparent text-white outline-none ${TYPE.small}`}
          style={{ ['--ph' as string]: sp.soft }}
        />
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => navigate('/chat')} aria-label="Start a new conversation" className="opacity-100 transition-opacity hover:opacity-70">
            <Plus />
          </button>
          <div className="flex items-center gap-3.5">
            {hasVoiceSupport && (
              <button type="button" onClick={e => (e.stopPropagation(), toggleVoice())} aria-label={isListening ? 'Stop voice input' : 'Speak your message'} className={isListening ? 'animate-pulse' : ''}>
                <Mic color={isListening ? sp.accent : 'white'} />
              </button>
            )}
            <button
              type="button"
              onClick={e => (e.stopPropagation(), send(value))}
              disabled={isTyping}
              aria-label="Send message"
              className="flex size-9 items-center justify-center rounded-[18px] transition-opacity disabled:opacity-60"
              style={{ background: sp.send }}
            >
              <ArrowUp />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
