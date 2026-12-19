// ============ Practices ============
//
// Your practices first, the same as Home's card: Sophia's suggestion for the week (until it's
// answered), every day, and this week. Then a slim card into Scripture meditation, journeys as
// cards, and every practice one part of life at a time, each with a + to add it just this week,
// every week or every day. "Times" opens the clock: your day with God.

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Clock, Wind, X } from 'lucide-react';
import { breathTarget } from '@/lib/today/practiceContent';
import { dateKey, getActivities, removeActivity } from '@/lib/activityLog';
import { PRACTICES, checkIn, getPractice, getRhythm, isDoneThisWeek, isPracticeDone, orderForTime, type Practice } from '@/lib/today/practices';
import { useTimePeriod } from '@/lib/timeAwareness';
import { getTimes, rhythmByTime } from '@/lib/today/rhythmTimes';
import { askAgain, focusLabel, journeyStatus, removeJourneyThisWeek, setPlace, weekItems, weekSuggestion, type WeekItem } from '@/lib/wholeness/plan';
import { PlaceMenu } from '@/components/practices/PlaceMenu';
import { WeekSuggestionBox } from '@/components/practices/WeekSuggestionBox';
import { AREAS, LIVE_WHOLE, type AreaId } from '@/lib/wholeness/areas';
import { WHOLENESS_EVENT, currentFocus } from '@/lib/wholeness/weekly';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { JOURNEYS, JOURNEYS_EVENT, journeyState, stopJourney } from '@/lib/wholeness/journeys';
import type { Journey } from '@/lib/wholeness/types';


// Before a fast is marked: a brief word for those who shouldn't go without food
const FAST_NOTE = 'If you’re pregnant, diabetic, have had an eating disorder, or take medication with food, fast from something other than food.';

// The line under the area chips
const areaLine = (area: AreaId) => (area === 'god' ? 'Where everything begins.' : AREAS[area].example + '.');

