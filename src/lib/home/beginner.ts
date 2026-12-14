// ============ Home: the beginner view ============
//
// A first-time reader sees a quieter Home: a "Start here" card with three
// steps chosen for who they are, one first reading as an invitation, and
// only the cards that have something in them. It graduates to the full Home
// on its own after a few days of use, or when they finish the steps.

import { getActivities, dateKey, type ActivityType } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { getActivePlan } from '@/lib/readingPlan';
import { getIntention, getRhythm, saveRhythm, getPractice } from '@/lib/today/practices';
import { getInsightCount } from '@/lib/insights';
import { getPortraitEntries } from '@/lib/portraits';

export type PersonaId = 'new_to_faith' | 'exploring_faith' | 'believer_going_deeper' | 'pastor_leader' | 'seminary_student' | 'default';

export type BeginnerStep =
  | { id: string; kind: 'read'; label: string; detail: string; book: string; chapter: number }
  | { id: string; kind: 'sophia'; label: string; detail: string; prompt?: string }
  | { id: string; kind: 'practice'; label: string; detail: string; practiceId: string; activity: ActivityType }
  | { id: string; kind: 'plan'; label: string; detail: string }
  | { id: string; kind: 'study'; label: string; detail: string }
  | { id: string; kind: 'intention'; label: string; detail: string }
  | { id: string; kind: 'insight'; label: string; detail: string }
  | { id: string; kind: 'visit'; label: string; detail: string; path: string };

export interface BeginnerPlan {
  title: string;
  intro: string;
  steps: BeginnerStep[];
  /** The first reading, offered when there's no reading plan yet */
  firstReading: { book: string; chapter: number; title: string; invite: string };
  /** The two practices their rhythm starts with */
  rhythm: string[];
  /** Questions above Sophia's composer; empty means the passage questions */
  questions: { label: string; prompt: string }[];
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
    rhythm: ['scripture', 'pray'],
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
    rhythm: ['scripture', 'gratitude'],
    questions: [
      { label: 'Can I trust what the Bible says?', prompt: 'Can I trust what the Bible says? I want an honest answer.' },
      { label: 'What does God think of me?', prompt: 'What does God think of me, really?' },
    ],
  },
  believer_going_deeper: {
    title: 'Go deeper',
    intro: 'Three ways to make Scripture your daily ground.',
    steps: [
      { id: 'plan', kind: 'plan', label: 'Choose a reading plan', detail: 'A steady path through Scripture' },
      { id: 'study', kind: 'study', label: 'Try a study method', detail: 'SOAP, inductive, and more' },
      { id: 'intention', kind: 'intention', label: 'Set an intention', detail: 'What is God inviting you into this season?' },
    ],
    firstReading: { book: 'Ephesians', chapter: 1, title: 'The God who has blessed you in Christ', invite: 'Every spiritual blessing, chosen before the foundation of the world' },
    rhythm: ['scripture', 'examen'],
    questions: [],
  },
  pastor_leader: {
    title: 'For your own soul first',
    intro: 'Before you pour out, a few ways to be filled.',
    steps: [
      { id: 'intention', kind: 'intention', label: 'Set an intention for your own soul', detail: 'Not for your ministry. For you, with Him.' },
      { id: 'study', kind: 'study', label: 'Study a passage in depth', detail: 'Observation, interpretation, application' },
      { id: 'sophia', kind: 'sophia', label: 'Prepare to teach with Sophia', detail: 'Think through a passage for this week', prompt: 'Help me prepare to teach a passage this week. Start by asking me which passage.' },
    ],
    firstReading: { book: 'Psalms', chapter: 23, title: 'The Lord is your shepherd', invite: 'Before you shepherd anyone, let Him shepherd you' },
    rhythm: ['scripture', 'rest'],
    questions: [
      { label: 'Help me prepare a teaching', prompt: 'Help me prepare a teaching. Start by asking me which passage.' },
      { label: 'How do I care for my own soul?', prompt: 'I lead others. How do I care for my own soul with God?' },
    ],
  },
  seminary_student: {
    title: 'Study with devotion',
    intro: 'Three ways to begin, for your mind and your heart.',
    steps: [
      { id: 'study', kind: 'study', label: 'Try an inductive study', detail: 'Observe, interpret, apply' },
      { id: 'word', kind: 'visit', label: 'Explore a Greek or Hebrew word', detail: 'See what the original language holds', path: '/translation' },
      saveInsight,
    ],
    firstReading: { book: 'Romans', chapter: 3, title: 'The God who justifies', invite: 'Righteousness from God, through faith in Jesus Christ' },
    rhythm: ['scripture', 'examen'],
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
    rhythm: ['scripture', 'pray'],
    questions: [],
  },
};

export function personaFor(spiritualBackground: string | null | undefined): PersonaId {
  return spiritualBackground && spiritualBackground in BEGINNER_PLANS ? (spiritualBackground as PersonaId) : 'default';
}

export function beginnerPlanFor(spiritualBackground: string | null | undefined): BeginnerPlan {
  return BEGINNER_PLANS[personaFor(spiritualBackground)];
}

// ---- Flags ----

export const ASKED_SOPHIA_KEY = 'wl-asked-sophia';
const GRADUATED_KEY = 'wl-home-graduated';
const RHYTHM_KEY = 'wl-today-rhythm';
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
      return getReadingHistory().length > 0;
    case 'sophia':
      return flag(ASKED_SOPHIA_KEY);
    case 'practice':
      return getActivities().some(e => e.type === step.activity);
    case 'plan':
      return !!getActivePlan();
    case 'study':
      return getActivities().some(e => e.type === 'study');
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

/** Three days of use is enough to show everything */
export const GRADUATE_AFTER_DAYS = 3;

export function isBeginner(): boolean {
  return !flag(GRADUATED_KEY) && activeDayCount() < GRADUATE_AFTER_DAYS;
}

/** Their rhythm starts small: two practices, until they choose their own */
export function seedStarterRhythm(plan: BeginnerPlan) {
  try {
    if (localStorage.getItem(RHYTHM_KEY) !== null) return;
  } catch {
    return;
  }
  saveRhythm(plan.rhythm.filter(id => !!getPractice(id)));
}

export { getRhythm };
