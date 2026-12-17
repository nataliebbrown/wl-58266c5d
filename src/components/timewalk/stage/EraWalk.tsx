import { useEffect, useMemo, useRef, useState } from 'react';
import { recordVisit } from '@/lib/timewalk/visits';
import { ArrowLeft, BookOpen, Eye, Footprints, Landmark, Moon, Sunrise, Volume2, VolumeX, X } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { WORLD_EVENTS, WORLD_POWERS, type Era } from '@/lib/timewalk/eras';
import { FINDS } from '@/lib/timewalk/archaeology';
import { LIFE_TOPICS } from '@/lib/timewalk/dailyLife';
import { eraOfEvent, eventDates, getEvents, getPeopleById, getPlacePhotos, labelForRange,
  primaryRef, refFromRange, type Photo, type PersonSummary, type TimelineEvent } from '@/lib/timewalk/data';
import { distanceKm, getStagePlaces, powersFor, routesFor, stageFor, type ExtraScene, type SceneFeel, type StagePlace } from '@/lib/timewalk/stage';
import { playAmbient, setSoundOn, soundOn, stopAmbient } from '@/lib/sound/ambient';
import { CaveatNote } from '@/components/timewalk/CaveatNote';
import { DraftBadge, FindCard } from '@/components/timewalk/FindCard';
import { LifeCard } from '@/components/timewalk/LifeCard';
import { PhotoCredit } from '@/components/timewalk/PhotoViewer';
import { useArt } from '@/components/timewalk/useArt';
import { StageMap, type StageMapHandle, type StagePin } from './StageMap';
import { SceneView } from './SceneView';
import { VoiceCard } from '@/components/timewalk/VoiceCard';
import { voicesFor, voicesForRef } from '@/lib/timewalk/voices';
import { daysFor, scaleFor, type DayInTheLife } from '@/lib/timewalk/scale';
import { KM_PER_DAY, daysWalked, getWalk, progressAlong, startWalk } from '@/lib/timewalk/journey';
import { ScaleCards } from '@/components/timewalk/ScaleCards';
import { DayInLife } from '@/components/timewalk/DayInLife';
import { ArtifactViewer, OriginalNames } from '@/components/timewalk/Originals';
import { artifactsFor, namesFor } from '@/lib/timewalk/originals';
import judeanWilderness from '@/assets/timewalk/Judean-Wilderness.jpg';
import galilee from '@/assets/timewalk/Galilee.jpg';

/** Your own art for an era's arrival (falls back to its best place photo) */
const BACKDROPS: Record<string, string> = { patriarchs: judeanWilderness, jesus: galilee };

interface Step {
  key: string;
  placeId: string;
  title: string;
  ref: (BibleReference & { label: string }) | null;
  who?: string;
  routeId?: string;
  routeIndex?: number;
  /** Date line for the step (from the event data, in the chosen date system) */
  when?: string;
  caveat?: string;
  draft?: boolean;
  feel?: SceneFeel;
  extra?: ExtraScene[];
}

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);
/** "Shechem (tower)" -> "Shechem": the data's qualifiers aren't for reading */
const placeName = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '');

/** "1900 BC", "AD 30", "2026" for the year counter */
function yearLabel(y: number): string {
  const r = Math.round(y);
  if (r >= 1000) return String(r);
  if (r > 0) return `AD ${r}`;
  return `${Math.max(1, -r + 1).toLocaleString()} BC`;
}

/** Roughly how long a journey took on foot (about 25 km a day, with the road a fifth longer than a straight line) */
function onFoot(km: number): string {
  const days = Math.round((km * 1.2) / 25);
  if (days < 2) return 'under two days on foot';
  if (days < 14) return `about ${days} days on foot`;
  const weeks = Math.round(days / 7);
  return weeks < 9 ? `about ${weeks} weeks on foot` : `about ${Math.round(days / 30)} months on foot`;
}

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Walk through an era: arrive by travelling back through time, then the era plays out on a living
 * map as you scroll — journeys drawing themselves, places lighting up, the powers of the day shaded
 * in — with everything TimeWalk knows about the era woven through the story.
 */
