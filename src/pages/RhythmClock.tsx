// ============ Your day with God (the clock face) ============
//
// Where "Build a daily rhythm" leads. One large dial of the day, shaded from night through dawn, noon
// and dusk, with their practices around it. They drag each one to when they'd really do it (those
// become their times, and reminders if they like), then do one right here and land on Home.
// From Home ("Times"), the same dial just adjusts the times.

import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, BookOpen, Check, Coffee, Gift, GraduationCap, HandHeart, HeartHandshake, MessageCircleHeart, Moon, Plus, UtensilsCrossed, Wind, X, type LucideIcon, Brain, Sparkles, BedDouble, Heart, Footprints, PhoneOff, Coins, Users, Church } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import { Panel, PrimaryButton, SophiaLine, TasteFor } from '@/components/rhythm/PracticeTaste';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { useTimePeriod } from '@/lib/timeAwareness';
import { getExperience } from '@/lib/experience';
import { PRACTICES, getPractice, getRhythm, isPracticeDone } from '@/lib/today/practices';
import { setDaily } from '@/lib/wholeness/plan';
import { DAY_PRACTICES, TASTES, queueRhythmTour, suggestFirst } from '@/lib/today/rhythmStart';
import { DAY_COLOURS, at } from '@/lib/today/dayDial';
import { DEFAULT_TIME, formatTime, getTimes, remindersOn, saveTimes, setRemindersOn, snap, timeOf } from '@/lib/today/rhythmTimes';

const ICONS: Record<string, LucideIcon> = {
  scripture: BookOpen,
  pray: HandHeart,
  meditate: Wind,
  study: GraduationCap,
  gratitude: Gift,
  examen: Moon,
  rest: Coffee,
  serve: HeartHandshake,
  fast: UtensilsCrossed,
  share: MessageCircleHeart,
  memory: Brain,
  'whatever-true': Sparkles,
  'wind-down': BedDouble,
  'gratitude-body': Heart,
  'prayer-walk': Footprints,
  'digital-sabbath': PhoneOff,
  'money-moment': Coins,
  'relational-examen': Users,
  'after-sunday': Church,
};


function useViewport() {
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return size;
}

const minutesNow = () => {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
};

