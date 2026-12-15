// ============ Where would you like to begin? ============
//
// The end of a first-time reader's welcome: three starting points suggested for
// their persona (each with why), "Understand your persona", and the other three
// a tap away. Shown on the welcome backdrop (white text over the blurred scene).

import { useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, Compass, MessageCircle, Repeat, Sparkles, UserRound, ListChecks, type LucideIcon } from 'lucide-react';
import { STARTING_POINTS, describePersona, getStartingPoint, suggestedStarts, type PersonaAnswers, type StartId } from '@/lib/home/startingPoints';
import { TYPE, type HomeTheme } from './homeTheme';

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
  onNotNow,
  align = 'left',
}: {
  theme: HomeTheme;
  answers: PersonaAnswers;
  onPick: (id: StartId) => void;
  onNotNow?: () => void;
  align?: 'left' | 'center';
}) {
  const [view, setView] = useState<'choose' | 'persona'>('choose');
  const suggested = suggestedStarts(answers);
  const others = STARTING_POINTS.filter(p => !suggested.some(s => s.id === p.id));
  const persona = describePersona(answers);
  const cardStyle = { background: theme.constellation.bg, borderColor: theme.card.border };
  const centered = align === 'center';

  if (view === 'persona') {
    return (
      <section className="flex w-full flex-col gap-6 text-left" aria-labelledby="persona-title">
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

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {persona.answers.map(a => (
            <div key={a.label} className="flex flex-col gap-1 rounded-[20px] border px-5 py-4" style={cardStyle}>
              <span className={TYPE.label} style={{ color: theme.today.soft }}>
                {a.label.toUpperCase()}
              </span>
              <span className="text-[16px] text-white">{a.text}</span>
            </div>
          ))}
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
                  <span className="font-medium text-white">{getStartingPoint(s.id).title}.</span> {s.reason}.
                </span>
              </li>
            ))}
          </ul>
          <p className="text-[13px] text-white/50">Your persona comes from your four answers in the welcome questions. It shapes suggestions, never what you’re allowed to do.</p>
        </div>
      </section>
    );
  }

  return (
    <section className={`flex w-full flex-col gap-2 ${centered ? 'items-center text-center' : 'text-left'}`} aria-labelledby="begin-title">
      <h2 id="begin-title" className={TYPE.title}>
        Where would you like to begin?
      </h2>
      <p className="text-[15px] text-white/60">Three places we think fit you best. The others are always here too.</p>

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

        {/* The fourth card for everyone: who the suggestions are for */}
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
      </div>

      <div className={`mt-6 flex flex-wrap items-center gap-2 ${centered ? 'justify-center' : ''}`}>
        <span className="mr-1 text-[14px] text-white/55">Or begin another way:</span>
        {others.map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => onPick(p.id)}
            className="rounded-full border border-white/20 bg-white/[0.06] px-3.5 py-1.5 text-[14px] text-white/85 transition-colors hover:bg-white/[0.12] hover:text-white"
          >
            {p.title}
          </button>
        ))}
      </div>

      {onNotNow && (
        <button type="button" onClick={onNotNow} className={`mt-5 text-[14px] text-white/55 underline-offset-4 hover:text-white hover:underline ${centered ? '' : 'self-start'}`}>
          Not now, take me to Home
        </button>
      )}
    </section>
  );
}