export function EraWalk({
  era,
  system,
  preview,
  onClose,
  onOpenBible,
  findImages,
  openStep,
  openScene = true,
}: {
  /** Open right on this step's scene (from "Step into this moment" elsewhere in the app) */
  openStep?: string;
  /** Step into its scene (a new moment), or just land on it (picking up a visit) */
  openScene?: boolean;
  era: Era;
  system: 'scholarly' | 'traditional';
  preview: boolean;
  onClose: () => void;
  onOpenBible: (ref: BibleReference) => void;
  findImages: Record<string, Photo>;
}) {
  const stage = stageFor(era.id)!;
  const desktop = typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches;
  const mapRef = useRef<StageMapHandle>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const [places, setPlaces] = useState<Map<string, StagePlace> | null>(null);
  const [photos, setPhotos] = useState<Record<string, Photo>>({});
  const [events, setEvents] = useState<TimelineEvent[] | null>(null);
  const [people, setPeople] = useState<Map<string, PersonSummary> | null>(null);
  const [active, setActive] = useState(-1);
  const [sound, setSound] = useState(soundOn());
  // A journey you're walking with your reading
  const [walk, setWalkState] = useState(() => getWalk());
  // A day in the life, hour by hour
  const [day, setDay] = useState<DayInTheLife | null>(null);
  // "Be there": one moment, full screen
  const [scene, setScene] = useState<{ placeId: string; title: string; ref: BibleReference & { label: string }; feel: SceneFeel } | null>(null);
  const art = useArt().filter(a => a.era === era.id);

  useEffect(() => {
    getStagePlaces().then(setPlaces);
    getPlacePhotos().then(setPhotos);
    getEvents().then(setEvents);
    getPeopleById().then(setPeople);
  }, []);

  // ---- Arriving: back through time, then down into the land ----
  const target = era.range ? Math.round((era.range[0] + era.range[1]) / 2) : era.sort;
  const [phase, setPhase] = useState<'counting' | 'backdrop' | 'map'>(() => (prefersReducedMotion() || openStep ? 'map' : 'counting'));
  const [year, setYear] = useState(new Date().getFullYear());
  useEffect(() => {
    if (phase !== 'counting') return;
    const from = new Date().getFullYear();
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 2600);
      // Fast at first, slowing as it nears the era (the centuries pile up)
      const ease = 1 - Math.pow(1 - t, 3);
      setYear(from + (target - from) * ease);
      if (t < 1) raf = requestAnimationFrame(tick);
      else window.setTimeout(() => setPhase('backdrop'), 350);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, target]);
  useEffect(() => {
    if (phase !== 'backdrop') return;
    const t = window.setTimeout(() => setPhase('map'), 2600);
    return () => window.clearTimeout(t);
  }, [phase]);
  useEffect(() => {
    if (phase === 'map') mapRef.current?.flyTo({ center: stage.center, zoom: stage.zoom, pitch: desktop ? stage.pitch : 0, bearing: desktop ? stage.bearing : 0, duration: prefersReducedMotion() ? 0 : 3200, padding: desktop ? { right: 480 } : undefined });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sound: the era's soundscape while you're here (off unless turned on)
  useEffect(() => {
    if (sound) playAmbient(stage.sound);
    else stopAmbient();
  }, [sound, stage.sound]);
  useEffect(() => () => stopAmbient(), []);

  // ---- The story's steps: curated journeys (when reviewed or previewing), else the era's events with places ----
  const routes = routesFor(era.id, preview);
  const eraEvents = useMemo(() => (events ?? []).filter(e => eraOfEvent(e)?.id === era.id), [events, era.id]);
  const steps: Step[] = useMemo(() => {
    if (routes.length) {
      return routes.flatMap(rt =>
        rt.stops.map((s, i) => ({ key: `${rt.id}-${i}`, placeId: s.placeId, title: s.label, ref: s.ref, who: rt.who, routeId: rt.id, routeIndex: i, caveat: i === 0 ? rt.caveat : undefined, draft: !rt.reviewed, feel: s.scene, extra: s.extra }))
      );
    }
    return eraEvents
      .filter(e => e.places.length && !/^(Lifetime of)\b/.test(e.title))
      .map(e => {
        const main = primaryRef(e.refs);
                const first = main ? refFromRange(main) : null;
        return { key: e.id, placeId: e.places[0], title: e.title, ref: first ? { ...first, label: labelForRange(main!) } : null, when: eventDates(e, system).primary };
      });
  }, [routes, eraEvents, system]);

  // The step nearest the middle of the screen is the one you're on (checked as you scroll, so a quick
  // scroll that stops between cards still lands on the right one)
  useEffect(() => {
    const root = storyRef.current;
    if (!root) return;
    let raf = 0;
    const pick = () => {
      raf = 0;
      const mid = root.getBoundingClientRect().top + root.clientHeight * 0.45;
      let best = -1;
      let bestD = Infinity;
      root.querySelectorAll<HTMLElement>('[data-step]').forEach(el => {
        const r = el.getBoundingClientRect();
        const d = mid < r.top ? r.top - mid : mid > r.bottom ? mid - r.bottom : 0;
        if (d < bestD) {
          bestD = d;
          best = Number(el.dataset.step);
        }
      });
      setActive(best);
    };
    const onScroll = () => (raf ||= requestAnimationFrame(pick));
    root.addEventListener('scroll', onScroll, { passive: true });
    pick();
    return () => {
      root.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [steps.length, places, phase]);

  // Arriving for one moment: scroll to it and step straight into its scene
  const opened = useRef(false);
  useEffect(() => {
    if (!openStep || opened.current || !places || !steps.length) return;
    const i = steps.findIndex(s => s.key === openStep);
    if (i < 0) return;
    opened.current = true;
    const s = steps[i];
    window.setTimeout(() => storyRef.current?.querySelector(`[data-step="${i}"]`)?.scrollIntoView({ block: 'center' }), 300);
    if (s.ref && openScene) setScene({ placeId: s.placeId, title: s.title, ref: s.ref, feel: s.feel ?? {} });
  }, [openStep, places, steps]); // eslint-disable-line react-hooks/exhaustive-deps

  const step = active >= 0 ? steps[active] : undefined;

  // Remember where you are (a moment you stop on for a little while), so Home can bring you back
  useEffect(() => {
    if (!step || phase !== 'map') return;
    const after = steps[active + 1];
    const t = window.setTimeout(() => recordVisit(era.id, { key: step.key, title: step.title, placeId: step.placeId }, steps.length, false, after && { key: after.key, title: after.title, placeId: after.placeId }), 1500);
    return () => window.clearTimeout(t);
  }, [step?.key, phase]); // eslint-disable-line react-hooks/exhaustive-deps
  // …and the scenes you step into
  useEffect(() => {
    if (!scene) return;
    const s = steps.find(x => x.placeId === scene.placeId && (x.title === scene.title || x.extra?.some(e => e.title === scene.title)));
    const i = s ? steps.indexOf(s) : -1;
    const after = steps[i + 1];
    if (s) recordVisit(era.id, { key: s.key, title: s.title, placeId: s.placeId }, steps.length, true, after && { key: after.key, title: after.title, placeId: after.placeId });
  }, [scene]); // eslint-disable-line react-hooks/exhaustive-deps

  // Clicking a pin on the map: go to that place's moment (again for the next one there), and light it up
  const [pinVisit, setPinVisit] = useState<{ placeId: string; index: number; at: number } | null>(null);
  const goToStep = (i: number) => {
    const s = steps[i];
    if (!s) return;
    storyRef.current?.querySelector(`[data-step="${i}"]`)?.scrollIntoView({ block: 'center', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    setPinVisit({ placeId: s.placeId, index: i, at: Date.now() });
  };
  const onPin = (placeId: string) => {
    if (placeId === 'you') return;
    const here = steps.map((s, i) => (s.placeId === placeId ? i : -1)).filter(i => i >= 0);
    if (!here.length) return;
    const from = pinVisit?.placeId === placeId ? pinVisit.index : active;
    goToStep(here.find(i => i > from) ?? here[0]);
  };
  useEffect(() => {
    if (!pinVisit) return;
    const t = window.setTimeout(() => setPinVisit(v => (v && v.at === pinVisit.at ? { ...v, at: 0 } : v)), 1800);
    return () => window.clearTimeout(t);
  }, [pinVisit]);
  const place = step && places?.get(step.placeId);
  useEffect(() => {
    if (phase !== 'map') return;
    if (!place) {
      if (active < 0 || active >= steps.length) mapRef.current?.flyTo({ center: stage.center, zoom: stage.zoom, pitch: desktop ? stage.pitch : 0, bearing: desktop ? stage.bearing : 0, duration: 2400, padding: desktop ? { right: 480 } : undefined });
      return;
    }
    // Close enough to read the land (hills, valleys), framed beside the story
    mapRef.current?.flyTo({
      center: [place.lng, place.lat],
      zoom: place.type === 'region' ? 6.2 : 9.2,
      pitch: desktop ? 64 : 0,
      bearing: desktop ? (active % 2 ? 18 : -22) : 0,
      duration: 3000,
      padding: desktop ? { right: 480, top: 60 } : { bottom: 0 },
    });
  }, [active, place, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  // Journeys drawn as far as the story has gone
  const stageRoutes = useMemo(() => {
    if (!places) return [];
    return routes.map(rt => {
      const coords = rt.stops.map(s => places.get(s.placeId)).filter(Boolean).map(p => [p!.lng, p!.lat] as [number, number]);
      const firstIdx = steps.findIndex(s => s.routeId === rt.id);
      const lastIdx = firstIdx + rt.stops.length - 1;
      const progress = active < firstIdx ? 0 : active > lastIdx ? coords.length - 1 : steps[active].routeIndex ?? 0;
      return { id: rt.id, coords, progress, active: step?.routeId === rt.id };
    });
  }, [places, routes, steps, active, step]);

  const pins: StagePin[] = useMemo(() => {
    if (!places) return [];
    const seen = new Map<string, StagePin>();
    steps.forEach((s, i) => {
      const p = places.get(s.placeId);
      if (!p) return;
      const prev = seen.get(p.id);
      const lit = i <= active || (prev?.lit ?? false);
      seen.set(p.id, { id: p.id, lng: p.lng, lat: p.lat, label: placeName(p.name), lit, active: step?.placeId === p.id, photo: photos[p.id]?.thumb });
    });
    const out = [...seen.values()];
    const rt = walk && routes.find(r => r.id === walk.routeId);
    if (rt) {
      const days = daysWalked(walk);
      const prog = progressAlong(rt, places, days * KM_PER_DAY);
      if (prog) out.push({ id: 'you', lng: prog.at[0], lat: prog.at[1], label: `You · ${Math.round(prog.km)} km`, lit: true, you: true });
    }
    return out;
  }, [places, steps, active, step, photos, walk, routes]);

  const powers = preview ? powersFor(era.id) : [];
  const world = era.range
    ? { powers: WORLD_POWERS.filter(p => p.from <= era.range![1] && p.to >= era.range![0]), events: WORLD_EVENTS.filter(e => e.year >= era.range![0] - 60 && e.year <= era.range![1] + 20) }
    : { powers: [], events: [] };
  const finds = FINDS.filter(f => f.eraId === era.id && (preview || f.reviewed));
  const topics = LIFE_TOPICS.filter(t => t.eras.includes(era.id) && (preview || t.reviewed)).slice(0, 4);
  const eraPeople = useMemo(() => {
    if (!people) return [];
    const ids = new Set(eraEvents.flatMap(e => e.people));
    return [...ids].map(id => people.get(id)).filter((p): p is PersonSummary => !!p && !/^(god|holy_spirit|jesus)_/.test(p.id)).sort((a, b) => b.verseCount - a.verseCount).slice(0, 16);
  }, [people, eraEvents]);
  const keyEvents = eraEvents.filter(e => !/^(Lifetime of|Birth of|Death of)\b/.test(e.title));
  const artFor = (ref: BibleReference | null) => (ref ? art.find(a => a.ref && a.ref.book === ref.book && Math.abs(a.ref.chapter - ref.chapter) <= 1) : undefined);

  const backdrop = BACKDROPS[era.id] ?? (steps[0] && photos[steps[0].placeId]?.large);
  const dates = system === 'scholarly' ? era.scholarly : era.traditional;
  const otherDates = system === 'scholarly' ? `Traditional: ${era.traditional}` : `Scholarly: ${era.scholarly}`;

  return (
    <div className="fixed inset-0 z-[60] overflow-hidden bg-[#07090c] font-sans text-[#f3e7d3]" role="dialog" aria-label={`Walk through ${era.name}`}>
      {/* The land */}
      <div className={`absolute inset-0 z-0 isolate transition-opacity duration-1000 ${phase === 'map' ? 'opacity-100' : 'opacity-0'} max-lg:bottom-[58vh]`}>
        <StageMap ref={mapRef} center={[35, 31]} zoom={1.6} pitch={0} bearing={0} terrain3d={desktop} routes={stageRoutes} pins={pins} powers={powers} onPin={onPin} />
      </div>

      {/* Arriving */}
      {phase !== 'map' && (
        <div className="absolute inset-0 z-20 flex items-center justify-center">
          {backdrop && (
            <img src={backdrop} alt="" className={`absolute inset-0 h-full w-full object-cover transition-[opacity,transform] duration-[2600ms] ease-out ${phase === 'backdrop' ? 'scale-105 opacity-100' : 'scale-100 opacity-0'}`} />
          )}
          <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/20 to-black/70" />
          <div className="relative text-center">
            {phase === 'counting' ? (
              <>
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#f3e7d3]/55">Travelling back</p>
                <p className="mt-3 font-serif text-6xl tabular-nums tracking-tight sm:text-8xl">{yearLabel(year)}</p>
              </>
            ) : (
              <div className="animate-in fade-in duration-1000">
                <p className="text-[11px] uppercase tracking-[0.3em] text-[#f3e7d3]/70">{dates}</p>
                <h1 className="mt-3 font-serif text-5xl sm:text-7xl">{era.name}</h1>
                <p className="mx-auto mt-4 max-w-xl px-6 text-lg text-[#f3e7d3]/80">{era.summary}</p>
              </div>
            )}
          </div>
          <button type="button" onClick={() => setPhase('map')} className="absolute bottom-8 right-8 rounded-full px-4 py-2 text-sm text-[#f3e7d3]/60 hover:bg-white/10 hover:text-[#f3e7d3]">
            Skip
          </button>
        </div>
      )}

      {scene && places?.get(scene.placeId) && (
        <SceneView
          place={places.get(scene.placeId)!}
          title={scene.title}
          verseRef={scene.ref}
          feel={scene.feel}
          era={era}
          eraYear={target}
          eraSound={stage.sound}
          photo={photos[scene.placeId]}
          art={artFor(scene.ref)}
          finds={FINDS.filter(f => (preview || f.reviewed) && f.chapters.some(c => c.book === scene.ref.book && scene.ref.chapter >= c.from && scene.ref.chapter <= c.to))}
          findImages={findImages}
          voices={voicesForRef(scene.ref, preview)}
          onClose={() => {
            setScene(null);
            if (sound) playAmbient(stage.sound);
          }}
          onOpenBible={onOpenBible}
        />
      )}

      {day && <DayInLife day={day} photo={photos[day.placeId]} onClose={() => (setDay(null), sound && playAmbient(stage.sound))} onOpenBible={onOpenBible} />}

      {/* Top bar */}
      <div className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-3 bg-gradient-to-b from-black/70 to-transparent px-5 pb-8 pt-4">
        <button type="button" onClick={onClose} className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-sm text-[#f3e7d3]/85 hover:bg-black/60">
          <ArrowLeft className="h-4 w-4" /> Leave {era.name}
        </button>
        <div className="hidden text-center md:block">
          <p className="font-serif text-lg leading-tight">{era.name}</p>
          <p className="text-[11px] text-[#f3e7d3]/55">{dates}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !sound;
            setSound(next);
            setSoundOn(next);
          }}
          aria-pressed={sound}
          className="inline-flex items-center gap-2 rounded-full bg-black/40 px-4 py-2 text-sm text-[#f3e7d3]/85 hover:bg-black/60"
        >
          {sound ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />} {sound ? 'Sound on' : 'Sound off'}
        </button>
      </div>

      {/* The story */}
      <div
        ref={storyRef}
        className={`absolute bottom-0 right-0 top-0 z-10 w-full overflow-y-auto transition-opacity duration-700 lg:w-[460px] max-lg:top-[42vh] ${phase === 'map' ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
        style={{ scrollbarWidth: 'none' }}
      >
        <div className="px-4 pb-[60vh] pt-24 lg:pr-6">
          {/* The era */}
          <section data-step={-1} className="min-h-[70vh] rounded-3xl border border-white/10 bg-[#120e0a]/90 p-6 shadow-2xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#f3e7d3]/55">{dates}</p>
            <p className="text-[11px] text-[#f3e7d3]/40">{otherDates}</p>
            <h2 className="mt-2 font-serif text-4xl">{era.name}</h2>
            <p className="mt-3 text-[15px] leading-relaxed text-[#f3e7d3]/80">{era.summary}</p>
            <div className="mt-5 rounded-2xl border border-[#d9ae7a]/30 bg-[#d9ae7a]/[0.08] px-4 py-4">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#f3e7d3]/55">What God was doing</p>
              <p className="mt-1 font-serif text-lg leading-relaxed">{era.godAtWork}</p>
            </div>
            <div className="mt-5">
              <p className="text-[11px] uppercase tracking-[0.18em] text-[#f3e7d3]/50">The world they lived in</p>
              <p className="mt-1 text-sm text-[#f3e7d3]/75">{era.empire}</p>
              {world.events.length > 0 && (
                <ul className="mt-2 space-y-1 text-sm text-[#f3e7d3]/65">
                  {world.events.map(e => (
                    <li key={e.label}>· {e.label}</li>
                  ))}
                </ul>
              )}
              {world.powers.length > 0 && <p className="mt-2 text-xs text-[#f3e7d3]/50">Powers of the day: {world.powers.map(p => p.name).join(', ')}</p>}
              {powers.length > 0 && <p className="mt-1 text-[11px] text-[#f3e7d3]/40">Shaded on the map (approximate extent): {powers.map(p => p.name).join(', ')}</p>}
            </div>
            {era.caveats.length > 0 && (
              <div className="mt-5 space-y-2 text-foreground">
                {era.caveats.map(c => (
                  <CaveatNote key={c} id={c} />
                ))}
              </div>
            )}
            {era.books.length > 0 && (
              <div className="mt-5 flex flex-wrap gap-1.5">
                {era.books.map(b => (
                  <button key={`${b.book}-${b.from ?? 1}`} type="button" onClick={() => onOpenBible({ book: b.book, chapter: b.from ?? 1 })} className="inline-flex items-center gap-1 rounded-full border border-white/20 px-2.5 py-0.5 text-xs text-[#f3e7d3]/75 hover:bg-white/10">
                    <BookOpen className="h-3 w-3" /> {b.book}
                    {b.from ? ` ${b.from}–${b.to}` : ''}
                  </button>
                ))}
              </div>
            )}
            <p className="mt-6 flex items-center gap-2 text-sm text-[#f3e7d3]/55">
              <Footprints className="h-4 w-4" /> Scroll to walk through the era
            </p>
          </section>

          {/* Stop by stop */}
          {steps.map((s, i) => {
            const p = places?.get(s.placeId);
            const prev = i > 0 && steps[i - 1].routeId === s.routeId ? places?.get(steps[i - 1].placeId) : undefined;
            const km = p && prev && p.id !== prev.id ? distanceKm(prev, p) : 0;
            const photo = photos[s.placeId];
            const painting = artFor(s.ref);
            const newRoute = i === 0 || steps[i - 1].routeId !== s.routeId;
            return (
              <section key={s.key} data-step={i} className={`mt-[30vh] rounded-3xl border bg-[#120e0a]/90 p-5 shadow-2xl transition-[opacity,border-color] duration-500 ${i === active ? 'border-[#f5dfb8]/40 opacity-100' : 'border-white/10 opacity-60'} ${pinVisit?.index === i && pinVisit.at ? 'tw-step-flash' : ''}`}>
                {newRoute && s.who && (
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] uppercase tracking-[0.22em] text-[#d9ae7a]">
                      {s.who}
                      {s.draft && <DraftBadge />}
                    </p>
                    {s.routeId &&
                      (walk?.routeId === s.routeId ? (
                        <span className="inline-flex items-center gap-1 text-[11px] text-amber-300">
                          <Footprints className="h-3.5 w-3.5" /> You’re walking this
                        </span>
                      ) : (
                        <button type="button" onClick={() => (startWalk(s.routeId!), setWalkState(getWalk()))} className="inline-flex items-center gap-1 rounded-full border border-amber-300/40 px-2.5 py-1 text-[11px] text-amber-200 hover:bg-amber-300/10">
                          <Footprints className="h-3.5 w-3.5" /> Walk this with your reading
                        </button>
                      ))}
                  </div>
                )}
                {photo && (
                  <figure className="-mx-5 -mt-5 mb-4 overflow-hidden rounded-t-3xl">
                    <img src={photo.large} alt={photo.alt} loading="lazy" className="h-44 w-full object-cover" />
                    <PhotoCredit photo={photo} className="px-5 pt-1.5 text-[10px] text-[#f3e7d3]/40" />
                  </figure>
                )}
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#f3e7d3]/50">
                  {p ? placeName(p.name) : 'Somewhere in the land'}
                  {s.when ? ` · ${s.when}` : ''}
                </p>
                <h3 className="mt-1 font-serif text-2xl leading-snug">{s.title}</h3>
                {km > 20 && (
                  <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-3 py-1 text-xs text-[#f3e7d3]/70">
                    <Footprints className="h-3.5 w-3.5" /> {Math.round(km / 10) * 10 > 1000 ? (Math.round(km / 50) * 50).toLocaleString() : Math.round(km / 10) * 10} km from {placeName(prev!.name)} · {onFoot(km)}
                  </p>
                )}
                {s.ref && (
                  <button type="button" onClick={() => onOpenBible(s.ref!)} className="mt-3 flex items-center gap-1.5 text-sm text-[#f5dfb8]/85 underline-offset-4 hover:underline">
                    <BookOpen className="h-3.5 w-3.5" /> Read {s.ref.label}
                  </button>
                )}
                {painting && (
                  <figure className="mt-4 flex gap-3 rounded-2xl bg-white/[0.04] p-2.5">
                    <img src={painting.thumb} alt={painting.alt} loading="lazy" className="h-16 w-20 shrink-0 rounded-lg object-cover" />
                    <figcaption className="text-xs text-[#f3e7d3]/65">
                      <span className="block text-[10px] uppercase tracking-[0.16em] text-[#f3e7d3]/45">{painting.kind === 'art' ? 'An artist’s imagining' : 'Museum object'}</span>
                      {painting.caption}
                      {painting.artist ? ` · ${painting.artist}${painting.date ? `, ${painting.date}` : ''}` : ''}
                    </figcaption>
                  </figure>
                )}
                {s.caveat && <p className="mt-4 border-l-2 border-[#d9ae7a]/50 pl-3 text-xs leading-relaxed text-[#f3e7d3]/60">{s.caveat}</p>}
                {pinVisit?.index === i && (() => {
                  const here = steps.map((x, j) => (x.placeId === s.placeId ? j : -1)).filter(j => j >= 0);
                  if (here.length < 2) return null;
                  const n = here.indexOf(i);
                  return (
                    <p className="mt-4 flex items-center gap-2 text-[11px] text-[#f3e7d3]/55">
                      Moment {n + 1} of {here.length} here
                      <button type="button" onClick={() => goToStep(here[(n + 1) % here.length])} className="rounded-full border border-white/20 px-2 py-0.5 hover:bg-white/10">
                        {n + 1 < here.length ? 'Next here' : 'Back to the first'}
                      </button>
                    </p>
                  );
                })()}
                {s.ref && p && (
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setScene({ placeId: s.placeId, title: s.title, ref: s.ref!, feel: s.feel ?? {} })}
                      className="inline-flex items-center gap-2 rounded-full bg-[#f5dfb8] px-4 py-2 text-sm font-medium text-[#1a140e] transition-opacity hover:opacity-90"
                    >
                      {s.feel?.time === 'night' ? <Moon className="h-4 w-4" /> : s.feel?.time === 'dawn' ? <Sunrise className="h-4 w-4" /> : <Eye className="h-4 w-4" />} Be there
                    </button>
                    {s.extra?.map(x => (
                      <button
                        key={x.ref.label}
                        type="button"
                        onClick={() => setScene({ placeId: s.placeId, title: x.title, ref: x.ref, feel: x })}
                        className="inline-flex items-center gap-2 rounded-full border border-[#f5dfb8]/40 px-4 py-2 text-sm text-[#f5dfb8] hover:bg-white/5"
                      >
                        {x.time === 'night' ? <Moon className="h-4 w-4" /> : <Eye className="h-4 w-4" />} {x.title.replace(/[“”]/g, '')}
                      </button>
                    ))}
                  </div>
                )}
              </section>
            );
          })}

          {/* Everything else TimeWalk knows about the era */}
          <section data-step={steps.length} className="mt-[30vh] rounded-3xl border border-white/10 bg-[#120e0a]/90 p-6 shadow-2xl">
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#d9ae7a]">The whole era</p>
            {keyEvents.length > 0 && (
              <>
                <h3 className="mt-3 font-serif text-2xl">Events</h3>
                <ol className="mt-3 space-y-2.5 border-l border-white/15 pl-4">
                  {keyEvents.map(e => {
                    const d = eventDates(e, system);
                    const main = primaryRef(e.refs);
                const first = main ? refFromRange(main) : null;
                    return (
                      <li key={e.id}>
                        <p className="text-[15px]">{e.title}</p>
                        <p className="text-xs text-[#f3e7d3]/55">
                          {d.primary}
                          {d.secondary ? ` · ${d.secondary}` : ''}
                        </p>
                        {first && (
                          <button type="button" onClick={() => onOpenBible(first)} className="text-xs text-[#f5dfb8]/75 underline underline-offset-2">
                            Read {labelForRange(main!)}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </>
            )}
            {eraPeople.length > 0 && (
              <>
                <h3 className="mt-6 font-serif text-2xl">People</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {eraPeople.map(p => (
                    <span key={p.id} className="rounded-full border border-white/15 px-2.5 py-0.5 text-xs text-[#f3e7d3]/75">
                      {p.title || p.name}
                    </span>
                  ))}
                </div>
              </>
            )}
            {art.length > 0 && (
              <>
                <h3 className="mt-6 font-serif text-2xl">In art and artifacts</h3>
                <p className="mt-1 text-xs text-[#f3e7d3]/50">Paintings show how artists imagined these events, often centuries later; they are interpretations, not records.</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {art.map(a => (
                    <figure key={a.id}>
                      <img src={a.thumb} alt={a.alt} loading="lazy" className="aspect-[4/3] w-full rounded-xl object-cover" />
                      <figcaption className="mt-1 text-[11px] leading-snug text-[#f3e7d3]/60">
                        {a.caption}
                        {a.artist ? ` · ${a.artist}` : ''}
                      </figcaption>
                    </figure>
                  ))}
                </div>
              </>
            )}
          </section>
          {(scaleFor(era.id, preview).length > 0 || daysFor(era.id, preview).length > 0) && (
            <section className="mt-6 rounded-3xl border border-white/10 bg-[#120e0a]/90 p-5">
              <h3 className="font-serif text-2xl">At human scale</h3>
              {daysFor(era.id, preview).length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {daysFor(era.id, preview).map(d => (
                    <button key={d.id} type="button" onClick={() => setDay(d)} className="inline-flex items-center gap-2 rounded-full bg-[#f5dfb8] px-4 py-2 text-sm font-medium text-[#1a140e] hover:opacity-90">
                      <Sunrise className="h-4 w-4" /> {d.title}
                    </button>
                  ))}
                </div>
              )}
              {scaleFor(era.id, preview).length > 0 && (
                <div className="mt-4">
                  <ScaleCards facts={scaleFor(era.id, preview)} onGoTo={onOpenBible} dark />
                </div>
              )}
            </section>
          )}
          {namesFor(era.id, preview).length > 0 && (
            <section className="mt-6 rounded-3xl border border-white/10 bg-[#120e0a]/90 p-5">
              <h3 className="font-serif text-2xl">Names in the original languages</h3>
              <div className="mt-3">
                <OriginalNames names={namesFor(era.id, preview)} onGoTo={onOpenBible} dark />
              </div>
            </section>
          )}
          {artifactsFor(era.id, preview).length > 0 && (
            <section className="mt-6 space-y-3">
              {artifactsFor(era.id, preview).map(a => (
                <ArtifactViewer key={a.id} artifact={a} onGoTo={onOpenBible} dark />
              ))}
            </section>
          )}
          {voicesFor(era.id, preview).length > 0 && (
            <section className="mt-6 rounded-3xl border border-white/10 bg-[#120e0a]/90 p-5">
              <h3 className="font-serif text-2xl">Voices from outside the Bible</h3>
              <p className="mt-1 text-xs text-[#f3e7d3]/50">Ancient inscriptions and historians naming the same people, places and events.</p>
              <div className="mt-3 space-y-3">
                {voicesFor(era.id, preview).map(v => (
                  <VoiceCard key={v.id} voice={v} photo={v.findId ? findImages[v.findId] : undefined} onGoTo={onOpenBible} dark />
                ))}
              </div>
            </section>
          )}
          {(finds.length > 0 || topics.length > 0) && (
            <section className="mt-6 space-y-4 text-foreground">
              {finds.length > 0 && (
                <div className="rounded-3xl border border-white/10 bg-[#120e0a]/90 p-5">
                  <h3 className="flex items-center gap-2 font-serif text-2xl text-[#f3e7d3]">
                    <Landmark className="h-5 w-5" /> Archaeology from this era
                  </h3>
                  <div className="mt-3 space-y-3">
                    {finds.map(f => (
                      <FindCard key={f.id} find={f} photo={findImages[f.id]} onGoTo={onOpenBible} compact />
                    ))}
                  </div>
                </div>
              )}
              {topics.length > 0 && (
                <div className="rounded-3xl border border-white/10 bg-[#120e0a]/90 p-5">
                  <h3 className="font-serif text-2xl text-[#f3e7d3]">Daily life</h3>
                  <div className="mt-3 space-y-3">
                    {topics.map(t => (
                      <LifeCard key={t.id} topic={t} onGoTo={onOpenBible} />
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}
          <button type="button" onClick={onClose} className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#f5dfb8] px-5 py-2.5 text-sm font-medium text-[#1a140e]">
            <X className="h-4 w-4" /> Back to the present
          </button>
        </div>
      </div>
    </div>
  );
}
