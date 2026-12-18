// ============ Where to go in TimeWalk today (for Home) ============
//
// One suggestion, chosen from what you've been doing, always with the reason it's for you:
//   - Continue your visit: an era you were walking through and didn't finish, when it's where you've
//     been reading, or you went there after your latest reading.
//   - From your reading: the moment a chapter you've read lately belongs to, if you haven't been there.
//   - For today's reading: where today's plan reading happens, before you read it.
//   - Continue your visit: otherwise, the era you left part-way.
//   - A book you keep coming back to: a moment from it you haven't seen.
//   - Next in the story: the era after one you finished walking.
//   - Tour of the day: otherwise, a moment you haven't seen (the same all day), with a reason from your profile.
// The other good option, when there is one, comes along as a quieter second choice.

import { dateKey } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { getQuizData } from '@/lib/onboardingState';
import { getActivePlan, getPlanDay, getTodayPlanDay } from '@/lib/readingPlan';
import { eraOfEvent, getEvents, getPlacePhotos, labelForRange, primaryRef, refFromRange } from './data';
import { ERAS, getEra } from './eras';
import { findMoment, preview, type MomentLink } from './moments';
import { routesFor, stageFor } from './stage';
import { beenTo, getVisits, unfinished, type EraVisit } from './visits';

export type SuggestionKind = 'continue' | 'reading' | 'today' | 'book' | 'story' | 'tour';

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
    const m = await momentFor(h.book, h.chapter);
    if (m) return { ...m, chapter: `${short(h.book)} ${h.chapter}`, readAt: h.timestamp };
  }
  return null;
}

/** The moment a chapter belongs to: the one filed under it, or else the biggest it's part of (Exodus 14 is in "Wilderness Wanderings") */
async function momentFor(book: string, chapter: number): Promise<MomentLink | null> {
  const m = (await findMoment(book, chapter)) ?? (await allMoments()).filter(x => x.chapters.has(`${book}:${chapter}`)).sort((a, b) => b.weight - a.weight)[0] ?? null;
  return m && stageFor(m.eraId) ? m : null;
}

/** Today's reading-plan chapter, if they haven't read it yet */
function planToday(now: Date): { book: string; chapter: number } | null {
  try {
    const plan = getActivePlan();
    if (!plan) return null;
    const t = getTodayPlanDay(plan, now);
    if (t.doneToday) return null;
    const c = getPlanDay(plan.planId, t.day)?.chapters[0];
    return c ? { book: c.book, chapter: c.chapter } : null;
  } catch {
    return null;
  }
}

/** The books they've read most in the last month (at least three chapters), most first */
const BOOK_DAYS = 30;
function booksLately(now: Date): string[] {
  const n = new Map<string, number>();
  getReadingHistory()
    .filter(h => daysAgo(h.timestamp, now) <= BOOK_DAYS)
    .forEach(h => n.set(h.book, (n.get(h.book) ?? 0) + 1));
  return [...n.entries()].filter(([, c]) => c >= 3).sort((a, b) => b[1] - a[1]).map(([b]) => b);
}

/** A moment from a book they haven't seen (one of its biggest, the same all day) */
async function freshFromBook(book: string, now: Date): Promise<MomentLink | null> {
  const pool = (await allMoments())
    .filter(m => [...m.chapters].some(c => c.startsWith(`${book}:`)) && !beenTo(m.eraId, m.stepKey))
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 5);
  return pool.length ? pool[hash(`${dateKey(now)}:${book}`) % pool.length] : null;
}

/** The era after the latest one they walked all the way through, and a moment in it they haven't seen */
async function nextInStory(now: Date): Promise<{ after: string; moment: MomentLink } | null> {
  const done = getVisits().filter(v => !unfinished(v)).sort((a, b) => b.at.localeCompare(a.at))[0];
  if (!done) return null;
  const i = ERAS.findIndex(e => e.id === done.eraId);
  for (const next of ERAS.slice(i + 1)) {
    if (!stageFor(next.id)) continue;
    const pool = (await allMoments()).filter(m => m.eraId === next.id && !beenTo(m.eraId, m.stepKey)).sort((a, b) => b.weight - a.weight).slice(0, 5);
    if (pool.length) return { after: done.eraId, moment: pool[hash(dateKey(now)) % pool.length] };
  }
  return null;
}

