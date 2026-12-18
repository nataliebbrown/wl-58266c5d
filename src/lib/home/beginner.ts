// ============ Home: the beginner view ============
//
// A first-time reader sees a quieter Home: a "Start here" card with three
// steps chosen for who they are, one first reading as an invitation, and
// only the cards that have something in them. It graduates to the full Home
// on its own after a few days of use, or when they finish the steps.

import { getActivities, dateKey, type ActivityType } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { getActivePlan } from '@/lib/readingPlan';
import { getIntention, getRhythm } from '@/lib/today/practices';
import { getInsightCount } from '@/lib/insights';
import { getPortraitEntries } from '@/lib/portraits';
import { getSessions } from '@/lib/studyMethods/sessions';
import { isOldTestament } from '@/lib/originalLanguage';
import { FIRSTBORN, type Discovery } from './discoveries';

export type PersonaId = 'new_to_faith' | 'exploring_faith' | 'believer_going_deeper' | 'pastor_leader' | 'seminary_student' | 'default';

/** Shared by every step: the optional tag and time show above the label ("Word study · 5 min") */
interface StepBase {
  id: string;
  label: string;
  detail: string;
  tag?: string;
  time?: string;
  /** For people new to all this (src/lib/home/firstSteps.ts): why it matters, in a line */
  why?: string;
  /** …a few more sentences under "Why?" */
  more?: string;
  /** …and what to expect */
  how?: string;
  /** Questions to tap (Sophia's step) */
  examples?: { label: string; prompt: string }[];
  /** A first-reading guide to open beside the passage */
  guide?: string;
}

export type BeginnerStep = StepBase &
  (
    | { kind: 'read'; book: string; chapter: number }
    | { kind: 'sophia'; prompt?: string }
    | { kind: 'practice'; practiceId: string; activity: ActivityType }
    | { kind: 'plan' }
    /** A guided study (this method, or their choice) on the passage in focus; {passage} and {language} fill in on Home */
    | { kind: 'study'; methodId?: string; book?: string; chapter?: number }
    | { kind: 'intention' }
    | { kind: 'insight' }
    | { kind: 'visit'; path: string; state?: Record<string, unknown> }
  );

export interface BeginnerPlan {
  title: string;
  intro: string;
  steps: BeginnerStep[];
  /** The first reading, offered when there's no reading plan yet */
  firstReading: { book: string; chapter: number; title: string; invite: string };
  /** Questions above Sophia's composer; empty means the passage questions */
  questions: { label: string; prompt: string }[];
  /** Long-time readers open on a discovery instead of a first reading */
  discovery?: Discovery;
}

const readJohn: BeginnerStep = { id: 'read', kind: 'read', label: 'Read John 1', detail: 'Meet Jesus, the Word who became flesh', book: 'John', chapter: 1 };
const askSophia: BeginnerStep = { id: 'sophia', kind: 'sophia', label: 'Ask Sophia anything', detail: 'No question is too small' };
const saveInsight: BeginnerStep = { id: 'insight', kind: 'insight', label: 'Save something God showed you', detail: 'Keep Sophia’s reflection, or your own' };

