// ============ Go deeper in a familiar passage ============
//
// Where "Go deeper in a familiar passage" leads. Sophia offers three well-known passages picked for
// them, each with a hook that makes it worth seeing again, or one they love. Choosing opens Sophia's
// discovery of it in the Bible, with the deep-dive tour.

import { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Sparkles } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import { getQuizData } from '@/lib/onboardingState';
import { setFirstPassage } from '@/lib/home/discoveries';
import { shapeOf, todaysCheckIn } from '@/lib/checkin/checkin';
import { queueTour } from '@/lib/tours';
import { queueReadingTour } from '@/lib/reading/readingStart';
import type { DiscoveryRequest } from '@/lib/discovery/generate';
import { pickPassages, readLoved, type FamiliarPassage } from '@/lib/deeper/deeperStart';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

export default function DeeperStart() {
  const navigate = useNavigate();
  const quiz = useMemo(() => getQuizData(), []);
  const passages = useMemo(() => pickPassages(quiz?.spiritualBackground, quiz?.currentSeason, shapeOf(todaysCheckIn())), [quiz]);
  const [loved, setLoved] = useState('');
  const lovedRef = readLoved(loved);

  /** Into the Bible, where the discovery opens (the hand-written ones straight away, Sophia's from her saved copy) */
  const open = (request: DiscoveryRequest, p?: FamiliarPassage) => {
    if (p?.handWritten) setFirstPassage(p.handWritten);
    queueTour('deep-dive');
    queueReadingTour(false);
    navigate('/bible', { state: { initialReference: { book: request.book, chapter: request.chapter, verse: 'verse' in request ? request.verse : request.start }, discover: request } });
  };

  return (
    <DarkModeContext.Provider value>
      <div className="dark fixed inset-0 overflow-y-auto text-white" style={{ background: 'radial-gradient(ellipse at 50% 0%, #40342a 0%, #261f1a 45%, #141010 100%)' }}>
        <div className="mx-auto flex min-h-full max-w-[760px] flex-col px-5 pb-6 pt-6 sm:px-8">
          <header className="flex items-center justify-between gap-3">
            <p className={`${TYPE.label} text-white/70`}>Go deeper in a familiar passage</p>
            <button
              type="button"
              onClick={() => {
                queueReadingTour(false);
                navigate('/dashboard');
              }}
              className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}
            >
              Not now, take me Home
            </button>
          </header>

          <div className="flex flex-1 flex-col justify-center py-10">
            <div className="flex flex-col items-center text-center">
              <Suspense fallback={<div className="size-16 rounded-full bg-white/10" />}>
                <NoiseOrb size={64} preset="white" noiseIntensity={0.3} speed={0.6} />
              </Suspense>
              <h1 className={`${TYPE.display} mt-5 max-w-[620px]`}>Which passage would you like to see with fresh eyes?</h1>
              <p className={`${TYPE.bodyL} mt-2 text-white/70`}>I’ll walk you through it: the setting, the words, and what’s been there all along.</p>
            </div>

            <div className="mt-8 flex flex-col gap-3">
              {passages.map((p, i) => (
                <motion.button
                  key={p.id}
                  type="button"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.15 + i * 0.1 }}
                  onClick={() => open(p.request, p)}
                  className="group flex items-start gap-4 rounded-[24px] border border-white/15 bg-white/[0.06] px-5 py-4 text-left transition-colors hover:border-white/40 hover:bg-white/[0.1]"
                >
                  <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-white/10">
                    <Sparkles className="size-4 text-amber-100" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="font-playfair text-[22px] leading-tight">{p.label}</span>
                    <span className={`${TYPE.bodyL} mt-1 block text-white/80`}>{p.hook}</span>
                  </span>
                  <ArrowRight className="mt-2 size-4 shrink-0 text-white/45 group-hover:text-white" />
                </motion.button>
              ))}

              {/* One they love */}
              <form
                onSubmit={e => {
                  e.preventDefault();
                  if (lovedRef) open(lovedRef.request);
                }}
                className="flex items-center gap-2 rounded-[24px] border border-dashed border-white/20 p-2 pl-5"
              >
                <input
                  value={loved}
                  onChange={e => setLoved(e.target.value)}
                  placeholder="Or one you love, like John 11:35 or Psalm 46"
                  aria-label="A passage you love"
                  className={`min-w-0 flex-1 bg-transparent py-2.5 text-white outline-none placeholder:text-white/40 ${TYPE.bodyL}`}
                />
                <button type="submit" disabled={!lovedRef} className="flex size-11 shrink-0 items-center justify-center rounded-full bg-white text-[#111] disabled:opacity-30" aria-label={lovedRef ? `Go deeper in ${lovedRef.label}` : 'Go'}>
                  <ArrowRight className="size-4" />
                </button>
              </form>
              {loved.trim() && !lovedRef && <p className={`${TYPE.small} pl-5 text-white/55`}>Type a book and chapter, and a verse if you like.</p>}
            </div>
          </div>
        </div>
      </div>
    </DarkModeContext.Provider>
  );
}
