// ============ Read through the Bible: the story you're stepping into ============
//
// Where "Read through the Bible" leads. First the whole story in nine moments, then three ways to
// walk through it (each drawn as a path through the story), a pace, a time of day (the same dial as
// the rhythm clock), and Day 1, read right here. Then Home, with the tour starting on today's reading.

import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { DarkModeContext } from '@/components/layout/DarkModeContext';
import { TYPE } from '@/components/home/homeTheme';
import { Panel, PrimaryButton, SophiaLine, TasteFor } from '@/components/rhythm/PracticeTaste';
import { TimeDial } from '@/components/rhythm/TimeDial';
import { getExperience } from '@/lib/experience';
import { getQuizData } from '@/lib/onboardingState';
import { personaFor } from '@/lib/home/beginner';
import { availablePlans, choosePlan, formatDay, getActivePlan, getPlanDay, getTodayPlanDay, READING_PLANS, type ReadingPlanId } from '@/lib/readingPlan';
import { BIG_STORY, DAY_ONE, STORY_MOMENTS, momentOf } from '@/lib/reading/bigStory';
import { PACES, lengthAt, planPath, queueReadingTour, suggestPlan } from '@/lib/reading/readingStart';
import { getPractice, getRhythm, saveRhythm } from '@/lib/today/practices';
import { formatTime, getTimes, remindersOn, saveTimes, setRemindersOn, timeOf } from '@/lib/today/rhythmTimes';

type Phase = 'story' | 'plan' | 'pace' | 'time' | 'read';

