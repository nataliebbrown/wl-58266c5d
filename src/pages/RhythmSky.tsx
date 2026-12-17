// ============ Your day with God (the rhythm sky) ============
//
// Where "Build a daily rhythm" leads. A sky that moves through a day: the sun crosses it, the
// practices are lights where they belong in the day, and Sophia suggests where to begin. They taste
// a light, do it right here, and land on Home with it checked off and the tour starting on their rhythm.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, animate, motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from 'framer-motion';
import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { BreathPlayer } from '@/components/meditation/BreathPlayer';
import { TYPE } from '@/components/home/homeTheme';
import { useTimePeriod } from '@/lib/timeAwareness';
import { getExperience, useExperience } from '@/lib/experience';
import { getQuizData } from '@/lib/onboardingState';
import { logActivity } from '@/lib/activityLog';
import { addToReadingHistory, fetchPassage, type BiblePassage } from '@/lib/bibleApi';
import { getActivePlan, getPlanDay, getTodayPlanDay } from '@/lib/readingPlan';
import { beginnerPlanFor } from '@/lib/home/beginner';
import { breathForToday, comfortForToday, questionsForToday } from '@/lib/home/comfort';
import { MEDITATION_CATALOG } from '@/lib/meditation/catalog';
import type { MeditationTarget } from '@/lib/meditation/storage';
import { getGuidedPractice, type GuidedPractice } from '@/lib/today/guided';
import { checkIn, getPractice, getRhythm, isPracticeDone, saveRhythm, type Practice } from '@/lib/today/practices';
import { markChapterRead } from '@/lib/today/readChapter';
import { DAY_POSITION, NOW_POSITION, SKY_PRACTICES, SKY_STOPS, TASTES, queueRhythmTour, suggestFirst } from '@/lib/today/rhythmSky';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---- Geometry: the day's arc across the sky ----

function useViewport() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

/** The arc the sun travels and the lights sit on (u: 0 = sunrise edge, 1 = sunset edge) */
function arcPoint(u: number, w: number, h: number) {
  const narrow = w < 640;
  // Phones: the arc sits lower, under the heading
  const horizon = h * (narrow ? 0.6 : 0.62);
  const arcH = h * (narrow ? 0.24 : 0.4);
  return { x: w * (0.07 + 0.86 * u), y: horizon - Math.sin(Math.PI * u) * arcH, horizon };
}

/** Where the sun is at time t: rising just after 0.05, setting just before 0.9 */
const sunU = (t: number) => (t - 0.05) / 0.85;

// ---- What to read ----

interface Reading {
  refs: { book: string; chapter: number }[];
  label: string;
  title?: string;
}

