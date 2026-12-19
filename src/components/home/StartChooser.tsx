// ============ Where would you like to begin? ============
//
// The end of a first-time reader's welcome: three starting points suggested for
// their persona (each with why), "Understand your persona", and the other three
// a tap away. Shown on the welcome backdrop (white text over the blurred scene).

import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Compass, MessageCircle, Repeat, Sparkles, UserRound, ListChecks, type LucideIcon } from 'lucide-react';
import { answeredAll, describePersona, getStartingPoint, suggestedStarts, type PersonaAnswers, type StartId } from '@/lib/home/startingPoints';
import { TYPE, type HomeTheme } from './homeTheme';
import { resetOnboarding } from '@/lib/onboardingState';

const ICONS: Record<StartId, LucideIcon> = {
  'deep-dive': Sparkles,
  plan: BookOpen,
  anywhere: Compass,
  'guided-study': ListChecks,
  rhythm: Repeat,
  sophia: MessageCircle,
};

export function StartChooser({
  theme,
  answers,
  onPick,
  onEnter,
  onNotNow,
  align = 'left',
  onViewChange,
}: {
  theme: HomeTheme;
  answers: PersonaAnswers;
  onPick: (id: StartId) => void;
  /** From their persona: into Home, with a tour of it */
  onEnter: () => void;
  onNotNow?: () => void;
  align?: 'left' | 'center';
  /** Lets the page around it make room (the persona view fills the whole welcome) */
  onViewChange?: (view: 'choose' | 'persona') => void;
}) {
  const [view, setViewState] = useState<'choose' | 'persona'>('choose');
  // Came back from the persona view (animate the cards back in, but not on first show)
  const [backed, setBacked] = useState(false);
  const setView = (v: 'choose' | 'persona') => {
    if (v === 'choose') setBacked(true);
    setViewState(v);
    onViewChange?.(v);
  };
  // Skipped the welcome questions: no persona to describe, so four good places to start instead
  const personalized = answeredAll(answers);
  const suggested = suggestedStarts(answers, personalized ? 3 : 4);
  const persona = describePersona(answers);
  const cardStyle = { background: theme.constellation.bg, borderColor: theme.card.border };
  const centered = align === 'center';

  if (view === 'persona' && personalized) {
    return (
      <motion.section
        // Rises into the space the welcome slid out of
        initial={{ opacity: 0, y: 48 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
        className="flex w-full flex-col gap-6 text-left"
        aria-labelledby="persona-title"
      >
        <button type="button" onClick={() => setView('choose')} className="flex items-center gap-1.5 self-start text-[14px] text-white/60 hover:text-white">
          <ArrowLeft className="size-4" /> Back to where to begin
        </button>
        <div className="flex flex-col gap-2">
          <p className={TYPE.label} style={{ color: theme.today.soft }}>
            YOUR PERSONA
          </p>
          <h2 id="persona-title" className={TYPE.display}>
            {persona.name}
          </h2>
          <p className="max-w-[640px] text-[17px] leading-relaxed text-white/85">{persona.meaning}</p>
        </div>

        {/* Profile summary: everything they told us, in a few sentences */}
        <div className="flex max-w-[760px] flex-col gap-2">
          <span className={TYPE.label} style={{ color: theme.today.soft }}>
            PROFILE SUMMARY
          </span>
          <p className="text-[16px] leading-relaxed text-white/90">{persona.summary}</p>
        </div>

        {/* A verse for the season they're in */}
        <blockquote className="max-w-[680px] border-l-2 pl-5" style={{ borderColor: theme.today.soft }}>
          <p className="font-playfair text-[20px] italic leading-snug text-white/90">“{persona.verse.text}”</p>
          <footer className="mt-1.5 text-[13px] text-white/55">{persona.verse.ref}</footer>
        </blockquote>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {persona.answers.map(a => (
            <div key={a.label} className="flex flex-col gap-1 rounded-[20px] border px-5 py-4" style={cardStyle}>
              <span className={TYPE.label} style={{ color: theme.today.soft }}>
                {a.label.toUpperCase()}
              </span>
              <span className="text-[16px] text-white">{a.text}</span>
              <span className="text-[14px] leading-relaxed text-white/65">{a.insight}</span>
            </div>
          ))}
        </div>

        {/* What they bring, and an invitation for where they are */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <p className={TYPE.title}>What you bring</p>
            <p className="text-[15px] leading-relaxed text-white/80">{persona.strength}</p>
          </div>
          <div className="flex flex-col gap-1.5">
            <p className={TYPE.title}>An invitation</p>
            <p className="text-[15px] leading-relaxed text-white/80">{persona.invitation}</p>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <p className={TYPE.title}>Why we suggested these</p>
          <ul className="flex flex-col gap-2.5">
            {suggested.map(s => (
              <li key={s.id} className="flex items-start gap-3 text-[15px] leading-relaxed text-white/85">
                {(() => {
                  const Icon = ICONS[s.id];
                  return <Icon className="mt-1 size-4 shrink-0 text-white/60" aria-hidden />;
                })()}
                <span>
                  <span className="font-medium text-white">{getStartingPoint(s.id).title}.</span> {s.reason.replace(/\.$/, '')}.
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-white/50">Your persona comes from your four answers in the welcome questions. It shapes suggestions, never what you’re allowed to do.</p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <button type="button" onClick={onEnter} className={`flex h-11 items-center gap-2 rounded-full bg-white px-6 font-medium text-black transition-opacity hover:opacity-90 ${TYPE.body}`}>
            Take me in <ArrowRight className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => {
              // Answer the welcome questions again (a fresh start from the intro)
              resetOnboarding();
              window.location.href = '/';
            }}
            className="text-[14px] text-white/60 underline-offset-4 hover:text-white hover:underline"
          >
            These don’t sound like me. Retake the questions
          </button>
        </div>
      </motion.section>
    );
  }

  return (
    <motion.section
      // Back from the persona: settles down into place again
      initial={backed ? { opacity: 0, y: -24 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`flex w-full flex-col gap-2 ${centered ? 'items-center text-center' : 'text-left'}`}
      aria-labelledby="begin-title"
    >
      <h2 id="begin-title" className={TYPE.title}>
        Where would you like to begin?
      </h2>
      <p className="text-[15px] text-white/60">{personalized ? 'A few places we think fit you best for where you are.' : 'Here are a few good places to start.'}</p>

      <div className="mt-4 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-2">
        {suggested.map(s => {
          const p = getStartingPoint(s.id);
          const Icon = ICONS[s.id];
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => onPick(s.id)}
              className="group flex items-start gap-4 rounded-[24px] border text-left px-6 py-5 transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
              style={cardStyle}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full" style={{ background: theme.path.badge, color: theme.path.icon }}>
                <Icon className="size-5" strokeWidth={1.75} />
              </span>
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className={TYPE.heading} style={{ color: theme.card.title }}>
                  {p.title}
                </span>
                <span className={TYPE.small} style={{ color: theme.portraits.desc }}>
                  {s.reason}
                </span>
              </span>
              <ArrowRight className="mt-1 size-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
            </button>
          );
        })}

        {/* The fourth card, once they've answered the questions: who the suggestions are for */}
        {personalized && (
        <button
          type="button"
          onClick={() => setView('persona')}
          className="group flex items-start gap-4 rounded-[24px] border text-left border-dashed px-6 py-5 transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
          style={{ borderColor: 'rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.04)' }}
        >
          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white/85">
            <UserRound className="size-5" strokeWidth={1.75} />
          </span>
          <span className="flex min-w-0 flex-1 flex-col gap-1">
            <span className={TYPE.heading} style={{ color: theme.card.title }}>
              Understand your persona
            </span>
            <span className={TYPE.small} style={{ color: theme.portraits.desc }}>
              You’re {persona.name}. See what that means, and why we suggested these.
            </span>
          </span>
          <ArrowRight className="mt-1 size-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-white" />
        </button>
        )}
      </div>


      {onNotNow && (
        <button type="button" onClick={onNotNow} className={`mt-5 text-[14px] text-white/55 underline-offset-4 hover:text-white hover:underline ${centered ? '' : 'self-start'}`}>
          Not now, take me to Home
        </button>
      )}
    </motion.section>
  );
}
