import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, Footprints, Globe2, MapPin, Sparkles, Users } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { ERAS, eraForChapter } from '@/lib/timewalk/eras';
import { labelForRange,
  primaryRef, refFromRange, type PersonSummary, type TimelineEvent } from '@/lib/timewalk/data';
import { TIME_END, TIME_START, aliveAt, eraAt, eventsNear, promisesFor, toTraditional, worldAt, yearText, type PromiseSpan } from '@/lib/timewalk/time';
import { formatDay, getActivePlan, getPlanDay, getTodayPlanDay } from '@/lib/readingPlan';
import { stageFor } from '@/lib/timewalk/stage';
import { DraftBadge } from './FindCard';

const W = 1000;
const H = 150;
const BASE = 112;
const x = (y: number) => ((y - TIME_START) / (TIME_END - TIME_START)) * W;
const yearAt = (px: number) => TIME_START + (px / W) * (TIME_END - TIME_START);

/**
 * One line from Abraham to the church: drag through time to see the era, who was alive and how old,
 * what was happening in the story and in the wider world, and how long promises waited to be kept.
 * Your reading plan's day glows where it sits.
 */
export function TimeScrubber({
  eraId,
  system,
  people,
  events,
  preview,
  onSelectEra,
  onWalk,
  onOpenBible,
}: {
  eraId: string;
  system: 'scholarly' | 'traditional';
  people: PersonSummary[];
  events: TimelineEvent[];
  preview: boolean;
  onSelectEra: (id: string) => void;
  onWalk: (id: string) => void;
  onOpenBible: (ref: BibleReference) => void;
}) {
  const startEra = ERAS.find(e => e.id === eraId);
  const [year, setYear] = useState(() => (startEra?.range ? Math.round((startEra.range[0] + startEra.range[1]) / 2) : -1900));
  const [showPromises, setShowPromises] = useState(false);
  const [picked, setPicked] = useState<PromiseSpan | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragging = useRef(false);

  // Follow the era chosen in the strip below
  useEffect(() => {
    const e = ERAS.find(x => x.id === eraId);
    if (e?.range && (year < e.range[0] || year > e.range[1])) setYear(Math.round((e.range[0] + e.range[1]) / 2));
  }, [eraId]); // eslint-disable-line react-hooks/exhaustive-deps

  const era = eraAt(year);
  const trad = toTraditional(year);
  // Tell the strip when the scrubber moves into another era
  useEffect(() => {
    if (era && era.id !== eraId) onSelectEra(era.id);
  }, [era?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const alive = useMemo(() => aliveAt(people, trad), [people, trad]);
  const nearby = useMemo(() => eventsNear(events, trad), [events, trad]);
  const inStory = useMemo(() => {
    const ids = new Set(nearby.flatMap(e => e.people));
    const map = new Map(people.map(p => [p.id, p]));
    return [...ids].map(id => map.get(id)).filter((p): p is PersonSummary => !!p && !/^(god|holy_spirit)_/.test(p.id) && !alive.some(a => a.person.id === p.id)).sort((a, b) => b.verseCount - a.verseCount).slice(0, 8);
  }, [nearby, people, alive]);
  const world = worldAt(year);
  const promises = promisesFor(preview);

  // "You are here": today's reading in your plan
  const here = useMemo(() => {
    const plan = getActivePlan();
    if (!plan) return null;
    const day = getPlanDay(plan.planId, getTodayPlanDay(plan).day);
    const ch = day?.chapters[0];
    const e = ch ? eraForChapter(ch.book, ch.chapter) : undefined;
    if (!day || !e?.range) return null;
    return { year: Math.round((e.range[0] + e.range[1]) / 2), label: formatDay(day), era: e };
  }, []);

  const fromPointer = (clientX: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const px = ((clientX - r.left) / r.width) * W;
    setYear(Math.round(Math.max(TIME_START, Math.min(TIME_END, yearAt(px)))));
  };

  const eras = ERAS.filter(e => e.range);
  const dates = era ? (system === 'scholarly' ? era.scholarly : era.traditional) : '';

  return (
    <section className="mb-10 rounded-3xl border border-border/30 bg-foreground/[0.025] p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.2em] text-foreground/45">Through time</p>
          <p className="mt-1 font-serif text-4xl tabular-nums text-foreground/90">{yearText(year)}</p>
          {system === 'traditional' && <p className="text-xs text-foreground/45">Traditional reckoning: {yearText(trad)}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {here && (
            <button type="button" onClick={() => setYear(here.year)} className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 px-3 py-1.5 text-xs text-foreground/80 hover:bg-amber-300/10">
              <MapPin className="h-3.5 w-3.5 text-amber-300" /> You are here: {here.label}
            </button>
          )}
          {promises.length > 0 && (
            <button type="button" aria-pressed={showPromises} onClick={() => (setShowPromises(s => !s), setPicked(null))} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition-colors ${showPromises ? 'border-foreground/40 bg-foreground/[0.07] text-foreground' : 'border-border/50 text-foreground/65 hover:text-foreground'}`}>
              <Sparkles className="h-3.5 w-3.5" /> Promises across time
            </button>
          )}
        </div>
      </div>

      {/* The line */}
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 h-auto w-full touch-none select-none"
        role="slider"
        tabIndex={0}
        aria-label="Year"
        aria-valuemin={TIME_START}
        aria-valuemax={TIME_END}
        aria-valuenow={year}
        aria-valuetext={yearText(year)}
        onPointerDown={e => {
          dragging.current = true;
          (e.target as Element).setPointerCapture?.(e.pointerId);
          fromPointer(e.clientX);
        }}
        onPointerMove={e => dragging.current && fromPointer(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onKeyDown={e => {
          const step = e.shiftKey ? 50 : 10;
          if (e.key === 'ArrowLeft') setYear(y => Math.max(TIME_START, y - step));
          if (e.key === 'ArrowRight') setYear(y => Math.min(TIME_END, y + step));
        }}
      >
        {/* Promises arcing across the centuries */}
        {showPromises &&
          promises.map(p => {
            const x1 = x(p.promise.year);
            const x2 = x(p.fulfilled.year);
            const rx = (x2 - x1) / 2;
            const on = picked?.id === p.id;
            return (
              <g key={p.id} className="group cursor-pointer" onPointerDown={e => e.stopPropagation()} onClick={() => setPicked(p)}>
                <title>{`${p.promise.label} → ${p.fulfilled.label}`}</title>
                {/* A wide, invisible edge to catch the tap (the line itself is thin) */}
                <path d={`M${x1} ${BASE}A${rx} ${Math.min(BASE - 8, rx * 0.5)} 0 0 1 ${x2} ${BASE}`} fill="none" stroke="transparent" strokeWidth={14} />
                <path
                  d={`M${x1} ${BASE}A${rx} ${Math.min(BASE - 8, rx * 0.5)} 0 0 1 ${x2} ${BASE}`}
                  fill="none"
                  className={on ? 'stroke-amber-300' : 'stroke-foreground/40 group-hover:stroke-foreground/80'}
                  strokeWidth={on ? 2.4 : 1.4}
                  pointerEvents="none"
                />
              </g>
            );
          })}
        {eras.map((e, i) => (
          <g key={e.id}>
            <rect x={x(e.range![0])} y={BASE} width={Math.max(2, x(e.range![1]) - x(e.range![0]))} height={10} className={e.id === era?.id ? 'fill-foreground/70' : i % 2 ? 'fill-foreground/20' : 'fill-foreground/30'} rx={2} />
          </g>
        ))}
        {here && (
          <g>
            <circle cx={x(here.year)} cy={BASE + 5} r={9} className="fill-amber-300/30" />
            <circle cx={x(here.year)} cy={BASE + 5} r={4} className="fill-amber-300" />
          </g>
        )}
        {/* Where you are in time */}
        <line x1={x(year)} x2={x(year)} y1={BASE - 40} y2={BASE + 22} className="stroke-foreground" strokeWidth={2} />
        <circle cx={x(year)} cy={BASE + 5} r={7} className="fill-background stroke-foreground" strokeWidth={2} />
      </svg>
      <div className="relative h-4 text-[10px] uppercase tracking-[0.14em] text-foreground/40">
        <span className="absolute left-0">2100 BC</span>
        <span className="absolute right-0">AD 100</span>
      </div>

      {picked && (
        <div className="mt-4 rounded-2xl border border-amber-300/30 bg-amber-300/[0.06] px-4 py-3">
          <p className="text-[11px] uppercase tracking-[0.16em] text-foreground/50">
            About {Math.round(Math.abs(picked.fulfilled.year - picked.promise.year) / 10) * 10} years from promise to fulfillment
            {!picked.reviewed && <DraftBadge />}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground/80">{picked.note}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-foreground/60">
            <button type="button" onClick={() => onOpenBible(picked.promise.ref)} className="rounded-full border border-border/50 px-2.5 py-0.5 hover:bg-foreground/[0.04]">
              {picked.promise.label}
            </button>
            <span>{picked.promise.when}</span>
            <span className="text-foreground/35">→</span>
            <button type="button" onClick={() => onOpenBible(picked.fulfilled.ref)} className="rounded-full border border-border/50 px-2.5 py-0.5 hover:bg-foreground/[0.04]">
              {picked.fulfilled.label}
            </button>
            <span>{picked.fulfilled.when}</span>
          </div>
          {picked.caveat && <p className="mt-2 text-[11px] text-foreground/50">{picked.caveat}</p>}
        </div>
      )}

      {/* At this moment */}
      <div className="mt-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-border/30 p-4">
          <p className="text-[10px] uppercase tracking-[0.16em] text-foreground/45">The era</p>
          {era && (
            <>
              <p className="mt-1 font-serif text-lg leading-snug text-foreground/90">{era.name}</p>
              <p className="text-[11px] text-foreground/50">{dates}</p>
              <p className="mt-2 text-xs leading-relaxed text-foreground/65">{era.godAtWork}</p>
              {stageFor(era.id) && (
                <button type="button" onClick={() => onWalk(era.id)} className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-foreground px-3 py-1.5 text-xs font-medium text-background hover:opacity-90">
                  <Footprints className="h-3.5 w-3.5" /> Step into this era
                </button>
              )}
            </>
          )}
        </div>
        <div className="rounded-2xl border border-border/30 p-4">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-foreground/45">
            <Users className="h-3 w-3" /> Alive now
          </p>
          {alive.length ? (
            <ul className="mt-2 space-y-1 text-sm">
              {alive.map(({ person, age }) => (
                <li key={person.id} className="flex justify-between gap-2">
                  <span className="text-foreground/80">{person.title || person.name}</span>
                  <span className="tabular-nums text-foreground/50">{age}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-foreground/50">No lifespans are recorded for this moment.</p>
          )}
          {inStory.length > 0 && (
            <>
              <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-foreground/40">In the story now</p>
              <p className="mt-1 text-xs leading-relaxed text-foreground/65">{inStory.map(p => p.title || p.name).join(', ')}</p>
            </>
          )}
          <p className="mt-3 text-[10px] text-foreground/40">Ages follow the traditional dates.</p>
        </div>
        <div className="rounded-2xl border border-border/30 p-4">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-foreground/45">
            <BookOpen className="h-3 w-3" /> In the story
          </p>
          {nearby.length ? (
            <ul className="mt-2 space-y-2">
              {nearby.map(e => {
                const main = primaryRef(e.refs);
                const first = main ? refFromRange(main) : null;
                return (
                  <li key={e.id} className="text-sm">
                    <p className="text-foreground/80">{e.title}</p>
                    {first && (
                      <button type="button" onClick={() => onOpenBible(first)} className="text-[11px] text-foreground/50 underline-offset-2 hover:underline">
                        {labelForRange(main!)}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-foreground/50">Nothing is recorded for these years; drag a little further.</p>
          )}
        </div>
        <div className="rounded-2xl border border-border/30 p-4">
          <p className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.16em] text-foreground/45">
            <Globe2 className="h-3 w-3" /> Meanwhile in the world
          </p>
          <ul className="mt-2 space-y-2 text-xs leading-relaxed text-foreground/70">
            {world.before.map(w => (
              <li key={w.label}>
                {w.label}: <span className="text-foreground/50">{w.yearsAgo === 0 ? 'now' : `${w.yearsAgo} years earlier`}</span>
              </li>
            ))}
            {world.after.map(w => (
              <li key={w.label}>
                {w.label}: <span className="text-foreground/50">{w.yearsAhead} years from now</span>
              </li>
            ))}
          </ul>
          {world.powers.length > 0 && <p className="mt-3 text-[11px] text-foreground/50">Powers of the day: {world.powers.join(', ')}</p>}
        </div>
      </div>
    </section>
  );
}
