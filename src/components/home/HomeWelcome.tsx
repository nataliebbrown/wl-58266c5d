import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '@/lib/home/discoveries';
import type { QuizData } from '@/lib/onboardingState';
import { TypewriterText } from '@/components/onboarding-tour/TypewriterText';
import sophiaOrb from '@/assets/home/sophia-orb.png';
import { TYPE, type HomeTheme } from './homeTheme';

/** What we heard in their quiz answers, in their terms */
const HEARD: Record<string, string> = {
  believer_going_deeper: 'walking with God for years',
  reading_reflection: 'learns by reading and reflection',
  visual_learner: 'learns by seeing',
  conversation_discussion: 'learns through conversation',
  hands_on_interactive: 'learns by doing',
  connections_patterns: 'loves seeing connections',
  individual_study: 'studies on your own',
  small_group: 'studies in a small group',
  group_leader: 'leads a group',
  seeking_community: 'looking for community',
  both_personal_group: 'values personal and group study',
  deeper_relationship: 'wants a closer walk with God',
  questions_doubts: 'working through questions',
  difficult_situation: 'walking through something hard',
  ministry_preparation: 'preparing for ministry',
  understand_bible: 'wants to understand the Bible',
  spiritual_growth: 'looking to grow deeper',
};

const LETTER = [
  'After years of walking with God, you’re still choosing to go deeper, and that matters.',
  'The more familiar Scripture becomes, the easier it is to read past it. Passages that once stopped you in your tracks can start to feel like ones you’ve heard before. That isn’t a lack of faith. It’s simply what familiarity does.',
  'The Bible still has more to show you about God, even in the places you know best. Let’s find it together.',
];

/**
 * Sophia's welcome for long-time readers, in place of her usual intro:
 * a short letter, then three familiar passages to begin with.
 */
export function HomeWelcome({ theme, name, quiz, onChoose, onSkip }: { theme: HomeTheme; name: string; quiz: QuizData; onChoose: (d: Discovery) => void; onSkip: () => void }) {
  // The letter appears a paragraph at a time, then the passages
  const [shown, setShown] = useState(0);
  const done = shown > LETTER.length;
  // After the signature, a short pause, then the passages
  useEffect(() => {
    if (shown !== LETTER.length) return;
    const t = window.setTimeout(() => setShown(LETTER.length + 1), 700);
    return () => window.clearTimeout(t);
  }, [shown]);
  const heard = [quiz.spiritualBackground, quiz.learningStyle, quiz.communityPreference, quiz.currentSeason].map(a => (a ? HEARD[a] : undefined)).filter(Boolean) as string[];

  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto font-sans text-white"
      style={{ background: 'rgba(8,8,9,0.62)', backdropFilter: 'blur(28px)', WebkitBackdropFilter: 'blur(28px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
      // A tap anywhere skips ahead to the passages
      onClick={() => !done && setShown(LETTER.length + 1)}
    >
      <div className="mx-auto flex min-h-full w-full max-w-[1060px] flex-col justify-center px-6 py-14 sm:px-10">
        <div className="flex max-w-[680px] flex-col gap-5">
          <img src={sophiaOrb} alt="" className="size-16 object-contain" />
          <h1 className={TYPE.display}>{`Thank you for being here, ${name}.`}</h1>
          {heard.length > 0 && (
            <p className="flex flex-wrap items-center gap-2 text-[14px] text-white/60">
              From your answers:
              {heard.map(h => (
                <span key={h} className="rounded-full border border-white/15 bg-white/[0.07] px-3 py-1 text-white/85">
                  {h}
                </span>
              ))}
            </p>
          )}
          <div className="flex flex-col gap-4 text-[19px] leading-relaxed text-white/90">
            {LETTER.map((para, i) =>
              shown > i ? (
                <p key={i}>{para}</p>
              ) : shown === i ? (
                <p key={i}>
                  <TypewriterText text={para} lineDelay={320} onComplete={() => setShown(i + 1)} />
                </p>
              ) : null
            )}
            {shown >= LETTER.length && (
              <p className="font-spiritual text-[19px] italic text-white/60">
                Sophia, your study guide
              </p>
            )}
          </div>
        </div>

        <section className={`mt-12 flex flex-col gap-2 transition-[opacity,transform] duration-700 ${done ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`} aria-labelledby="welcome-start" aria-hidden={!done}>
          <h2 id="welcome-start" className={TYPE.title}>
            Let’s start with a passage you probably know well
          </h2>
          <p className="text-[15px] text-white/60">Pick one. We’ll read it slowly, and show you what’s been there all along.</p>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
            {DISCOVERIES.map(d => (
              <button
                key={d.id}
                type="button"
                tabIndex={done ? 0 : -1}
                onClick={() => onChoose(d)}
                className="group flex flex-col gap-2 rounded-[28px] border px-7 py-6 text-left transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
                style={{ background: theme.constellation.bg, borderColor: theme.card.border }}
              >
                <span className={TYPE.label} style={{ color: theme.today.soft }}>
                  {d.card.ref}
                </span>
                <span className={TYPE.heading} style={{ color: theme.card.title }}>
                  {d.card.title}
                </span>
                <span className={`italic ${TYPE.bodyL}`} style={{ color: theme.portraits.desc }}>
                  {d.card.quote}
                </span>
                <span className={`mt-auto flex items-center gap-1.5 pt-3 font-medium ${TYPE.body}`} style={{ color: theme.constellation.link }}>
                  Begin reading <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            ))}
          </div>
          <button type="button" tabIndex={done ? 0 : -1} onClick={onSkip} className="mt-6 self-start text-[14px] text-white/55 underline-offset-4 hover:text-white hover:underline">
            Not now, take me to Home
          </button>
        </section>
      </div>
    </div>,
    document.body
  );
}
