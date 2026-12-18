// ============ When in the day: your rhythm's times ============
//
// "Build a daily rhythm" sets each practice at a time on a clock face (prayer at 7:15, the Examen at
// 9:30). Home lists the rhythm by those times, the bell shows what's coming up today, and, if they
// ask, a gentle reminder comes at each time while the app is open.

import { dateKey } from '@/lib/activityLog';
import { getPractice, getRhythm, isPracticeDone } from './practices';

/** Minutes after midnight for each practice, before they choose */
export const DEFAULT_TIME: Record<string, number> = {
  scripture: 7 * 60,
  pray: 7 * 60 + 30,
  study: 10 * 60,
  fast: 12 * 60,
  meditate: 12 * 60 + 30,
  serve: 15 * 60,
  share: 16 * 60,
  rest: 17 * 60,
  gratitude: 20 * 60,
  examen: 21 * 60 + 30,
  memory: 8 * 60,
  'whatever-true': 21 * 60,
  'wind-down': 22 * 60,
  'gratitude-body': 20 * 60 + 30,
  'prayer-walk': 18 * 60,
  'digital-sabbath': 19 * 60,
  'money-moment': 13 * 60,
  'relational-examen': 20 * 60,
  'after-sunday': 13 * 60,
};

const TIMES_KEY = 'wl-rhythm-times';
const REMIND_KEY = 'wl-rhythm-reminders';
const DAY = 24 * 60;

export const snap = (m: number, step = 15) => ((Math.round(m / step) * step) % DAY + DAY) % DAY;

/** "7:30 am", "12:00 pm" */
export function formatTime(m: number): string {
  const h = Math.floor(m / 60) % 24;
  const min = m % 60;
  return `${h % 12 === 0 ? 12 : h % 12}:${String(min).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}

/** The times they've chosen ({} until they've used the clock) */
export function getTimes(): Record<string, number> {
  try {
    const v = JSON.parse(localStorage.getItem(TIMES_KEY) ?? '{}');
    return v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([id, m]) => getPractice(id) && typeof m === 'number')) as Record<string, number> : {};
  } catch {
    return {};
  }
}

export function saveTimes(times: Record<string, number>) {
  try {
    localStorage.setItem(TIMES_KEY, JSON.stringify(times));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event('home:progress'));
}

export const timeOf = (id: string, times = getTimes()): number => times[id] ?? DEFAULT_TIME[id] ?? 12 * 60;

export const remindersOn = (): boolean => {
  try {
    return localStorage.getItem(REMIND_KEY) === '1';
  } catch {
    return false;
  }
};
export function setRemindersOn(on: boolean) {
  try {
    localStorage.setItem(REMIND_KEY, on ? '1' : '0');
  } catch {
    /* ignore */
  }
}

const minutesNow = (now = new Date()) => now.getHours() * 60 + now.getMinutes();

/** Their rhythm in the order of their day, with times (only once they've set times) */
export function rhythmByTime(ids = getRhythm(), times = getTimes()): { id: string; at: number | null }[] {
  const has = Object.keys(times).length > 0;
  const list = ids.map(id => ({ id, at: has ? timeOf(id, times) : null }));
  return has ? list.sort((a, b) => (a.at ?? 0) - (b.at ?? 0)) : list;
}

/** What's next today: the first practice not yet done whose time hasn't long passed */
export function nextUp(ids = getRhythm(), times = getTimes(), now = new Date()): { id: string; at: number } | null {
  if (!Object.keys(times).length) return null;
  const m = minutesNow(now);
  const open = ids
    .map(id => ({ id, at: timeOf(id, times) }))
    .filter(x => {
      const p = getPractice(x.id);
      return p && !isPracticeDone(p);
    })
    .sort((a, b) => a.at - b.at);
  // Still to come today, or within the last hour
  return open.find(x => x.at >= m - 60) ?? null;
}

/** Practices whose time has just come (in the last 10 minutes), not done, not yet reminded today */
export function dueNow(now = new Date(), ids = getRhythm(), times = getTimes()): string[] {
  const m = minutesNow(now);
  const key = dateKey(now);
  return ids.filter(id => {
    const at = timeOf(id, times);
    const p = getPractice(id);
    if (!p || m < at || m >= at + 10 || isPracticeDone(p)) return false;
    try {
      return localStorage.getItem(`wl-reminded:${key}:${id}`) !== '1';
    } catch {
      return false;
    }
  });
}

export function markReminded(id: string, now = new Date()) {
  try {
    localStorage.setItem(`wl-reminded:${dateKey(now)}:${id}`, '1');
  } catch {
    /* ignore */
  }
}
