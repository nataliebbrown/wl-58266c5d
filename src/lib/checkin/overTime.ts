// ============ The check-in over time ============
//
// - Your month: a gentle look back at their check-ins (colours and words, no scores).
// - Sophia noticing: if they turn it on, simple patterns between what they did and how they felt,
//   worded as an observation, never as if God rewards a practice.
// - Season checks: when weeks of check-ins suggest their season has changed, Sophia gently asks.
// Everything stays on this device for now.

import { dateKey, getActivities, type ActivityEvent, type ActivityType } from '@/lib/activityLog';
import { getCheckIns, godWord, heartWord, type CheckIn } from './checkin';

// ---- Your month ----

export interface DayMark {
  date: string;
  check: CheckIn;
}

/** Check-ins in a month (year, month 0-11), by day */
export function monthOf(year: number, month: number, all = getCheckIns()): Map<number, CheckIn> {
  const out = new Map<number, CheckIn>();
  for (const c of all) {
    const [y, m, d] = c.date.split('-').map(Number);
    if (y === year && m - 1 === month) out.set(d, c);
  }
  return out;
}

/** The words they chose most this month (at most two each), for a line of summary */
export function mostOften(checks: CheckIn[]): { heart: string[]; god: string[] } {
  const top = (ids: string[], name: (id: string) => string | undefined) => {
    const n = new Map<string, number>();
    ids.forEach(id => n.set(id, (n.get(id) ?? 0) + 1));
    return [...n.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2)
      .filter(([, c], i, arr) => i === 0 || c >= 2 || c === arr[0][1])
      .map(([id]) => name(id))
      .filter((x): x is string => !!x);
  };
  return { heart: top(checks.map(c => c.heart.id), id => heartWord(id)?.word), god: top(checks.map(c => c.god.id), id => godWord(id)?.word) };
}

// ---- Sophia noticing (only when they've turned it on) ----

const NOTICE_KEY = 'wl-checkin-noticing';
export const noticingOn = (): boolean => {
  try {
    return localStorage.getItem(NOTICE_KEY) === '1';
  } catch {
    return false;
  }
};
export function setNoticing(on: boolean) {
  try {
    localStorage.setItem(NOTICE_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('checkin:changed'));
}

const PRACTICES: { type: ActivityType; did: string }[] = [
  { type: 'prayer', did: 'prayed' },
  { type: 'reading', did: 'read Scripture' },
  { type: 'meditation', did: 'meditated on a verse' },
  { type: 'gratitude', did: 'named what you’re grateful for' },
  { type: 'examen', did: 'looked back on the day with God' },
];

/** Enough to say anything: at least this many check-ins, and at least 3 days on each side of a comparison */
export const NOTICE_AFTER = 10;
const MIN_SIDE = 3;
const MIN_GAP = 0.3;

const near = (c: CheckIn) => godWord(c.god.id)?.place.startsWith('near') ?? false;
const light = (c: CheckIn) => {
  const a = heartWord(c.heart.id)?.area;
  return a === 'bright' || a === 'still';
};

/**
 * A pattern worth mentioning, or null. Compares days they did a practice with days they didn't:
 * how often they felt close to God, or light of heart. Worded as something noticed, not a cause.
 */
export function noticePattern(checks = getCheckIns(), events: ActivityEvent[] = getActivities()): string | null {
  if (checks.length < NOTICE_AFTER) return null;
  const did = new Map<ActivityType, Set<string>>();
  for (const e of events) {
    if (!did.has(e.type)) did.set(e.type, new Set());
    did.get(e.type)!.add(dateKey(e.at));
  }
  let best: { gap: number; text: string } | null = null;
  for (const p of PRACTICES) {
    const days = did.get(p.type) ?? new Set<string>();
    const withIt = checks.filter(c => days.has(c.date));
    const without = checks.filter(c => !days.has(c.date));
    if (withIt.length < MIN_SIDE || without.length < MIN_SIDE) continue;
    for (const [test, feeling] of [
      [near, 'closer to God'],
      [light, 'lighter in your heart'],
    ] as const) {
      const a = withIt.filter(test).length / withIt.length;
      const b = without.filter(test).length / without.length;
      const gap = a - b;
      if (gap >= MIN_GAP && (!best || gap > best.gap)) best = { gap, text: `On days you ${p.did}, you more often felt ${feeling}.` };
    }
  }
  return best ? `Just something I noticed: ${best.text}` : null;
}

/** For Sophia, only when they've turned noticing on */
export function noticeNotes(): string[] {
  if (!noticingOn()) return [];
  const p = noticePattern();
  return p ? [`They let you notice patterns in their check-ins. ${p} Mention it only if it helps, gently, and never as if God rewards a practice.`] : [];
}

// ---- Season checks ----

export type SeasonAsk = { id: 'heavy' | 'lighter' | 'wrestling'; text: string; yes: { label: string; season: string }; no: string };

const ASKED_KEY = 'wl-season-asked';
const RECENT_DAYS = 14;
const MIN_RECENT = 6;
const SHARE = 0.7;

/** Their recent check-ins suggest a different season than the one they told us: ask, gently (at most once a month) */
export function seasonAsk(season: string | null | undefined, checks = getCheckIns(), now = new Date()): SeasonAsk | null {
  try {
    const last = localStorage.getItem(ASKED_KEY);
    if (last && now.getTime() - new Date(last).getTime() < 30 * 86_400_000) return null;
  } catch {
    /* ask anyway */
  }
  const since = new Date(now.getTime() - RECENT_DAYS * 86_400_000);
  const recent = checks.filter(c => new Date(c.at) >= since);
  if (recent.length < MIN_RECENT) return null;
  const share = (test: (c: CheckIn) => boolean) => recent.filter(test).length / recent.length;
  const heavy = share(c => !light(c));
  const wrestling = share(c => godWord(c.god.id)?.place === 'far-wrestling');
  if (season !== 'difficult_situation' && heavy >= SHARE)
    return { id: 'heavy', text: 'You’ve been carrying a lot lately. Would it help if I kept things gentler for a while?', yes: { label: 'Yes, keep things gentle', season: 'difficult_situation' }, no: 'I’m okay' };
  if (season !== 'questions_doubts' && wrestling >= SHARE)
    return { id: 'wrestling', text: 'You’ve been wrestling with God lately. Would it help if I made more room for your questions?', yes: { label: 'Yes, make room for questions', season: 'questions_doubts' }, no: 'Not right now' };
  if (season === 'difficult_situation' && heavy <= 1 - SHARE)
    return { id: 'lighter', text: 'Things seem a little lighter lately. Has your season changed?', yes: { label: 'Yes, I’m ready to grow', season: 'spiritual_growth' }, no: 'Not yet' };
  return null;
}

export function markSeasonAsked(now = new Date()) {
  try {
    localStorage.setItem(ASKED_KEY, now.toISOString());
  } catch {
    /* ignore */
  }
}
