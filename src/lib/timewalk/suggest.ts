// ============ Where to go in TimeWalk today (for Home) ============
//
// One suggestion, chosen from what you've been doing:
//   - Continue your visit: an era you were walking through and didn't finish, when it's where you've
//     been reading, or you went there after your latest reading.
//   - From your reading: the moment a chapter you've read lately belongs to, if you haven't been there.
//   - Tour of the day: otherwise, a moment you haven't seen (a new one each day, the same all day).
// The other good option, when there is one, comes along as a quieter second choice.

import { dateKey } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { eraOfEvent, getEvents, getPlacePhotos, labelForRange, primaryRef, refFromRange } from './data';
import { getEra } from './eras';
import { findMoment, preview, type MomentLink } from './moments';
import { routesFor, stageFor } from './stage';
import { beenTo, getVisits, unfinished, type EraVisit } from './visits';

export type SuggestionKind = 'continue' | 'reading' | 'tour';

export interface Go {
  eraId: string;
  stepKey: string;
  /** Step straight into the scene (a new moment), or land on the moment (picking up a visit) */
  scene: boolean;
}

export interface Suggestion {
  kind: SuggestionKind;
  go: Go;
  title: string;
  placeId?: string;
  refLabel?: string;
  eraName: string;
  /** Why this one, in a few words */
  why: string;
  /** A visit's progress */
  progress?: { seen: number; total: number };
  /** The other good option */
  also?: { label: string; go: Go };
}

const READ_DAYS = 10;
const VISIT_DAYS = 30;
const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);
const daysAgo = (iso: string, now: Date) => (now.getTime() - new Date(iso).getTime()) / 86_400_000;

/** The latest chapter you've read that belongs to a TimeWalk moment */
async function fromReading(now: Date): Promise<(MomentLink & { chapter: string; readAt: string }) | null> {
  const recent = getReadingHistory()
    .filter(h => daysAgo(h.timestamp, now) <= READ_DAYS)
    .slice(0, 8);
  for (const h of recent) {
    // The moment filed under this chapter, or else the biggest one the chapter is part of (Exodus 14 is in "Wilderness Wanderings")
    const m = (await findMoment(h.book, h.chapter)) ?? (await allMoments()).filter(x => x.chapters.has(`${h.book}:${h.chapter}`)).sort((a, b) => b.weight - a.weight)[0] ?? null;
    if (m && stageFor(m.eraId)) return { ...m, chapter: `${short(h.book)} ${h.chapter}`, readAt: h.timestamp };
  }
  return null;
}

/** Every moment the walks open on (journey stops where shown, otherwise events with a place), with how much it matters to the story */
type Weighed = MomentLink & { weight: number; /** "Book:chapter" for every chapter it covers */ chapters: Set<string> };
let momentsCache: Promise<Weighed[]> | null = null;
function allMoments(): Promise<Weighed[]> {
  return (momentsCache ??= buildMoments().catch(e => ((momentsCache = null), Promise.reject(e))));
}
async function buildMoments(): Promise<Weighed[]> {
  const [events, photos] = await Promise.all([getEvents(), getPlacePhotos().catch(() => ({}) as Record<string, unknown>)]);
  const out: Weighed[] = [];
  const withRoutes = new Set<string>();
  for (const eraId of new Set(events.map(e => eraOfEvent(e)?.id).filter(Boolean) as string[])) {
    const routes = routesFor(eraId, preview());
    if (!routes.length || !stageFor(eraId)) continue;
    withRoutes.add(eraId);
    // Hand-made journeys: every stop is a moment worth seeing
    for (const rt of routes) rt.stops.forEach((s, i) => out.push({ eraId, stepKey: `${rt.id}-${i}`, title: s.label, placeId: s.placeId, refLabel: s.ref.label, weight: 20, chapters: new Set([`${s.ref.book}:${s.ref.chapter}`]) }));
  }
  for (const e of events) {
    const era = eraOfEvent(e);
    if (!era || withRoutes.has(era.id) || !stageFor(era.id)) continue;
    if (!e.places.length || /^(Lifetime of)\b/.test(e.title)) continue;
    const main = primaryRef(e.refs);
    if (!main) continue;
    // Told in more places and with more people: the bigger moments (Holy Week, the Exodus…); king lists weigh less
    const weight = e.refs.length + e.people.length + (photos[e.places[0]] ? 2 : 0) - (/^Reign of\b/.test(e.title) ? 3 : 0);
    const chapters = new Set(e.refs.map(refFromRange).filter(Boolean).map(r => `${r!.book}:${r!.chapter}`));
    out.push({ eraId: era.id, stepKey: e.id, title: e.title, placeId: e.places[0], refLabel: labelForRange(main), weight, chapters });
  }
  return out;
}