export const BEGINNER_PLANS: Record<PersonaId, BeginnerPlan> = {
  new_to_faith: {
    title: 'Start here',
    intro: 'A few gentle first steps. There’s no rush.',
    steps: [
      readJohn,
      askSophia,
      { id: 'pray', kind: 'practice', label: 'Pray for one minute', detail: 'A short guided prayer to begin', practiceId: 'pray', activity: 'prayer' },
    ],
    firstReading: { book: 'John', chapter: 1, title: 'The Word who became flesh', invite: 'A good place to begin: meet Jesus in John' },
    questions: [
      { label: 'Who is Jesus?', prompt: 'Who is Jesus? Explain it simply, as if I’m new to all of this.' },
      { label: 'How do I start praying?', prompt: 'How do I start praying? I’ve never really done it before.' },
    ],
  },
  exploring_faith: {
    title: 'Start wherever you’re curious',
    intro: 'No commitments. Just a few ways to look around.',
    steps: [
      { id: 'read', kind: 'read', label: 'Read Luke 15', detail: 'Three stories about a God who searches for the lost', book: 'Luke', chapter: 15 },
      { id: 'sophia', kind: 'sophia', label: 'Bring Sophia an honest question', detail: 'Doubts welcome. She won’t push.' },
      { id: 'insight', kind: 'insight', label: 'Notice one thing about God', detail: 'Save what stood out to you' },
    ],
    firstReading: { book: 'Luke', chapter: 15, title: 'The God who searches for the lost', invite: 'Three short stories Jesus told about what God is like' },
    questions: [
      { label: 'Can I trust what the Bible says?', prompt: 'Can I trust what the Bible says? I want an honest answer.' },
      { label: 'What does God think of me?', prompt: 'What does God think of me, really?' },
    ],
  },
  believer_going_deeper: {
    title: 'Go deeper from here',
    intro: 'Three ways into the same discovery. Pick by the time you have.',
    steps: FIRSTBORN.steps,
    firstReading: { book: 'Romans', chapter: 8, title: 'The firstborn among many', invite: 'Where your first discovery begins' },
    questions: FIRSTBORN.questions,
    discovery: FIRSTBORN,
  },
  pastor_leader: {
    title: 'For your own soul first',
    intro: 'Before you pour out, a few ways to be filled.',
    steps: [
      { id: 'intention', kind: 'intention', label: 'Set an intention for your own soul', detail: 'Not for your ministry. For you, with Him.' },
      { id: 'study', kind: 'study', methodId: 'inductive', label: 'Study {passage} in depth', detail: 'Observe, interpret, apply' },
      { id: 'sophia', kind: 'sophia', label: 'Prepare to teach with Sophia', detail: 'Think through a passage for this week', prompt: 'Help me prepare to teach a passage this week. Start by asking me which passage.' },
    ],
    firstReading: { book: 'Psalms', chapter: 23, title: 'The Lord is your shepherd', invite: 'Before you shepherd anyone, let Him shepherd you' },
    questions: [
      { label: 'Help me prepare a teaching', prompt: 'Help me prepare a teaching. Start by asking me which passage.' },
      { label: 'How do I care for my own soul?', prompt: 'I lead others. How do I care for my own soul with God?' },
    ],
  },
  seminary_student: {
    title: 'Study with devotion',
    intro: 'Three ways to begin, for your mind and your heart.',
    steps: [
      { id: 'study', kind: 'study', methodId: 'inductive', label: 'Try an inductive study of {passage}', detail: 'Observe, interpret, apply' },
      { id: 'word', kind: 'study', methodId: 'word', label: 'Explore a {language} word in {passage}', detail: 'Pick a word and see what the original holds' },
      saveInsight,
    ],
    firstReading: { book: 'Romans', chapter: 3, title: 'The God who justifies', invite: 'Righteousness from God, through faith in Jesus Christ' },
    questions: [
      { label: 'Walk me through the Greek of John 1:1', prompt: 'Walk me through the Greek of John 1:1, word by word.' },
      { label: 'Help me trace a theme across Scripture', prompt: 'Help me trace a theme across Scripture. Suggest a few to start with.' },
    ],
  },
  default: {
    title: 'Start here',
    intro: 'A few first steps to get settled.',
    steps: [readJohn, askSophia, saveInsight],
    firstReading: { book: 'John', chapter: 1, title: 'The Word who became flesh', invite: 'A good place to begin: meet Jesus in John' },
    questions: [],
  },
};

/** Ties the study steps to the passage in focus (today's plan reading, or their first reading) */
export function forPassage(plan: BeginnerPlan, ref: { book: string; chapter: number }): BeginnerPlan {
  const passage = `${ref.book === 'Psalms' ? 'Psalm' : ref.book} ${ref.chapter}`;
  const language = isOldTestament(ref.book) ? 'Hebrew' : 'Greek';
  const fill = (t: string) => t.replace(/\{passage\}/g, passage).replace(/\{language\}/g, language);
  return {
    ...plan,
    steps: plan.steps.map(st => (st.kind === 'study' ? { ...st, label: fill(st.label), detail: fill(st.detail), book: ref.book, chapter: ref.chapter } : st)),
  };
}

