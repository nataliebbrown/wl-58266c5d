// ============ Home, arranged their way ============
//
// Home starts from a suggested order: their profile's order (src/lib/experience.ts), gently adjusted
// by what they actually use. A card they open often climbs a little (never more than a few places);
// it's worked out once a day, so nothing shuffles while they're looking.
//
// They can also arrange Home themselves (Edit Home): reorder cards within a column, hide cards, or
// start from a layout (Simple, Balanced, Everything). Once they arrange it, their order is kept as is.
// Some cards (Your intention, Word of the day) start hidden and show only when they choose them.
// Fixed in place: today's reading, Sophia, the header and greeting, and cards that come and go on their own.
// Everything stays on this device for now.

import { getActivities, type ActivityType } from '@/lib/activityLog';
import type { HomeCard } from '@/lib/experience';

export type CenterId = 'path' | 'intention' | 'word' | 'wholeness' | Exclude<HomeCard, 'week'>;
export type LeftId = 'today' | 'rhythm';
export type CardId = CenterId | LeftId | 'week';
export type Preset = 'simple' | 'balanced' | 'everything';

export const CARD_INFO: Record<CardId, { name: string; about: string }> = {
  path: { name: 'Your learning path', about: 'Where you are in Learn' },
  intention: { name: 'Your intention', about: 'What God is inviting you into this season' },
  wholeness: { name: 'Living whole', about: 'Your focus this week, and the parts of your life before God' },
  word: { name: 'Word of the day', about: 'A Hebrew or Greek word, and what it shows about God' },
  study: { name: 'Continue your study', about: 'Pick up a study where you left it' },
  continue: { name: 'Continue reading', about: 'Back to where you were in the Bible' },
  timewalk: { name: 'TimeWalk', about: 'Step into the places and times of the Bible' },
  constellation: { name: 'Your constellation', about: 'The light you’ve gathered' },
  journal: { name: 'Journal', about: 'What you’ve noticed and written' },
  lead: { name: 'Prepare to lead', about: 'This week’s passage for your group' },
  community: { name: 'Find community', about: 'A way toward others' },
  breathe: { name: 'A minute to breathe', about: 'A short, quiet pause' },
  deeper: { name: 'Go deeper', about: 'Threads and patterns across Scripture' },
  today: { name: 'Today', about: 'Your heart and God today' },
  rhythm: { name: 'Your practices', about: 'Every day, and this week' },
  week: { name: 'This week', about: 'Your week at a glance' },
};

/** Every center card someone could choose (Prepare to lead only for those who lead) */
const ALL_CENTER: CenterId[] = ['path', 'intention', 'study', 'continue', 'timewalk', 'constellation', 'journal', 'community', 'breathe', 'deeper', 'lead', 'word', 'wholeness'];
const LEFT: LeftId[] = ['today', 'rhythm'];
/** Cards that never show unless they choose them in Edit Home */
export const OFF_BY_DEFAULT: CardId[] = ['intention', 'word', 'wholeness'];

export interface Layout {
  /** Their own center order, once they've arranged it (otherwise the suggested order is used) */
  center?: CenterId[];
  left?: LeftId[];
  hidden: CardId[];
  /** Cards that start hidden, which they chose to show */
  shown?: CardId[];
  preset: Preset | 'custom';
  /** Cards they've seen in Edit Home (any others are new to them) */
  known?: CardId[];
}

const KEY = 'wl-home-layout';
const ADAPT_KEY = 'wl-home-adapt';
const TAPS_KEY = 'wl-home-taps';
const SUGGESTED_KEY = 'wl-home-suggested';
const HINT_KEY = 'wl-home-edit-hint';
const EVENT = 'home:layout';

const read = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
};
const write = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore */
  }
};

export const getLayout = (): Layout => read<Layout>(KEY, { hidden: [], preset: 'balanced' });
export function saveLayout(layout: Layout) {
  write(KEY, layout);
  window.dispatchEvent(new Event(EVENT));
}
export function resetLayout() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}
export const LAYOUT_EVENT = EVENT;