/** A number from a string (the same every time) */
function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Today's moment: one you haven't been to, the same all day */
const TOUR_POOL = 80;
export async function tourOfTheDay(now = new Date()): Promise<MomentLink | null> {
  const all = (await allMoments()).sort((a, b) => b.weight - a.weight);
  const fresh = all.filter(m => !beenTo(m.eraId, m.stepKey));
  const pool = (fresh.length ? fresh : all).slice(0, TOUR_POOL);
  if (!pool.length) return null;
  return pool[hash(dateKey(now)) % pool.length];
}

const eraName = (id: string) => getEra(id)?.name ?? 'TimeWalk';
/** Carrying on: the moment after the one you left on (landing on it, ready to step in) */
const ahead = (v: EraVisit) => v.next ?? { key: v.stepKey, title: v.title, placeId: v.placeId };
const continueGo = (v: EraVisit): Go => ({ eraId: v.eraId, stepKey: ahead(v).key, scene: false });

export async function suggestVisit(now = new Date()): Promise<Suggestion | null> {
  const read = await fromReading(now);
  const open = getVisits().find(v => unfinished(v) && daysAgo(v.at, now) <= VISIT_DAYS) ?? null;
  const readNew = read && !beenTo(read.eraId, read.stepKey);

  // Reading in the era you were already walking through: carry on there (at the moment you're reading, if it's new)
  if (open && read && read.eraId === open.eraId) {
    const go: Go = readNew ? { eraId: read.eraId, stepKey: read.stepKey, scene: true } : continueGo(open);
    return {
      kind: 'continue',
      go,
      title: readNew ? read.title : ahead(open).title,
      placeId: readNew ? read.placeId : ahead(open).placeId,
      refLabel: readNew ? read.refLabel : undefined,
      eraName: eraName(open.eraId),
      why: readNew ? `Your visit goes on where you’ve been reading, ${read.chapter}` : `Next on your visit, after ${open.title}`,
      progress: { seen: open.seen.length, total: open.total },
    };
  }

  // A new moment from your reading (unless you've gone walking since you read it)
  if (read && readNew && (!open || read.readAt > open.at)) {
    return {
      kind: 'reading',
      go: { eraId: read.eraId, stepKey: read.stepKey, scene: true },
      title: read.title,
      placeId: read.placeId,
      refLabel: read.refLabel,
      eraName: eraName(read.eraId),
      why: `Because you’ve been reading ${read.chapter}`,
      also: open ? { label: `Or continue your visit to ${eraName(open.eraId)}`, go: continueGo(open) } : undefined,
    };
  }

  // Pick up where you left off
  if (open) {
    return {
      kind: 'continue',
      go: continueGo(open),
      title: ahead(open).title,
      placeId: ahead(open).placeId,
      eraName: eraName(open.eraId),
      why: `Next on your visit, after ${open.title} (${daysAgo(open.at, now) < 1 ? 'today' : daysAgo(open.at, now) < 2 ? 'yesterday' : `${Math.floor(daysAgo(open.at, now))} days ago`})`,
      progress: { seen: open.seen.length, total: open.total },
      also: read && readNew ? { label: `Or be there for ${read.chapter}`, go: { eraId: read.eraId, stepKey: read.stepKey, scene: true } } : undefined,
    };
  }

  // A tour of the day
  const tour = await tourOfTheDay(now);
  if (!tour) return null;
  const era = getEra(tour.eraId);
  return {
    kind: 'tour',
    go: { eraId: tour.eraId, stepKey: tour.stepKey, scene: true },
    title: tour.title,
    placeId: tour.placeId,
    refLabel: tour.refLabel,
    eraName: eraName(tour.eraId),
    why: era?.godAtWork ?? 'A new moment each day',
  };
}
