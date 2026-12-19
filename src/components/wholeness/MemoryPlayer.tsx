// ============ Practising memory verses ============

import { useState, useRef } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { logActivity } from '@/lib/activityLog';
import { dueVerses, firstLetters, recall, reviewVerse, withGaps, LEARNED_STAGE, type Learning } from '@/lib/wholeness/memory';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { useLeaveGuard } from '@/components/today/useLeaveGuard';

export function MemoryPlayer({ onClose }: { onClose: (done: boolean) => void }) {
  const isDarkMode = useDarkMode();
  const [queue] = useState<Learning[]>(() => dueVerses());
  const [i, setI] = useState(0);
  const [shown, setShown] = useState<Set<number>>(new Set());
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<number | null>(null);
  const [peek, setPeek] = useState(false);
  const v = queue[i];
  const done = i >= queue.length;

  const next = (knewIt: boolean) => {
    reviewVerse(v.id, knewIt);
    setShown(new Set());
    setTyped('');
    setChecked(null);
    setPeek(false);
    if (i + 1 >= queue.length) logActivity({ type: 'practice', practiceId: 'memory', label: 'Memory verses' });
    setI(i + 1);
  };

  // Escape closes too; with a verse typed and not yet checked, it asks first
  const guard = useLeaveGuard(!done && !!typed.trim(), () => onClose(done && queue.length > 0), { dark: isDarkMode });

  const btn = 'rounded-full px-5 py-2 text-sm font-medium';
  // Keyboard focus stays inside while it's open, and goes back to what opened it after
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  const content = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8" style={{ background: 'rgba(8,8,9,0.55)', backdropFilter: 'blur(10px)' }} ref={dialogRef} role="dialog" aria-modal="true" aria-label="Memory verses">
      <div className={`relative flex max-h-[86vh] w-full max-w-[720px] flex-col overflow-y-auto rounded-[28px] border border-border/40 bg-background px-6 pb-8 pt-5 text-foreground font-sans shadow-2xl${isDarkMode ? ' dark' : ''}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.2em] text-foreground/40">Memory verses{!done && queue.length > 1 ? ` · ${i + 1} of ${queue.length}` : ''}</span>
          <button type="button" onClick={() => guard.request()} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.05] hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>

        <div className="mx-auto w-full max-w-lg py-8">
          {queue.length === 0 ? (
            <div className="text-center">
              <p className="font-serif text-2xl text-foreground/85">Nothing to practice today.</p>
              <p className="mt-3 text-foreground/55">Choose a verse to learn, or come back tomorrow.</p>
            </div>
          ) : done ? (
            <div className="text-center">
              <p className="font-serif text-2xl leading-snug text-foreground/85">“I have hidden Your word in my heart.”</p>
              <p className="mt-2 text-sm text-foreground/45">Psalm 119:11</p>
              <p className="mt-6 text-foreground/65">What do these words show you about God? Carry that with you today.</p>
              <button type="button" onClick={() => onClose(true)} className={`mt-8 bg-foreground text-background ${btn}`}>
                Done
              </button>
            </div>
          ) : (
            <div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-foreground/45">{['Read it', 'Fill in the gaps', 'First letters', 'From memory', 'From memory', 'Keep it fresh'][Math.min(v.stage, 5)]}</p>
              <p className="mt-1 mb-5 text-sm text-foreground/55">{v.reference}</p>

              {v.stage === 0 && (
                <>
                  <p className="font-serif text-2xl leading-relaxed text-foreground/90">{v.text}</p>
                  <p className="mt-4 text-sm text-foreground/55">Read it slowly, three times. Say it aloud if you can.</p>
                  <button type="button" onClick={() => next(true)} className={`mt-8 bg-foreground text-background ${btn}`}>
                    I’ve read it
                  </button>
                </>
              )}

              {v.stage === 1 && (
                <>
                  <p className="font-serif text-2xl leading-loose text-foreground/90">
                    {withGaps(v.text).map((w, k) =>
                      w.hidden && !shown.has(k) ? (
                        <button key={k} type="button" onClick={() => setShown(s => new Set(s).add(k))} className="mx-1 inline-block min-w-[3ch] border-b-2 border-foreground/30 align-baseline text-transparent" aria-label="Show this word">
                          {w.word}
                        </button>
                      ) : (
                        <span key={k}>{w.word} </span>
                      ),
                    )}
                  </p>
                  <p className="mt-4 text-sm text-foreground/55">Say it through, filling the gaps. Tap a gap to check a word.</p>
                </>
              )}

              {v.stage === 2 && (
                <>
                  <p className="font-serif text-2xl leading-relaxed tracking-wide text-foreground/90">{peek ? v.text : firstLetters(v.text)}</p>
                  <p className="mt-4 text-sm text-foreground/55">Say the whole verse from the first letters.</p>
                  {!peek && (
                    <button type="button" onClick={() => setPeek(true)} className="mt-3 text-sm text-foreground/60 underline-offset-4 hover:underline">
                      Show the verse
                    </button>
                  )}
                </>
              )}

              {v.stage >= 3 && (
                <>
                  <textarea
                    value={typed}
                    onChange={e => setTyped(e.target.value)}
                    rows={4}
                    placeholder="Write it from memory…"
                    className="w-full resize-none rounded-xl border border-border/50 bg-card/60 px-4 py-3 font-serif text-lg leading-relaxed focus:border-foreground/30 focus:outline-none"
                  />
                  {checked === null ? (
                    <button type="button" onClick={() => setChecked(recall(typed, v.text))} className={`mt-4 bg-foreground text-background ${btn}`}>
                      Check
                    </button>
                  ) : (
                    <div className="mt-4 rounded-2xl bg-foreground/[0.04] px-4 py-3">
                      <p className="font-serif text-lg leading-relaxed text-foreground/85">{v.text}</p>
                      <p className="mt-2 text-sm text-foreground/60">{checked >= 0.85 ? 'You have it.' : checked >= 0.5 ? 'Nearly there.' : 'It’s on its way. It will come back tomorrow.'}</p>
                    </div>
                  )}
                </>
              )}

              {v.stage >= 1 && (v.stage < 3 || checked !== null) && (
                <div className="mt-8 flex gap-2">
                  <button type="button" onClick={() => next(v.stage >= 3 ? (checked ?? 0) >= 0.85 : true)} className={`bg-foreground text-background ${btn}`}>
                    {v.stage >= 3 ? 'Next' : 'I knew it'}
                  </button>
                  {v.stage < 3 && (
                    <button type="button" onClick={() => next(false)} className={`border border-foreground/15 text-foreground/75 ${btn}`}>
                      Not yet
                    </button>
                  )}
                </div>
              )}
              {v.stage + 1 >= LEARNED_STAGE && <p className="mt-4 text-xs text-foreground/45">Nearly hidden in your heart.</p>}
            </div>
          )}
        </div>
      </div>
      {guard.confirm}
    </div>
  );
  return createPortal(content, document.body);
}
