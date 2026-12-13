import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSophiaChat } from '@/hooks/useSophiaChat';
import { useConversations } from '@/hooks/useConversations';
import { useVoiceInput } from '@/hooks/useVoiceInput';
import { getQuizData } from '@/lib/onboardingState';
import { saveInsight } from '@/lib/insights';
import { renderSophiaMarkdown } from '@/lib/sophiaMarkdown';
import type { BibleReference } from '@/lib/bibleApi';
import sophiaOrb from '@/assets/home/sophia-orb.png';
import { ArrowUp, BookIcon, Bookmark, Expand, Mic, Plus } from './homeIcons';
import { SERIF, type HomeTheme } from './homeTheme';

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
export function HomeSophia({ theme, reflection, className = '', style }: { theme: HomeTheme; reflection: SophiaReflection | null; className?: string; style?: React.CSSProperties }) {
  const navigate = useNavigate();
  const sp = theme.sophia;
  const convIdRef = useRef<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);
  const quizData = getQuizData();
  const { createConversation } = useConversations();
  const { messages, isTyping, sendMessage } = useSophiaChat({ conversationId: convIdRef.current });
  const { isListening, toggleVoice, hasVoiceSupport } = useVoiceInput(t => setValue(t));

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;
    setValue('');
    if (!convIdRef.current) {
      const conv = await createConversation(trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed, 'dashboard', quizData.spiritualBackground || undefined);
      if (conv) convIdRef.current = conv.id;
    }
    await sendMessage(trimmed);
  };

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, isTyping]);

  const passage = reflection?.place ?? 'this passage';
  const questions = [
    { label: 'Help me understand this passage', prompt: `Help me understand ${passage}. What does it show us about God?` },
    { label: 'Guide me through a SOAP study', prompt: `Guide me through a SOAP study of ${passage}.` },
  ];

  const save = () => {
    if (!reflection || saved) return;
    saveInsight({ title: reflection.title, content: reflection.text, theme: 'Who God is', tags: [reflection.place], source: { type: 'reflection', reference: reflection.ref } });
    setSaved(true);
  };

  const hasMessages = messages.length > 0;

  return (
    <section
      data-tour="sophia-panel"
      className={`flex flex-col justify-between gap-6 overflow-hidden rounded-[27px] border p-6 ${className}`}
      style={{ background: theme.glass.bg, borderColor: theme.glass.border, ...style }}
    >
      {/* Heading */}
      <div className="flex shrink-0 flex-col gap-[21px]">
        <div className="flex w-full items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="relative size-[43px] shrink-0">
              <img src={sophiaOrb} alt="" className="absolute left-1/2 top-1/2 size-[57px] max-w-none -translate-x-1/2 -translate-y-1/2 object-contain" />
            </div>
            <div className="flex flex-col gap-[3px] leading-[1.45]" style={{ color: sp.soft }}>
              <p className="text-[14px] font-semibold">Sophia</p>
              <p className="text-[11px]">Your companion in faith</p>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/chat')} aria-label="Open the full conversation" className="p-0.5">
            <Expand color={sp.accent} />
          </button>
        </div>
        {!hasMessages && (
          <div className="flex flex-col gap-[5px]">
            <h3 className={`${SERIF} text-[30px] leading-[1.13] tracking-[-0.65px]`} style={{ color: theme.card.title }}>
              A space to wonder.
            </h3>
            <p className="text-[13px] leading-[1.45]" style={{ color: sp.soft }}>
              Bring your questions. Let’s turn toward God, together.
            </p>
          </div>
        )}
      </div>

      {/* Middle */}
      {hasMessages ? (
        <div ref={scrollRef} className="-mx-1 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1">
          {messages.map(m => (
            <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className="max-w-[88%] rounded-[18px] border px-3.5 py-2.5 text-[13px] leading-[1.45] text-white [&_a]:underline"
                style={{ background: m.role === 'user' ? sp.chipBg : sp.reflectionBg, borderColor: sp.border }}
              >
                {m.role === 'user'
                  ? m.content
                  : renderSophiaMarkdown(m.content, { onPassageClick: ref => navigate('/bible', { state: { initialReference: ref, conversationId: convIdRef.current } }) })}
              </div>
            </div>
          ))}
          {isTyping && (
            <p className="text-[12px]" style={{ color: sp.soft }}>
              Sophia is thinking…
            </p>
          )}
        </div>
      ) : (
        <div className="home-scroll flex min-h-0 flex-col overflow-y-auto" style={{ gap: sp.gap }}>
          {reflection && (
            <div className="flex flex-col gap-2.5 rounded-[18px] border px-4 py-3.5" style={{ background: sp.reflectionBg, borderColor: sp.border }}>
              <div className="flex items-center gap-2.5">
                <BookIcon size={18} strokeWidth={2.13} color={sp.accent} />
                <p className="text-[10px] font-semibold uppercase leading-[1.45]" style={{ color: sp.soft }}>
                  With you in {reflection.place}
                </p>
              </div>
              <div className="flex flex-col gap-[18px]">
                <div className="flex flex-col gap-[13px]">
                  <div className="flex flex-col gap-[5px]">
                    <p className="text-[13px] leading-[1.45] text-white">{reflection.text}</p>
                    {reflection.goTo && (
                      <button
                        type="button"
                        onClick={() => navigate('/bible', { state: { initialReference: reflection.goTo } })}
                        className="self-start text-[13px] font-medium leading-[1.45] underline"
                        style={{ color: sp.accent }}
                      >
                        {reflection.ref} ↗
                      </button>
                    )}
                  </div>
                  <p className="text-[13px] font-medium leading-[1.45] text-white">What does this reveal to you about God?</p>
                </div>
                <button type="button" onClick={save} disabled={saved} className="flex items-center gap-2 self-start">
                  <Bookmark color={sp.accent} />
                  <span className="text-[10px] font-medium leading-[1.45]" style={{ color: sp.accent }}>
                    {saved ? 'Saved to your insights' : 'Save as an insight'}
                  </span>
                </button>
              </div>
            </div>
          )}
          <div className="flex flex-col gap-[11px]">
            <p className="text-[10px] font-semibold leading-[1.45]" style={{ color: sp.soft }}>
              START WITH A QUESTION
            </p>
            <div className="flex flex-col gap-3">
              {questions.map(q => (
                <button
                  key={q.label}
                  type="button"
                  onClick={() => send(q.prompt)}
                  className="flex min-h-[33px] items-center rounded-[12px] border px-3 py-[7px] text-left text-[12px] leading-[1.45] transition-colors hover:bg-white/[0.06]"
                  style={{ background: sp.chipBg, borderColor: sp.border, color: sp.soft }}
                >
                  {q.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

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
          className="home-sophia-input w-full resize-none bg-transparent text-[13px] leading-[1.45] text-white outline-none"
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
