// ============ A prayer walk ============
//
// A walk with God, not a workout: no steps, no distance. Choose a walk and how long; the screen
// stays dark and simple, a new prompt every few minutes (or when they tap). It ends by asking
// what they noticed of God.

import { useEffect, useState, useRef } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { createPortal } from 'react-dom';
import { Check, X } from 'lucide-react';
import { WALKS } from '@/lib/wholeness/content/walks';
import type { WalkScript } from '@/lib/wholeness/types';
import { logActivity } from '@/lib/activityLog';
import { saveGeneralJournalEntry } from '@/lib/journalStorage';
import { CrisisCard } from '@/components/safety/CrisisCard';
import { useLeaveGuard } from '@/components/today/useLeaveGuard';

const LENGTHS = [10, 20, 30];

export function WalkPlayer({ onClose }: { onClose: (done: boolean) => void }) {
  const [walk, setWalk] = useState<WalkScript | null>(null);
  const [minutes, setMinutes] = useState(20);
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [manual, setManual] = useState(0);
  const [finished, setFinished] = useState(false);
  const [noticed, setNoticed] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!started || finished) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [started, finished]);

  const total = minutes * 60_000;
  const elapsed = started ? now - started : 0;
  const prompts = walk?.prompts ?? [];
  const byTime = Math.min(prompts.length - 1, Math.floor((elapsed / total) * prompts.length));
  const index = Math.min(prompts.length - 1, Math.max(byTime, manual));
  const left = Math.max(0, Math.ceil((total - elapsed) / 60_000));

  const end = () => {
    setFinished(true);
    if (walk) logActivity({ type: 'practice', practiceId: 'prayer-walk', label: walk.name });
  };
  useEffect(() => {
    if (started && elapsed >= total && !finished) end();
  }, [elapsed]); // eslint-disable-line react-hooks/exhaustive-deps

  // Escape closes too; with what they noticed written and not saved, it asks first
  const guard = useLeaveGuard(!!noticed.trim() && !saved, () => onClose(finished), { dark: true });

  const btn = 'rounded-full px-5 py-2 text-sm font-medium';
  // Keyboard focus stays inside while it's open, and goes back to what opened it after
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  const content = (
    <div className="dark fixed inset-0 z-[100] flex flex-col bg-[#07070a] text-white" ref={dialogRef} role="dialog" aria-modal="true" aria-label="Prayer walk">
      <div className="flex items-center justify-between px-5 pt-5">
        <span className="text-xs uppercase tracking-[0.2em] text-white/40">{walk ? walk.name : 'Prayer walk'}</span>
        <button type="button" onClick={() => guard.request()} aria-label="Close" className="flex size-10 items-center justify-center rounded-full text-white/50 hover:bg-white/10 hover:text-white">
          <X className="size-5" />
        </button>
      </div>
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center px-6 pb-16">
        {!walk && (
          <>
            <h2 className="font-serif text-3xl">Walk with God</h2>
            <p className="mt-2 text-white/60">Outdoors or around your home. No steps, no distance: just you and Him. Choose a walk.</p>
            <ul className="mt-6 flex flex-col gap-2">
              {WALKS.map(w => (
                <li key={w.id}>
                  <button type="button" onClick={() => setWalk(w)} className="w-full rounded-2xl border border-white/15 px-5 py-4 text-left hover:bg-white/[0.06]">
                    <span className="block text-[16px] font-medium">{w.name}</span>
                    <span className="block text-sm text-white/60">{w.description}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}

        {walk && !started && (
          <>
            <h2 className="font-serif text-3xl">{walk.name}</h2>
            <p className="mt-4 font-serif text-xl italic leading-relaxed text-white/80">“{walk.anchor.text}”</p>
            <p className="mt-1 text-sm text-white/45">{walk.anchor.reference}</p>
            <p className="mt-8 text-sm text-white/60">How long?</p>
            <div className="mt-2 flex gap-2">
              {LENGTHS.map(m => (
                <button key={m} type="button" onClick={() => setMinutes(m)} className={`rounded-full px-4 py-1.5 text-sm ${minutes === m ? 'bg-white text-black' : 'border border-white/20 text-white/80'}`}>
                  {m} min
                </button>
              ))}
            </div>
            <p className="mt-6 text-sm leading-relaxed text-white/50">A new prompt appears every few minutes. Glance at it, then put your phone away and walk.</p>
            <div className="mt-8 flex gap-2">
              <button type="button" onClick={() => { const t = Date.now(); setNow(t); setStarted(t); }} className={`bg-white text-black ${btn}`}>
                Begin the walk
              </button>
              <button type="button" onClick={() => setWalk(null)} className={`text-white/60 ${btn}`}>
                Another walk
              </button>
            </div>
          </>
        )}

        {walk && started && !finished && (
          <>
            <p className="text-xs uppercase tracking-[0.2em] text-white/40">
              {index + 1} of {prompts.length} · {left} min left
            </p>
            <p key={index} className="mt-6 animate-in fade-in font-serif text-[28px] leading-snug text-white/90 duration-1000">
              {prompts[index]}
            </p>
            <div className="mt-12 flex gap-2">
              {index < prompts.length - 1 ? (
                <button type="button" onClick={() => setManual(index + 1)} className={`border border-white/20 text-white/75 ${btn}`}>
                  Next prompt
                </button>
              ) : null}
              <button type="button" onClick={end} className={`text-white/60 ${btn}`}>
                End the walk
              </button>
            </div>
          </>
        )}

        {walk && finished && (
          <>
            <p className="font-serif text-2xl leading-snug text-white/90">{walk.closing}</p>
            <p className="mt-8 text-sm text-white/60">What did you notice of God on your walk?</p>
            <textarea value={noticed} onChange={e => setNoticed(e.target.value)} rows={3} placeholder="God is…" className="mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-[15px] text-white outline-none focus:border-white/35" />
            <CrisisCard text={noticed} />
            <div className="mt-6 flex flex-wrap gap-2">
              {noticed.trim() &&
                (saved ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm text-white/60">
                    <Check className="size-4" /> Saved to journal
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date();
                      saveGeneralJournalEntry({ id: `walk-${d.getTime()}`, title: `${walk.name} · ${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`, text: noticed, createdAt: d.toISOString(), updatedAt: d.toISOString() });
                      setSaved(true);
                    }}
                    className={`border border-white/20 text-white/80 ${btn}`}
                  >
                    Save to journal
                  </button>
                ))}
              <button type="button" onClick={() => onClose(true)} className={`bg-white text-black ${btn}`}>
                Done
              </button>
            </div>
          </>
        )}
      </div>
      {guard.confirm}
    </div>
  );
  return createPortal(content, document.body);
}
