// ============ A guide beside a first reading ============
//
// For someone new (or exploring): before the passage, who wrote it and one thing to look for; while
// reading, a small "I've finished"; afterwards, one gentle question, kept in their Journal if they
// like. Words come from src/lib/home/firstSteps.ts (drafts until reviewed).

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpen, Check, X } from 'lucide-react';
import type { ReadingGuide } from '@/lib/home/firstSteps';
import { saveGeneralJournalEntry } from '@/lib/journalStorage';
import { markChapterRead } from '@/lib/today/readChapter';

const refLabel = (g: ReadingGuide) => `${g.book === 'Psalms' ? 'Psalm' : g.book} ${g.chapter}`;

export function FirstReadingGuide({ guide, onClose }: { guide: ReadingGuide; onClose: () => void }) {
  const navigate = useNavigate();
  const [stage, setStage] = useState<'before' | 'reading' | 'after' | 'saved'>('before');
  const [answer, setAnswer] = useState('');

  const finish = () => {
    // Saying they've read it counts, like a minute on the chapter does
    markChapterRead(guide.book, guide.chapter);
    setStage('after');
  };
  const keep = () => {
    const text = answer.trim();
    if (text) {
      const now = new Date().toISOString();
      saveGeneralJournalEntry({
        id: `first-reading-${guide.id}-${Date.now()}`,
        title: `${guide.title} · ${refLabel(guide)}`,
        text: `${guide.question}\n\n${text}`,
        createdAt: now,
        updatedAt: now,
      });
    }
    setStage('saved');
  };

  const card = 'pointer-events-auto w-[min(380px,calc(100vw-32px))] rounded-[22px] border border-foreground/10 bg-background/95 p-5 text-foreground shadow-[0_18px_50px_rgba(0,0,0,0.25)] backdrop-blur-xl';

  return (
    <div className="pointer-events-none fixed bottom-24 right-4 z-40 flex justify-end md:bottom-6 md:right-6" data-testid="first-reading-guide">
      <AnimatePresence mode="wait">
        {stage === 'reading' ? (
          <motion.div key="pill" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="pointer-events-auto flex items-center gap-3 rounded-full border border-foreground/10 bg-background/95 py-2 pl-4 pr-2 shadow-lg backdrop-blur-xl">
            <BookOpen className="size-4 text-foreground/60" />
            <button type="button" onClick={() => setStage('before')} className="text-[13px] text-foreground/75 hover:text-foreground">
              {refLabel(guide)} · what to look for
            </button>
            <button type="button" onClick={finish} className="rounded-full bg-foreground px-3.5 py-1.5 text-[13px] font-medium text-background hover:opacity-90">
              I’ve finished
            </button>
          </motion.div>
        ) : (
          <motion.section key={stage} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.35 }} className={card}>
            <div className="flex items-start justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-foreground/55">{guide.label}</p>
              <button type="button" onClick={onClose} className="-mr-1 -mt-1 rounded-full p-1 text-foreground/40 hover:bg-foreground/5 hover:text-foreground/70" aria-label="Close the guide">
                <X className="size-4" />
              </button>
            </div>

            {stage === 'before' && (
              <>
                <h2 className="mt-1 font-playfair text-[22px] leading-tight">{guide.title}</h2>
                <p className="mt-3 text-[14px] leading-relaxed text-foreground/80">{guide.who}</p>
                <p className="mt-3 text-[14px] leading-relaxed text-foreground/80">
                  <span className="font-medium text-foreground">Look for: </span>
                  {guide.lookFor}
                </p>
                <p className="mt-3 text-[12.5px] leading-relaxed text-foreground/55">Tap any verse to ask Sophia about it. It’s okay if parts are confusing.</p>
                <div className="mt-4 flex items-center gap-3">
                  <button type="button" onClick={() => setStage('reading')} className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
                    Start reading
                  </button>
                  <button type="button" onClick={finish} className="text-[13px] text-foreground/55 underline-offset-4 hover:text-foreground hover:underline">
                    I’ve already read it
                  </button>
                </div>
              </>
            )}

            {stage === 'after' && (
              <>
                <h2 className="mt-1 font-playfair text-[22px] leading-tight">{guide.question}</h2>
                {guide.questionNote && <p className="mt-2 text-[13px] text-foreground/60">{guide.questionNote}</p>}
                <textarea
                  autoFocus
                  value={answer}
                  onChange={e => setAnswer(e.target.value)}
                  rows={3}
                  placeholder="What I noticed…"
                  className="mt-3 w-full resize-none rounded-xl border border-foreground/15 bg-foreground/[0.03] px-3 py-2.5 text-[14px] outline-none placeholder:text-foreground/35 focus:border-foreground/35"
                />
                <div className="mt-3 flex items-center gap-3">
                  <button type="button" onClick={keep} disabled={!answer.trim()} className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90 disabled:opacity-40">
                    Keep it in my Journal
                  </button>
                  <button type="button" onClick={() => setStage('saved')} className="text-[13px] text-foreground/55 underline-offset-4 hover:text-foreground hover:underline">
                    Not now
                  </button>
                </div>
              </>
            )}

            {stage === 'saved' && (
              <>
                <p className="mt-2 flex items-center gap-2 font-playfair text-[22px] leading-tight">
                  <Check className="size-5" /> Well done
                </p>
                <p className="mt-2 text-[14px] leading-relaxed text-foreground/75">
                  {answer.trim() ? 'What you noticed is in your Journal. ' : ''}
                  {guide.practice ?? 'Come back tomorrow for the next step.'}
                </p>
                <div className="mt-4 flex items-center gap-3">
                  <button type="button" onClick={() => navigate('/dashboard')} className="rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
                    Back to Home
                  </button>
                  <button type="button" onClick={onClose} className="text-[13px] text-foreground/55 underline-offset-4 hover:text-foreground hover:underline">
                    Keep reading
                  </button>
                </div>
              </>
            )}
          </motion.section>
        )}
      </AnimatePresence>
    </div>
  );
}