/** Whether the suggested order follows what they use (on unless they turn it off) */
export const adaptOn = (): boolean => read<boolean>(ADAPT_KEY, true);
export function setAdapt(on: boolean) {
  write(ADAPT_KEY, on);
  try {
    localStorage.removeItem(SUGGESTED_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(EVENT));
}

// ---- What they use ----

type Tap = { id: CardId; at: string };
/** They opened something on a Home card */
export function noteTap(id: CardId, now = new Date()) {
  const taps = read<Tap[]>(TAPS_KEY, []);
  taps.push({ id, at: now.toISOString() });
  write(TAPS_KEY, taps.slice(-300));
}
export const getTaps = (): Tap[] => read<Tap[]>(TAPS_KEY, []);

/** Things they do elsewhere in the app that a Home card leads to */
const ACTIVITY_CARD: Partial<Record<ActivityType, { card: CenterId; weight: number }>> = {
  study: { card: 'study', weight: 0.5 },
  reading: { card: 'continue', weight: 0.25 },
  meditation: { card: 'breathe', weight: 0.25 },
};

const DAY = 86_400_000;
const WINDOW_DAYS = 21;
const HALF_LIFE_DAYS = 7;
/** How much use it takes to move a card, and the most places it can climb */
const MOVE_AT = 1;
const MAX_CLIMB = 3;

/** How much each card has been used lately (recent use counts most) */
export function usageScores(taps: Tap[] = getTaps(), events = getActivities(), now = new Date()): Map<CardId, number> {
  const scores = new Map<CardId, number>();
  const add = (id: CardId, at: string, weight: number) => {
    const age = (now.getTime() - new Date(at).getTime()) / DAY;
    if (age < 0 || age > WINDOW_DAYS) return;
    scores.set(id, (scores.get(id) ?? 0) + weight * Math.pow(0.5, age / HALF_LIFE_DAYS));
  };
  taps.forEach(t => add(t.id, t.at, 1));
  events.forEach(e => {
    const m = ACTIVITY_CARD[e.type];
    if (m) add(m.card, e.at, m.weight);
  });
  return scores;
}

/** Their profile's order, adjusted by use: a card they use climbs, by at most a few places. Ties keep the profile's order. */
export function adaptOrder<T extends CardId>(base: T[], scores: Map<CardId, number>): T[] {
  const key = (id: T, i: number) => {
    const s = scores.get(id) ?? 0;
    return s >= MOVE_AT ? i - Math.min(MAX_CLIMB, s) - 0.5 : i;
  };
  return base
    .map((id, i) => ({ id, k: key(id, i), i }))
    .sort((a, b) => a.k - b.k || a.i - b.i)
    .map(x => x.id);
}

/** What moved up because they use it (for a line in Edit Home) */
export function climbers(base: CardId[], adapted: CardId[]): CardId[] {
  return adapted.filter((id, i) => i < base.indexOf(id));
}

// ---- The orders Home uses ----

/** The center cards their profile suggests, in order */
export function baseCenter(order: HomeCard[], opts: { breatheFirst: boolean }): CenterId[] {
  const rest = order.filter((c): c is Exclude<HomeCard, 'week'> => c !== 'week' && !(opts.breatheFirst && c === 'breathe'));
  // Cards that start hidden are offered to everyone, so Edit Home can add them
  return ['path', 'intention', ...rest, 'word', 'wholeness'];
}

/** The suggested center order for today (worked out once a day, so it never shuffles mid-visit) */
export function suggestedCenter(base: CenterId[], now = new Date()): CenterId[] {
  if (!adaptOn()) return base;
  const day = now.toDateString();
  const saved = read<{ day: string; base: string; order: CenterId[] } | null>(SUGGESTED_KEY, null);
  if (saved && saved.day === day && saved.base === base.join(',')) return saved.order;
  const order = adaptOrder(base, usageScores(undefined, undefined, now));
  write(SUGGESTED_KEY, { day, base: base.join(','), order });
  return order;
}

/** Every center card on offer for them (Prepare to lead only when they lead) */
export const everyCenter = (base: CenterId[]): CenterId[] => [...base, ...ALL_CENTER.filter(c => !base.includes(c) && c !== 'lead')];

/** A starting layout, from the suggested order */
export function presetLayout(preset: Preset, suggested: CenterId[], base: CenterId[], scores: Map<CardId, number> = new Map()): Layout {
  if (preset === 'simple') {
    // Today's reading, their path, and the two cards they use most (or, with no use yet, the first two suggested); the rest tucked away
    const rest = suggested.filter(c => c !== 'path' && c !== 'intention');
    const picks = [...rest].sort((a, b) => (scores.get(b) ?? 0) - (scores.get(a) ?? 0) || rest.indexOf(a) - rest.indexOf(b)).slice(0, 2);
    const keep = ['path', ...rest.filter(c => picks.includes(c))] as CenterId[];
    const center = [...keep, ...suggested.filter(c => !keep.includes(c))];
    return { center, hidden: [...center.filter(c => !keep.includes(c)), 'week'], preset };
  }
  if (preset === 'everything') return { center: [...suggested, ...everyCenter(base).filter(c => !suggested.includes(c))], hidden: [], shown: [...OFF_BY_DEFAULT], preset };
  return { hidden: [], preset: 'balanced' };
}

/** The orders to show: their own arrangement, or today's suggested one (new cards join in their suggested place) */
export function resolveLayout(layout: Layout, suggested: CenterId[], base: CenterId[]): { center: CenterId[]; left: LeftId[]; hidden: Set<CardId>; fresh: Set<CardId> } {
  const offered = layout.preset === 'everything' || layout.center?.some(c => !base.includes(c)) ? everyCenter(base) : base;
  let center = suggested;
  if (layout.center) {
    const own = layout.center.filter(c => offered.includes(c));
    // A card that's new since they arranged Home goes after the card it follows in the suggested order
    for (const c of suggested) {
      if (own.includes(c)) continue;
      const before = suggested.slice(0, suggested.indexOf(c)).reverse().find(b => own.includes(b));
      own.splice(before ? own.indexOf(before) + 1 : 0, 0, c);
    }
    center = own;
  }
  const left = layout.left ? [...layout.left.filter(c => LEFT.includes(c)), ...LEFT.filter(c => !layout.left!.includes(c))] : LEFT;
  const known = new Set(layout.known ?? []);
  const fresh = new Set<CardId>(layout.known ? [...center, ...left, 'week' as const].filter(c => !known.has(c)) : []);
  // Cards that start hidden stay hidden until they choose to show them
  const shown = new Set(layout.shown ?? []);
  const hidden = new Set<CardId>([...layout.hidden, ...OFF_BY_DEFAULT.filter(c => !shown.has(c))]);
  return { center, left, hidden, fresh };
}

// ---- The one-time hint ----

export const EDIT_HINT_AFTER_DAYS = 7;
export const editHintSeen = (): boolean => read<boolean>(HINT_KEY, false);
export const markEditHintSeen = () => write(HINT_KEY, true);
