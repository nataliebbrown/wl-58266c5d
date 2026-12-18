// ============ Today: practices, rhythm, and intentions ============

import { type ActivityEvent, type ActivityType, activitiesOn, dateKey, getActivities, lastNDays, logActivity } from '@/lib/activityLog';
import type { TimePeriod } from '@/lib/timeAwareness';
import { getActivePlan, getTodayPlanDay } from '@/lib/readingPlan';
import { getExperience } from '@/lib/experience';
import type { AreaId } from '@/lib/wholeness/areas';
import { weekOf } from '@/lib/wholeness/weekly';

export type PracticeKind = 'linked' | 'guided' | 'check';

export interface Practice {
  id: string;
  name: string;
  description: string;
  kind: PracticeKind;
  /** When it fits best — used to order the rhythm by time of day */
  bestTime: 'morning' | 'evening' | 'any';
  /** Activity types that count as doing this practice */
  countsAs: ActivityType[];
  /** The part of life it belongs to: their walk with God, or one of the five that grow from it */
  area: AreaId;
  /** Daily (in the rhythm), weekly (this week's list), or whenever it's needed (tried, not scheduled) */
  cadence: 'daily' | 'weekly' | 'when-needed';
  /** About how long it takes */
  minutes?: number;
}

export const PRACTICES: Practice[] = [
  // Know God: the root
  { id: 'scripture', name: 'Read Scripture', description: 'Today’s reading from your plan', kind: 'linked', bestTime: 'morning', countsAs: ['reading'], area: 'god', cadence: 'daily', minutes: 12 },
  { id: 'pray', name: 'Pray', description: 'Adoration, confession, thanksgiving, requests', kind: 'guided', bestTime: 'morning', countsAs: ['prayer'], area: 'god', cadence: 'daily', minutes: 8 },
  { id: 'meditate', name: 'Scripture meditation', description: 'Breathe and dwell on a verse', kind: 'linked', bestTime: 'any', countsAs: ['meditation'], area: 'god', cadence: 'daily', minutes: 5 },
  { id: 'study', name: 'Study', description: 'Go deeper with a study method', kind: 'linked', bestTime: 'any', countsAs: ['study'], area: 'god', cadence: 'daily', minutes: 15 },
  { id: 'gratitude', name: 'Gratitude', description: 'Name three gifts from God today', kind: 'guided', bestTime: 'evening', countsAs: ['gratitude'], area: 'god', cadence: 'daily', minutes: 4 },
  { id: 'examen', name: 'Evening Examen', description: 'Look back on the day with God', kind: 'guided', bestTime: 'evening', countsAs: ['examen'], area: 'god', cadence: 'daily', minutes: 8 },
  { id: 'fast', name: 'Fast', description: 'Set something aside to seek God', kind: 'check', bestTime: 'any', countsAs: ['checkin'], area: 'god', cadence: 'daily' },
  // Live whole: what grows from it
  { id: 'memory', name: 'Memory verses', description: 'Hide God’s word in your heart, a verse at a time', kind: 'linked', bestTime: 'morning', countsAs: ['practice'], area: 'mind', cadence: 'daily', minutes: 3 },
  { id: 'whatever-true', name: 'Whatever is true', description: 'Philippians 4:8, one word a day, starting with God', kind: 'guided', bestTime: 'evening', countsAs: ['practice'], area: 'mind', cadence: 'daily', minutes: 4 },
  { id: 'thought-captive', name: 'Take a thought captive', description: 'Set God’s truth beside an anxious or shaming thought', kind: 'linked', bestTime: 'any', countsAs: ['practice'], area: 'mind', cadence: 'when-needed', minutes: 5 },
  { id: 'lament', name: 'Lament', description: 'Bring grief, anger or confusion to God, as the Psalms do', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'heart', cadence: 'when-needed', minutes: 10 },
  { id: 'wind-down', name: 'Evening wind-down', description: 'Put the day down, hand God tomorrow, and rest', kind: 'guided', bestTime: 'evening', countsAs: ['practice'], area: 'body', cadence: 'daily', minutes: 8 },
  { id: 'gratitude-body', name: 'Gratitude for the body', description: 'Thank God for the body He made and keeps', kind: 'guided', bestTime: 'evening', countsAs: ['practice'], area: 'body', cadence: 'daily', minutes: 4 },
  { id: 'prayer-walk', name: 'Prayer walk', description: 'Walk with God, outdoors or at home', kind: 'linked', bestTime: 'any', countsAs: ['practice'], area: 'body', cadence: 'daily', minutes: 20 },
  { id: 'rest', name: 'Rest', description: 'Sabbath rest — stop, delight, and trust', kind: 'check', bestTime: 'any', countsAs: ['checkin'], area: 'body', cadence: 'daily' },
  { id: 'digital-sabbath', name: 'Digital Sabbath', description: 'Set your phone down for a while, for God and the people in front of you', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'body', cadence: 'weekly', minutes: 3 },
  { id: 'money-moment', name: 'A money moment with God', description: 'His provision, your worries, and who you could bless', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'money', cadence: 'weekly', minutes: 5 },
  { id: 'relational-examen', name: 'Relational examen', description: 'Look back on your week with the people you love', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'relationships', cadence: 'weekly', minutes: 8 },
  { id: 'serve', name: 'Loving your neighbor', description: 'One person, one act of love this week', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'relationships', cadence: 'weekly', minutes: 5 },
  { id: 'after-sunday', name: 'After Sunday', description: 'What you heard about God at church, and one thing to live out', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'relationships', cadence: 'weekly', minutes: 5 },
  { id: 'finding-church', name: 'Finding a church', description: 'What to look for, and questions to ask on a visit', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'relationships', cadence: 'when-needed', minutes: 8 },
  { id: 'church-visit', name: 'After a church visit', description: 'Look back on a visit with God', kind: 'guided', bestTime: 'any', countsAs: ['practice'], area: 'relationships', cadence: 'when-needed', minutes: 5 },
  { id: 'share', name: 'Share your faith', description: 'Tell someone what God has done', kind: 'check', bestTime: 'any', countsAs: ['checkin'], area: 'relationships', cadence: 'daily' },
];

