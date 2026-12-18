// ============ Read through the Bible: where it begins ============
//
// Sophia's pick of a plan, the paces to choose from, and the hand-off to Home's tour afterwards.

import type { Experience } from '@/lib/experience';
import type { PersonaId } from '@/lib/home/beginner';
import { formatDay, getPlanDay, getPlanSequence, type ReadingPlanId } from '@/lib/readingPlan';
import { BIG_STORY, DAY_ONE, STORY_MOMENTS, momentOf } from './bigStory';

/** Sophia's pick: the big story for anyone new or exploring, otherwise the plan that suits how they learn */
export function suggestPlan(persona: PersonaId, exp: Pick<Experience, 'plan'>): { id: ReadingPlanId; why: string } {
  if (persona === 'new_to_faith' || persona === 'exploring_faith') return { id: 'story', why: 'Thirty days gives you the whole story before you take on the whole Bible.' };
  if (exp.plan === 'chronological') return { id: 'chronological', why: 'Reading events in the order they happened makes the story easier to follow.' };
  return { id: 'canonical', why: 'Book by book, the way your Bible is arranged.' };
}

export interface Pace {
  chapters: number;
  minutes: string;
}

export const PACES: Pace[] = [
  { chapters: 1, minutes: 'About 5 minutes a day' },
  { chapters: 2, minutes: 'About 10 minutes a day' },
  { chapters: 3, minutes: 'About 15 minutes a day' },
];

/** "About a year", "about three years": how long the whole Bible takes at this pace */
export function lengthAt(planId: ReadingPlanId, chapters: number): string {
  const days = Math.ceil(getPlanSequence(planId).length / chapters);
  const years = days / 365;
  if (years < 0.9) return `about ${Math.round(days / 30)} months`;
  if (years < 1.25) return 'about a year';
  if (years < 1.75) return 'about a year and a half';
  if (years < 2.25) return 'about two years';
  if (years < 2.75) return 'about two and a half years';
  return `about ${Math.round(years)} years`;
}

/** A plan's path through the nine moments of the story: one point per book (or part of Genesis) in reading order */
export function planPath(planId: ReadingPlanId): number[] {
  const out: number[] = [];
  for (const c of getPlanSequence(planId)) {
    const m = momentOf(c.book, c.chapter);
    if (out[out.length - 1] !== m) out.push(m);
  }
  return out;
}

/** A plan day's title, what this part of the story is, and one thing to look for (the big story's days, and Day 1 of the others) */
export function dayGuide(planId: ReadingPlanId, day: number): { label: string; title: string; about: string; lookFor: string } | null {
  const reading = getPlanDay(planId, day);
  if (!reading) return null;
  const label = `Day ${day} · ${formatDay(reading)}`;
  const story = planId === 'story' ? BIG_STORY[day - 1] : undefined;
  if (story) return { label, title: story.title, about: STORY_MOMENTS[momentOf(story.book, story.chapter)].line, lookFor: story.lookFor };
  if (day === 1) return { label, ...DAY_ONE };
  return null;
}

// ---- Home's tour afterwards ----

const KEY = 'wl-reading-tour';

export function queueReadingTour(done: boolean) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ done }));
  } catch {
    /* storage unavailable */
  }
}

export function peekReadingTour(): { done: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return v ? { done: !!v.done } : null;
  } catch {
    return null;
  }
}

export function clearReadingTour() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
