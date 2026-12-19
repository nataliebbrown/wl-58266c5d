// ============ Take a thought captive (2 Corinthians 10:5) ============
//
// Name an anxious, shaming or spiraling thought; look at it honestly; set God's truth beside it;
// choose what to hold onto. A Scripture-shaped form of a well-proven therapy technique (reframing
// a thought), and not a replacement for care. Thoughts of harming oneself go to crisis support.

import { useMemo, useState, useRef } from 'react';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import { createPortal } from 'react-dom';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { THOUGHTS } from '@/lib/wholeness/content/thoughts';
import type { ThoughtCategory, ThoughtTruth } from '@/lib/wholeness/types';
import { detectCrisis, needsHelp, type CrisisResult } from '@/lib/crisisDetection';
import { CrisisModal } from '@/components/chat/CrisisModal';
import { logActivity } from '@/lib/activityLog';
import { addMemoryVerse } from '@/lib/wholeness/memory';
import { saveGeneralJournalEntry } from '@/lib/journalStorage';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import { useLeaveGuard } from '@/components/today/useLeaveGuard';

const CATEGORY: Record<ThoughtCategory, string> = { worth: 'Worth', fear: 'Fear', control: 'Control', shame: 'Shame', future: 'The future', people: 'People', body: 'Body', money: 'Money', faith: 'Faith' };
const HONEST = ['It’s true', 'Partly true', 'More a fear than a fact'];

