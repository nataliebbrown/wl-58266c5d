import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useExperience } from '@/lib/experience';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useTimePeriod } from '@/lib/timeAwareness';
import { dateKey, getActivities, removeActivity } from '@/lib/activityLog';
import { formatDay, getActivePlan, getPlanDay, getTodayPlanDay, type PlanDayState } from '@/lib/readingPlan';
import { PRACTICES, checkIn, getRhythm, isPracticeDone, orderForTime, saveRhythm, type Practice } from '@/lib/today/practices';
import { getGuidedPractice, type GuidedPractice } from '@/lib/today/guided';
import { PlantArt } from '@/components/rhythm/PlantArt';
import { STAGE_WORDS, growthOf, plantFor, reachOf } from '@/lib/today/garden';
import { GuidedPracticePlayer } from '@/components/today/GuidedPracticePlayer';
import { Check } from './homeIcons';
import { TYPE, type HomeTheme } from './homeTheme';

/** "Your rhythm": the practices you have chosen, checked off through the day */
export function HomeRhythm({ theme, firstReading }: { theme: HomeTheme; firstReading?: { book: string; chapter: number } }) {
  const navigate = useNavigate();
  const { period } = useTimePeriod();
  const r = theme.rhythms;

  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    window.addEventListener('focus', refresh);
    window.addEventListener('home:progress', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      window.removeEventListener('home:progress', refresh);
    };
  }, [refresh]);

  const [rhythmIds, setRhythmIds] = useState<string[]>(() => getRhythm());
  const [editing, setEditing] = useState(false);
  const [guided, setGuided] = useState<GuidedPractice | null>(null);

  // "Pray for one minute" on the Start here card opens the guided prayer here
  useEffect(() => {
    const onStart = (e: Event) => {
      const g = getGuidedPractice((e as CustomEvent<string>).detail);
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
  const practices = orderForTime(rhythmIds, period);
  const doneCount = practices.filter(p => isPracticeDone(p, undefined, events)).length;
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
  };

  const detail = (p: Practice) => {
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
          YOUR RHYTHM
          {practices.length > 0 && !editing && !gentle && (
            <span className="font-normal normal-case tracking-normal" style={{ color: r.heading }}>
              {' '}
              · {doneCount} of {practices.length} today
            </span>
          )}
        </p>
        <button type="button" data-tour-id="rhythm-edit" onClick={() => setEditing(e => !e)} className={`font-medium text-white/75 hover:text-white ${TYPE.body}`}>
          {editing ? 'Done' : 'Edit'}
        </button>
      </div>

      {/* Their garden: a plant for each practice, grown with the days they've come (nothing wilts) */}
      {!editing && practices.length > 0 && (
        <div data-tour-id="rhythm-garden" className="-mx-2 -my-1 flex shrink-0 items-end justify-around rounded-2xl px-2 pt-2" style={{ background: 'linear-gradient(to bottom, transparent 55%, rgba(74,53,38,0.28))' }}>
          {practices.map((p, _i, all) => {
            const g = growthOf(p.id, events);
            // Only as tall as the tallest plant needs
            const crop = Math.max(...all.map(x => reachOf(growthOf(x.id, events).stage)));
            const plant = plantFor(p.id);
            const words = `${p.name} · ${plant.name}: ${STAGE_WORDS[g.stage].toLowerCase()}${gentle || !g.days ? '' : ` (${g.days} ${g.days === 1 ? 'day' : 'days'})`}`;
            return (
              <span key={p.id} title={words}>
                <PlantArt plant={plant} stage={g.stage} size={104} crop={crop} title={words} />
              </span>
            );
          })}
        </div>
      )}

      {/* The header stays put; the practices scroll under it, fading at the edges when there's more */}
      <div ref={listRef} onScroll={updateFade} className="home-scroll -mx-8 -mb-8 min-h-0 flex-1 overflow-y-auto px-8 pb-8" style={fadeMask}>
      {editing ? (
        <ul className="flex flex-col gap-4">
          {PRACTICES.map(p => {
            const on = rhythmIds.includes(p.id);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    const next = on ? rhythmIds.filter(id => id !== p.id) : [...rhythmIds, p.id];
                    setRhythmIds(next);
                    saveRhythm(next);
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
        </ul>
      ) : practices.length === 0 ? (
        <p className={`${TYPE.body} text-white/80`}>Your rhythm is empty. Tap Edit to choose a few practices.</p>
      ) : (
        <ul className="flex flex-col gap-5">
          {practices.map(p => {
            const done = isPracticeDone(p, undefined, events);
            return (
              <li key={p.id}>
                <button type="button" onClick={() => startPractice(p)} className="group flex w-full items-start gap-3.5 text-left">
                  {box(done)}
                  <span className="flex min-w-0 flex-1 flex-col gap-px text-white">
                    <span className={`font-medium ${TYPE.bodyL} ${done ? 'opacity-70' : ''}`}>{p.name}</span>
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
      </div>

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