const chapterLabel = (book: string, chapter: number) => `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;

/** Today's plan reading, or the passage Home offers them (comfort in a hard season, their first reading otherwise) */
function todaysReading(): Reading {
  const plan = getActivePlan();
  if (plan) {
    const day = getPlanDay(plan.planId, getTodayPlanDay(plan).day);
    if (day?.chapters.length) {
      const refs = day.chapters.map(c => ({ book: c.book, chapter: c.chapter }));
      return { refs, label: `Day ${day.day} · ${refs.map(r => chapterLabel(r.book, r.chapter)).join(', ')}` };
    }
  }
  const daily = getExperience().dailyPassage;
  if (daily) {
    const c = daily === 'questions' ? questionsForToday() : comfortForToday();
    return { refs: [{ book: c.book, chapter: c.chapter }], label: chapterLabel(c.book, c.chapter), title: c.title };
  }
  const f = beginnerPlanFor(getQuizData()?.spiritualBackground).firstReading;
  return { refs: [{ book: f.book, chapter: f.chapter }], label: chapterLabel(f.book, f.chapter), title: f.title };
}

function breathTarget(): MeditationTarget | null {
  const id = breathForToday();
  for (const c of MEDITATION_CATALOG) {
    const v = c.verses.find(x => x.id === id);
    if (v) return { ...v, truth: c.truth };
  }
  return null;
}

// ---- Stars (fixed, so the sky doesn't reshuffle) ----

const STARS = Array.from({ length: 140 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  return { x: r(1) * 100, y: r(2) * 62, s: r(3) < 0.12 ? 2.2 : r(3) < 0.5 ? 1.4 : 1, d: 2 + r(4) * 4 };
});

// ================================================================

export default function RhythmSky() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { period } = useTimePeriod();
  const exp = useExperience();
  const { w, h } = useViewport();
  const narrow = w < 640;

  const [rhythm, setRhythm] = useState<string[]>(() => getRhythm());
  // Sophia's pick is made once, when they arrive
  const [pick] = useState(() => suggestFirst(getRhythm(), period, getExperience()));
  const now = NOW_POSITION[period];

  // ---- Time of day: one value drives the whole sky ----
  const t = useMotionValue(0);
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    if (reduce) {
      t.set(now);
      setIntro(false);
      return;
    }
    // The day passes once, from before dawn to now; each light appears as the sun reaches it
    const c = animate(t, now, { duration: 4.2, ease: [0.45, 0, 0.2, 1], onComplete: () => setIntro(false) });
    return () => c.stop();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const goTo = useCallback((to: number) => animate(t, clamp(to), { duration: reduce ? 0 : 1.1, ease: [0.3, 0, 0.2, 1] }), [t, reduce]);

  const stops = SKY_STOPS.map(s => s.t);
  const top = useTransform(t, stops, SKY_STOPS.map(s => s.top));
  const mid = useTransform(t, stops, SKY_STOPS.map(s => s.mid));
  const low = useTransform(t, stops, SKY_STOPS.map(s => s.low));
  const land = useTransform(t, stops, SKY_STOPS.map(s => s.land));
  const starsOpacity = useTransform(t, stops, SKY_STOPS.map(s => s.stars));
  const sky = useMotionTemplate`linear-gradient(to bottom, ${top} 0%, ${mid} 52%, ${low} 100%)`;

  // The sun on the arc; the moon at night
  const sunX = useTransform(t, v => arcPoint(sunU(v), w, h).x);
  const sunY = useTransform(t, v => {
    const u = sunU(v);
    const p = arcPoint(clamp(u), w, h);
    // Below the horizon before sunrise and after sunset
    return u < 0 || u > 1 ? p.horizon + Math.min(Math.abs(u < 0 ? u : u - 1) * h * 2.5, h * 0.3) : p.y;
  });
  const sunColor = useTransform(t, [0.05, 0.2, 0.5, 0.75, 0.9], ['#ff8a5c', '#ffd59a', '#fffaf0', '#ffb25e', '#ff6f5c']);
  const haloColor = useTransform(t, [0.05, 0.2, 0.5, 0.75, 0.9], ['rgba(255,138,92,0.35)', 'rgba(255,213,154,0.3)', 'rgba(255,250,240,0.28)', 'rgba(255,178,94,0.35)', 'rgba(255,111,92,0.35)']);
  const sunGlow = useMotionTemplate`0 0 50px 22px ${haloColor}, 0 0 160px 80px ${haloColor}`;
  const moonOpacity = useTransform(t, [0, 0.06, 0.86, 0.95], [1, 0, 0, 1]);

  // What time of day it is, for the scrubber
  const [tNow, setTNow] = useState(0);
  useMotionValueEvent(t, 'change', v => setTNow(v));

  // ---- Choosing ----
  const [selected, setSelected] = useState<string | null>(null);
  const select = (id: string) => {
    if (completed) return;
    setSelected(id);
    goTo(DAY_POSITION[id]);
  };

  // Move through the day: scroll, drag, or arrow keys (to the next light)
  const drag = useRef<{ x: number; t: number } | null>(null);
  const busy = intro;
  const onWheel = (e: React.WheelEvent) => {
    if (busy) return;
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    t.stop();
    t.set(clamp(t.get() + d * 0.0006));
  };
  const lights = SKY_PRACTICES.filter(p => rhythm.includes(p.id) || !narrow);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (busy || (e.target as HTMLElement)?.closest('input, textarea')) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const ids = SKY_PRACTICES.map(p => p.id).filter(id => rhythm.includes(id));
      const cur = t.get();
      const next = e.key === 'ArrowRight' ? ids.find(id => DAY_POSITION[id] > cur + 0.01) : [...ids].reverse().find(id => DAY_POSITION[id] < cur - 0.01);
      if (next) select(next);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- Doing it ----
  const [completed, setCompleted] = useState<string | null>(null);
  const [guided, setGuided] = useState<GuidedPractice | null>(null);
  const [breath, setBreath] = useState<MeditationTarget | null>(null);

  const complete = (id: string) => {
    setCompleted(id);
    setSelected(id);
    // A moment in the sky, then Home with the tour on their rhythm
    window.setTimeout(() => {
      queueRhythmTour(id);
      navigate('/dashboard');
    }, reduce ? 1200 : 3400);
  };
  const leave = () => {
    queueRhythmTour(null);
    navigate('/dashboard');
  };
  const toggleInRhythm = (id: string) => {
    const next = rhythm.includes(id) ? rhythm.filter(x => x !== id) : [...rhythm, id];
    if (!next.length) return;
    setRhythm(next);
    saveRhythm(next);
  };

  const begin = (p: Practice) => {
    // Beginning one adds it to their day if it wasn't there
    if (!rhythm.includes(p.id)) toggleInRhythm(p.id);
    if (p.kind === 'guided') return setGuided(getGuidedPractice(p.id) ?? null);
    if (p.id === 'meditate') return setBreath(breathTarget());
    if (p.id === 'study') {
      // A study happens beside the Bible; Home's tour waits for them
      queueRhythmTour(null);
      return navigate('/bible', { state: { guided: {} } });
    }
    if (p.kind === 'check') {
      checkIn(p);
      return complete(p.id);
    }
  };

  const selectedPractice = selected ? getPractice(selected) : undefined;
  const flare = completed ? arcPoint(DAY_POSITION[completed], w, h) : null;

  return (
    <DarkModeContext.Provider value>
      <motion.div
        className="fixed inset-0 select-none overflow-hidden text-white"
        style={{ backgroundImage: sky }}
        onWheel={onWheel}
        onPointerDown={e => {
          if (busy || (e.target as HTMLElement).closest('button, input, textarea, [data-panel]')) return;
          drag.current = { x: e.clientX, t: t.get() };
          t.stop();
        }}
        onPointerMove={e => {
          if (!drag.current) return;
          t.set(clamp(drag.current.t + (e.clientX - drag.current.x) / (w * 0.9)));
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerLeave={() => (drag.current = null)}
      >
        {/* Stars */}
        <motion.div className="pointer-events-none absolute inset-0" style={{ opacity: starsOpacity }} aria-hidden>
          {STARS.map((s, i) => (
            <span
              key={i}
              className="absolute rounded-full bg-white"
              style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animation: reduce ? undefined : `wl-twinkle ${s.d}s ease-in-out ${i % 7}s infinite` }}
            />
          ))}
        </motion.div>

        {/* Moon */}
        <motion.div className="pointer-events-none absolute rounded-full" style={{ opacity: moonOpacity, right: '12%', top: '12%', width: 46, height: 46, background: 'radial-gradient(circle at 35% 35%, #fffdf5, #d9dcef 60%, #aab0cf)', boxShadow: '0 0 40px 10px rgba(220,225,255,0.25)' }} aria-hidden />

        {/* The day's path */}
        <svg className="pointer-events-none absolute inset-0" width={w} height={h} aria-hidden>
          <path
            d={Array.from({ length: 61 }, (_, i) => {
              const p = arcPoint(i / 60, w, h);
              return `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`;
            }).join(' ')}
            fill="none"
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1"
            strokeDasharray="2 7"
          />
        </svg>

        {/* Sun */}
        <motion.div className="pointer-events-none absolute -ml-[26px] -mt-[26px] size-[52px] rounded-full" style={{ x: sunX, y: sunY, background: sunColor, boxShadow: sunGlow }} aria-hidden />

        {/* The land: three hills, darkening with the light */}
        <Hills land={land} w={w} h={h} narrow={narrow} />

        {/* Gifts they named, now lights in the sky */}
        <GiftStars />

        {/* The practices */}
        {lights.map(p => (
          <Light
            key={p.id}
            practice={p}
            t={t}
            intro={intro}
            inRhythm={rhythm.includes(p.id)}
            picked={!intro && pick.id === p.id && !selected}
            selected={selected === p.id}
            done={completed === p.id}
            pos={arcPoint(DAY_POSITION[p.id], w, h)}
            narrow={narrow}
            onSelect={() => select(p.id)}
          />
        ))}

        {/* Finishing: the light flares and fills the sky */}
        <AnimatePresence>
          {flare && (
            <motion.div
              className="pointer-events-none absolute rounded-full"
              style={{ left: flare.x, top: flare.y, width: 40, height: 40, marginLeft: -20, marginTop: -20, background: 'radial-gradient(circle, rgba(255,248,225,0.95), rgba(255,236,190,0.35) 45%, transparent 70%)' }}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: Math.max(w, h) / 14, opacity: [0, 1, 0.55] }}
              transition={{ duration: reduce ? 0 : 2.6, ease: [0.2, 0, 0.1, 1] }}
            />
          )}
        </AnimatePresence>

        {/* Header */}
        <header className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 px-6 pt-6 sm:px-10 sm:pt-9" style={{ textShadow: '0 1px 14px rgba(0,0,0,0.45)' }}>
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4, duration: 0.9 }} className="max-w-[520px]">
            <p className={`${TYPE.label} text-white/75`}>Build a daily rhythm</p>
            <h1 className={`${TYPE.display} mt-1`}>Your day with God</h1>
            <p className={`${TYPE.bodyL} mt-2 text-white/85 max-sm:text-[14px]`}>A few simple practices, each in its place in the day. Tap a light to see what it holds.</p>
          </motion.div>
          <button type="button" onClick={leave} className={`pointer-events-auto shrink-0 rounded-full bg-black/20 px-4 py-2 text-white/85 backdrop-blur-md transition-colors hover:bg-black/30 hover:text-white ${TYPE.small}`}>
            Not now, take me Home
          </button>
        </header>

        {/* Through the day */}
        {!narrow && !completed && <DayScrubber value={tNow} onPick={goTo} disabled={busy} />}

        {/* Sophia, then the practice they chose */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center px-4 pb-6 sm:pb-14">
          <AnimatePresence mode="wait">
            {completed ? (
              <motion.div key="done" data-panel initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9, duration: 0.8 }} className="pointer-events-auto max-w-[520px] text-center" style={{ textShadow: '0 1px 18px rgba(0,0,0,0.5)' }}>
                <p className={`${TYPE.title}`}>{TASTES[completed]?.done}</p>
                <p className={`${TYPE.bodyL} mt-2 text-white/85`}>It’s checked off in your rhythm. Let me show you around Home.</p>
              </motion.div>
            ) : !intro && !selectedPractice ? (
              <Panel key="ask">
                <SophiaLine>Which would you like to do first?</SophiaLine>
                <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                  I’d start with <span className="font-medium text-white">{getPractice(pick.id)?.name}</span>. {pick.why}
                </p>
                <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <PrimaryButton onClick={() => select(pick.id)}>
                    Start with {getPractice(pick.id)?.name} <ArrowRight className="size-4" />
                  </PrimaryButton>
                  <span className={`${TYPE.small} text-white/60`}>or tap any light in the sky</span>
                </div>
              </Panel>
            ) : selectedPractice ? (
              <Panel key={selectedPractice.id} wide={selectedPractice.id === 'scripture'}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className={`${TYPE.label} text-white/65`}>{TASTES[selectedPractice.id]?.when}</p>
                    <h2 className={`${TYPE.title} mt-0.5`}>{selectedPractice.name}</h2>
                  </div>
                  <button type="button" onClick={() => setSelected(null)} className="rounded-full p-1.5 text-white/60 transition-colors hover:bg-white/10 hover:text-white" aria-label="Back to the whole day">
                    <X className="size-4" />
                  </button>
                </div>
                <p className={`${TYPE.bodyL} mt-2 text-white/85`}>{TASTES[selectedPractice.id]?.line}</p>
                <TasteFor practice={selectedPractice} onBegin={() => begin(selectedPractice)} onDone={() => complete(selectedPractice.id)} />
                <button type="button" onClick={() => toggleInRhythm(selectedPractice.id)} className={`mt-4 flex items-center gap-1.5 text-white/60 transition-colors hover:text-white ${TYPE.small}`}>
                  {rhythm.includes(selectedPractice.id) ? (
                    <>
                      <Minus className="size-3.5" /> Take it out of my day
                    </>
                  ) : (
                    <>
                      <Plus className="size-3.5" /> Add it to my day
                    </>
                  )}
                </button>
              </Panel>
            ) : null}
          </AnimatePresence>
        </div>

        <style>{`@keyframes wl-twinkle { 0%, 100% { opacity: 1 } 50% { opacity: 0.35 } }`}</style>
      </motion.div>

      {guided && (
        <GuidedPracticePlayer
          practice={guided}
          onClose={done => {
            const id = guided.id;
            setGuided(null);
            if (done) complete(id);
          }}
        />
      )}
      <AnimatePresence>
        {breath && (
          <BreathPlayer
            target={breath}
            onClose={() => {
              setBreath(null);
              const p = getPractice('meditate');
              if (p && isPracticeDone(p)) complete('meditate');
            }}
          />
        )}
      </AnimatePresence>
    </DarkModeContext.Provider>
  );
}

// ================================================================
// Pieces of the sky

function Hills({ land, w, h, narrow }: { land: MotionValue<string>; w: number; h: number; narrow: boolean }) {
  const horizon = h * (narrow ? 0.6 : 0.62);
  // Gentle hills: a few sine waves, each layer nearer and darker
  const hill = (base: number, amp: number, freq: number, phase: number) => {
    const pts = Array.from({ length: 41 }, (_, i) => {
      const x = (i / 40) * w;
      const y = base + Math.sin((i / 40) * Math.PI * freq + phase) * amp + Math.sin((i / 40) * Math.PI * freq * 2.3 + phase * 2) * amp * 0.35;
      return `L${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return `M0,${h} ${pts.join(' ')} L${w},${h} Z`;
  };
  return (
    <svg className="pointer-events-none absolute inset-0" width={w} height={h} aria-hidden>
      <motion.path d={hill(horizon + h * 0.03, h * 0.025, 2.2, 0.4)} style={{ fill: land }} opacity={0.55} />
      <motion.path d={hill(horizon + h * 0.09, h * 0.035, 1.6, 2.1)} style={{ fill: land }} opacity={0.8} />
      <motion.path d={hill(horizon + h * 0.17, h * 0.04, 1.2, 4.2)} style={{ fill: land }} />
    </svg>
  );
}