/** Why a tour of the day, from what they told us about themselves */
export function tourReason(quiz: { learningStyle?: string | null; currentSeason?: string | null; spiritualBackground?: string | null } = getQuizData() ?? {}): string {
  if (quiz.learningStyle === 'visual_learner') return 'You said you learn best by seeing, so here’s a new place to stand in each day.';
  if (quiz.currentSeason === 'understand_bible') return 'You want to understand the Bible better. Seeing where it happened helps the story fit together.';
  if (quiz.learningStyle === 'connections_patterns') return 'You love seeing how Scripture connects. Each place links to others across the whole story.';
  if (quiz.spiritualBackground === 'new_to_faith' || quiz.spiritualBackground === 'exploring_faith') return 'A gentle way into the Bible: stand where it happened, then read it.';
  if (quiz.learningStyle === 'reading_reflection') return 'You like to read and reflect. Standing in the place first gives the words somewhere to land.';
  if (quiz.learningStyle === 'conversation_discussion') return 'You like to talk things through. Visit, then tell Sophia what you noticed.';
  if (quiz.learningStyle === 'hands_on_interactive') return 'You learn by doing. Step into the scene and look around.';
  return 'Somewhere you haven’t been yet. Read Scripture where it happened.';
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
      why: `Because you’ve been reading ${read.chapter}.`,
      also: open ? { label: `Or continue your visit to ${eraName(open.eraId)}`, go: continueGo(open) } : undefined,
    };
  }

  // Today's plan reading: see where it happens, before reading it
  const today = planToday(now);
  const todayMoment = today ? await momentFor(today.book, today.chapter) : null;
  if (today && todayMoment && !beenTo(todayMoment.eraId, todayMoment.stepKey)) {
    const ch = `${short(today.book)} ${today.chapter}`;
    return {
      kind: 'today',
      go: { eraId: todayMoment.eraId, stepKey: todayMoment.stepKey, scene: true },
      title: todayMoment.title,
      placeId: todayMoment.placeId,
      refLabel: todayMoment.refLabel,
      eraName: eraName(todayMoment.eraId),
      why: `Where today’s reading happens. See it before you read ${ch}.`,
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

  // A book they keep coming back to
  for (const book of booksLately(now).slice(0, 2)) {
    const m = await freshFromBook(book, now);
    if (m)
      return {
        kind: 'book',
        go: { eraId: m.eraId, stepKey: m.stepKey, scene: true },
        title: m.title,
        placeId: m.placeId,
        refLabel: m.refLabel,
        eraName: eraName(m.eraId),
        why: `You’ve been spending time in ${short(book) === 'Psalm' ? 'the Psalms' : book} lately. Here’s a moment from it you haven’t seen.`,
      };
  }

  // Next in the story, after an era they walked all the way through
  const story = await nextInStory(now);
  if (story) {
    const m = story.moment;
    return {
      kind: 'story',
      go: { eraId: m.eraId, stepKey: m.stepKey, scene: true },
      title: m.title,
      placeId: m.placeId,
      refLabel: m.refLabel,
      eraName: eraName(m.eraId),
      why: `Next in the story, after your walk through ${eraName(story.after)}.`,
    };
  }

  // A tour of the day
  const tour = await tourOfTheDay(now);
  if (!tour) return null;
  return {
    kind: 'tour',
    go: { eraId: tour.eraId, stepKey: tour.stepKey, scene: true },
    title: tour.title,
    placeId: tour.placeId,
    refLabel: tour.refLabel,
    eraName: eraName(tour.eraId),
    why: tourReason(),
  };
}