export const DEFAULT_RHYTHM = ['scripture', 'pray', 'gratitude', 'examen'];

export function getPractice(id: string): Practice | undefined {
  return PRACTICES.find(p => p.id === id);
}

function matches(practice: Practice, e: ActivityEvent, onPlan = false): boolean {
  if (!practice.countsAs.includes(e.type)) return false;
  // With a reading plan, Read Scripture is the plan's day (so the rhythm, Home and the plan always agree)
  if (practice.id === 'scripture' && onPlan) return !!e.refId?.startsWith('reading:');
  if (e.type === 'practice') return e.practiceId === practice.id;
  return practice.kind === 'check' ? e.practiceId === practice.id : true;
}

/** Done at any point this week (their week starts on their check-in day)? For weekly practices */
export function isDoneThisWeek(practice: Practice, events = getActivities(), now = new Date()): boolean {
  const start = weekOf(now);
  return events.some(e => dateKey(e.at) >= start && matches(practice, e));
}

/**
 * Has Scripture been read today? The one answer Home's reading card and the rhythm both use:
 * on a reading plan, today's plan day is read; without one, any chapter read in the Bible today.
 */
export function scriptureReadToday(events = getActivities(), now = new Date()): boolean {
  const plan = getActivePlan();
  if (plan) return getTodayPlanDay(plan, now).doneToday;
  const key = dateKey(now);
  return events.some(e => e.type === 'reading' && dateKey(e.at) === key);
}

/** The chapters read in the Bible today, in the order read ("John 3", "John 4") */
export function chaptersReadToday(events = getActivities(), now = new Date()): { label: string; book: string; chapter: number }[] {
  const key = dateKey(now);
  const seen = new Set<string>();
  // The log keeps the newest first: oldest first here, so reads at the same moment keep their order
  return [...events]
    .reverse()
    .filter(e => e.refId?.startsWith('read:') && dateKey(e.at) === key)
    .sort((a, b) => a.at.localeCompare(b.at))
    .flatMap(e => {
      const [, book, chapter] = e.refId!.split(':');
      const k = `${book}:${chapter}`;
      if (seen.has(k)) return [];
      seen.add(k);
      return [{ label: e.label, book, chapter: Number(chapter) }];
    });
}

/** Was this practice done on the given day? */
export function isPracticeDone(practice: Practice, key = dateKey(new Date()), events = getActivities()): boolean {
  if (practice.id === 'scripture' && key === dateKey(new Date())) return scriptureReadToday(events);
  const onPlan = practice.id === 'scripture' && !!getActivePlan();
  return activitiesOn(key, events).some(e => matches(practice, e, onPlan));
}

/** Gentle weekly view: on how many of the last 7 days was this practiced? (No streaks.) */
export function daysPracticedThisWeek(practice: Practice, events = getActivities()): number {
  const onPlan = practice.id === 'scripture' && !!getActivePlan();
  const days = new Set(events.filter(e => matches(practice, e, onPlan)).map(e => dateKey(e.at)));
  return lastNDays(7).filter(k => days.has(k)).length;
}

/** For each of the last 7 days: was anything practiced? */
export function weekDots(events = getActivities()): { key: string; active: boolean }[] {
  const days = new Set(events.filter(e => e.type !== 'portrait').map(e => dateKey(e.at)));
  return lastNDays(7).map(key => ({ key, active: days.has(key) }));
}

export function checkIn(practice: Practice) {
  logActivity({ type: 'checkin', practiceId: practice.id, label: practice.name, refId: `checkin:${practice.id}:${dateKey(new Date())}` });
}

/** Order the rhythm so the practices that fit this time of day come first. */
export function orderForTime(ids: string[], period: TimePeriod): Practice[] {
  const evening = period === 'evening' || period === 'night';
  const score = (p: Practice) => (p.bestTime === 'any' ? 1 : (p.bestTime === 'evening') === evening ? 0 : 2);
  return ids
    .map(getPractice)
    .filter((p): p is Practice => !!p)
    .sort((a, b) => score(a) - score(b));
}

