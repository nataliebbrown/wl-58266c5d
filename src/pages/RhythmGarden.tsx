// ============ Plant your rhythm (the garden) ============
//
// Where "Build a daily rhythm" leads. Every practice is a seed packet. They plant the ones they want
// in a raised bed (Sophia suggests a few), then tend one today, right here. It sprouts, and they land
// on Home with it checked off; the garden lives on in their rhythm card and grows with the days they come.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import { PlantArt } from '@/components/rhythm/PlantArt';
import { Panel, PrimaryButton, SophiaLine, TasteFor } from '@/components/rhythm/PracticeTaste';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { useTimePeriod, type TimePeriod } from '@/lib/timeAwareness';
import { getExperience } from '@/lib/experience';
import { getPractice, getRhythm, saveRhythm } from '@/lib/today/practices';
import { DAY_POSITION, DAY_PRACTICES, TASTES, queueRhythmTour, suggestFirst } from '@/lib/today/rhythmStart';
import { growthOf, plantFor, reachOf } from '@/lib/today/garden';

/** The sky over the garden, by the time of day */
const SKIES: Record<TimePeriod, { sky: string; hills: [string, string]; ink: 'light' | 'dark' }> = {
  dawn: { sky: 'linear-gradient(to bottom, #45577e 0%, #b88f8a 55%, #eec396 100%)', hills: ['#5d6e4c', '#3f5236'], ink: 'light' },
  morning: { sky: 'linear-gradient(to bottom, #6f9cc4 0%, #b8cfdc 55%, #efdfb8 100%)', hills: ['#7e9a5e', '#55733f'], ink: 'light' },
  midday: { sky: 'linear-gradient(to bottom, #4f86bd 0%, #9fc3dd 55%, #e3e7cf 100%)', hills: ['#7a9b58', '#4f7239'], ink: 'light' },
  evening: { sky: 'linear-gradient(to bottom, #2f355f 0%, #a2667a 55%, #efa766 100%)', hills: ['#4f5a3d', '#33402a'], ink: 'light' },
  night: { sky: 'linear-gradient(to bottom, #0b1029 0%, #1b2547 60%, #34385a 100%)', hills: ['#263022', '#1a2218'], ink: 'light' },
};

const byDay = (ids: string[]) => [...ids].sort((a, b) => (DAY_POSITION[a] ?? 0.5) - (DAY_POSITION[b] ?? 0.5));

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

