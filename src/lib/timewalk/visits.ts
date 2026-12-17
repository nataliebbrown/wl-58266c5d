// ============ Where you've been in TimeWalk ============
//
// Each era you walk through remembers the moment you were on, the moments you reached, and the
// scenes you stepped into, so Home can bring you back to where you left off. Kept on this device.

const KEY = 'wl-timewalk-visits';

export interface EraVisit {
  eraId: string;
  /** The moment you were on when you left */
  stepKey: string;
  title: string;
  placeId: string;
  /** The moments you've reached (scrolled to or stepped into) */
  seen: string[];
  /** The scenes you've stepped into ("Be there") */
  scenes: string[];
  /** The moment after it (where continuing takes you) */
  next?: { key: string; title: string; placeId: string };
  /** How many moments the walk has */
  total: number;
  at: string;
}

type Store = Record<string, EraVisit>;

function read(): Store {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function getVisits(): EraVisit[] {
  return Object.values(read()).sort((a, b) => b.at.localeCompare(a.at));
}

export function getVisit(eraId: string): EraVisit | null {
  return read()[eraId] ?? null;
}

/** You're on a moment (and maybe stepped into its scene) */
export function recordVisit(eraId: string, step: { key: string; title: string; placeId: string }, total: number, scene = false, after?: { key: string; title: string; placeId: string }) {
  const all = read();
  const v = all[eraId] ?? { eraId, stepKey: step.key, title: step.title, placeId: step.placeId, seen: [], scenes: [], total, at: '' };
  const updated: EraVisit = {
    ...v,
    stepKey: step.key,
    title: step.title,
    placeId: step.placeId,
    next: after,
    total,
    seen: v.seen.includes(step.key) ? v.seen : [...v.seen, step.key],
    scenes: scene && !v.scenes.includes(step.key) ? [...v.scenes, step.key] : v.scenes,
    at: new Date().toISOString(),
  };
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...all, [eraId]: updated }));
  } catch {
    /* it just isn't kept */
  }
}

/** Have you been to this moment (stepped into it, or stopped on it)? */
export function beenTo(eraId: string, stepKey: string): boolean {
  const v = getVisit(eraId);
  return !!v && (v.scenes.includes(stepKey) || v.seen.includes(stepKey));
}

/** A visit with more to see */
export const unfinished = (v: EraVisit) => v.seen.length < v.total;