export function personaFor(spiritualBackground: string | null | undefined): PersonaId {
  return spiritualBackground && spiritualBackground in BEGINNER_PLANS ? (spiritualBackground as PersonaId) : 'default';
}

export function beginnerPlanFor(spiritualBackground: string | null | undefined): BeginnerPlan {
  return BEGINNER_PLANS[personaFor(spiritualBackground)];
}

// ---- Flags ----

export const ASKED_SOPHIA_KEY = 'wl-asked-sophia';
const GRADUATED_KEY = 'wl-home-graduated';
const visitKey = (path: string) => `wl-visited:${path}`;

function flag(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1';
  } catch {
    return false;
  }
}

function setFlag(key: string) {
  try {
    localStorage.setItem(key, '1');
  } catch {
    /* ignore */
  }
}

export const markAskedSophia = () => setFlag(ASKED_SOPHIA_KEY);
export const markVisited = (path: string) => setFlag(visitKey(path));
export const graduateHome = () => setFlag(GRADUATED_KEY);

// ---- Progress ----

export function isStepDone(step: BeginnerStep): boolean {
  switch (step.kind) {
    case 'read':
      // This chapter read (not just opened, and not any other chapter): the Bible logs it as "read:<book>:<chapter>:<date>"
      return getActivities().some(e => !!e.refId?.startsWith(`read:${step.book}:${step.chapter}:`));
    case 'sophia':
      return flag(ASKED_SOPHIA_KEY);
    case 'practice':
      return getActivities().some(e => e.type === step.activity);
    case 'plan':
      return !!getActivePlan();
    case 'study':
      // Opening a study isn't doing one: a word chosen (word study), an answer written, or a study finished
      return (
        getSessions().some(
          s => (!step.methodId || s.methodId === step.methodId) && (s.status === 'complete' || (s.methodId === 'word' ? !!s.original : Object.values(s.answers).some(a => a?.trim())))
        ) || (!step.methodId && getActivities().some(e => e.type === 'study'))
      );
    case 'intention':
      return !!getIntention();
    case 'insight':
      return getInsightCount() > 0 || getPortraitEntries().length > 0;
    case 'visit':
      return flag(visitKey(step.path));
  }
}

/** Days on which they did anything: read, practiced, or saved */
export function activeDayCount(): number {
  const days = new Set<string>();
  getActivities().forEach(e => days.add(dateKey(e.at)));
  getReadingHistory().forEach(h => h.timestamp && days.add(dateKey(h.timestamp)));
  return days.size;
}

// ---- Days with us: days they opened Home, or did anything ----

const VISITS_KEY = 'wl-home-days';

function visitDays(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(VISITS_KEY) ?? '[]');
    return Array.isArray(v) ? v.filter((d): d is string => typeof d === 'string') : [];
  } catch {
    return [];
  }
}

/** Home was opened today (once a day is enough) */
export function recordVisitDay(now = new Date()) {
  const today = dateKey(now);
  const days = visitDays();
  if (days.includes(today)) return;
  try {
    localStorage.setItem(VISITS_KEY, JSON.stringify([...days, today].slice(-30)));
  } catch {
    /* storage unavailable */
  }
}

/** On how many different days they've been here: opened Home, read, practiced or saved */
export function daysWithUs(): number {
  const days = new Set(visitDays());
  getActivities().forEach(e => days.add(dateKey(e.at)));
  getReadingHistory().forEach(h => h.timestamp && days.add(dateKey(h.timestamp)));
  return days.size;
}

/** The "Start here" card is for getting started: on their third day it steps aside */
export const GRADUATE_AFTER_DAYS = 3;

export function isBeginner(): boolean {
  return !flag(GRADUATED_KEY) && daysWithUs() < GRADUATE_AFTER_DAYS;
}

/** Their last day with the card: it says so, so its going isn't a surprise */
export const lastDayOfStartHere = (): boolean => daysWithUs() === GRADUATE_AFTER_DAYS - 1;


export { getRhythm };
