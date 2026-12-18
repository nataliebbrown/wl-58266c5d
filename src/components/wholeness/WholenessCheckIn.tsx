// ============ The weekly check-in: your week with God ============
//
// "Search me, O God, and know my heart" (Psalm 139:23). Their walk with God first, then each part
// of life (Flourishing, Okay, Needs care, any can be skipped), then one area for His help this
// week. It ends with a prayer for that area and one practice to try. No scores.

import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AREAS, ALL_AREAS, LIVE_WHOLE, STATES, type AreaId, type AreaState } from '@/lib/wholeness/areas';
import { saveCheck, skipThisWeek, type WholenessCheck } from '@/lib/wholeness/weekly';
import { PRACTICES, addToRhythm, inRhythm, type Practice } from '@/lib/today/practices';
import { getGuidedPractice } from '@/lib/today/guided';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { TYPE } from '@/components/home/homeTheme';
import { WholenessFlower } from './WholenessFlower';

type Step = 'intro' | 'god' | 'areas' | 'focus' | 'done';

/** The practice to suggest for an area: its first guided one (prayer for their walk with God) */
export function practiceFor(area: AreaId): Practice | undefined {
  return area === 'god' ? PRACTICES.find(p => p.id === 'pray') : PRACTICES.find(p => p.area === area && p.kind === 'guided');
}