/** The library's thoughts closest to theirs (shared words) */
function closest(text: string, n = 3): ThoughtTruth[] {
  const words = new Set(text.toLowerCase().match(/[a-z’']{3,}/g) ?? []);
  return [...THOUGHTS]
    .map(t => ({ t, score: (t.thought.toLowerCase().match(/[a-z’']{3,}/g) ?? []).filter(w => words.has(w)).length }))
    .sort((a, b) => b.score - a.score)
    .filter(x => x.score > 0)
    .slice(0, n)
    .map(x => x.t);
}

export function ThoughtCaptivePlayer({ onClose }: { onClose: (done: boolean) => void }) {
  const isDarkMode = useDarkMode();
  const [step, setStep] = useState(0);
  const [thought, setThought] = useState('');
  const [honest, setHonest] = useState<string | null>(null);
  const [category, setCategory] = useState<ThoughtCategory | null>(null);
  const [truth, setTruth] = useState<ThoughtTruth | null>(null);
  const [hold, setHold] = useState('');
  const [learn, setLearn] = useState(false);
  const [god, setGod] = useState('');
  const [crisis, setCrisis] = useState<CrisisResult | null>(null);
  const [saved, setSaved] = useState(false);
  const suggested = useMemo(() => closest(thought), [thought]);
  const list = category ? THOUGHTS.filter(t => t.category === category) : suggested.length ? suggested : THOUGHTS.slice(0, 4);

  const toStep = (n: number) => {
    if (step === 0) {
      const c = detectCrisis(thought);
      if (needsHelp(c)) return setCrisis(c);
    }
    setStep(n);
  };
  const finish = () => {
    if (learn && truth) addMemoryVerse({ id: `thought-${truth.id}`, reference: truth.verse.reference, text: truth.verse.text });
    logActivity({ type: 'practice', practiceId: 'thought-captive', label: 'Take a thought captive' });
    setStep(5);
  };
  const save = () => {
    const now = new Date();
    saveGeneralJournalEntry({
      id: `thought-captive-${now.getTime()}`,
      title: `A thought taken captive · ${now.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}`,
      text: [`The thought: ${thought}`, honest && `Honestly: ${honest}`, truth && `God’s truth: ${truth.truth} “${truth.verse.text}” ${truth.verse.reference}`, hold && `What I’ll hold onto: ${hold}`, god && `What it shows me of God: ${god}`].filter(Boolean).join('\n\n'),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    setSaved(true);
  };

  // Escape closes too; part way through, with anything written or chosen, it asks first
  // (and while the crisis help is open, Escape is its)
  const dirty = step < 5 && (!!thought.trim() || !!honest || !!category || !!truth || !!hold.trim() || learn || !!god.trim());
  const guard = useLeaveGuard(dirty, () => onClose(step === 5), { escape: !crisis, dark: isDarkMode });

  const btn = 'inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-medium';
  const titles = ['Name it', 'Look at it honestly', 'Set God’s truth beside it', 'Hold onto it', 'Back to God'];
  // Keyboard focus stays inside while it's open, and goes back to what opened it after
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  const content = (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-8" style={{ background: 'rgba(8,8,9,0.55)', backdropFilter: 'blur(10px)' }} ref={dialogRef} role="dialog" aria-modal="true" aria-label="Take a thought captive">
      <div className={`relative flex max-h-[88vh] w-full max-w-[760px] flex-col overflow-y-auto rounded-[28px] border border-border/40 bg-background px-6 pb-8 pt-5 text-foreground font-sans shadow-2xl${isDarkMode ? ' dark' : ''}`}>
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-[0.2em] text-foreground/40">Take a thought captive</span>
          <button type="button" onClick={() => guard.request()} aria-label="Close" className="flex size-9 items-center justify-center rounded-full text-foreground/50 hover:bg-foreground/[0.05] hover:text-foreground">
            <X className="size-5" />
          </button>
        </div>
        <div className="mx-auto w-full max-w-lg py-6">
          {step < 5 && (
            <>
              <div className="mb-6 flex gap-1.5">
                {titles.map((t, k) => (
                  <span key={t} className={`h-1 flex-1 rounded-full ${k <= step ? 'bg-foreground/55' : 'bg-foreground/10'}`} />
                ))}
              </div>
              <p className="text-[11px] uppercase tracking-[0.2em] text-foreground/45">{titles[step]}</p>
            </>
          )}

          {step === 0 && (
            <>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-foreground/90">What’s the thought? Write it exactly as it sounds.</h3>
              <blockquote className="my-4 border-l-2 border-hl-green/50 pl-4 font-serif text-[16px] leading-relaxed text-foreground/70">
                We take captive every thought to make it obedient to Christ.
                <span className="mt-1 block font-sans text-xs text-foreground/45">2 Corinthians 10:5</span>
              </blockquote>
              <textarea value={thought} onChange={e => setThought(e.target.value)} rows={3} placeholder="I’m…" className="w-full rounded-xl border border-border/50 bg-card/60 px-4 py-3 text-[15px] focus:border-foreground/30 focus:outline-none" />
              <p className="mt-3 text-xs leading-relaxed text-foreground/45">This is a Scripture-shaped way to look at a thought, not therapy. If thoughts like this are heavy or constant, a Christian counselor can walk with you.</p>
              <button type="button" disabled={!thought.trim()} onClick={() => toStep(1)} className={`mt-6 bg-foreground text-background disabled:opacity-40 ${btn}`}>
                Next <ArrowRight className="size-4" />
              </button>
            </>
          )}

          {step === 1 && (
            <>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-foreground/90">Is it true?</h3>
              <p className="mt-2 text-sm text-foreground/55">Be honest. Even true things look different in God’s presence.</p>
              <p className="my-4 rounded-2xl bg-foreground/[0.04] px-4 py-3 font-serif text-lg italic text-foreground/75">“{thought}”</p>
              <div className="flex flex-col gap-2">
                {HONEST.map(h => (
                  <button key={h} type="button" onClick={() => setHonest(h)} className={`rounded-2xl border px-4 py-3 text-left text-[15px] transition-colors ${honest === h ? 'border-foreground/50 bg-foreground/[0.06]' : 'border-border/50 hover:bg-foreground/[0.03]'}`}>
                    {h}
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-foreground/90">What does God say beside it?</h3>
              <div className="my-4 flex flex-wrap gap-1.5">
                {(Object.keys(CATEGORY) as ThoughtCategory[]).map(c => (
                  <button key={c} type="button" onClick={() => setCategory(category === c ? null : c)} className={`rounded-full px-3 py-1 text-xs transition-colors ${category === c ? 'bg-foreground text-background' : 'border border-foreground/12 text-foreground/65 hover:bg-foreground/[0.05]'}`}>
                    {CATEGORY[c]}
                  </button>
                ))}
              </div>
              <ul className="flex flex-col gap-2">
                {list.map(t => (
                  <li key={t.id}>
                    <button type="button" onClick={() => setTruth(t)} className={`w-full rounded-2xl border px-4 py-3 text-left transition-colors ${truth?.id === t.id ? 'border-foreground/50 bg-foreground/[0.06]' : 'border-border/50 hover:bg-foreground/[0.03]'}`}>
                      <span className="block text-[13px] text-foreground/50">“{t.thought}”</span>
                      <span className="mt-1 block text-[15px] leading-relaxed text-foreground/85">{t.truth}</span>
                      <span className="mt-1.5 block font-serif text-[15px] italic text-foreground/65">
                        “{t.verse.text}” <span className="not-italic font-sans text-xs text-foreground/45">{t.verse.reference}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}

          {step === 3 && truth && (
            <>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-foreground/90">What will you hold onto now?</h3>
              <p className="my-4 font-serif text-lg italic leading-relaxed text-foreground/75">
                “{truth.verse.text}” <span className="not-italic font-sans text-xs text-foreground/45">{truth.verse.reference}</span>
              </p>
              <textarea value={hold} onChange={e => setHold(e.target.value)} rows={3} placeholder="Instead of that thought, I’ll remember…" className="w-full rounded-xl border border-border/50 bg-card/60 px-4 py-3 text-[15px] focus:border-foreground/30 focus:outline-none" />
              <label className="mt-4 flex items-center gap-2 text-sm text-foreground/70">
                <input type="checkbox" checked={learn} onChange={e => setLearn(e.target.checked)} /> Learn this verse (adds it to your memory verses)
              </label>
            </>
          )}

          {step === 4 && (
            <>
              <h3 className="mt-1.5 font-serif text-2xl leading-snug text-foreground/90">What did this show you about God?</h3>
              <textarea value={god} onChange={e => setGod(e.target.value)} rows={3} placeholder="God is…" className="mt-4 w-full rounded-xl border border-border/50 bg-card/60 px-4 py-3 text-[15px] focus:border-foreground/30 focus:outline-none" />
            </>
          )}

          {step >= 1 && step <= 4 && (
            <div className="mt-7 flex items-center justify-between">
              <button type="button" onClick={() => setStep(step - 1)} className="inline-flex items-center gap-1.5 text-sm text-foreground/55 hover:text-foreground">
                <ArrowLeft className="size-4" /> Back
              </button>
              <button
                type="button"
                disabled={(step === 1 && !honest) || (step === 2 && !truth)}
                onClick={() => (step === 4 ? finish() : toStep(step + 1))}
                className={`bg-foreground text-background disabled:opacity-40 ${btn}`}
              >
                {step === 4 ? (
                  <>
                    <Check className="size-4" /> Amen
                  </>
                ) : (
                  <>
                    Next <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          )}

          {step === 5 && (
            <div className="text-center">
              <p className="font-serif text-2xl leading-snug text-foreground/85">“Be transformed by the renewing of your mind.”</p>
              <p className="mt-2 text-sm text-foreground/45">Romans 12:2</p>
              <div className="mt-8 flex flex-wrap justify-center gap-2">
                {saved ? (
                  <span className="inline-flex items-center gap-1.5 px-4 py-2 text-sm text-foreground/60">
                    <Check className="size-4 text-hl-green" /> Saved to journal
                  </span>
                ) : (
                  <button type="button" onClick={save} className={`border border-border/60 text-foreground/75 ${btn}`}>
                    Save to journal
                  </button>
                )}
                <button type="button" onClick={() => onClose(true)} className={`bg-foreground text-background ${btn}`}>
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      <CrisisModal open={!!crisis} onOpenChange={o => !o && setCrisis(null)} level={crisis?.level === 'high' ? 'high' : 'medium'} abuse={crisis?.abuse} />
      {guard.confirm}
    </div>
  );
  return createPortal(content, document.body);
}
