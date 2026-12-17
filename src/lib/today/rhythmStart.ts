// ============ Build a daily rhythm: where it begins ============
//
// "Build a daily rhythm" (where to begin) opens the garden: each practice is a seed they plant, they
// tend one right there, and land on Home with it checked off and Sophia showing them around.
// This holds what the garden and Home share: when in the day each practice fits, Sophia's pick,
// what each practice says about itself, and the hand-off to Home's tour.

import type { Experience } from '@/lib/experience';
import type { TimePeriod } from '@/lib/timeAwareness';
import { PRACTICES } from './practices';

/** Where each practice sits in the day, 0 (before dawn) to 1 (night) */
export const DAY_POSITION: Record<string, number> = {
  scripture: 0.17,
  pray: 0.27,
  study: 0.37,
  fast: 0.43,
  meditate: 0.5,
  serve: 0.57,
  share: 0.63,
  rest: 0.69,
  gratitude: 0.77,
  examen: 0.87,
};

/** Where "now" is in the day */
export const NOW_POSITION: Record<TimePeriod, number> = { dawn: 0.13, morning: 0.25, midday: 0.5, evening: 0.76, night: 0.88 };

/** What each light says about itself, and how Sophia talks about it afterwards */
export interface Taste {
  /** When in the day ("As the day begins") */
  when: string;
  /** One line on what it is */
  line: string;
  /** The button that begins it */
  begin: string;
  /** Said on Home once it's done ("You read Scripture") */
  done: string;
  /** Offered as what's next ("Pray next") */
  next: string;
}

export const TASTES: Record<string, Taste> = {
  scripture: { when: 'As the day begins', line: 'Hear from God first. A short passage, read slowly.', begin: 'Read it here', done: 'You read Scripture today.', next: 'Read Scripture next' },
  pray: { when: 'In the morning', line: 'Talk with God in four simple movements: praise, confess, thank, and ask.', begin: 'Pray with me', done: 'You prayed today.', next: 'Pray next' },
  study: { when: 'When you have time', line: 'Go deeper in a passage, one step at a time, with a study method.', begin: 'Start a study', done: 'You studied today.', next: 'Study next' },
  fast: { when: 'Through the day', line: 'Set something aside today, and let the space turn you toward God.', begin: 'I’ll fast today', done: 'You set something aside for God today.', next: 'Fast next' },
  meditate: { when: 'At midday', line: 'Pause. Breathe in and out with one verse until it settles in you.', begin: 'Breathe with me', done: 'You meditated on God’s Word today.', next: 'Meditate next' },
  serve: { when: 'Through the day', line: 'Love one person in a practical way, as an act of worship.', begin: 'I’ll do it today', done: 'You chose to serve today.', next: 'Serve next' },
  share: { when: 'Through the day', line: 'Tell someone something God has done for you.', begin: 'I’ll share today', done: 'You chose to share your faith today.', next: 'Share next' },
  rest: { when: 'In the afternoon', line: 'Stop for a while. Rest is a way of trusting God with what isn’t done.', begin: 'I’ll rest today', done: 'You made room to rest today.', next: 'Rest next' },
  gratitude: { when: 'As the light fades', line: 'Name three gifts from today. Each one blooms as you name it.', begin: 'Name them here', done: 'You thanked God today.', next: 'Gratitude next' },
  examen: { when: 'At night', line: 'Look back on the day with God: where you noticed Him, and where you missed Him.', begin: 'Look back with me', done: 'You looked back on your day with God.', next: 'Evening Examen next' },
};

/** Every practice, in the order of the day */
export const DAY_PRACTICES = PRACTICES.filter(p => p.id in DAY_POSITION).sort((a, b) => DAY_POSITION[a.id] - DAY_POSITION[b.id]);

/**
 * Which light Sophia suggests first: something gentle in a hard season, otherwise what fits now,
 * leaning on how they like to learn.
 */
export function suggestFirst(rhythm: string[], period: TimePeriod, exp: Pick<Experience, 'gentle' | 'format'>): { id: string; why: string } {
  const has = (id: string) => rhythm.includes(id);
  if (exp.gentle) {
    if (has('meditate')) return { id: 'meditate', why: 'Something gentle to begin: one verse and a few slow breaths.' };
    if (has('pray')) return { id: 'pray', why: 'Something gentle to begin. You can say as little as you like.' };
  }
  const evening = period === 'evening' || period === 'night';
  if (evening) {
    if (has('gratitude')) return { id: 'gratitude', why: 'It’s evening: a good time to notice what today held.' };
    if (has('examen')) return { id: 'examen', why: 'It’s evening: a good time to look back with God.' };
  }
  if (exp.format === 'hands-on' && has('pray')) return { id: 'pray', why: 'You like to learn by doing. Prayer is a good place to start.' };
  if (has('scripture')) return { id: 'scripture', why: period === 'midday' ? 'A short passage is a good way to begin, at any hour.' : 'Starting with God’s Word sets the tone for the rest.' };
  const first = [...rhythm].sort((a, b) => Math.abs((DAY_POSITION[a] ?? 0.5) - NOW_POSITION[period]) - Math.abs((DAY_POSITION[b] ?? 0.5) - NOW_POSITION[period]))[0] ?? 'pray';
  return { id: first, why: 'It fits this time of day.' };
}

// ---- Home's tour, after the sky ----

const TOUR_KEY = 'wl-rhythm-tour';

/** Home starts its tour on the rhythm card next time it opens; with what they just did (or nothing) */
export function queueRhythmTour(practiceId: string | null) {
  try {
    localStorage.setItem(TOUR_KEY, JSON.stringify({ practiceId }));
  } catch {
    /* storage unavailable */
  }
}

/** What the sky left for Home (read on arrival; cleared once the tour starts) */
export function peekRhythmTour(): { practiceId: string | null } | null {
  try {
    const raw = localStorage.getItem(TOUR_KEY);
    if (!raw) return null;
    const v = JSON.parse(raw);
    return { practiceId: typeof v?.practiceId === 'string' ? v.practiceId : null };
  } catch {
    return null;
  }
}

export function clearRhythmTour() {
  try {
    localStorage.removeItem(TOUR_KEY);
  } catch {
    /* ignore */
  }
}