function useWidth() {
  const [w, setW] = useState(() => window.innerWidth);
  useEffect(() => {
    const on = () => setW(window.innerWidth);
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return w;
}

const QUICK_TIMES = [
  { label: 'Early morning', m: 6 * 60 + 30 },
  { label: 'Morning', m: 7 * 60 + 30 },
  { label: 'Lunch', m: 12 * 60 + 30 },
  { label: 'Evening', m: 20 * 60 },
  { label: 'Before bed', m: 22 * 60 },
];

export default function ReadingStart() {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const width = useWidth();
  const narrow = width < 760;
  const exp = useMemo(() => getExperience(), []);
  const persona = personaFor(getQuizData()?.spiritualBackground);

  const [phase, setPhase] = useState<Phase>('story');
  const [i, setI] = useState(0);
  const moment = STORY_MOMENTS[i];
  const last = STORY_MOMENTS.length - 1;

  // ---- The story ----
  const step = (d: number) => setI(x => Math.max(0, Math.min(last, x + d)));
  const wheelAt = useRef(0);
  const swipe = useRef<number | null>(null);
  useEffect(() => {
    if (phase !== 'story') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        if (i === last) setPhase('plan');
        else step(1);
      }
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ---- The plan ----
  const pick = useMemo(() => suggestPlan(persona, exp), [persona, exp]);
  const plans = availablePlans();
  const [planId, setPlanId] = useState<ReadingPlanId>(() => (plans.some(p => p.id === pick.id) ? pick.id : plans[0].id));
  const [pace, setPace] = useState(exp.gentle ? 1 : 3);
  const [time, setTime] = useState(() => timeOf('scripture', getTimes()));
  const [remind, setRemind] = useState(() => remindersOn());

  const begin = () => {
    choosePlan(planId, planId === 'story' ? undefined : pace);
    // Their reading has a time in their rhythm (and a reminder if they like)
    const rhythm = getRhythm();
    if (!rhythm.includes('scripture')) saveRhythm(['scripture', ...rhythm]);
    saveTimes({ ...getTimes(), scripture: time });
    setRemindersOn(remind);
    if (remind && 'Notification' in window && Notification.permission === 'default') Notification.requestPermission().catch(() => undefined);
    setPhase('read');
  };

  // ---- Day 1 ----
  const [done, setDone] = useState(false);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(window.clearTimeout), []);
  const today = useMemo(() => {
    if (phase !== 'read') return null;
    const p = getActivePlan();
    if (!p) return null;
    const { day } = getTodayPlanDay(p);
    const reading = getPlanDay(p.planId, day);
    const story = p.planId === 'story' ? BIG_STORY[day - 1] : undefined;
    const guide = story
      ? { title: story.title, about: STORY_MOMENTS[momentOf(story.book, story.chapter)].line, lookFor: story.lookFor }
      : day === 1
        ? DAY_ONE
        : null;
    const next = getPlanDay(p.planId, day + 1);
    const nextStory = p.planId === 'story' ? BIG_STORY[day] : undefined;
    return { day, reading, guide, next: next ? (nextStory ? `Day ${day + 1}, “${nextStory.title}” (${formatDay(next)}),` : `Day ${day + 1} (${formatDay(next)})`) : null };
  }, [phase]);
  const finish = () => {
    setDone(true);
    timers.current.push(
      window.setTimeout(() => {
        queueReadingTour(true);
        navigate('/dashboard');
      }, reduce ? 1500 : 4000)
    );
  };
  const leave = () => {
    queueReadingTour(false);
    navigate('/dashboard');
  };

  // The scene behind everything: the moment's sky, or the last moment's once the story is told
  const scene = phase === 'story' ? moment : STORY_MOMENTS[last];

  return (
    <DarkModeContext.Provider value>
      <div className="fixed inset-0 overflow-y-auto overflow-x-hidden text-white">
        <AnimatePresence initial={false}>
          <motion.div
            key={scene.id}
            className="fixed inset-0"
            style={{ background: `linear-gradient(to bottom, ${scene.sky[0]} 0%, ${scene.sky[0]} 25%, ${scene.sky[1]} 100%)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 1.1 }}
          />
        </AnimatePresence>
        {/* The moment's light */}
        <motion.div
          className="pointer-events-none fixed left-1/2 top-[38%] size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl"
          animate={{ background: `radial-gradient(circle, ${scene.glow}66, ${scene.glow}00 65%)`, scale: reduce ? 1 : [1, 1.06, 1] }}
          transition={{ background: { duration: 1.1 }, scale: { duration: 7, repeat: Infinity, ease: 'easeInOut' } }}
        />
        <div className="pointer-events-none fixed inset-0 bg-black/25" />

        <div className="relative mx-auto flex min-h-full max-w-[1100px] flex-col px-5 pb-8 pt-6 sm:px-10 sm:pt-9">
          <header className="flex items-start justify-between gap-4" style={{ textShadow: '0 1px 14px rgba(0,0,0,0.35)' }}>
            <p className={`${TYPE.label} text-white/80`}>Read through the Bible</p>
            <button type="button" onClick={leave} className={`shrink-0 rounded-full bg-black/25 px-4 py-2 text-white/85 backdrop-blur-md transition-colors hover:bg-black/35 hover:text-white ${TYPE.small}`}>
              Not now, take me Home
            </button>
          </header>

          <AnimatePresence mode="wait">
            {/* ---------- The story in nine moments ---------- */}
            {phase === 'story' && (
              <motion.section
                key="story"
                exit={{ opacity: 0 }}
                className="flex flex-1 flex-col"
                onWheel={e => {
                  const now = Date.now();
                  if (now - wheelAt.current < 750 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 25) return;
                  wheelAt.current = now;
                  step(e.deltaY + e.deltaX > 0 ? 1 : -1);
                }}
                onPointerDown={e => (swipe.current = e.clientX)}
                onPointerUp={e => {
                  if (swipe.current === null) return;
                  const dx = e.clientX - swipe.current;
                  swipe.current = null;
                  if (Math.abs(dx) > 60) step(dx < 0 ? 1 : -1);
                }}
              >
                <div className="flex flex-1 flex-col items-center justify-center py-10 text-center" style={{ textShadow: '0 2px 24px rgba(0,0,0,0.35)' }}>
                  <AnimatePresence mode="wait">
                    <motion.div key={moment.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: reduce ? 0 : 0.6 }} className="flex max-w-[680px] flex-col items-center">
                      {i === 0 && <p className={`${TYPE.bodyL} mb-6 text-white/85`}>The Bible is one big story. Here it is in nine moments.</p>}
                      <p className={`${TYPE.label} text-white/70`}>
                        {i + 1} of {STORY_MOMENTS.length}
                      </p>
                      <h1 className={`mt-3 font-playfair leading-[1.05] tracking-[-0.5px] ${narrow ? 'text-[40px]' : 'text-[64px]'}`}>{moment.title}</h1>
                      <p className={`mt-5 text-white/90 ${narrow ? 'text-[17px]' : 'text-[21px]'} leading-relaxed`}>{moment.line}</p>
                      <p className={`${TYPE.label} mt-6 text-white/60`}>{moment.told}</p>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* The whole story, as a line */}
                <div className="mx-auto w-full max-w-[760px]">
                  <div className="relative flex items-center justify-between">
                    <div className="absolute inset-x-[7px] top-1/2 h-px -translate-y-1/2 bg-white/25" />
                    <motion.div className="absolute left-[7px] top-1/2 h-px -translate-y-1/2 bg-white" animate={{ width: `calc(${(i / last) * 100}% - ${(i / last) * 14}px)` }} transition={{ duration: reduce ? 0 : 0.6 }} />
                    {STORY_MOMENTS.map((m, n) => (
                      <button key={m.id} type="button" onClick={() => setI(n)} aria-label={`${n + 1}. ${m.title}`} aria-current={n === i} className="relative flex size-[15px] items-center justify-center">
                        <span className={`rounded-full transition-all ${n === i ? 'size-[15px] bg-white shadow-[0_0_14px_4px_rgba(255,255,255,0.5)]' : n < i ? 'size-[9px] bg-white' : 'size-[9px] bg-white/35'}`} />
                      </button>
                    ))}
                  </div>
                  <div className="mt-6 flex items-center justify-between gap-3">
                    <button type="button" onClick={() => step(-1)} disabled={i === 0} className={`flex items-center gap-1.5 text-white/70 transition-opacity hover:text-white disabled:opacity-0 ${TYPE.body}`}>
                      <ArrowLeft className="size-4" /> Back
                    </button>
                    {i < last ? (
                      <div className="flex items-center gap-5">
                        <button type="button" onClick={() => setPhase('plan')} className={`text-white/55 underline-offset-4 hover:text-white hover:underline ${TYPE.small}`}>
                          Skip the story
                        </button>
                        <PrimaryButton onClick={() => step(1)}>
                          Next <ArrowRight className="size-4" />
                        </PrimaryButton>
                      </div>
                    ) : (
                      <PrimaryButton onClick={() => setPhase('plan')}>
                        Choose how to read it <ArrowRight className="size-4" />
                      </PrimaryButton>
                    )}
                  </div>
                </div>
              </motion.section>
            )}

            {/* ---------- Three ways through ---------- */}
            {phase === 'plan' && (
              <motion.section key="plan" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center gap-6 pt-8">
                <Panel wide>
                  <SophiaLine>How would you like to walk through it?</SophiaLine>
                  <p className={`${TYPE.bodyL} mt-3 text-white/85`}>
                    I’d suggest <span className="font-medium text-white">{READING_PLANS.find(p => p.id === pick.id)?.name}</span>. {pick.why}
                  </p>
                </Panel>
                <div className={`grid w-full max-w-[980px] gap-4 ${narrow ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {plans.map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPlanId(p.id)}
                      aria-pressed={planId === p.id}
                      className={`flex flex-col rounded-[24px] border p-5 text-left transition-colors ${planId === p.id ? 'border-white bg-white/15' : 'border-white/15 bg-black/25 hover:border-white/40'}`}
                      style={{ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}
                    >
                      <span className="flex items-center justify-between gap-2">
                        <span className="font-playfair text-[22px] leading-tight">{p.name}</span>
                        {p.id === pick.id && <span className={`rounded-full bg-white/90 px-2 py-0.5 ${TYPE.label} text-[#111]`}>Suits you</span>}
                      </span>
                      <PlanPathArt planId={p.id} on={planId === p.id} />
                      <span className={`${TYPE.small} text-white/75`}>{p.description}</span>
                      <span className={`${TYPE.small} mt-3 font-medium text-white`}>{p.id === 'story' ? '30 days · about 5 minutes a day' : 'The whole Bible · you choose the pace'}</span>
                    </button>
                  ))}
                </div>
                <div className="flex w-full max-w-[980px] items-center justify-between">
                  <button type="button" onClick={() => setPhase('story')} className={`flex items-center gap-1.5 text-white/70 hover:text-white ${TYPE.body}`}>
                    <ArrowLeft className="size-4" /> The story
                  </button>
                  <PrimaryButton onClick={() => setPhase(planId === 'story' ? 'time' : 'pace')}>
                    Continue <ArrowRight className="size-4" />
                  </PrimaryButton>
                </div>
              </motion.section>
            )}

            {/* ---------- A pace ---------- */}
            {phase === 'pace' && (
              <motion.section key="pace" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center gap-6 pt-8">
                <Panel wide>
                  <SophiaLine>How much time do you have most days?</SophiaLine>
                  <p className={`${TYPE.bodyL} mt-3 text-white/85`}>There are no dates or deadlines. Miss a day and you simply pick up where you left off.</p>
                </Panel>
                <div role="radiogroup" aria-label="Your pace" className={`grid w-full max-w-[980px] gap-4 ${narrow ? 'grid-cols-1' : 'grid-cols-3'}`}>
                  {PACES.map(p => (
                    <button
                      key={p.chapters}
                      type="button"
                      role="radio"
                      aria-checked={pace === p.chapters}
                      onClick={() => setPace(p.chapters)}
                      className={`flex flex-col gap-1 rounded-[24px] border p-5 text-left transition-colors ${pace === p.chapters ? 'border-white bg-white/15' : 'border-white/15 bg-black/25 hover:border-white/40'}`}
                      style={{ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)' }}
                    >
                      <span className="font-playfair text-[22px] leading-tight">{p.minutes}</span>
                      <span className={`${TYPE.small} text-white/75`}>
                        {p.chapters} {p.chapters === 1 ? 'chapter' : 'chapters'} a day
                        {/* No counting in a hard season */}
                        {!exp.gentle && ` · the whole Bible in ${lengthAt(planId, p.chapters)}`}
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex w-full max-w-[980px] items-center justify-between">
                  <button type="button" onClick={() => setPhase('plan')} className={`flex items-center gap-1.5 text-white/70 hover:text-white ${TYPE.body}`}>
                    <ArrowLeft className="size-4" /> The plans
                  </button>
                  <PrimaryButton onClick={() => setPhase('time')}>
                    Continue <ArrowRight className="size-4" />
                  </PrimaryButton>
                </div>
              </motion.section>
            )}

            {/* ---------- A time ---------- */}
            {phase === 'time' && (
              <motion.section key="time" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className={`flex flex-1 gap-8 pt-8 ${narrow ? 'flex-col items-center' : 'items-center justify-center'}`}>
                <div className="w-full max-w-[460px]">
                  <Panel>
                    <SophiaLine>When will you read?</SophiaLine>
                    <p className={`${TYPE.body} mt-3 text-white/80`}>Pick a time that’s usually quiet. It becomes Read Scripture’s time in your daily rhythm.</p>
                    <div className="mt-4 flex flex-wrap gap-2">
                      {QUICK_TIMES.map(q => (
                        <button key={q.label} type="button" onClick={() => setTime(q.m)} aria-pressed={time === q.m} className={`rounded-full border px-3 py-1 transition-colors ${TYPE.small} ${time === q.m ? 'border-white bg-white text-[#111]' : 'border-white/25 text-white/80 hover:border-white/50'}`}>
                          {q.label} · {formatTime(q.m)}
                        </button>
                      ))}
                    </div>
                    <label className="mt-5 flex cursor-pointer items-center gap-3">
                      <button type="button" role="switch" aria-checked={remind} onClick={() => setRemind(r => !r)} className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${remind ? 'bg-white' : 'bg-white/20'}`}>
                        <span className={`absolute top-0.5 size-5 rounded-full transition-all ${remind ? 'left-[22px] bg-[#111]' : 'left-0.5 bg-white'}`} />
                      </button>
                      <span className={`${TYPE.body} text-white/85`}>Remind me at this time</span>
                    </label>
                    <div className="mt-5 flex items-center justify-between gap-3">
                      <button type="button" onClick={() => setPhase(planId === 'story' ? 'plan' : 'pace')} className={`flex items-center gap-1.5 text-white/70 hover:text-white ${TYPE.body}`}>
                        <ArrowLeft className="size-4" /> Back
                      </button>
                      <PrimaryButton onClick={begin}>
                        Read Day 1 now <ArrowRight className="size-4" />
                      </PrimaryButton>
                    </div>
                  </Panel>
                </div>
                {/* Phones: the dial first, so it's seen before the button */}
                <div className={narrow ? 'order-first' : ''}>
                  <TimeDial value={time} onChange={setTime} size={narrow ? Math.min(width - 60, 300) : 340} />
                </div>
              </motion.section>
            )}

            {/* ---------- Day 1, right here ---------- */}
            {phase === 'read' && today && (
              <motion.section key="read" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex flex-1 flex-col items-center gap-6 pt-8">
                {done ? (
                  <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-[12vh] max-w-[560px] text-center" style={{ textShadow: '0 2px 20px rgba(0,0,0,0.4)' }}>
                    <span className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full bg-white text-[#111]">
                      <Check className="size-7" strokeWidth={2.5} />
                    </span>
                    <p className={TYPE.display}>Day {today.day} is done.</p>
                    <p className={`${TYPE.bodyL} mt-3 text-white/90`}>
                      {today.next ? `${today.next} will be waiting for you tomorrow at ${formatTime(time)}. ` : ''}Let me show you around Home.
                    </p>
                  </motion.div>
                ) : (
                  <Panel wide>
                    <p className={`${TYPE.label} text-white/65`}>
                      Day {today.day}
                      {today.reading ? ` · ${formatDay(today.reading)}` : ''}
                    </p>
                    {today.guide && (
                      <>
                        <h2 className={`${TYPE.title} mt-1`}>{today.guide.title}</h2>
                        <p className={`${TYPE.bodyL} mt-2 text-white/85`}>{today.guide.about}</p>
                        <p className={`${TYPE.body} mt-3 text-white/85`}>
                          <span className="font-medium text-white">Look for: </span>
                          {today.guide.lookFor}
                        </p>
                      </>
                    )}
                    <TasteFor practice={getPractice('scripture')!} onBegin={() => undefined} onDone={finish} hideLabel />
                  </Panel>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </div>
    </DarkModeContext.Provider>
  );
}

/** A plan's path through the story: nine columns (the moments), read from top to bottom */
function PlanPathArt({ planId, on }: { planId: ReadingPlanId; on: boolean }) {
  const W = 260;
  const H = 84;
  const pts = useMemo(() => {
    let path = planPath(planId);
    // In time order by definition: the poetry and prophets fold into the story as it goes
    if (planId === 'chronological') path = path.reduce<number[]>((acc, m) => (acc.length && m < acc[acc.length - 1] ? acc : [...acc, m]), []);
    const cols = STORY_MOMENTS.length - 1;
    return path.map((m, n) => ({ x: 8 + (m / cols) * (W - 16), y: 8 + (n / Math.max(1, path.length - 1)) * (H - 16) }));
  }, [planId]);
  return (
    <span className="my-4 flex flex-col gap-1">
    <svg viewBox={`0 0 ${W} ${H}`} className="h-[84px] w-full" aria-hidden>
      {STORY_MOMENTS.map((m, n) => {
        const x = 8 + (n / (STORY_MOMENTS.length - 1)) * (W - 16);
        return <line key={m.id} x1={x} y1={4} x2={x} y2={H - 4} stroke="rgba(255,255,255,0.12)" />;
      })}
      <polyline points={pts.map(p => `${p.x},${p.y}`).join(' ')} fill="none" stroke={on ? '#fff' : 'rgba(255,255,255,0.7)'} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      {planId === 'story' && pts.map((p, n) => <circle key={n} cx={p.x} cy={p.y} r={2.6} fill="#fff" />)}
    </svg>
    {/* The story runs left to right; the plan reads top to bottom */}
    <span className="relative h-4 text-[10.5px] uppercase tracking-[0.08em] text-white/45">
      <span className="absolute left-0">Creation</span>
      <span className="absolute right-0">New creation</span>
    </span>
    </span>
  );
}
