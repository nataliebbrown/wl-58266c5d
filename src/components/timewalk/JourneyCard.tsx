import { useEffect, useState } from 'react';
import { Footprints, X } from 'lucide-react';
import type { BibleReference } from '@/lib/bibleApi';
import { ROUTES, getStagePlaces, type StagePlace } from '@/lib/timewalk/stage';
import { KM_PER_DAY, daysWalked, getWalk, progressAlong, stopWalk, type WalkState } from '@/lib/timewalk/journey';

const placeName = (n: string) => n.replace(/\s*\([^)]*\)\s*$/, '');

/** Your journey: how far your reading has carried you along the road you chose */
export function JourneyCard({ onOpenEra, onOpenBible }: { onOpenEra: (eraId: string) => void; onOpenBible: (ref: BibleReference) => void }) {
  const [walk, setWalk] = useState<WalkState | null>(() => getWalk());
  const [places, setPlaces] = useState<Map<string, StagePlace> | null>(null);
  useEffect(() => {
    getStagePlaces().then(setPlaces);
    const refresh = () => setWalk(getWalk());
    window.addEventListener('timewalk:journey', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('timewalk:journey', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const route = walk && ROUTES.find(r => r.id === walk.routeId);
  if (!walk || !route || !places) return null;
  const days = daysWalked(walk);
  const p = progressAlong(route, places, days * KM_PER_DAY);
  if (!p) return null;
  const from = route.stops[p.leg];
  const to = route.stops[p.leg + 1];
  const pct = Math.round((p.km / p.totalKm) * 100);

  return (
    <section className="mb-6 rounded-3xl border border-amber-300/25 bg-amber-300/[0.05] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-[0.2em] text-foreground/55">
            <Footprints className="h-3.5 w-3.5" /> Your journey · {route.title}
          </p>
          <p className="mt-1 font-serif text-2xl text-foreground/90">
            {p.done ? `You’ve walked the whole way: ${Math.round(p.totalKm).toLocaleString()} km` : `${Math.round(p.km).toLocaleString()} of ${Math.round(p.totalKm).toLocaleString()} km`}
          </p>
          <p className="text-xs text-foreground/55">
            {days} day{days === 1 ? '' : 's'} of reading · each day you read is a day’s walk (about {KM_PER_DAY} km)
          </p>
        </div>
        <button type="button" onClick={() => (stopWalk(), setWalk(null))} aria-label="Stop this journey" title="Stop this journey" className="flex size-8 items-center justify-center rounded-full text-foreground/45 hover:bg-foreground/[0.06] hover:text-foreground">
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="relative mt-4 h-2 rounded-full bg-foreground/10">
        <div className="absolute inset-y-0 left-0 rounded-full bg-amber-300 transition-[width] duration-700" style={{ width: `${Math.max(2, pct)}%` }} />
      </div>
      {!p.done && to && (
        <p className="mt-3 text-sm text-foreground/75">
          On the road from {placeName(places.get(from.placeId)?.name ?? '')} to {placeName(places.get(to.placeId)?.name ?? '')}. Next:{' '}
          <button type="button" onClick={() => onOpenBible(to.ref)} className="underline decoration-foreground/30 underline-offset-2 hover:decoration-foreground">
            {to.label} ({to.ref.label})
          </button>
        </p>
      )}
      <button type="button" onClick={() => onOpenEra(route.eraId)} className="mt-3 text-sm text-foreground/60 hover:text-foreground">
        See where you are on the map →
      </button>
    </section>
  );
}