export function WholenessCheckIn({ onClose }: { onClose: () => void }) {
  const [step, setStep] = useState<Step>('intro');
  const [god, setGod] = useState<AreaState | undefined>();
  const [areas, setAreas] = useState<Partial<Record<AreaId, AreaState>>>({});
  const [focus, setFocus] = useState<AreaId | null>(null);
  const [note, setNote] = useState('');
  const [saved, setSaved] = useState<WholenessCheck | null>(null);
  const [running, setRunning] = useState<Practice | null>(null);
  const [added, setAdded] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !running && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, running]);

  const preview = useMemo(() => ({ god, areas, focus: focus ?? 'god' }), [god, areas, focus]);
  const suggestion = focus ? practiceFor(focus) : undefined;

  const save = () => {
    if (!focus) return;
    setSaved(saveCheck({ god, areas, focus, note: note.trim() || undefined }));
    setAdded(suggestion ? inRhythm(suggestion) : false);
    setStep('done');
  };

  if (running) {
    const guided = getGuidedPractice(running.id);
    return guided ? createPortal(<GuidedPracticePlayer practice={guided} onClose={onClose} />, document.body) : null;
  }

  const stateButtons = (value: AreaState | undefined, set: (s: AreaState) => void, big = false) => (
    <div className={`flex ${big ? 'w-full flex-col gap-2.5 sm:flex-row' : 'gap-1.5'}`} role="radiogroup">
      {STATES.map(s => (
        <button
          key={s.id}
          type="button"
          role="radio"
          aria-checked={value === s.id}
          onClick={() => set(s.id)}
          className={`rounded-full border transition-colors ${big ? `flex-1 px-5 py-3 ${TYPE.body}` : `px-3 py-1.5 ${TYPE.small}`} ${
            value === s.id ? 'border-white bg-white font-medium text-[#1b1726]' : 'border-white/20 text-white/80 hover:bg-white/10'
          }`}
        >
          {s.name}
        </button>
      ))}
    </div>
  );

  const content = (
    <div className="dark fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 text-white backdrop-blur-[3px]" onClick={e => e.target === e.currentTarget && onClose()}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your week with God"
        data-testid="wholeness-checkin"
        className="flex max-h-[94vh] w-full max-w-[640px] flex-col overflow-y-auto rounded-[28px] border border-white/12 px-7 pb-7 pt-5 shadow-[0_30px_90px_rgba(0,0,0,0.5)] max-sm:px-5"
        style={{ background: 'radial-gradient(ellipse at 50% 0%, #2f2a3d 0%, #1b1726 55%, #15121e 100%)' }}
      >
        <header className="flex w-full items-center justify-between">
          <p className={`${TYPE.label} text-white/65`}>Your week with God</p>
          {step !== 'done' && (
            <button
              type="button"
              onClick={() => {
                skipThisWeek();
                onClose();
              }}
              className={`rounded-full bg-white/10 px-3.5 py-1.5 text-white/80 hover:bg-white/15 ${TYPE.small}`}
            >
              Not this week
            </button>
          )}
        </header>

        <AnimatePresence mode="wait">
          {step === 'intro' && (
            <motion.section key="intro" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center pt-8 text-center">
              <WholenessFlower check={null} size={96} label={false} />
              <p className="mt-6 max-w-md font-serif text-[26px] leading-snug">
                “Search me, O God, and know my heart; test me and know my concerns.”
              </p>
              <p className={`mt-2 text-white/55 ${TYPE.small}`}>Psalm 139:23</p>
              <p className={`mt-6 max-w-md text-white/75 ${TYPE.body}`}>
                Two minutes to bring every part of your life before Him: your walk with Him first, then the rest. No scores, just honesty.
              </p>
              <button type="button" onClick={() => setStep('god')} className={`mt-8 rounded-full bg-white px-7 py-2.5 font-medium text-[#1b1726] hover:opacity-90 ${TYPE.body}`}>
                Begin
              </button>
            </motion.section>
          )}

          {step === 'god' && (
            <motion.section key="god" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center pt-8 text-center">
              <p className={`${TYPE.label} text-white/55`}>The root</p>
              <h2 className="mt-2 font-serif text-[28px] leading-snug">How is your walk with God this week?</h2>
              <p className={`mt-2 text-white/60 ${TYPE.small}`}>{AREAS.god.example}</p>
              <div className="mt-8 w-full">
                {stateButtons(god, s => {
                  setGod(s);
                  setStep('areas');
                }, true)}
              </div>
              <button type="button" onClick={() => setStep('areas')} className={`mt-5 text-white/55 hover:text-white ${TYPE.small}`}>
                Skip this one
              </button>
            </motion.section>
          )}

          {step === 'areas' && (
            <motion.section key="areas" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col pt-6">
              <div className="flex flex-col items-center text-center">
                <WholenessFlower check={preview} size={88} label={false} />
                <h2 className="mt-4 font-serif text-[26px] leading-snug">Before Him, how is each part of your life?</h2>
                <p className={`mt-1 text-white/55 ${TYPE.small}`}>Skip any you’d rather not answer.</p>
              </div>
              <ul className="mt-6 flex flex-col divide-y divide-white/10">
                {LIVE_WHOLE.map(a => (
                  <li key={a} className="flex flex-col gap-2 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <span className="flex min-w-0 flex-col">
                      <span className={`flex items-center gap-2 font-medium ${TYPE.body}`}>
                        <span className="size-2.5 rounded-full" style={{ background: AREAS[a].colour }} aria-hidden />
                        {AREAS[a].name}
                      </span>
                      <span className={`text-white/55 ${TYPE.small}`}>{AREAS[a].example}</span>
                    </span>
                    {stateButtons(areas[a], s => setAreas(prev => ({ ...prev, [a]: s })))}
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex items-center justify-between">
                <button type="button" onClick={() => setStep('god')} className={`text-white/60 hover:text-white ${TYPE.small}`}>
                  Back
                </button>
                <button type="button" onClick={() => setStep('focus')} className={`rounded-full bg-white px-6 py-2 font-medium text-[#1b1726] hover:opacity-90 ${TYPE.body}`}>
                  Next
                </button>
              </div>
            </motion.section>
          )}

          {step === 'focus' && (
            <motion.section key="focus" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col pt-6">
              <h2 className="text-center font-serif text-[26px] leading-snug">Where would you most like God’s help this week?</h2>
              <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2" role="radiogroup">
                {ALL_AREAS.map(a => (
                  <button
                    key={a}
                    type="button"
                    role="radio"
                    aria-checked={focus === a}
                    onClick={() => setFocus(a)}
                    className={`flex items-center gap-2.5 rounded-2xl border px-4 py-3 text-left transition-colors ${TYPE.body} ${
                      focus === a ? 'border-white bg-white/12' : 'border-white/15 hover:bg-white/[0.06]'
                    }`}
                  >
                    <span className="size-2.5 shrink-0 rounded-full" style={{ background: AREAS[a].colour }} aria-hidden />
                    {AREAS[a].choice}
                  </button>
                ))}
              </div>
              <label className={`mt-5 text-white/60 ${TYPE.small}`} htmlFor="wholeness-note">
                Anything you want to tell Him about this week? (optional)
              </label>
              <textarea
                id="wholeness-note"
                value={note}
                onChange={e => setNote(e.target.value)}
                rows={2}
                className={`mt-2 w-full resize-none rounded-2xl border border-white/15 bg-white/[0.04] px-4 py-3 text-white outline-none placeholder:text-white/35 focus:border-white/35 ${TYPE.body}`}
                placeholder="Lord, this week…"
              />
              <div className="mt-6 flex items-center justify-between">
                <button type="button" onClick={() => setStep('areas')} className={`text-white/60 hover:text-white ${TYPE.small}`}>
                  Back
                </button>
                <button type="button" disabled={!focus} onClick={save} className={`rounded-full bg-white px-6 py-2 font-medium text-[#1b1726] hover:opacity-90 disabled:opacity-40 ${TYPE.body}`}>
                  Done
                </button>
              </div>
            </motion.section>
          )}

          {step === 'done' && saved && (
            <motion.section key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col items-center pt-6 text-center">
              <WholenessFlower check={saved} size={120} />
              <p className={`mt-4 ${TYPE.label} text-white/55`}>This week</p>
              <h2 className="mt-1 font-serif text-[26px] leading-snug">{AREAS[saved.focus].name}</h2>
              <p className="mt-4 max-w-md font-serif text-[19px] italic leading-relaxed text-white/85">{AREAS[saved.focus].prayer}</p>
              <p className={`mt-3 max-w-md text-white/55 ${TYPE.small}`}>
                “{AREAS[saved.focus].verse.text}” {AREAS[saved.focus].verse.ref}
              </p>
              {suggestion && (
                <div className="mt-7 flex w-full flex-col items-start gap-3 rounded-2xl border border-white/15 px-5 py-4 text-left sm:flex-row sm:items-center">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className={`text-white/55 ${TYPE.small}`}>A practice for your week</span>
                    <span className={`font-medium ${TYPE.bodyL}`}>{suggestion.name}</span>
                    <span className={`text-white/65 ${TYPE.small}`}>{suggestion.description}</span>
                  </span>
                  <span className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={added}
                      onClick={() => {
                        addToRhythm(suggestion);
                        setAdded(true);
                      }}
                      className={`rounded-full border border-white/25 px-3.5 py-1.5 text-white hover:bg-white/10 disabled:opacity-60 ${TYPE.small}`}
                    >
                      {added ? 'Added' : suggestion.cadence === 'weekly' ? 'Add to this week' : 'Add to rhythm'}
                    </button>
                    <button type="button" onClick={() => setRunning(suggestion)} className={`rounded-full bg-white px-3.5 py-1.5 font-medium text-[#1b1726] hover:opacity-90 ${TYPE.small}`}>
                      Begin now
                    </button>
                  </span>
                </div>
              )}
              <button type="button" onClick={onClose} className={`mt-6 text-white/65 hover:text-white ${TYPE.body}`}>
                Done
              </button>
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
  return createPortal(content, document.body);
}