export default function RhythmGarden() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { period } = useTimePeriod();
  const scene = SKIES[period];
  const width = useWidth();
  const narrow = width < 640;

  // ---- Planting ----
  const [phase, setPhase] = useState<'plant' | 'tend'>('plant');
  // Sophia's seeds: the rhythm that suits them (src/lib/experience.ts)
  const [suggested] = useState(() => getRhythm());
  const [planted, setPlanted] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const plant = (id: string) => setPlanted(p => (p.includes(id) ? p.filter(x => x !== id) : [...p, id]));
  const plantSuggested = () => {
    const todo = suggested.filter(id => !planted.includes(id));
    // One after another, so each seed lands
    todo.forEach((id, i) => timers.current.push(window.setTimeout(() => setPlanted(p => (p.includes(id) ? p : [...p, id])), reduce ? 0 : i * 320)));
  };
  const toTend = () => {
    saveRhythm(byDay(planted));
    setPhase('tend');
  };

  // ---- Tending ----
  const pick = useMemo(() => (phase === 'tend' ? suggestFirst(planted, period, getExperience()) : null), [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const [selected, setSelected] = useState<string | null>(null);
  const [sprouted, setSprouted] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const select = (id: string) => {
    if (phase !== 'tend' || sprouted) return;
    setSelected(id);
    window.setTimeout(() => panelRef.current?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' }), 80);
  };
  const done = (id: string) => {
    setSelected(null);
    setSprouted(id);
    // A moment to watch it come up, then Home with the tour on their rhythm
    timers.current.push(
      window.setTimeout(() => {
        queueRhythmTour(id);
        navigate('/dashboard');
      }, reduce ? 1500 : 4200)
    );
  };
  const { begin, players } = usePracticeRunner(done);
  const leave = () => {
    queueRhythmTour(null);
    navigate('/dashboard');
  };

  const bed = byDay(planted);
  const bedWidth = Math.min(920, width - (narrow ? 24 : 64));
  const slot = bed.length ? Math.min(150, bedWidth / bed.length) : 150;
  const plantSize = Math.min(narrow ? 170 : 270, slot * 1.5);
  const selectedPractice = selected ? getPractice(selected) : undefined;

  return (
    <DarkModeContext.Provider value>
      <div className="fixed inset-0 overflow-y-auto overflow-x-hidden text-white" style={{ background: scene.sky }}>
        {/* Distant hills */}
        <svg className="pointer-events-none fixed inset-x-0 bottom-0 h-[58vh] w-full" viewBox="0 0 1440 520" preserveAspectRatio="none" aria-hidden>
          <path d="M0,170 C240,90 420,150 640,120 C880,85 1100,40 1440,110 L1440,520 L0,520 Z" fill={scene.hills[0]} opacity="0.85" />
          <path d="M0,260 C300,200 520,250 760,225 C1000,200 1220,175 1440,215 L1440,520 L0,520 Z" fill={scene.hills[1]} />
        </svg>
        {/* Soft light */}
        <div className="pointer-events-none fixed right-[8%] top-[10%] size-[220px] rounded-full opacity-60 max-sm:right-[-12%] max-sm:top-[4%] max-sm:size-[150px]" style={{ background: 'radial-gradient(circle, rgba(255,244,214,0.9), rgba(255,236,200,0) 70%)' }} aria-hidden />

        <div className="relative mx-auto flex min-h-full max-w-[1100px] flex-col px-3 pb-10 pt-6 sm:px-8 sm:pt-9">
          {/* Header */}
          <header className="flex items-start justify-between gap-4 px-3 sm:px-0" style={{ textShadow: '0 1px 14px rgba(0,0,0,0.35)' }}>
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="max-w-[560px]">
              <p className={`${TYPE.label} text-white/80`}>Build a daily rhythm</p>
              <h1 className={`${TYPE.display} mt-1`}>{phase === 'plant' ? 'Plant your rhythm' : 'Tend your garden'}</h1>
              <p className={`${TYPE.bodyL} mt-2 text-white/90 max-sm:text-[14px]`}>
                {phase === 'plant'
                  ? 'Every practice is a seed. Plant the ones you’d like in your day; each grows a little every day you come back.'
                  : 'Choose one to tend today. Nothing wilts if you miss a day.'}
              </p>
            </motion.div>
            <button type="button" onClick={leave} className={`shrink-0 rounded-full bg-black/20 px-4 py-2 text-white/90 backdrop-blur-md transition-colors hover:bg-black/30 hover:text-white ${TYPE.small}`}>
              Not now, take me Home
            </button>
          </header>

          {/* The raised bed */}
          <div className="flex flex-col items-center pt-[6vh]">
            <div className="relative" style={{ width: bedWidth }}>
              {/* Plants, standing on the soil */}
              <div className="relative z-10 flex min-h-[190px] items-end justify-center" style={{ marginBottom: -14 }}>
                <AnimatePresence>
                  {bed.map(id => {
                    const p = getPractice(id)!;
                    const plantInfo = plantFor(id);
                    const g = growthOf(id);
                    // The one they just tended comes up out of the ground
                    const stage = sprouted === id ? Math.max(g.stage, 1) : g.stage;
                    const clickable = phase === 'tend' && !sprouted;
                    return (
                      <motion.button
                        key={id}
                        type="button"
                        layout
                        disabled={!clickable}
                        onClick={() => select(id)}
                        initial={{ opacity: 0, y: -90 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.6 }}
                        transition={{ type: 'spring', stiffness: 160, damping: 18 }}
                        className={`group relative flex flex-col items-center outline-none ${clickable ? 'cursor-pointer' : 'cursor-default'}`}
                        style={{ width: slot }}
                        aria-label={`${p.name}: ${plantInfo.name}${clickable ? '. Tend it today' : ''}`}
                      >
                        {/* Sophia's pick, and the one they're looking at */}
                        {phase === 'tend' && !sprouted && pick?.id === id && !selected && (
                          <span className={`absolute -top-1 z-10 whitespace-nowrap rounded-full bg-black/30 px-2.5 py-0.5 backdrop-blur-sm ${TYPE.label} text-white`}>Sophia’s pick</span>
                        )}
                        {(selected === id || sprouted === id) && (
                          <motion.span
                            className="absolute bottom-2 left-1/2 -ml-[60px] size-[120px] rounded-full"
                            style={{ background: 'radial-gradient(circle, rgba(255,240,200,0.55), rgba(255,240,200,0) 70%)' }}
                            animate={reduce ? undefined : { scale: [1, 1.15, 1], opacity: [0.8, 1, 0.8] }}
                            transition={{ duration: 2.4, repeat: Infinity }}
                          />
                        )}
                        <span className={`relative transition-transform duration-300 ${clickable ? 'group-hover:-translate-y-1' : ''}`}>
                          {/* What it will become, faintly, until it gets there */}
                          {stage < 5 && (
                            <span className="pointer-events-none absolute bottom-0 left-0" style={{ filter: 'brightness(0) invert(1)', opacity: 0.16 }} aria-hidden>
                              <PlantArt plant={plantInfo} stage={5} size={plantSize} crop={reachOf(5)} />
                            </span>
                          )}
                          <span className="relative block">
                            <PlantArt key={`${id}-${stage}`} plant={plantInfo} stage={stage} size={plantSize} crop={reachOf(5)} />
                          </span>
                        </span>
                      </motion.button>
                    );
                  })}
                </AnimatePresence>
                {!bed.length && (
                  <p className={`${TYPE.bodyL} pb-6 text-white/80`} style={{ textShadow: '0 1px 10px rgba(0,0,0,0.4)' }}>
                    Your bed is ready.
                  </p>
                )}
              </div>
              {/* Soil and the wooden front, with a little stake for each plant */}
              <div className="relative h-5 rounded-t-[10px]" style={{ background: 'linear-gradient(to bottom, #5a4030, #3e2b1f)' }} />
              <div
                className="relative flex h-[62px] items-start justify-center rounded-b-[14px] pt-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.35)]"
                style={{ background: 'linear-gradient(to bottom, #9a7048, #7a5434)', backgroundImage: 'linear-gradient(to bottom, #9a7048, #7a5434), repeating-linear-gradient(to bottom, transparent 0 20px, rgba(0,0,0,0.12) 20px 21px)' }}
              >
                <div className="pointer-events-none absolute inset-x-0 top-[30px] h-px bg-black/15" />
                {bed.map(id => (
                  <div key={id} className="flex justify-center" style={{ width: slot }}>
                    <span
                      className={`max-w-[92%] truncate rounded-[4px] px-1.5 py-0.5 text-center font-medium text-[#3b2a1c] ${narrow ? 'text-[10px]' : 'text-[12px]'} ${selected === id ? 'ring-2 ring-white/80' : ''}`}
                      style={{ background: '#f1e4c8', boxShadow: '0 1px 2px rgba(0,0,0,0.25)' }}
                    >
                      {getPractice(id)?.name}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Below the bed: seeds to plant, then Sophia and the practice */}
          <div className="mt-7 flex flex-col items-center">
            <AnimatePresence mode="wait">
              {sprouted ? (
                <motion.div key="sprouted" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2, duration: 0.8 }} className="max-w-[560px] px-4 text-center" style={{ textShadow: '0 1px 18px rgba(0,0,0,0.5)' }}>
                  <p className={TYPE.title}>Your {plantFor(sprouted).name.toLowerCase()} has sprouted.</p>
                  <p className={`${TYPE.bodyL} mt-2 text-white/90`}>
                    {TASTES[sprouted]?.done} Every day you come back to it, it grows a little. Let me show you around Home.
                  </p>
                </motion.div>
              ) : phase === 'plant' ? (
                <motion.div key="seeds" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex w-full flex-col items-center gap-5">
                  <Panel>
                    <SophiaLine>{planted.length ? 'Lovely. Plant as many as you like.' : `I’ve picked ${suggested.length} seeds that suit you.`}</SophiaLine>
                    <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                      {suggested
                        .map(id => getPractice(id)?.name)
                        .filter(Boolean)
                        .join(', ')}
                      . Plant them, or choose your own from the packets below.
                    </p>
                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      {suggested.some(id => !planted.includes(id)) && (
                        <PrimaryButton onClick={plantSuggested}>Plant these {suggested.length}</PrimaryButton>
                      )}
                      {planted.length > 0 && (
                        <button type="button" onClick={toTend} className={`flex h-11 items-center gap-2 rounded-[22px] px-5 font-medium transition-colors ${suggested.every(id => planted.includes(id)) ? 'bg-white text-[#111] hover:opacity-90' : 'border border-white/40 text-white hover:bg-white/10'} ${TYPE.body}`}>
                          Next: tend one today <ArrowRight className="size-4" />
                        </button>
                      )}
                    </div>
                  </Panel>
                  {/* The seed packets */}
                  <div className="w-full overflow-x-auto pb-3 [scrollbar-width:none]">
                    <ul className="mx-auto flex w-max gap-3 px-3">
                      {DAY_PRACTICES.map(p => (
                        <li key={p.id}>
                          <SeedPacket id={p.id} planted={planted.includes(p.id)} suggested={suggested.includes(p.id)} onClick={() => plant(p.id)} />
                        </li>
                      ))}
                    </ul>
                  </div>
                </motion.div>
              ) : selectedPractice ? (
                <div ref={panelRef} key={selectedPractice.id} className="flex w-full justify-center">
                  <Panel wide={selectedPractice.id === 'scripture'}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`${TYPE.label} text-white/65`}>
                          {TASTES[selectedPractice.id]?.when} · {plantFor(selectedPractice.id).name}
                        </p>
                        <h2 className={`${TYPE.title} mt-0.5`}>{selectedPractice.name}</h2>
                      </div>
                      <button type="button" onClick={() => setSelected(null)} className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Back to your garden">
                        <X className="size-4" />
                      </button>
                    </div>
                    <p className={`${TYPE.bodyL} mt-2 text-white/85`}>{TASTES[selectedPractice.id]?.line}</p>
                    <TasteFor practice={selectedPractice} onBegin={() => begin(selectedPractice)} onDone={() => done(selectedPractice.id)} />
                  </Panel>
                </div>
              ) : (
                <Panel key="ask">
                  <SophiaLine>Which would you like to tend first?</SophiaLine>
                  {pick && (
                    <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                      I’d start with <span className="font-medium text-white">{getPractice(pick.id)?.name}</span>. {pick.why}
                    </p>
                  )}
                  <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                    {pick && (
                      <PrimaryButton onClick={() => select(pick.id)}>
                        Start with {getPractice(pick.id)?.name} <ArrowRight className="size-4" />
                      </PrimaryButton>
                    )}
                    <span className={`${TYPE.small} text-white/60`}>or tap any plant in your bed</span>
                  </div>
                  <button type="button" onClick={() => setPhase('plant')} className={`mt-4 flex items-center gap-1.5 text-white/60 transition-colors hover:text-white ${TYPE.small}`}>
                    <ArrowLeft className="size-3.5" /> Back to the seeds
                  </button>
                </Panel>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
      {players}
    </DarkModeContext.Provider>
  );
}

/** A paper seed packet: the plant in bloom, the practice, when it fits */
function SeedPacket({ id, planted, suggested, onClick }: { id: string; planted: boolean; suggested: boolean; onClick: () => void }) {
  const p = getPractice(id);
  const plant = plantFor(id);
  if (!p) return null;
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={planted}
      whileHover={{ y: -4, rotate: -1 }}
      whileTap={{ scale: 0.97 }}
      className="relative flex h-[188px] w-[132px] flex-col overflow-hidden rounded-[14px] text-left text-[#33261a] shadow-[0_10px_24px_rgba(0,0,0,0.28)]"
      style={{ background: '#f4ead6', opacity: planted ? 0.62 : 1 }}
    >
      {/* The picture on the front */}
      <span className="flex h-[96px] items-end justify-center" style={{ background: `linear-gradient(to bottom, ${plant.bloom}55, ${plant.leaf}66)` }}>
        <PlantArt plant={plant} stage={5} size={86} />
      </span>
      <span className="flex flex-1 flex-col px-3 pb-2.5 pt-2">
        <span className="font-playfair text-[16px] leading-tight">{p.name}</span>
        <span className="mt-0.5 text-[11px] italic leading-tight text-[#6b5643]">{plant.name}</span>
        <span className="mt-auto text-[10.5px] font-semibold uppercase tracking-[0.08em] text-[#8a7258]">{TASTES[id]?.when}</span>
      </span>
      {(planted || suggested) && (
        <span className={`absolute left-2 top-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${planted ? 'bg-[#33261a] text-white' : 'bg-white/90 text-[#33261a]'}`}>
          {planted ? (
            <>
              <Check className="size-3" /> Planted
            </>
          ) : (
            'Suggested'
          )}
        </span>
      )}
    </motion.button>
  );
}
