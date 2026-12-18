// ============ Day 1, arriving in the Bible: read or study? ============
//
// After "Read through the Bible", the first day opens in the Bible itself. Sophia says what today's
// reading is and what to look for, and asks how they'd like to begin: reading (just you and the text)
// or studying (tools beside it). Each choice sets the page that way and shows it from that angle.

import { lazy, Suspense } from 'react';
import { motion } from 'framer-motion';
import { BookOpen, BookOpenCheck, X } from 'lucide-react';
import { dayGuide } from '@/lib/reading/readingStart';
import type { PlanDayState } from '@/lib/readingPlan';

const NoiseOrb = lazy(() => import('@/components/NoiseOrb'));

/** What to say above the choice: a plan's day (from the plan), or any passage they chose ("Why this passage") */
export interface StartGuide {
  label: string;
  title: string;
  about: string;
  lookFor?: string;
}

export function PlanStartChoice({ planDay, guide: given, onPick, onSkip }: { planDay?: PlanDayState | null; guide?: StartGuide | null; onPick: (mode: 'read' | 'study') => void; onSkip: () => void }) {
  const guide: StartGuide | null = given ?? (planDay ? dayGuide(planDay.planId, planDay.day) : null);
  const choices = [
    { mode: 'read' as const, icon: BookOpen, label: 'Read', detail: 'Just you and the text, with Sophia beside you.' },
    { mode: 'study' as const, icon: BookOpenCheck, label: 'Study', detail: 'Tools beside the text: Behind the Text, original words, guided studies.' },
  ];
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-[2px]" role="dialog" aria-modal="true" aria-labelledby="plan-start-title">
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.2, 0, 0.1, 1] }}
        className="neutral-card relative w-full max-w-[460px] rounded-[24px] border border-foreground/10 bg-background/95 p-6 text-foreground shadow-[0_24px_70px_rgba(0,0,0,0.35)] backdrop-blur-xl"
      >
        <button type="button" onClick={onSkip} className="absolute right-3 top-3 rounded-full p-1.5 text-foreground/40 hover:bg-foreground/5 hover:text-foreground/70" aria-label="Close">
          <X className="size-4" />
        </button>
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 shrink-0">
            <Suspense fallback={<div className="size-10 rounded-full bg-foreground/[0.06]" />}>
              <NoiseOrb size={40} preset="white" noiseIntensity={0.3} speed={0.6} />
            </Suspense>
          </div>
          <div className="min-w-0 flex-1 pr-4">
            {guide && <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground/55">{guide.label}</p>}
            {guide && <h2 className="mt-1 font-playfair text-[22px] leading-tight">{guide.title}</h2>}
            {guide && <p className="mt-2 text-[14px] leading-relaxed text-foreground/75">{guide.about}</p>}
            {guide?.lookFor && (
              <p className="mt-2 text-[14px] leading-relaxed text-foreground/75">
                <span className="font-medium text-foreground">Look for: </span>
                {guide.lookFor}
              </p>
            )}
            <p id="plan-start-title" className="mt-4 text-[15px] font-medium">
              How would you like to begin?
            </p>
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {choices.map(c => (
            <button
              key={c.mode}
              type="button"
              onClick={() => onPick(c.mode)}
              className="flex flex-col items-start gap-1.5 rounded-2xl border border-foreground/15 px-4 py-3.5 text-left transition-colors hover:border-foreground/40 hover:bg-foreground/[0.04]"
            >
              <c.icon className="size-5 text-foreground/70" strokeWidth={1.75} />
              <span className="text-[15px] font-medium">{c.label}</span>
              <span className="text-[12.5px] leading-snug text-foreground/60">{c.detail}</span>
            </button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