function Light({
  practice,
  t,
  intro,
  inRhythm,
  picked,
  selected,
  done,
  pos,
  narrow,
  onSelect,
}: {
  practice: Practice;
  t: MotionValue<number>;
  intro: boolean;
  inRhythm: boolean;
  picked: boolean;
  selected: boolean;
  done: boolean;
  pos: { x: number; y: number };
  narrow: boolean;
  onSelect: () => void;
}) {
  const at = DAY_POSITION[practice.id];
  // During the opening, each light appears as the sun reaches it
  const reveal = useTransform(t, [at - 0.05, at], [0, 1]);
  const size = inRhythm ? 14 : 7;
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      className="group absolute flex -translate-x-1/2 flex-col items-center outline-none"
      style={{ left: pos.x, top: pos.y - 22, opacity: intro ? reveal : 1 }}
      aria-label={`${practice.name}, ${TASTES[practice.id]?.when.toLowerCase()}${inRhythm ? '' : ' (not in your day yet)'}`}
      aria-pressed={selected}
    >
      {/* Sophia's pick */}
      {picked && !narrow && (
        <span className={`absolute -top-6 whitespace-nowrap rounded-full bg-black/25 px-2.5 py-0.5 backdrop-blur-sm ${TYPE.label} text-white/90`}>Sophia’s pick</span>
      )}
      <span className="relative flex size-11 items-center justify-center">
        {(picked || selected) && <span className="absolute size-full animate-ping rounded-full border border-white/50" style={{ animationDuration: '2.4s' }} />}
        {selected && <span className="absolute size-9 rounded-full border border-white/70" />}
        <motion.span
          className="rounded-full transition-transform duration-300 group-hover:scale-125 group-focus-visible:scale-125"
          animate={{ scale: done ? 2.2 : selected ? 1.35 : 1 }}
          style={{
            width: size,
            height: size,
            background: inRhythm ? 'radial-gradient(circle, #ffffff, #fff1cc 60%, #ffd98a)' : 'rgba(255,255,255,0.75)',
            boxShadow: inRhythm ? '0 0 14px 5px rgba(255,236,190,0.75), 0 0 40px 14px rgba(255,220,150,0.3)' : '0 0 8px 2px rgba(255,255,255,0.35)',
          }}
        />
      </span>
      <span
        className={`mt-0.5 whitespace-nowrap font-medium ${narrow ? 'text-[12px]' : TYPE.small} ${inRhythm ? 'text-white' : 'text-white/55'} ${selected ? 'underline decoration-white/50 underline-offset-4' : ''}`}
        style={{ textShadow: '0 1px 10px rgba(0,0,0,0.6)' }}
      >
        {practice.name}
      </span>
    </motion.button>
  );
}