export default function Practices() {
  const navigate = useNavigate();
  const [version, setVersion] = useState(0);
  const refresh = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    window.addEventListener(WHOLENESS_EVENT, refresh);
    window.addEventListener('home:progress', refresh);
    window.addEventListener(JOURNEYS_EVENT, refresh);
    return () => {
      window.removeEventListener(JOURNEYS_EVENT, refresh);
      window.removeEventListener(WHOLENESS_EVENT, refresh);
      window.removeEventListener('home:progress', refresh);
    };
  }, [refresh]);
  const { begin, players } = usePracticeRunner(refresh);
  const events = useMemo(() => getActivities(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const focus = useMemo(() => currentFocus(), [version]); // eslint-disable-line react-hooks/exhaustive-deps
  const today = useMemo(() => breathTarget(), []);

  // Fast, Rest, Share: tapping marks them done, and tapping again undoes it (as on Home). A fast
  // shows a brief health note first.
  const [fastNote, setFastNote] = useState<string | null>(null);
  const doneToday = (p: Practice) => isPracticeDone(p, undefined, events);
  const toggleCheck = (p: Practice, where: string) => {
    if (doneToday(p)) removeActivity(`checkin:${p.id}:${dateKey(new Date())}`);
    else if (p.id === 'fast' && fastNote !== where) return setFastNote(where);
    else checkIn(p);
    setFastNote(null);
    refresh();
    window.dispatchEvent(new Event('home:progress'));
  };
  const markLabel = (p: Practice) => (doneToday(p) ? 'Done ✓ Undo' : 'Mark done');
  const note = (where: string) =>
    fastNote === where && (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 pb-3 pl-12 text-[13px] leading-relaxed text-foreground/60" data-testid="fast-note">
        <span className="min-w-0 flex-1 basis-60">{FAST_NOTE}</span>
        <button type="button" onClick={() => toggleCheck(getPractice('fast')!, where)} className="shrink-0 rounded-full bg-foreground px-3 py-1 font-medium text-background hover:opacity-90">
          Mark done
        </button>
        <button type="button" onClick={() => setFastNote(null)} className="shrink-0 text-foreground/50 hover:text-foreground">
          Not now
        </button>
      </div>
    );
  const start = (p: Practice, where = p.id) => (p.id === 'scripture' ? navigate('/reading') : p.kind === 'check' ? toggleCheck(p, where) : begin(p));
  const of = (area: AreaId) => PRACTICES.filter(p => p.area === area);
  const { period } = useTimePeriod();

  // Your practices: the same lists as Home's card
  const daily = useMemo(() => {
    const ids = getRhythm();
    const times = getTimes();
    return Object.keys(times).length ? rhythmByTime(ids, times).map(x => getPractice(x.id)).filter((p): p is Practice => !!p) : orderForTime(ids, period);
  }, [version, period]); // eslint-disable-line react-hooks/exhaustive-deps
  const week = useMemo(() => weekItems(events), [version, events]); // eslint-disable-line react-hooks/exhaustive-deps
  const suggestion = useMemo(() => weekSuggestion(), [version]); // eslint-disable-line react-hooks/exhaustive-deps

  // All practices: one area at a time, opening on their focus
  const [area, setArea] = useState<AreaId>(() => focus ?? 'god');
  const [open, setOpen] = useState<string | null>(null);
  const listed = of(area);

  // Journeys: those under way first
  const journeys = useMemo(() => {
    const rank = (j: Journey) => ({ underway: 0, new: 1, redirected: 2, finished: 2 })[journeyState(j)];
    return [...JOURNEYS].sort((a, b) => rank(a) - rank(b));
  }, [version]); // eslint-disable-line react-hooks/exhaustive-deps

  const meta = (p: Practice) => [p.cadence === 'when-needed' ? 'When needed' : null, p.minutes ? `${p.minutes} min` : null].filter(Boolean).join(' · ');

  const row = (p: Practice) => {
    const done = p.cadence === 'weekly' ? isDoneThisWeek(p, events) : isPracticeDone(p, undefined, events);
    const expanded = open === p.id;
    return (
      <li key={p.id} className="rounded-2xl transition-colors hover:bg-foreground/[0.03]" data-testid={`practice-${p.id}`}>
        <div className="flex items-center gap-3 px-4 py-2.5">
          <button type="button" onClick={() => setOpen(expanded ? null : p.id)} aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-2 text-left">
            <span className="truncate text-[15px] font-medium text-foreground/90">{p.name}</span>
            {done && <Check className="size-3.5 shrink-0 text-hl-green" aria-label={p.cadence === 'weekly' ? 'Done this week' : 'Done today'} />}
            <span className="ml-auto shrink-0 pl-2 text-[12px] text-foreground/45">{meta(p)}</span>
          </button>
          <PlaceMenu practice={p} onChange={refresh} />
        </div>
        {expanded && (
          <div className="px-4 pb-3.5 -mt-0.5">
            <p className="text-[13px] leading-relaxed text-foreground/60">{p.description}</p>
            {p.id === 'fast' && !doneToday(p) && <p className="mt-1.5 text-[13px] leading-relaxed text-foreground/60">{FAST_NOTE}</p>}
            {p.kind === 'check' ? (
              // The note is already showing here: one tap marks it
              <button type="button" onClick={() => (p.id === 'fast' && !doneToday(p) ? (checkIn(p), refresh(), window.dispatchEvent(new Event('home:progress'))) : toggleCheck(p, `all:${p.id}`))} className={`mt-2.5 inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-[13px] font-medium ${doneToday(p) ? 'border border-foreground/20 text-foreground/80 hover:bg-foreground/[0.05]' : 'bg-foreground text-background hover:opacity-90'}`}>
                {markLabel(p)}
              </button>
            ) : (
              <button type="button" onClick={() => start(p)} className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-foreground px-4 py-1.5 text-[13px] font-medium text-background hover:opacity-90">
                Begin <ChevronRight className="size-3.5" />
              </button>
            )}
          </div>
        )}
      </li>
    );
  };

  const journeyCard = (j: Journey) => {
    const s = journeyStatus(j);
    return (
      <li key={j.id} className="w-[220px] shrink-0 snap-start">
        <button
          type="button"
          onClick={() => navigate(`/practices/journey/${j.id}`)}
          className="flex h-full w-full flex-col rounded-2xl border border-border/40 bg-foreground/[0.025] px-4 py-4 text-left transition-colors hover:bg-foreground/[0.05]"
        >
          <span className="mb-2 size-2 rounded-full" style={{ background: AREAS[j.area].colour }} aria-hidden />
          <span className="text-[15px] font-medium leading-snug text-foreground/90">{j.name}</span>
          <span className="mt-1 line-clamp-2 text-[12.5px] leading-snug text-foreground/55">{j.description}</span>
          <span className={`mt-auto pt-3 text-[12px] ${s.active ? 'font-medium text-hl-green' : 'text-foreground/45'}`}>{s.text}</span>
        </button>
      </li>
    );
  };

  // A row in Your practices: tick when done, tap to begin
  // Editing Your practices: each row gets Remove (a journey under way asks first: it stops it)
  const [editingMine, setEditingMine] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);
  const mine = (key: string, name: string, sub: string, done: boolean, go: () => void, remove: () => void, confirmText?: string, trail?: ReactNode) => (
    <li key={key}>
      {editingMine ? (
        <div className="flex w-full items-center gap-3 rounded-2xl px-4 py-2.5">
          <span className="min-w-0 flex-1 truncate text-[15px] font-medium text-foreground/90">{name}</span>
          {confirming === key ? (
            <span className="flex shrink-0 items-center gap-3 text-[13px]">
              <span className="text-foreground/55">{confirmText}</span>
              <button type="button" onClick={() => (remove(), setConfirming(null), refresh())} className="rounded-full border border-foreground/20 px-3 py-1 text-foreground/85 hover:bg-foreground/[0.05]">
                Stop
              </button>
              <button type="button" onClick={() => setConfirming(null)} className="text-foreground/50 hover:text-foreground">
                Keep
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => (confirmText ? setConfirming(key) : (remove(), refresh()))}
              aria-label={`Remove ${name}`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-foreground/15 px-3 py-1 text-[12px] text-foreground/70 hover:bg-foreground/[0.05] hover:text-foreground"
            >
              <X className="size-3.5" /> Remove
            </button>
          )}
        </div>
      ) : (
        <button type="button" onClick={go} className="group flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left transition-colors hover:bg-foreground/[0.035]">
          <span className={`flex size-5 shrink-0 items-center justify-center rounded-md border ${done ? 'border-hl-green/40 bg-hl-green/15 text-hl-green' : 'border-foreground/20'}`}>{done && <Check className="size-3.5" />}</span>
          <span className={`min-w-0 truncate text-[15px] font-medium ${done ? 'text-foreground/55' : 'text-foreground/90'}`}>{name}</span>
          <span className="ml-auto shrink-0 pl-2 text-[12px] text-foreground/45">{sub}</span>
          {trail ?? <ChevronRight className="size-4 shrink-0 text-foreground/35 group-hover:text-foreground" />}
        </button>
      )}
      {!editingMine && note(key)}
    </li>
  );
  // Fast, Rest, Share: Mark done, or Undo
  const checkTrail = (p: Practice) => p.kind === 'check' && <span className="shrink-0 text-[12.5px] text-foreground/55 group-hover:text-foreground">{markLabel(p)}</span>;
  const weekRow = (item: WeekItem) => {
    if (item.kind === 'practice')
      return mine(item.practice.id, item.practice.name, item.done ? 'Done this week' : item.place === 'weekly' ? 'Every week' : 'Just this week', item.done, () => start(item.practice, item.practice.id), () => setPlace(item.practice, null), undefined, checkTrail(item.practice) || undefined);
    const j = item.journey;
    const underway = journeyState(j) === 'underway';
    return mine(
      `journey:${j.id}`,
      j.name,
      item.status,
      item.done,
      () => navigate(`/practices/journey/${j.id}`),
      () => {
        removeJourneyThisWeek(j.id);
        // Only a journey under way is stopped (they've said yes to that); a finished one keeps its history
        if (underway) stopJourney(j.id);
      },
      underway ? 'Stop this journey?' : undefined
    );
  };

  const label = 'text-xs uppercase tracking-[0.18em] text-foreground/45';

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-foreground mb-2">Practices</h2>
            <p className="text-foreground/55 leading-relaxed max-w-xl">Ways to meet God in every part of your life. Each one starts with Him and leads back to Him.</p>
          </div>

          {/* Your practices: the same as Home's card */}
          <section className="mb-5 rounded-3xl border border-border/40 bg-foreground/[0.025] py-4" data-testid="practices-mine">
            <div className="mb-2 flex items-center justify-between gap-3 px-4">
              <p className="text-[15px] font-semibold text-foreground/90">Your practices</p>
              <span className="flex items-center gap-4">
                {!editingMine && (
                  <button type="button" onClick={() => navigate('/practices/times', { state: { adjust: true, from: '/practices' } })} className="inline-flex items-center gap-1.5 text-[13px] text-foreground/55 hover:text-foreground">
                    <Clock className="size-3.5" /> Times
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => (setEditingMine(e => !e), setConfirming(null))}
                  className={`text-[13px] ${editingMine ? 'rounded-full bg-foreground px-3 py-1 font-medium text-background' : 'text-foreground/55 hover:text-foreground'}`}
                >
                  {editingMine ? 'Done' : 'Edit'}
                </button>
              </span>
            </div>
            {focus && (
              <p className="mb-3 flex items-center gap-2 px-4 text-[13px] text-foreground/55">
                <span className="size-2 rounded-full" style={{ background: AREAS[focus].colour }} aria-hidden />
                {focusLabel()}: {AREAS[focus].name}
              </p>
            )}
            <div className="mb-3 px-4">
              <WeekSuggestionBox version={version} onDone={refresh} />
            </div>
            <p className="px-4 pt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Every day</p>
            {daily.length ? (
              <ul className="mt-1">{daily.map(p => mine(p.id, p.name, [p.minutes ? `${p.minutes} min` : null].filter(Boolean).join(''), isPracticeDone(p, undefined, events), () => start(p, p.id), () => setPlace(p, null), undefined, checkTrail(p) || undefined))}</ul>
            ) : (
              <p className="px-4 py-2 text-[13px] text-foreground/50">Nothing yet. Tap + on any practice below.</p>
            )}
            <p className="mt-3 px-4 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">This week</p>
            {week.length ? (
              <ul className="mt-1">{week.map(weekRow)}</ul>
            ) : (
              <p className="px-4 py-2 text-[13px] text-foreground/50">Nothing yet this week.</p>
            )}
            {suggestion?.status === 'dismissed' && (
              <button type="button" onClick={() => (askAgain(), refresh())} className="mt-2 inline-flex items-center gap-1 px-4 text-[13px] text-foreground/55 hover:text-foreground">
                Ask Sophia for this week <ChevronRight className="size-4" />
              </button>
            )}
          </section>

          {/* Scripture meditation: one slim card into the Meditate experience */}
          <section className="mb-10" data-testid="practices-meditation">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl border border-border/40 bg-foreground/[0.025] px-5 py-4">
              <button type="button" onClick={() => begin(PRACTICES.find(p => p.id === 'meditate')!)} className="group flex min-w-0 flex-1 items-center gap-3 text-left">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground/[0.06] text-foreground/70 group-hover:text-foreground">
                  <Wind className="size-4" />
                </span>
                <span className="min-w-0">
                  <span className="block text-[12px] text-foreground/45">Scripture meditation for today</span>
                  <span className="block truncate font-serif text-[17px] text-foreground/90">{today ? `${today.inhale} ${today.exhale}` : 'Breathe with Scripture'}</span>
                </span>
              </button>
              <button type="button" onClick={() => navigate('/practices/meditate')} className="inline-flex shrink-0 items-center gap-0.5 text-[13px] text-foreground/55 hover:text-foreground">
                All meditations <ChevronRight className="size-4" />
              </button>
            </div>
          </section>

          {/* Journeys: a few days or weeks */}
          <section className="mb-10" data-testid="practices-journeys">
            <p className={`${label} mb-1`}>Journeys</p>
            <p className="mb-3 text-[13px] text-foreground/50">A few days or weeks with God, one day at a time.</p>
            <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:thin]">{journeys.map(journeyCard)}</ul>
          </section>

          {/* All practices: one area at a time */}
          <section data-testid="practices-all">
            <p className={`${label} mb-3`}>All practices</p>
            <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Part of life">
              {(['god', ...LIVE_WHOLE] as AreaId[]).map(a => (
                <button
                  key={a}
                  type="button"
                  role="tab"
                  aria-selected={area === a}
                  onClick={() => (setArea(a), setOpen(null))}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[13px] transition-colors ${
                    area === a ? 'bg-foreground text-background' : 'border border-foreground/12 text-foreground/70 hover:bg-foreground/[0.05]'
                  }`}
                >
                  <span className="size-2 rounded-full" style={{ background: AREAS[a].colour }} aria-hidden />
                  {a === 'god' ? 'Know God' : AREAS[a].name}
                </button>
              ))}
            </div>
            <p className="mb-2 px-4 text-[13px] text-foreground/50">{areaLine(area)}</p>
            <ul role="tabpanel">{listed.map(row)}</ul>
          </section>
        </div>
      </div>
      {players}
    </div>
  );
}
