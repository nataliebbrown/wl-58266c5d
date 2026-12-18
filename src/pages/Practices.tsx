// ============ Practices: Live whole ============
//
// Every way to meet God in the whole of life, in one place: Scripture meditation first (the
// Meditate experience, unchanged), then the practices of knowing God, then those that grow from
// it in each part of life. Try one now, or add it to your rhythm (daily) or this week (weekly).

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Plus, Wind } from 'lucide-react';
import { MEDITATION_CATALOG } from '@/lib/meditation/catalog';
import { breathTarget } from '@/lib/today/practiceContent';
import { getActivities } from '@/lib/activityLog';
import { PRACTICES, addToRhythm, inRhythm, isDoneThisWeek, isPracticeDone, removeFromRhythm, type Practice } from '@/lib/today/practices';
import { AREAS, LIVE_WHOLE, type AreaId } from '@/lib/wholeness/areas';
import { WHOLENESS_EVENT, currentFocus } from '@/lib/wholeness/weekly';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { JOURNEYS, JOURNEYS_EVENT, allDays, nextDay, progressOf } from '@/lib/wholeness/journeys';
import type { Journey } from '@/lib/wholeness/types';

const CADENCE: Record<Practice['cadence'], string> = { daily: 'Daily', weekly: 'Weekly', 'when-needed': 'When you need it' };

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

  const start = (p: Practice) => (p.id === 'scripture' ? navigate('/reading') : begin(p));
  const of = (area: AreaId) => PRACTICES.filter(p => p.area === area);
  const forYou = focus ? of(focus).filter(p => p.id !== 'scripture') : [];

  const row = (p: Practice) => {
    const done = p.cadence === 'weekly' ? isDoneThisWeek(p, events) : isPracticeDone(p, undefined, events);
    const added = inRhythm(p);
    return (
      <li key={p.id} className="flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-foreground/[0.035]">
        <button type="button" onClick={() => start(p)} className="flex min-w-0 flex-1 flex-col text-left">
          <span className="flex items-center gap-2 text-[15px] font-medium text-foreground/90">
            {p.name}
            {done && (
              <span className="inline-flex items-center gap-1 text-xs font-normal text-hl-green">
                <Check className="size-3.5" /> {p.cadence === 'weekly' ? 'This week' : 'Today'}
              </span>
            )}
          </span>
          <span className="text-[13px] leading-snug text-foreground/55">{p.description}</span>
          <span className="mt-0.5 text-[12px] text-foreground/40">
            {p.minutes ? `About ${p.minutes} min · ` : ''}
            {CADENCE[p.cadence]}
          </span>
        </button>
        {p.cadence !== 'when-needed' && (
          <button
            type="button"
            onClick={() => {
              if (added) removeFromRhythm(p);
              else addToRhythm(p);
              refresh();
            }}
            aria-pressed={added}
            className={`shrink-0 inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs transition-colors ${
              added ? 'border-transparent bg-foreground/[0.07] text-foreground/70' : 'border-foreground/15 text-foreground/70 hover:bg-foreground/[0.05]'
            }`}
          >
            {added ? <Check className="size-3.5" /> : <Plus className="size-3.5" />}
            {added ? (p.cadence === 'weekly' ? 'This week' : 'In your rhythm') : p.cadence === 'weekly' ? 'Add to this week' : 'Add to rhythm'}
          </button>
        )}
        <button type="button" onClick={() => start(p)} aria-label={`Begin ${p.name}`} className="shrink-0 text-foreground/40 hover:text-foreground">
          <ChevronRight className="size-4" />
        </button>
      </li>
    );
  };

  const journeyRow = (j: Journey) => {
    const p = progressOf(j.id);
    const n = allDays(j).length;
    const next = p ? nextDay(j, p) : null;
    const status = !p ? `${n} ${n === 1 ? 'day' : 'days'} · about ${j.minutesPerDay} min a day` : p.finishedAt || !next ? 'Finished' : `Day ${next.number} of ${n}`;
    return (
      <li key={j.id}>
        <button type="button" onClick={() => navigate(`/practices/journey/${j.id}`)} className="flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left transition-colors hover:bg-foreground/[0.035]">
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="text-[15px] font-medium text-foreground/90">{j.name}</span>
            <span className="text-[13px] leading-snug text-foreground/55">{j.description}</span>
            <span className={`mt-0.5 text-[12px] ${p && !p.finishedAt ? 'text-hl-green' : 'text-foreground/40'}`}>{status}</span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-foreground/40" />
        </button>
      </li>
    );
  };
  const journeysFor = (area: AreaId) => JOURNEYS.filter(j => j.area === area);

  const areaHeading = (area: AreaId) => (
    <div className="mb-1 flex items-baseline gap-2.5 px-4">
      <span className="size-2.5 shrink-0 translate-y-[-1px] rounded-full" style={{ background: AREAS[area].colour }} aria-hidden />
      <h4 className="text-[15px] font-semibold text-foreground/85">{AREAS[area].name}</h4>
      <span className="truncate text-[13px] text-foreground/45">{AREAS[area].example}</span>
    </div>
  );

  return (
    <div className="h-full flex flex-col">
      <div className="flex-1 overflow-auto">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
          <div className="mb-10">
            <h2 className="text-2xl font-semibold text-foreground mb-2">Practices</h2>
            <p className="text-foreground/55 leading-relaxed max-w-xl">
              Ways to meet God in every part of your life. Each one starts with Him and leads back to Him. Try one now, or add it to your rhythm.
            </p>
          </div>

          {/* This week's focus, from their weekly check-in */}
          {focus && forYou.length > 0 && (
            <section className="mb-12" data-testid="practices-for-you">
              <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-3">This week for you</p>
              <div className="rounded-3xl border border-border/40 bg-foreground/[0.025] py-4">
                <div className="mb-2 px-4">
                  <p className="text-[15px] text-foreground/85">
                    Your focus: <span className="font-semibold">{AREAS[focus].name}</span>
                  </p>
                  <p className="mt-1 font-serif text-[15px] italic leading-relaxed text-foreground/60">
                    “{AREAS[focus].verse.text}” <span className="not-italic font-sans text-xs text-foreground/45">{AREAS[focus].verse.ref}</span>
                  </p>
                </div>
                <ul>
                  {forYou.map(row)}
                  {journeysFor(focus).map(journeyRow)}
                </ul>
              </div>
            </section>
          )}

          {/* Scripture meditation: the Meditate experience, first */}
          <section className="mb-12" data-testid="practices-meditation">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-3">Scripture meditation</p>
            <div className="rounded-3xl border border-border/40 bg-foreground/[0.025] px-6 py-6">
              {today && (
                <button type="button" onClick={() => begin(PRACTICES.find(p => p.id === 'meditate')!)} className="group block w-full text-left">
                  <p className="text-[12px] text-foreground/45">For today</p>
                  <p className="mt-1 font-serif text-xl leading-snug text-foreground/90">
                    {today.inhale} {today.exhale}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-sm text-foreground/65 group-hover:text-foreground">
                    <Wind className="size-4" /> Breathe with me
                  </span>
                </button>
              )}
              <p className="mt-6 mb-2.5 text-[13px] text-foreground/55">What are you carrying today?</p>
              <div className="flex flex-wrap gap-2">
                {MEDITATION_CATALOG.map(c => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => navigate('/practices/meditate', { state: { category: c.id } })}
                    className="rounded-full border border-foreground/12 px-3 py-1.5 text-[13px] text-foreground/70 transition-colors hover:bg-foreground/[0.05] hover:text-foreground"
                  >
                    {c.need}
                  </button>
                ))}
              </div>
              <button type="button" onClick={() => navigate('/practices/meditate')} className="mt-5 inline-flex items-center gap-1 text-sm text-foreground/60 hover:text-foreground">
                All meditations and your verses <ChevronRight className="size-4" />
              </button>
            </div>
          </section>

          {/* Know God: the root */}
          <section className="mb-12" data-testid="practices-know-god">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-1">Know God</p>
            <p className="mb-3 text-[13px] text-foreground/50">Where everything begins.</p>
            <ul>{of('god').map(row)}</ul>
          </section>

          {/* Live whole: what grows from it */}
          <section data-testid="practices-live-whole">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-1">Live whole</p>
            <p className="mb-5 text-[13px] text-foreground/50">Knowing Him, in every part of your life.</p>
            <div className="space-y-7">
              {LIVE_WHOLE.map(area => (
                <div key={area}>
                  {areaHeading(area)}
                  <ul>{of(area).map(row)}</ul>
                </div>
              ))}
            </div>
          </section>

          {/* Journeys: a few days or weeks */}
          <section className="mt-12" data-testid="practices-journeys">
            <p className="text-xs uppercase tracking-[0.18em] text-foreground/45 mb-1">Journeys</p>
            <p className="mb-3 text-[13px] text-foreground/50">A few days or weeks with God, one day at a time. Stop whenever you need to.</p>
            <ul>{JOURNEYS.map(journeyRow)}</ul>
          </section>
        </div>
      </div>
      {players}
    </div>
  );
}
