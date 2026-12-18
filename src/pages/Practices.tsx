// ============ Practices: Live whole ============
//
// One short page to filter, not a long one to scroll: this week's focus (up to three things), a
// slim card into Scripture meditation, journeys as cards (those under way first), then all
// practices one part of life at a time. Rows are one line; tap to read more and begin, + to add.

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Plus, Wind } from 'lucide-react';
import { breathTarget } from '@/lib/today/practiceContent';
import { getActivities } from '@/lib/activityLog';
import { PRACTICES, addToRhythm, inRhythm, isDoneThisWeek, isPracticeDone, removeFromRhythm, type Practice } from '@/lib/today/practices';
import { AREAS, LIVE_WHOLE, type AreaId } from '@/lib/wholeness/areas';
import { WHOLENESS_EVENT, currentFocus } from '@/lib/wholeness/weekly';
import { usePracticeRunner } from '@/components/rhythm/usePracticeRunner';
import { JOURNEYS, JOURNEYS_EVENT, allDays, nextDay, progressOf } from '@/lib/wholeness/journeys';
import type { Journey } from '@/lib/wholeness/types';

const CADENCE: Record<Practice['cadence'], string> = { daily: 'Daily', weekly: 'Weekly', 'when-needed': 'When needed' };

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

  const start = (p: Practice) => (p.id === 'scripture' ? navigate('/reading') : begin(p));
  const of = (area: AreaId) => PRACTICES.filter(p => p.area === area);
  const journeysFor = (area: AreaId) => JOURNEYS.filter(j => j.area === area);

  // This week: at most three things for their focus (a journey under way counts first)
  const forYouJourneys = focus ? journeysFor(focus).slice(0, 1) : [];
  const forYou = focus ? of(focus).filter(p => p.id !== 'scripture' && p.id !== 'meditate').slice(0, 3 - forYouJourneys.length) : [];
  const shownAbove = new Set(forYou.map(p => p.id));

  // All practices: one area at a time, opening on their focus
  const [area, setArea] = useState<AreaId>(() => focus ?? 'god');
  const [open, setOpen] = useState<string | null>(null);
  const listed = of(area).filter(p => !shownAbove.has(p.id));

  // Journeys: those under way first
  const journeys = useMemo(() => {
    const rank = (j: Journey) => {
      const p = progressOf(j.id);
      return p && !p.finishedAt ? 0 : p ? 2 : 1;
    };
    const above = new Set(forYouJourneys.map(j => j.id));
    return JOURNEYS.filter(j => !above.has(j.id)).sort((a, b) => rank(a) - rank(b));
  }, [version, focus]); // eslint-disable-line react-hooks/exhaustive-deps

  const meta = (p: Practice) => [CADENCE[p.cadence], p.minutes ? `${p.minutes} min` : null].filter(Boolean).join(' · ');

  const addButton = (p: Practice) => {
    if (p.cadence === 'when-needed') return <span className="size-8 shrink-0" aria-hidden />;
    const added = inRhythm(p);
    const label = added ? (p.cadence === 'weekly' ? `${p.name} is in this week` : `${p.name} is in your rhythm`) : p.cadence === 'weekly' ? `Add ${p.name} to this week` : `Add ${p.name} to your rhythm`;
    return (
      <button
        type="button"
        onClick={() => {
          if (added) removeFromRhythm(p);
          else addToRhythm(p);
          refresh();
        }}
        aria-pressed={added}
        aria-label={label}
        title={label}
        className={`flex size-8 shrink-0 items-center justify-center rounded-full transition-colors ${
          added ? 'bg-hl-green/15 text-hl-green' : 'border border-foreground/15 text-foreground/60 hover:bg-foreground/[0.05] hover:text-foreground'
        }`}
      >
        {added ? <Check className="size-4" /> : <Plus className="size-4" />}
      </button>
    );
  };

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
          {addButton(p)}
        </div>
        {expanded && (
          <div className="px-4 pb-3.5 -mt-0.5">
            <p className="text-[13px] leading-relaxed text-foreground/60">{p.description}</p>
            <button type="button" onClick={() => start(p)} className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-foreground px-4 py-1.5 text-[13px] font-medium text-background hover:opacity-90">
              Begin <ChevronRight className="size-3.5" />
            </button>
          </div>
        )}
      </li>
    );
  };

  const journeyStatus = (j: Journey) => {
    const p = progressOf(j.id);
    const n = allDays(j).length;
    const next = p ? nextDay(j, p) : null;
    if (!p) return { text: `${n} ${n === 1 ? 'day' : 'days'} · ${j.minutesPerDay} min a day`, active: false };
    if (p.finishedAt || !next) return { text: 'Finished', active: false };
    return { text: `Day ${next.number} of ${n}`, active: true };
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

  const journeyRow = (j: Journey) => {
    const s = journeyStatus(j);
    return (
      <li key={j.id} className="rounded-2xl transition-colors hover:bg-foreground/[0.03]">
        <button type="button" onClick={() => navigate(`/practices/journey/${j.id}`)} className="flex w-full items-center gap-2 px-4 py-2.5 text-left">
          <span className="truncate text-[15px] font-medium text-foreground/90">{j.name}</span>
          <span className={`ml-auto shrink-0 pl-2 text-[12px] ${s.active ? 'text-hl-green' : 'text-foreground/45'}`}>{s.text}</span>
          <span className="flex size-8 shrink-0 items-center justify-center text-foreground/40">
            <ChevronRight className="size-4" />
          </span>
        </button>
      </li>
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

          {/* This week: their focus, from the weekly check-in */}
          {focus && forYou.length + forYouJourneys.length > 0 && (
            <section className="mb-5 rounded-3xl border border-border/40 bg-foreground/[0.025] py-4" data-testid="practices-for-you">
              <div className="mb-1 px-4">
                <p className="flex items-center gap-2 text-[15px] text-foreground/85">
                  <span className="size-2.5 rounded-full" style={{ background: AREAS[focus].colour }} aria-hidden />
                  This week: <span className="font-semibold">{AREAS[focus].name}</span>
                </p>
                <p className="mt-1 font-serif text-[15px] italic leading-relaxed text-foreground/60">
                  “{AREAS[focus].verse.text}” <span className="not-italic font-sans text-xs text-foreground/45">{AREAS[focus].verse.ref}</span>
                </p>
              </div>
              <ul>
                {forYouJourneys.map(journeyRow)}
                {forYou.map(row)}
              </ul>
            </section>
          )}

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
            {listed.length === 0 && <p className="px-4 py-2 text-[13px] text-foreground/45">Everything for {AREAS[area].name} is in This week, above.</p>}
          </section>
        </div>
      </div>
      {players}
    </div>
  );
}