export default function RhythmClock() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { adjust?: boolean; from?: string } | null;
  const adjust = !!state?.adjust;
  // Back to where they came from: Home, or the Practices page
  const back = state?.from ?? '/dashboard';
  const reduce = useReducedMotion();
  const { period } = useTimePeriod();
  const { w, h } = useViewport();
  const narrow = w < 900;

  // ---- The day ----
  const [ids, setIds] = useState<string[]>(() => getRhythm());
  const [times, setTimes] = useState<Record<string, number>>(() => {
    const saved = getTimes();
    return Object.fromEntries(getRhythm().map(id => [id, timeOf(id, saved)]));
  });
  const [remind, setRemind] = useState(() => remindersOn());
  const [selected, setSelected] = useState<string | null>(null);
  const [phase, setPhase] = useState<'plan' | 'do'>('plan');

  const add = (id: string) => {
    setIds(x => [...x, id]);
    setTimes(t => ({ ...t, [id]: t[id] ?? DEFAULT_TIME[id] ?? 720 }));
    setSelected(id);
  };
  // Even the last one can come off: an empty day says so ("Nothing yet"), like Practices' Edit
  const remove = (id: string) => {
    setIds(x => x.filter(y => y !== id));
    setSelected(null);
  };
  // Any daily practice can join the day, in the order of the day
  const addable = PRACTICES.filter(p => p.cadence === 'daily' && !ids.includes(p.id)).sort((a, b) => timeOf(a.id, {}) - timeOf(b.id, {}));
  const move = (id: string, m: number) => setTimes(t => ({ ...t, [id]: snap(m) }));

  const save = () => {
    const ordered = [...ids].sort((a, b) => times[a] - times[b]);
    // Every day now (added here from the weekly lists, it comes out of them)
    setDaily(ordered);
    saveTimes(Object.fromEntries(ordered.map(id => [id, times[id]])));
    setRemindersOn(remind);
    if (remind && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => undefined);
  };

  // ---- Doing one ----
  const pick = useMemo(() => {
    // Nothing on the day yet: nothing to suggest
    if (phase !== 'do' || !ids.length) return null;
    const now = minutesNow();
    const exp = getExperience();
    // A hard season: something gentle, whatever the time
    if (exp.gentle) return suggestFirst(ids, period, exp);
    // Otherwise what's due now, or next today; late at night, Sophia's usual pick
    const soon = [...ids].filter(id => times[id] >= now - 60).sort((a, b) => times[a] - times[b])[0];
    if (soon) return { id: soon, why: times[soon] <= now ? `It’s ${formatTime(now)}: right on time.` : `It’s next on your day, at ${formatTime(times[soon])}. No need to wait for it.` };
    return suggestFirst(ids, period, exp);
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps
  const [done, setDone] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const finish = (id: string) => {
    setSelected(null);
    setDone(id);
    timers.current.push(
      window.setTimeout(() => {
        queueRhythmTour(id);
        navigate('/dashboard');
      }, reduce ? 1500 : 3800)
    );
  };
  const { begin, players } = usePracticeRunner(finish);
  const leave = () => {
    if (!adjust) queueRhythmTour(null);
    navigate(adjust ? back : '/dashboard');
  };
  // What comes next after the one they did
  const after = done ? [...ids].filter(id => id !== done && times[id] > (times[done] ?? 0)).sort((a, b) => times[a] - times[b])[0] : undefined;

  // ---- The dial ----
  const D = Math.round(narrow ? Math.min(w - 40, 460) : Math.min(560, h - 170, w * 0.4));
  const ringW = Math.round(D * 0.15);
  const c = D / 2;
  const rMid = c - ringW / 2;
  const dialRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ id: string; moved: boolean } | null>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  // Practices come in one by one when the clock first appears; ones added later, straight away
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    const t = window.setTimeout(() => setOpened(true), 1600);
    return () => window.clearTimeout(t);
  }, []);
  const timeFromPointer = (e: React.PointerEvent) => {
    const r = dialRef.current!.getBoundingClientRect();
    const dx = e.clientX - (r.left + r.width / 2);
    const dy = e.clientY - (r.top + r.height / 2);
    const a = Math.atan2(dx, -dy);
    return 720 + (a / (Math.PI * 2)) * 1440;
  };
  // Practices close in time would sit on top of each other: every other one of a close run steps inward
  const HANDLE = narrow ? 40 : 46;
  const lanes = useMemo(() => {
    const gap = (HANDLE / (2 * Math.PI * rMid)) * 1440;
    const out: Record<string, number> = {};
    let prev: string | null = null;
    for (const id of [...ids].sort((a, b) => times[a] - times[b])) {
      out[id] = prev && times[id] - times[prev] < gap && out[prev] === 0 ? 1 : 0;
      prev = id;
    }
    return out;
  }, [ids, times, rMid, HANDLE]);
  const now = minutesNow();
  const nowPos = at(now, c + 6, c);
  const shown = selected ?? dragging;
  const shownPractice = shown ? getPractice(shown) : undefined;
  const inPlan = phase === 'plan' && !done;

  const panelPractice = phase === 'do' && selected ? getPractice(selected) : undefined;

  return (
    <DarkModeContext.Provider value>
      <div className="fixed inset-0 overflow-y-auto overflow-x-hidden text-white" style={{ background: 'radial-gradient(ellipse at 70% 40%, #1f2a4f 0%, #121833 45%, #0a0e1f 100%)' }}>
        <div className={`mx-auto flex min-h-full max-w-[1400px] gap-6 px-5 pb-10 pt-6 sm:px-10 sm:pt-9 ${narrow ? 'flex-col' : 'items-center'}`}>
          {/* Words: what this is, Sophia, and the practice */}
          <div className={`flex flex-col ${narrow ? 'w-full' : 'w-[400px] shrink-0 self-center'}`}>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className={`${TYPE.label} text-white/70`}>{adjust ? 'Your practices' : 'Your daily practices'}</p>
                <h1 className={`${TYPE.display} mt-1`}>Your day with God</h1>
              </div>
              {narrow && (
                <button type="button" onClick={leave} className={`shrink-0 rounded-full bg-white/10 px-3.5 py-1.5 text-white/85 hover:bg-white/15 ${TYPE.small}`}>
                  {adjust ? 'Cancel' : 'Not now'}
                </button>
              )}
            </div>
            <p className={`${TYPE.bodyL} mt-2 text-white/80`}>
              {inPlan ? 'Place each practice where it fits in your day. Drag it around the clock; these become your times.' : 'Your times are set. Now let’s make a start.'}
            </p>

            <div className={`flex flex-col ${narrow ? 'mt-6' : 'mt-10'}`}>
              <AnimatePresence mode="wait">
                {done ? (
                  <motion.div key="done" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
                    <p className={TYPE.title}>{TASTES[done]?.done}</p>
                    <p className={`${TYPE.bodyL} mt-2 text-white/80`}>
                      {after ? `Next on your day: ${getPractice(after)?.name} at ${formatTime(times[after])}. ` : ''}Let me show you around Home.
                    </p>
                  </motion.div>
                ) : inPlan ? (
                  <Panel key="plan">
                    <SophiaLine>{!ids.length ? 'Let’s build your day.' : adjust ? 'Move anything you like.' : 'Here’s a day I’d suggest.'}</SophiaLine>
                    <p className={`${TYPE.body} mt-3 text-white/80`}>
                      {!ids.length ? 'Add a practice below, then drag it to when you’d really do it.' : adjust ? 'Drag a practice to a new time, add one, or take one off your day.' : 'Drag each one to when you’d really do it. Tap one to see it, or add another below.'}
                    </p>
                    {/* More practices */}
                    {addable.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {addable.map(p => (
                          <button key={p.id} type="button" onClick={() => add(p.id)} className={`flex items-center gap-1 rounded-full border border-white/20 px-3 py-1 text-white/80 transition-colors hover:border-white/50 hover:text-white ${TYPE.small}`}>
                            <Plus className="size-3.5" /> {p.name}
                          </button>
                        ))}
                      </div>
                    )}
                    <label className="mt-5 flex cursor-pointer items-center gap-3">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={remind}
                        onClick={() => setRemind(r => !r)}
                        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${remind ? 'bg-white' : 'bg-white/20'}`}
                      >
                        <span className={`absolute top-0.5 size-5 rounded-full transition-all ${remind ? 'left-[22px] bg-[#111]' : 'left-0.5 bg-white'}`} />
                      </button>
                      <span className={`${TYPE.body} text-white/85`}>Remind me at these times</span>
                    </label>
                    <p className={`${TYPE.small} mt-2 pl-14 text-white/60`}>Reminders appear while wholelicity is open.</p>
                    <div className="mt-5">
                      <PrimaryButton
                        // Nothing on the day yet: add one first (adjusting can still save an empty day)
                        disabled={!adjust && !ids.length}
                        onClick={() => {
                          save();
                          if (adjust) return navigate(back);
                          setSelected(null);
                          setPhase('do');
                        }}
                      >
                        {adjust ? 'Save my times' : 'These times work'} <ArrowRight className="size-4" />
                      </PrimaryButton>
                    </div>
                  </Panel>
                ) : panelPractice ? (
                  <Panel key={panelPractice.id} wide={panelPractice.id === 'scripture'}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className={`${TYPE.label} text-white/65`}>{formatTime(times[panelPractice.id])}</p>
                        <h2 className={`${TYPE.title} mt-0.5`}>{panelPractice.name}</h2>
                      </div>
                      <button type="button" onClick={() => setSelected(null)} className="rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Back to your day">
                        <X className="size-4" />
                      </button>
                    </div>
                    <p className={`${TYPE.bodyL} mt-2 text-white/85`}>{TASTES[panelPractice.id]?.line}</p>
                    <TasteFor
                      practice={panelPractice}
                      onBegin={() => {
                        // A study (beside the Bible) and meditation (the Meditate page) have their own pages: Home's practices tour waits for them there
                        if (panelPractice.id === 'study' || panelPractice.id === 'meditate') queueRhythmTour(null);
                        begin(panelPractice);
                      }}
                      onDone={() => finish(panelPractice.id)}
                    />
                  </Panel>
                ) : (
                  <Panel key="ask">
                    <SophiaLine>{pick ? 'Which would you like to do first?' : 'Your day is empty for now.'}</SophiaLine>
                    {!pick && <p className={`${TYPE.bodyL} mt-3 text-white/85`}>Add a practice to your day, and we can make a start.</p>}
                    {pick && (
                      <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                        I’d start with <span className="font-medium text-white">{getPractice(pick.id)?.name}</span>. {pick.why}
                      </p>
                    )}
                    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
                      {pick && (
                        <PrimaryButton onClick={() => setSelected(pick.id)}>
                          Start with {getPractice(pick.id)?.name} <ArrowRight className="size-4" />
                        </PrimaryButton>
                      )}
                      {pick && <span className={`${TYPE.small} text-white/60`}>or tap any on the clock</span>}
                    </div>
                    <button type="button" onClick={() => setPhase('plan')} className={`mt-4 flex items-center gap-1.5 text-white/60 hover:text-white ${TYPE.small}`}>
                      <ArrowLeft className="size-3.5" /> {pick ? 'Change the times' : 'Add a practice'}
                    </button>
                  </Panel>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* The clock */}
          <div className={`relative flex flex-1 flex-col items-center ${narrow ? 'order-first' : 'px-[120px]'}`}>
            {!narrow && (
              <button type="button" onClick={leave} className={`absolute right-0 top-0 rounded-full bg-white/10 px-4 py-2 text-white/85 hover:bg-white/15 ${TYPE.small}`}>
                {adjust ? 'Cancel' : 'Not now, take me Home'}
              </button>
            )}
            <motion.div
              ref={dialRef}
              className={`relative touch-none select-none ${narrow ? 'mt-14' : 'mt-12'}`}
              style={{ width: D, height: D }}
              initial={reduce ? false : { opacity: 0, scale: 0.94, rotate: -20 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 1.2, ease: [0.2, 0, 0.1, 1] }}
              onPointerMove={e => {
                if (!drag.current) return;
                drag.current.moved = true;
                move(drag.current.id, timeFromPointer(e));
              }}
              onPointerUp={() => {
                const d = drag.current;
                // A tap (no drag) shows it; tapping it again puts it away
                if (d && !d.moved) setSelected(s => (s === d.id ? null : d.id));
                drag.current = null;
                setDragging(null);
              }}
            >
              {/* The day's colors */}
              <div
                className="absolute inset-0 rounded-full"
                style={{
                  background: DAY_COLOURS,
                  WebkitMask: `radial-gradient(circle, transparent ${c - ringW}px, #000 ${c - ringW + 1}px)`,
                  mask: `radial-gradient(circle, transparent ${c - ringW}px, #000 ${c - ringW + 1}px)`,
                  boxShadow: '0 0 80px rgba(120,140,220,0.18)',
                }}
              />
              {/* Hours, and where they are now */}
              <svg className="pointer-events-none absolute inset-0 overflow-visible" width={D} height={D} aria-hidden>
                {Array.from({ length: 24 }, (_, i) => {
                  const a = at(i * 60, c - ringW - 4, c);
                  const b = at(i * 60, c - ringW - (i % 6 === 0 ? 14 : 8), c);
                  return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="rgba(255,255,255,0.35)" strokeWidth={i % 6 === 0 ? 1.5 : 1} />;
                })}
                {[
                  [0, 'Midnight'],
                  [360, '6 am'],
                  [720, 'Noon'],
                  [1080, '6 pm'],
                ].map(([m, label]) => {
                  const p = at(m as number, c - ringW - 30, c);
                  return (
                    <text key={label} x={p.x} y={p.y} textAnchor="middle" dominantBaseline="middle" fill="rgba(255,255,255,0.55)" fontSize={12} letterSpacing="0.08em">
                      {String(label).toUpperCase()}
                    </text>
                  );
                })}
                <circle cx={nowPos.x} cy={nowPos.y} r={4} fill="#fff" />
                <circle cx={nowPos.x} cy={nowPos.y} r={9} fill="none" stroke="rgba(255,255,255,0.5)" />
              </svg>
              {!narrow && (
                <span className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap ${TYPE.label} text-white/70`} style={{ left: at(now, c + 26, c).x, top: at(now, c + 26, c).y }}>
                  Now
                </span>
              )}

              {/* The middle: what they're looking at */}
              <div className="absolute flex flex-col items-center justify-center rounded-full text-center" style={{ inset: ringW + 14, background: 'radial-gradient(circle at 50% 35%, rgba(255,255,255,0.08), rgba(255,255,255,0.02))', border: '1px solid rgba(255,255,255,0.08)' }}>
                <AnimatePresence mode="wait">
                  {shownPractice ? (
                    <motion.div key={shownPractice.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} className="flex flex-col items-center px-6">
                      <p className={`${TYPE.label} text-white/60`}>{shownPractice.name}</p>
                      <p className="mt-1 font-playfair leading-none" style={{ fontSize: Math.round(D * 0.085) }}>
                        {formatTime(times[shownPractice.id])}
                      </p>
                      {!narrow && <p className={`${TYPE.small} mt-3 max-w-[240px] text-white/65`}>{TASTES[shownPractice.id]?.line}</p>}
                      {inPlan && (
                        <button type="button" onClick={() => remove(shownPractice.id)} className={`mt-3 text-white/55 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
                          Take it off my day
                        </button>
                      )}
                    </motion.div>
                  ) : (
                    <motion.div key="day" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center px-6">
                      <p className={`${TYPE.label} text-white/60`}>Your day</p>
                      <p className="mt-1 font-playfair leading-tight" style={{ fontSize: Math.round(D * 0.06) }}>
                        {ids.length ? `${ids.length} ${ids.length === 1 ? 'practice' : 'practices'}` : 'Nothing yet'}
                      </p>
                      <p className={`${TYPE.small} mt-2 text-white/60`}>{!ids.length ? 'Add a practice to your day' : inPlan ? 'Drag them around the clock' : `First at ${formatTime(Math.min(...ids.map(id => times[id])))}`}</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* The practices, on the ring */}
              {ids.map((id, i) => {
                const p = getPractice(id);
                if (!p) return null;
                const Icon = ICONS[id] ?? HandHeart;
                const pos = at(times[id], lanes[id] ? rMid - ringW * 0.42 : rMid, c);
                const label = at(times[id], c + 18, c);
                const right = label.x > c + 4;
                const isDone = done === id || (phase === 'do' && isPracticeDone(p));
                const on = shown === id;
                return (
                  <div key={id}>
                    <motion.button
                      type="button"
                      className={`absolute flex items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-white ${inPlan ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
                      style={{ width: HANDLE, height: HANDLE, left: pos.x - HANDLE / 2, top: pos.y - HANDLE / 2, background: isDone ? '#fff' : 'rgba(14,18,40,0.86)', color: isDone ? '#111' : '#fff', border: on ? '2.5px solid #fff' : '1.5px solid rgba(255,255,255,0.85)', boxShadow: on ? '0 0 0 7px rgba(14,18,40,0.35), 0 0 24px 6px rgba(255,255,255,0.55)' : '0 4px 14px rgba(0,0,0,0.35)', zIndex: on ? 3 : 2 }}
                      initial={reduce ? false : { scale: 0, opacity: 0 }}
                      animate={{ scale: done === id ? [1, 1.35, 1.1] : 1, opacity: 1 }}
                      transition={{ delay: reduce || opened ? 0 : 0.5 + i * 0.12, type: 'spring', stiffness: 260, damping: 20 }}
                      aria-label={`${p.name} at ${formatTime(times[id])}${inPlan ? '. Drag, or use the arrow keys, to change' : ''}`}
                      onPointerDown={e => {
                        if (done) return;
                        if (!inPlan) return setSelected(id);
                        (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                        drag.current = { id, moved: false };
                        setDragging(id);
                      }}
                      onPointerMove={e => {
                        if (drag.current?.id !== id) return;
                        drag.current.moved = true;
                        move(id, timeFromPointer(e));
                      }}
                      onKeyDown={e => {
                        if (!inPlan) return;
                        const step = { ArrowRight: 15, ArrowUp: 60, ArrowLeft: -15, ArrowDown: -60 }[e.key];
                        if (step) {
                          e.preventDefault();
                          setSelected(id);
                          move(id, times[id] + step);
                        } else if (e.key === 'Delete' || e.key === 'Backspace') remove(id);
                      }}
                    >
                      {isDone ? <Check className="size-5" strokeWidth={2.5} /> : <Icon className="size-5" strokeWidth={1.75} />}
                    </motion.button>
                    {!narrow && (
                      <span
                        className={`pointer-events-none absolute whitespace-nowrap ${TYPE.small} ${on ? 'text-white' : 'text-white/70'}`}
                        style={{ left: label.x, top: label.y, transform: `translate(${right ? '4px' : 'calc(-100% - 4px)'}, -50%)`, textAlign: right ? 'left' : 'right' }}
                      >
                        <span className="font-medium">{p.name}</span>
                        <span className="text-white/55"> · {formatTime(times[id])}</span>
                      </span>
                    )}
                  </div>
                );
              })}
            </motion.div>
          </div>
        </div>
      </div>
      {players}
    </DarkModeContext.Provider>
  );
}

/** The clock's old address (/rhythm): on to /practices/times, keeping what the link carried */
export function OldRhythmAddress() {
  const location = useLocation();
  return <Navigate to={`/practices/times${location.search}`} replace state={location.state} />;
}