const PARTS: { at: number; label: string }[] = [
  { at: NOW_POSITION.dawn, label: 'Dawn' },
  { at: NOW_POSITION.morning, label: 'Morning' },
  { at: NOW_POSITION.midday, label: 'Midday' },
  { at: NOW_POSITION.evening, label: 'Evening' },
  { at: NOW_POSITION.night, label: 'Night' },
];

function DayScrubber({ value, onPick, disabled }: { value: number; onPick: (t: number) => void; disabled: boolean }) {
  return (
    <div className="absolute left-1/2 top-[34px] hidden -translate-x-1/2 items-center gap-1 rounded-full bg-black/20 p-1 backdrop-blur-md lg:flex" role="group" aria-label="Move through the day">
      {PARTS.map((p, i) => {
        const next = PARTS[i + 1]?.at ?? 1.01;
        const prev = PARTS[i - 1]?.at ?? -0.01;
        const on = value >= (prev + p.at) / 2 && value < (p.at + next) / 2;
        return (
          <button
            key={p.label}
            type="button"
            disabled={disabled}
            onClick={() => onPick(p.at)}
            className={`rounded-full px-3 py-1 transition-colors ${TYPE.small} ${on ? 'bg-white/90 text-black' : 'text-white/75 hover:text-white'}`}
          >
            {p.label}
          </button>
        );
      })}
    </div>
  );
}

