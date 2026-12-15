import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import { DISCOVERIES, type Discovery } from '@/lib/home/discoveries';
import { TypewriterText } from '@/components/onboarding-tour/TypewriterText';
import sophiaOrb from '@/assets/home/sophia-orb.png';
import { TYPE, type HomeTheme, WELCOME_BACKDROP } from './homeTheme';
import { StartChooser } from './StartChooser';
import type { PersonaAnswers, StartId } from '@/lib/home/startingPoints';

const LETTER = [
  'After years of walking with God, you’re still choosing to go deeper, and that matters.',
  'The more familiar Scripture becomes, the easier it is to read past it. Passages that once stopped you in your tracks can start to feel like ones you’ve heard before. That isn’t a lack of faith. It’s simply what familiarity does.',
  'The Bible still has more to show you about God, even in the places you know best. Let’s find it together.',
];

/**
 * Sophia's welcome for long-time readers, in place of her usual intro:
 * a short letter, then where they'd like to begin.
 */
export function HomeWelcome({ theme, name, answers, onPick, onEnter, onSkip }: { theme: HomeTheme; name: string; answers: PersonaAnswers; onPick: (id: StartId) => void; onEnter: () => void; onSkip: () => void }) {
  // The letter appears a paragraph at a time, then the passages
  const [shown, setShown] = useState(0);
  const done = shown > LETTER.length;
  // After the signature, a short pause, then the passages
  useEffect(() => {
    if (shown !== LETTER.length) return;
    const t = window.setTimeout(() => setShown(LETTER.length + 1), 700);
    return () => window.clearTimeout(t);
  }, [shown]);

  return createPortal(
    <div
      className="fixed inset-0 z-50 overflow-y-auto font-sans text-white"
      // The same backdrop as Sophia's tour welcome
      style={WELCOME_BACKDROP}
      role="dialog"
      aria-modal="true"
      aria-label="Welcome"
      // A tap anywhere skips ahead to the passages
      onClick={() => !done && setShown(LETTER.length + 1)}
    >
      <div className="mx-auto flex min-h-full w-full max-w-[1060px] flex-col justify-center px-6 py-14 sm:px-10">
        <div className="flex max-w-[860px] flex-col gap-5">
          <h1 className={TYPE.display}>{`Thank you for being here, ${name}.`}</h1>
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
              // Signed by Sophia: her orb beside her name
              <p className="flex items-center gap-3 font-spiritual text-[19px] italic text-white/60">
                <img src={sophiaOrb} alt="" className="size-10 object-contain" />
                Sophia, your study guide
              </p>
            )}
          </div>
        </div>

        {/* Then: where would you like to begin? (three suggested for their persona, and their persona explained) */}
        <div className={`mt-12 transition-[opacity,transform] duration-700 ${done ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-3 opacity-0'}`} aria-hidden={!done}>
          <StartChooser theme={theme} answers={answers} onPick={onPick} onEnter={onEnter} onNotNow={onSkip} />
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Three familiar passages to begin with (the long-time reader's original first step).
 * Not shown right now (the welcome offers where to begin instead), kept to bring back.
 */
export function StarterPassages({ theme, onChoose, onSkip }: { theme: HomeTheme; onChoose: (d: Discovery) => void; onSkip: () => void }) {
  return (
          <section className="flex flex-col gap-2" aria-labelledby="welcome-start" >
            <h2 id="welcome-start" className={TYPE.title}>
              Let’s start with a passage you probably know well
            </h2>
            <p className="text-[15px] text-white/60">Pick one. We’ll read it slowly, and show you what’s been there all along.</p>
            <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-3">
              {DISCOVERIES.map(d => (
                <button
                  key={d.id}
                  type="button"
                
                  onClick={() => onChoose(d)}
                  className="group relative flex flex-col gap-2 overflow-hidden rounded-[28px] border px-7 py-6 text-left transition-[transform,filter] duration-200 hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/50"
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
                  {/* On hover (or keyboard focus) the button sits over the card */}
                  <span
                    aria-hidden
                    className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                    style={{ background: 'rgba(8,8,9,0.45)', backdropFilter: 'blur(3px)', WebkitBackdropFilter: 'blur(3px)' }}
                  >
                    <span className={`flex h-11 translate-y-1 items-center gap-2 rounded-full bg-white px-6 font-medium text-black transition-transform duration-200 group-hover:translate-y-0 group-focus-visible:translate-y-0 ${TYPE.body}`}>
                      Begin reading <ArrowRight className="size-4" />
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <button type="button"  onClick={onSkip} className="mt-6 self-start text-[14px] text-white/55 underline-offset-4 hover:text-white hover:underline">
              Not now, take me to Home
            </button>
          </section>
  );
}