// ---- Rhythm (chosen practices) ----

const RHYTHM_KEY = 'wl-today-rhythm';

/** The two-practice rhythms new readers used to be given; everyone now starts with all four */
const OLD_STARTER_RHYTHMS = ['pray,scripture', 'gratitude,scripture', 'examen,scripture', 'rest,scripture'];
/** Set once the upgrade has looked at their rhythm (v3: the first pass missed starters saved in another order) */
const RHYTHM_V2_KEY = 'wl-today-rhythm-v3';

export function getRhythm(): string[] {
  try {
    const raw = localStorage.getItem(RHYTHM_KEY);
    const ids: unknown = raw ? JSON.parse(raw) : null;
    // Given a two-practice starter (not chosen): move them up to the four, once
    if (Array.isArray(ids) && localStorage.getItem(RHYTHM_V2_KEY) !== '1') {
      localStorage.setItem(RHYTHM_V2_KEY, '1');
      if (OLD_STARTER_RHYTHMS.includes([...ids].sort().join(','))) {
        localStorage.removeItem(RHYTHM_KEY);
        return DEFAULT_RHYTHM;
      }
    }
    if (Array.isArray(ids)) {
      // Serve became weekly (Loving your neighbor): it moves to this week's list
      if (ids.includes('serve') && !getWeekly().includes('serve')) saveWeekly([...getWeekly(), 'serve']);
      return ids.filter((id): id is string => typeof id === 'string' && !!getPractice(id) && getPractice(id)!.cadence !== 'weekly');
    }
  } catch {
    /* fall through */
  }
  // Until they choose: the rhythm that suits their season (src/lib/experience.ts)
  return getExperience().rhythm.filter(id => !!getPractice(id) && getPractice(id)!.cadence !== 'weekly');
}

// ---- This week's practices (weekly ones they've chosen) ----

const WEEKLY_KEY = 'wl-rhythm-weekly';

export function getWeekly(): string[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(WEEKLY_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((id): id is string => typeof id === 'string' && getPractice(id)?.cadence === 'weekly') : [];
  } catch {
    return [];
  }
}
export function saveWeekly(ids: string[]) {
  try {
    localStorage.setItem(WEEKLY_KEY, JSON.stringify(ids));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('home:progress'));
}

/** Add a practice to their rhythm (daily) or this week's list (weekly) */
export function addToRhythm(p: Practice) {
  if (p.cadence === 'weekly') {
    if (!getWeekly().includes(p.id)) saveWeekly([...getWeekly(), p.id]);
  } else if (!getRhythm().includes(p.id)) {
    saveRhythm([...getRhythm(), p.id]);
    window.dispatchEvent(new Event('home:progress'));
  }
}
export const inRhythm = (p: Practice) => (p.cadence === 'weekly' ? getWeekly() : getRhythm()).includes(p.id);
export function removeFromRhythm(p: Practice) {
  if (p.cadence === 'weekly') saveWeekly(getWeekly().filter(id => id !== p.id));
  else {
    saveRhythm(getRhythm().filter(id => id !== p.id));
    window.dispatchEvent(new Event('home:progress'));
  }
}

export function saveRhythm(ids: string[]) {
  try {
    localStorage.setItem(RHYTHM_KEY, JSON.stringify(ids));
    // Their own choice: never migrated
    localStorage.setItem(RHYTHM_V2_KEY, '1');
  } catch {
    /* ignore */
  }
}

// ---- Intention ----

export type IntentionFocus = 'prayer' | 'trust' | 'peace' | 'scripture' | 'gratitude' | 'rest' | 'obedience' | 'knowing-god';

export const INTENTION_FOCUSES: { id: IntentionFocus; label: string; example: string }[] = [
  { id: 'knowing-god', label: 'Knowing God', example: 'To know God more deeply for who He is' },
  { id: 'prayer', label: 'Prayer', example: 'To grow in prayer and talk with God every day' },
  { id: 'trust', label: 'Trust', example: 'To trust God with what I can’t control' },
  { id: 'peace', label: 'Peace', example: 'To find my peace in God instead of my circumstances' },
  { id: 'scripture', label: 'Scripture', example: 'To be rooted in God’s Word' },
  { id: 'gratitude', label: 'Gratitude', example: 'To notice and thank God for His gifts' },
  { id: 'rest', label: 'Rest', example: 'To rest in God and stop striving' },
  { id: 'obedience', label: 'Obedience', example: 'To follow God in the small, everyday things' },
];

export interface Intention {
  text: string;
  focus: IntentionFocus;
  setAt: string;
}

const INTENTION_KEY = 'wl-today-intention';

export function getIntention(): Intention | null {
  try {
    const raw = localStorage.getItem(INTENTION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function saveIntention(intention: Intention | null) {
  try {
    if (intention) localStorage.setItem(INTENTION_KEY, JSON.stringify(intention));
    else localStorage.removeItem(INTENTION_KEY);
  } catch {
    /* ignore */
  }
}
