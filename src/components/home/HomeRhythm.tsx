import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useTimePeriod } from '@/lib/timeAwareness';
import { dateKey, getActivities, removeActivity } from '@/lib/activityLog';
import { formatDay, getActivePlan, getPlanDay, getTodayPlanDay, type PlanDayState } from '@/lib/readingPlan';
import { PRACTICES, checkIn, getPractice, getRhythm, isPracticeDone, orderForTime, type Practice } from '@/lib/today/practices';
import { askAgain, setPlace, weekItems, weekSuggestion, type WeekItem } from '@/lib/wholeness/plan';
import { JOURNEYS_EVENT } from '@/lib/wholeness/journeys';
import { WeekSuggestionBox } from '@/components/practices/WeekSuggestionBox';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { getGuidedPractice, type GuidedPractice } from '@/lib/today/guided';
import { formatTime, getTimes, nextUp, rhythmByTime, timeOf } from '@/lib/today/rhythmTimes';
import { firstPrayer } from '@/lib/home/firstSteps';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { Check } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

/** "Your practices": every day (in the order of their day), and this week, checked off as they go */
export function HomeRhythm({ theme, firstReading }: { theme: HomeTheme; firstReading?: { book: string; chapter: number } }) {
  const navigate = useNavigate();
  const { period } = useTimePeriod();
  const r = theme.rhythms;

  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    window.addEventListener('focus', refresh);
    window.addEventListener('home:progress', refresh);
    window.addEventListener(JOURNEYS_EVENT, refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('home:progress', refresh);
      window.removeEventListener(JOURNEYS_EVENT, refresh);
    };
  }, [refresh]);

  const [rhythmIds, setRhythmIds] = useState<string[]>(() => getRhythm());
  // Added from elsewhere (Practices, the weekly check-in): pick it up
  useEffect(() => {
    if (version) setRhythmIds(getRhythm());
  }, [version]);
  const [editing, setEditing] = useState(false);
  const [guided, setGuided] = useState<GuidedPractice | null>(null);

  // "Pray for one minute" on the Start here card opens the guided prayer here
  useEffect(() => {
    const onStart = (e: Event) => {
      const id = (e as CustomEvent<string>).detail;
      // The first prayer for someone new (src/lib/home/firstSteps.ts), or a guided practice
      const g = getGuidedPractice(id) ?? firstPrayer(id);
      if (g) setGuided(g);
    };
    window.addEventListener('home:start-practice', onStart);
    // "Build a daily rhythm" (where to begin): bring the card forward, open for choosing
    const onBuild = () => {
      const el = document.querySelector<HTMLElement>('[data-tour="rhythm-card"]');
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el?.animate([{ boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 0 3px rgba(255,255,255,0.4)' }, { boxShadow: '0 0 0 0 rgba(255,255,255,0)' }], { duration: 1400 });
      setEditing(true);
    };
    window.addEventListener('home:build-rhythm', onBuild);
    return () => {
      window.removeEventListener('home:start-practice', onStart);
      window.removeEventListener('home:build-rhythm', onBuild);
    };
  }, []);

  // Fade the list's top or bottom edge only when there's more to scroll that way
  const listRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ top: false, bottom: false });
  const updateFade = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const top = el.scrollTop > 2;
    const bottom = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setFade(f => (f.top === top && f.bottom === bottom ? f : { top, bottom }));
  }, []);
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    updateFade();
    const ro = new ResizeObserver(updateFade);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [updateFade, editing, rhythmIds]);
  const fadeMask = fade.top || fade.bottom
    ? (() => {
        const m = `linear-gradient(to bottom, ${fade.top ? 'transparent 0, #000 24px' : '#000 0'}, ${fade.bottom ? '#000 calc(100% - 56px), transparent calc(100% - 8px)' : '#000 100%'})`;
        return { maskImage: m, WebkitMaskImage: m };
      })()
    : undefined;

  const events = useMemo(() => getActivities(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const plan = useMemo(() => getActivePlan(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  // Today's plan day (a day finished today stays today's until tomorrow)
  const todayDay = plan ? getPlanDay(plan.planId, getTodayPlanDay(plan).day) : undefined;
  // With times set on the clock, their rhythm runs in the order of their day; otherwise by time of day
  const times = useMemo(() => getTimes(), [version, rhythmIds]); // eslint-disable-line react-hooks/exhaustive-deps
  const timed = Object.keys(times).length > 0;
  const practices = timed ? rhythmByTime(rhythmIds, times).map(x => getPractice(x.id)).filter((p): p is Practice => !!p) : orderForTime(rhythmIds, period);
  const next = useMemo(() => nextUp(rhythmIds, times), [version, rhythmIds, times]); // eslint-disable-line react-hooks/exhaustive-deps
  const doneCount = practices.filter(p => isPracticeDone(p, undefined, events)).length;
  // This week: journeys they're on, every-week practices, and what they chose for just this week
  const week = useMemo(() => weekItems(events), [version, events]); // eslint-disable-line react-hooks/exhaustive-deps
  const suggestion = useMemo(() => weekSuggestion(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const runner = usePracticeRunner(refresh);
  // A hard season: no counting
  const { gentle } = useExperience();

  const openReading = () => {
    if (!plan && firstReading) return navigate('/bible', { state: { initialReference: { book: firstReading.book, chapter: firstReading.chapter } } });
    if (!plan || !todayDay) return navigate('/reading');
    const first = todayDay.chapters[0];
    const planDay: PlanDayState = { planId: plan.planId, day: todayDay.day };
    navigate('/bible', { state: { initialReference: { book: first.book, chapter: first.chapter }, planDay } });
  };

  const startPractice = (p: Practice) => {
    if (p.kind === 'guided') return setGuided(getGuidedPractice(p.id) ?? null);
    if (p.kind === 'check') {
      if (isPracticeDone(p, undefined, events)) removeActivity(`checkin:${p.id}:${dateKey(new Date())}`);
      else checkIn(p);
      return refresh();
    }
    if (p.id === 'scripture') return openReading();
    if (p.id === 'meditate') return navigate('/meditate');
    if (p.id === 'study') {
      const first = todayDay?.chapters[0];
      // Guided study opens in the Bible's study pane, on today's reading
      return navigate('/bible', { state: { ...(first ? { initialReference: { book: first.book, chapter: first.chapter } } : {}), guided: {} } });
    }
    // Memory verses, a thought taken captive, a prayer walk: their own players
    runner.begin(p);
  };
  const startWeekItem = (item: WeekItem) => (item.kind === 'journey' ? navigate(`/practices/journey/${item.journey.id}`) : startPractice(item.practice));

  const detail = (p: Practice) => {
    const at = timed ? `${formatTime(timeOf(p.id, times))} · ` : '';
    return at + baseDetail(p);
  };
  const baseDetail = (p: Practice) => {
    // Any chapter read in the Bible counts; the plan's passage is the suggestion
    if (p.id === 'scripture') return todayDay ? `Day ${todayDay.day} · ${formatDay(todayDay)}` : firstReading ? `Your first reading · ${firstReading.book === 'Psalms' ? 'Psalm' : firstReading.book} ${firstReading.chapter}` : 'Any chapter of the Bible counts';
    return p.description;
  };

  const box = (on: boolean) => (
    <span className="mt-px flex size-[28px] shrink-0 items-center justify-center rounded-[8px] border" style={{ background: on ? r.boxOn : r.boxOff, borderColor: r.boxBorder }}>
      {on && <Check />}
    </span>
  );

  return (
    <section data-tour="rhythm-card" className="flex w-full flex-[0_1_auto] flex-col gap-6 overflow-hidden rounded-[28px] border p-8 lg:min-h-0" style={{ background: r.bg, borderColor: r.border, backdropFilter: 'blur(4px)', WebkitBackdropFilter: 'blur(4px)' }}>
      <div className="flex shrink-0 items-center justify-between gap-3">
        <p className={`${TYPE.label} text-white`}>
          YOUR PRACTICES
          {practices.length > 0 && !editing && !gentle && (
            <span className="font-normal normal-case tracking-normal" style={{ color: r.heading }}>
              {' '}
              · {doneCount} of {practices.length} today
            </span>
          )}
        </p>
        <span className="flex items-center gap-4">
          {!editing && (
            <button type="button" onClick={() => navigate('/rhythm', { state: { adjust: true } })} className={`font-medium text-white/75 hover:text-white ${TYPE.body}`}>
              Times
            </button>
          )}
          <button type="button" data-tour-id="rhythm-edit" onClick={() => setEditing(e => !e)} className={`font-medium text-white/75 hover:text-white ${TYPE.body}`}>
            {editing ? 'Done' : 'Edit'}
          </button>
        </span>
      </div>

      {/* The header stays put; the practices scroll under it, fading at the edges when there's more */}
      <div ref={listRef} onScroll={updateFade} className="home-scroll -mx-8 -mb-8 min-h-0 flex-1 overflow-y-auto px-8 pb-8" style={fadeMask}>
      {editing ? (
        <ul className="flex flex-col gap-4">
          <li className={`${TYPE.label} text-white/80`}>EVERY DAY</li>
          {PRACTICES.filter(p => p.cadence === 'daily' || rhythmIds.includes(p.id)).map(p => {
            const on = rhythmIds.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setPlace(p, on ? null : 'daily');
                    setRhythmIds(getRhythm());
                  }}
                  className="flex w-full items-start gap-3.5 text-left"
                >
                  {box(on)}
                  <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                    <span className={`font-medium ${TYPE.bodyL}`}>{p.name}</span>
                    <span className={`${TYPE.small} opacity-90`}>{p.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
          {week.some(i => i.kind === 'practice') && <li className={`mt-3 ${TYPE.label} text-white/80`}>THIS WEEK</li>}
          {week.flatMap(i =>
            i.kind === 'practice'
              ? [
                  <li key={i.practice.id}>
                    <button
                      type="button"
                      aria-pressed
                      onClick={() => {
                        setPlace(i.practice, null);
                        refresh();
                      }}
                      className="flex w-full items-start gap-3.5 text-left"
                    >
                      {box(true)}
                      <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                        <span className={`font-medium ${TYPE.bodyL}`}>{i.practice.name}</span>
                        <span className={`${TYPE.small} opacity-90`}>{i.place === 'weekly' ? 'Every week' : 'Just this week'}</span>
                      </span>
                    </button>
                  </li>,
                ]
              : []
          )}
          <li>
            <button type="button" onClick={() => navigate('/practices')} className={`flex items-center gap-1 font-medium text-white/75 hover:text-white ${TYPE.body}`}>
              Browse all practices <ChevronRight className="size-4" />
            </button>
          </li>
        </ul>
      ) : practices.length === 0 ? (
        <p className={`${TYPE.body} text-white/80`}>No daily practices yet. Tap Edit to choose a few.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {practices.map(p => {
            const done = isPracticeDone(p, undefined, events);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => startPractice(p)} className="group flex w-full items-start gap-3.5 text-left">
                  {box(done)}
                  <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                    <span className={`flex items-center gap-2 font-medium ${TYPE.bodyL} ${done ? 'opacity-70' : ''}`}>
                      {p.name}
                      {next?.id === p.id && !done && (
                        <span className={`rounded-full bg-white/15 px-2 py-px ${TYPE.label} font-semibold text-white/90`}>Next</span>
                      )}
                    </span>
                    <span className={`truncate ${TYPE.small} opacity-90`}>{detail(p)}</span>
                  </span>
                  {p.kind === 'check' ? (
                    <span className={`mt-0.5 shrink-0 text-white/60 group-hover:text-white ${TYPE.small}`}>{done ? 'Undo' : 'Mark done'}</span>
                  ) : (
                    !done && <ChevronRight className="mt-1 size-4 shrink-0 text-white/50 group-hover:text-white" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!editing && week.length > 0 && (
        <div className="mt-7 flex flex-col gap-4">
          <p className={`${TYPE.label} text-white/80`}>THIS WEEK</p>
          <ul className="flex flex-col gap-5">
            {week.map(item => {
              const id = item.kind === 'journey' ? `journey:${item.journey.id}` : item.practice.id;
              const name = item.kind === 'journey' ? item.journey.name : item.practice.name;
              const sub = item.kind === 'journey' ? item.status : item.done ? 'Done this week' : item.practice.description;
              return (
                <li key={id}>
                  <button type="button" onClick={() => startWeekItem(item)} className="group flex w-full items-start gap-3.5 text-left">
                    {box(item.done)}
                    <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                      <span className={`font-medium ${TYPE.bodyL} ${item.done ? 'opacity-70' : ''}`}>{name}</span>
                      <span className={`truncate ${TYPE.small} opacity-90`}>{sub}</span>
                    </span>
                    {!item.done && <ChevronRight className="mt-1 size-4 shrink-0 text-white/50 group-hover:text-white" />}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {!editing && (
        <div className="mt-7">
          <WeekSuggestionBox tone="home" version={version} onDone={refresh} />
          {suggestion?.status !== 'pending' && (
            <button type="button" onClick={() => (askAgain(), refresh())} className={`flex items-center gap-1 font-medium text-white/70 hover:text-white ${TYPE.small}`}>
              {suggestion?.status === 'accepted' ? 'Ask Sophia for more' : 'Ask Sophia for this week'} <ChevronRight className="size-4" />
            </button>
          )}
        </div>
      )}
      </div>
      {createPortal(runner.players, document.body)}

      {/* Portal: the Home canvas is scaled, so the full-screen player renders outside it */}
      {createPortal(
        <AnimatePresence>
          {guided && (
            <GuidedPracticePlayer
              key={guided.id}
              practice={guided}
              onClose={() => {
                setGuided(null);
                refresh();
                window.dispatchEvent(new Event('home:progress'));
              }}
            />
          )}
        </AnimatePresence>,
        document.body
      )}
    </section>
  );
}