function Panel({ children, wide }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <motion.section
      data-panel
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={{ duration: 0.45, ease: [0.2, 0, 0.1, 1] }}
      className={`pointer-events-auto w-full ${wide ? 'max-w-[640px]' : 'max-w-[540px]'} select-text rounded-[28px] border border-white/15 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.35)] sm:p-7`}
      style={{ background: 'rgba(12,14,28,0.55)', backdropFilter: 'blur(18px)', WebkitBackdropFilter: 'blur(18px)' }}
    >
      {children}
    </motion.section>
  );
}

function SophiaLine({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="size-7 shrink-0 rounded-full" style={{ background: 'radial-gradient(circle at 35% 35%, #fff6ee, #e9cfc4 55%, #b9b0a0)', boxShadow: '0 0 18px rgba(255,235,220,0.45)' }} aria-hidden />
      <p className={`${TYPE.heading}`}>{children}</p>
    </div>
  );
}

function PrimaryButton({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex h-11 items-center gap-2 rounded-[22px] bg-white px-6 font-medium text-[#111] transition-opacity hover:opacity-90 disabled:opacity-40 ${TYPE.body}`}
    >
      {children}
    </button>
  );
}

// ================================================================
// A taste of each practice, and doing it here

function TasteFor({ practice, onBegin, onDone }: { practice: Practice; onBegin: () => void; onDone: () => void }) {
  if (practice.id === 'scripture') return <ReadTaste onDone={onDone} />;
  if (practice.id === 'gratitude') return <GratitudeTaste onDone={onDone} onGuided={onBegin} />;
  if (practice.id === 'meditate') return <BreathTaste onBegin={onBegin} />;
  if (practice.kind === 'guided') return <MovementsTaste id={practice.id} onBegin={onBegin} />;
  if (practice.kind === 'check') return <CommitTaste id={practice.id} onBegin={onBegin} />;
  return (
    <div className="mt-5">
      <PrimaryButton onClick={onBegin}>
        {TASTES[practice.id]?.begin} <ArrowRight className="size-4" />
      </PrimaryButton>
    </div>
  );
}

/** Prayer and the Examen: their movements appear one by one */
function MovementsTaste({ id, onBegin }: { id: string; onBegin: () => void }) {
  const g = getGuidedPractice(id);
  return (
    <div className="mt-5">
      <ol className="flex flex-col gap-2">
        {g?.steps.slice(0, 5).map((s, i) => (
          <motion.li key={s.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.35, duration: 0.5 }} className="flex gap-3">
            <span className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border border-white/30 text-[11px] text-white/70`}>{i + 1}</span>
            <span className={`${TYPE.body} text-white/85`}>
              <span className="font-medium text-white">{s.title}.</span> {s.prompt}
            </span>
          </motion.li>
        ))}
      </ol>
      <div className="mt-5">
        <PrimaryButton onClick={onBegin}>
          {TASTES[id]?.begin} <ArrowRight className="size-4" />
        </PrimaryButton>
      </div>
    </div>
  );
}

/** Meditate: one slow breath with today's verse, before the full session */
function BreathTaste({ onBegin }: { onBegin: () => void }) {
  const target = useMemo(() => breathTarget(), []);
  const [phase, setPhase] = useState<'in' | 'out'>('in');
  useEffect(() => {
    const id = window.setInterval(() => setPhase(p => (p === 'in' ? 'out' : 'in')), 4500);
    return () => window.clearInterval(id);
  }, []);
  if (!target) return null;
  return (
    <div className="mt-5 flex items-center gap-5">
      <motion.span
        className="size-16 shrink-0 rounded-full"
        animate={{ scale: phase === 'in' ? 1 : 0.62 }}
        transition={{ duration: 4.5, ease: 'easeInOut' }}
        style={{ background: 'radial-gradient(circle at 40% 35%, #fffaf0, #f0dcc6 55%, rgba(240,220,198,0.2))', boxShadow: '0 0 30px rgba(255,236,210,0.45)' }}
        aria-hidden
      />
      <div className="min-w-0">
        <AnimatePresence mode="wait">
          <motion.p key={phase} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} className="font-playfair text-[19px] italic leading-snug">
            {phase === 'in' ? 'Breathe in: ' : 'Breathe out: '}“{phase === 'in' ? target.inhale : target.exhale}”
          </motion.p>
        </AnimatePresence>
        <p className={`${TYPE.small} mt-1 text-white/60`}>
          {target.book === 'Psalms' ? 'Psalm' : target.book} {target.chapter}:{target.verse}
        </p>
        <div className="mt-4">
          <PrimaryButton onClick={onBegin}>
            {TASTES.meditate.begin} <ArrowRight className="size-4" />
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}

/** Rest, serving, fasting, sharing: a small commitment for today */
const COMMIT: Record<string, { ask: string; placeholder: string }> = {
  serve: { ask: 'Who comes to mind?', placeholder: 'Bring a meal to…' },
  share: { ask: 'Who could you tell?', placeholder: 'I’ll tell…' },
  fast: { ask: 'What will you set aside?', placeholder: 'Lunch, my phone, …' },
  rest: { ask: 'When will you stop today?', placeholder: 'After dinner, for an hour…' },
};

function CommitTaste({ id, onBegin }: { id: string; onBegin: () => void }) {
  const c = COMMIT[id];
  const [text, setText] = useState('');
  return (
    <div className="mt-5">
      {c && (
        <label className="block">
          <span className={`${TYPE.small} text-white/70`}>{c.ask} (just for you)</span>
          <input
            value={text}
            onChange={e => setText(e.target.value)}
            placeholder={c.placeholder}
            className={`mt-1.5 w-full rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-white outline-none placeholder:text-white/35 focus:border-white/40 ${TYPE.body}`}
          />
        </label>
      )}
      <div className="mt-4">
        <PrimaryButton onClick={onBegin}>
          {TASTES[id]?.begin} <ArrowRight className="size-4" />
        </PrimaryButton>
      </div>
    </div>
  );
}

// ---- Gratitude: three gifts, each rising into the sky ----

const giftListeners = new Set<() => void>();
let giftsInSky: { id: number; text: string; x: number; y: number }[] = [];
function addGiftStar(text: string) {
  const i = giftsInSky.length;
  // High in the sky, above the day's path and clear of the header
  const spots = window.innerWidth < 640 ? [{ x: 32, y: 38 }, { x: 50, y: 33 }, { x: 68, y: 38 }] : [{ x: 57, y: 11 }, { x: 72, y: 16 }, { x: 86, y: 11 }];
  const { x, y } = spots[i % spots.length];
  giftsInSky = [...giftsInSky, { id: Date.now() + i, text, x, y }];
  giftListeners.forEach(f => f());
}

function GiftStars() {
  const [, set] = useState(0);
  useEffect(() => {
    const on = () => set(n => n + 1);
    giftListeners.add(on);
    return () => {
      giftListeners.delete(on);
      giftsInSky = [];
    };
  }, []);
  return (
    <>
      {giftsInSky.map(g => (
        <motion.div
          key={g.id}
          className="pointer-events-none absolute flex -translate-x-1/2 flex-col items-center"
          initial={{ left: '50%', top: '82%', opacity: 0, scale: 0.4 }}
          animate={{ left: `${g.x}%`, top: `${g.y}%`, opacity: 1, scale: 1 }}
          transition={{ duration: 1.6, ease: [0.3, 0, 0.1, 1] }}
        >
          <span className="size-2.5 rounded-full bg-white" style={{ boxShadow: '0 0 12px 5px rgba(255,236,190,0.8)' }} />
          <span className={`mt-1.5 max-w-[180px] truncate ${TYPE.small} text-white/85`} style={{ textShadow: '0 1px 10px rgba(0,0,0,0.6)' }}>
            {g.text}
          </span>
        </motion.div>
      ))}
    </>
  );
}

function GratitudeTaste({ onDone, onGuided }: { onDone: () => void; onGuided: () => void }) {
  const [gifts, setGifts] = useState<string[]>([]);
  const [text, setText] = useState('');
  const add = () => {
    const g = text.trim();
    if (!g) return;
    const next = [...gifts, g];
    setGifts(next);
    setText('');
    addGiftStar(g);
    if (next.length === 3) {
      logActivity({ type: 'gratitude', label: 'Gratitude' });
      window.setTimeout(onDone, 1400);
    }
  };
  const left = 3 - gifts.length;
  return (
    <div className="mt-5">
      {left > 0 ? (
        <>
          <form
            onSubmit={e => {
              e.preventDefault();
              add();
            }}
            className="flex gap-2"
          >
            <input
              autoFocus
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder={['One gift from today…', 'Another…', 'And one more…'][gifts.length]}
              aria-label={`Gift ${gifts.length + 1} of 3`}
              className={`min-w-0 flex-1 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-white outline-none placeholder:text-white/40 focus:border-white/40 ${TYPE.bodyL}`}
            />
            <button type="submit" disabled={!text.trim()} className={`shrink-0 rounded-xl bg-white px-4 font-medium text-[#111] transition-opacity disabled:opacity-40 ${TYPE.body}`}>
              Thank Him
            </button>
          </form>
          <p className={`${TYPE.small} mt-2.5 text-white/60`}>
            {gifts.length === 0 ? 'Small things count: a meal, a conversation, the weather.' : `${left} more. Watch it rise.`}
          </p>
          {gifts.length === 0 && (
            <button type="button" onClick={onGuided} className={`mt-3 text-white/60 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
              Or take the fuller guided version
            </button>
          )}
        </>
      ) : (
        <p className={`${TYPE.bodyL} text-white/90`}>Three gifts, three lights. “Every good and perfect gift is from above.” (James 1:17)</p>
      )}
    </div>
  );
}

// ---- Read Scripture, right here ----

function ReadTaste({ onDone }: { onDone: () => void }) {
  const reading = useMemo(() => todaysReading(), []);
  const [passages, setPassages] = useState<BiblePassage[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [atEnd, setAtEnd] = useState(false);
  useEffect(() => {
    let live = true;
    Promise.all(reading.refs.map(r => fetchPassage({ book: r.book, chapter: r.chapter })))
      .then(p => live && setPassages(p))
      .catch(() => live && setFailed(true));
    return () => {
      live = false;
    };
  }, [reading]);

  const finish = () => {
    reading.refs.forEach(r => {
      addToReadingHistory(r.book, r.chapter);
      markChapterRead(r.book, r.chapter);
    });
    onDone();
  };

  const first = passages?.[0]?.verses.slice(0, 2) ?? [];
  return (
    <div className="mt-4">
      <p className={`${TYPE.small} text-white/65`}>
        {reading.label}
        {reading.title ? ` · ${reading.title}` : ''}
      </p>
      {failed ? (
        <p className={`${TYPE.body} mt-3 text-white/80`}>The passage didn’t load. Check your connection and try again.</p>
      ) : !passages ? (
        <div className="mt-3 h-16 animate-pulse rounded-xl bg-white/10" />
      ) : !open ? (
        <>
          <p className="mt-3 font-playfair text-[18px] leading-relaxed text-white/90">
            {first.map(v => (
              <span key={v.number}>
                <sup className="mr-1 text-[10px] text-white/50">{v.number}</sup>
                {v.text}{' '}
              </span>
            ))}
            <span className="text-white/50">…</span>
          </p>
          <div className="mt-5">
            <PrimaryButton onClick={() => setOpen(true)}>
              {TASTES.scripture.begin} <ArrowRight className="size-4" />
            </PrimaryButton>
          </div>
        </>
      ) : (
        <>
          <div
            className="mt-3 max-h-[46vh] overflow-y-auto pr-2"
            onScroll={e => {
              const el = e.currentTarget;
              if (el.scrollTop + el.clientHeight >= el.scrollHeight - 40) setAtEnd(true);
            }}
            ref={el => {
              // A short passage has no scrolling to do
              if (el && el.scrollHeight <= el.clientHeight + 40 && !atEnd) setAtEnd(true);
            }}
          >
            {passages.map((p, i) => (
              <div key={i} className={i ? 'mt-6' : ''}>
                {passages.length > 1 && <p className={`${TYPE.label} mb-2 text-white/60`}>{p.reference}</p>}
                <p className="font-playfair text-[18px] leading-[1.75] text-white/90">
                  {p.verses.map(v => (
                    <span key={v.number}>
                      <sup className="mr-1 text-[10px] text-white/50">{v.number}</sup>
                      {v.text}{' '}
                    </span>
                  ))}
                </p>
                {p.copyright && <p className="mt-3 text-[10px] leading-snug text-white/40">{p.copyright}</p>}
              </div>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-4">
            <PrimaryButton onClick={finish} disabled={!atEnd}>
              I’ve read it
            </PrimaryButton>
            {!atEnd && <span className={`${TYPE.small} text-white/55`}>Take your time. Read to the end.</span>}
          </div>
        </>
      )}
    </div>
  );
}
