// ============ "Step into this moment": find the TimeWalk scene for a passage ============
//
// From the Bible reader, Home, Behind the Text or Pattern Explorer: the journey stop (when the
// journeys are reviewed, or previewing) or the event with a place (always) that a chapter belongs
// to, so the era walk can open right on it.

import { eraOfEvent, getEvents, labelForRange, primaryRef, refFromRange } from './data';
import { ROUTES } from './stage';

export interface MomentLink {
  eraId: string;
  /** The walk's step to open (a journey stop "routeId-index", or an event id) */
  stepKey: string;
  title: string;
  /** Where it happens */
  placeId?: string;
  /** The passage it comes from, e.g. "John 3:1–21" */
  refLabel?: string;
}

export const preview = () => {
  try {
    return localStorage.getItem('wl-preview-drafts') === '1';
  } catch {
    return false;
  }
};

export async function findMoment(book: string, chapter: number, placeId?: string): Promise<MomentLink | null> {
  if (preview() || ROUTES.some(r => r.reviewed)) {
    for (const rt of ROUTES) {
      if (!rt.reviewed && !preview()) continue;
      const i = rt.stops.findIndex(s => (placeId ? s.placeId === placeId : s.ref.book === book && s.ref.chapter === chapter));
      if (i >= 0) return { eraId: rt.eraId, stepKey: `${rt.id}-${i}`, title: rt.stops[i].label, placeId: rt.stops[i].placeId, refLabel: rt.stops[i].ref.label };
    }
  }
  const events = await getEvents();
  for (const e of events) {
    if (!e.places.length || /^(Lifetime of)\b/.test(e.title)) continue;
    if (placeId && !e.places.includes(placeId)) continue;
    const main = primaryRef(e.refs);
    const ref = main ? refFromRange(main) : null;
    if (!placeId && (!ref || ref.book !== book || ref.chapter !== chapter)) continue;
    const era = eraOfEvent(e);
    if (era) return { eraId: era.id, stepKey: e.id, title: e.title, placeId: placeId ?? e.places[0], refLabel: main ? labelForRange(main) : undefined };
  }
  return null;
}
