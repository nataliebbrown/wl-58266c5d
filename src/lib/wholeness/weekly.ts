// ============ The weekly wholeness check-in, and this week's focus ============
//
// Once a week, on the day they chose, they bring each part of life before God ("Search me, O God,
// and know my heart", Psalm 139:23): their walk with Him first, then the five areas, each
// Flourishing, Okay or Needs care. Then one area for His help this week: their focus, which
// gently shapes suggestions, Sophia and the practices offered. No scores. Kept on this device.

import { dateKey } from '@/lib/activityLog';
import type { AreaId, AreaState } from './areas';

export interface WholenessProfile {
  /** The area they first said they'd most like God's help with (onboarding) */
  focus?: AreaId;
  /** The day of the week for their check-in (0 = Sunday) */
  day?: number;
  /** They've seen the one-time question (existing users), even if they didn't answer */
  asked?: boolean;
  /** Their church and small group (optional, so Sophia can encourage them toward it) */
  church?: string;
  smallGroup?: string;
}

export interface WholenessCheck {
  id: string;
  /** The first day of the week it's for (their check-in day), as a date key */
  week: string;
  at: string;
  god?: AreaState;
  areas: Partial<Record<AreaId, AreaState>>;
  focus: AreaId;
  note?: string;
}

const PROFILE_KEY = 'wl-wholeness-profile';
const CHECKS_KEY = 'wl-wholeness-checks';
const SKIPPED_KEY = 'wl-wholeness-skipped';
export const WHOLENESS_EVENT = 'wholeness:changed';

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
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(WHOLENESS_EVENT));
};

export const getWholenessProfile = (): WholenessProfile => read<WholenessProfile>(PROFILE_KEY, {});
export function setWholenessProfile(patch: Partial<WholenessProfile>, now = new Date()) {
  const before = getWholenessProfile();
  // A new check-in day moves the start of this week: what this week already holds moves with it
  if (patch.day !== undefined && patch.day !== before.day) rekeyWeek(weekOf(now, before.day ?? 0), weekOf(now, patch.day));
  write(PROFILE_KEY, { ...before, ...patch });
}

/** This week's things are stored by the week's first day; keep them when that day changes */
const WEEK_KEYED = ['wl-this-week', 'wl-week-suggestion'];
function rekeyWeek(from: string, to: string) {
  if (from === to) return;
  const set = (key: string, value: unknown) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable */
    }
  };
  // Just this week, and Sophia's suggestion for it (src/lib/wholeness/plan.ts)
  for (const key of WEEK_KEYED) {
    const v = read<{ week?: string } | null>(key, null);
    if (v && v.week === from) set(key, { ...v, week: to });
  }
  // This week's check-in (one a week: it takes the new week's place)
  const checks = getChecks();
  if (checks.some(c => c.week === from)) set(CHECKS_KEY, checks.filter(c => c.week !== to).map(c => (c.week === from ? { ...c, week: to } : c)));
  if (read<string | null>(SKIPPED_KEY, null) === from) set(SKIPPED_KEY, to);
}

export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Their check-in day (Sunday until they choose) */
export const checkInDay = (): number => getWholenessProfile().day ?? 0;

/** The start of the week this day belongs to: the latest check-in day on or before it */
export function weekOf(now = new Date(), day = checkInDay()): string {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() - day + 7) % 7));
  return dateKey(d);
}

export function getChecks(): WholenessCheck[] {
  const v = read<unknown>(CHECKS_KEY, []);
  return Array.isArray(v) ? (v as WholenessCheck[]) : [];
}

/** This week's check-in, if they've done it */
export const checkThisWeek = (now = new Date()): WholenessCheck | null => getChecks().find(c => c.week === weekOf(now)) ?? null;

export function saveCheck(c: Omit<WholenessCheck, 'id' | 'week' | 'at'>, now = new Date()): WholenessCheck {
  const week = weekOf(now);
  const entry: WholenessCheck = { ...c, id: crypto.randomUUID(), week, at: now.toISOString() };
  // One a week: checking in again replaces this week's
  write(CHECKS_KEY, [entry, ...getChecks().filter(x => x.week !== week)].slice(0, 260));
  return entry;
}

/** This week's focus: from this week's check-in, or (before any) the one they chose at the start */
export function currentFocus(now = new Date()): AreaId | null {
  return checkThisWeek(now)?.focus ?? getChecks()[0]?.focus ?? getWholenessProfile().focus ?? null;
}

/** "Not this week" */
export function skipThisWeek(now = new Date()) {
  write(SKIPPED_KEY, weekOf(now));
}

/** How many days it stays offered after their check-in day, if they haven't done it */
const OFFERED_FOR = 3;

/** Time to check in: their day (or the couple of days after), and they haven't yet or said not this week */
export function checkInDue(now = new Date()): boolean {
  const p = getWholenessProfile();
  if (p.day === undefined) return false;
  if ((now.getDay() - p.day + 7) % 7 >= OFFERED_FOR) return false;
  if (checkThisWeek(now)) return false;
  return read<string | null>(SKIPPED_KEY, null) !== weekOf(now);
}
