// ============ What a practice uses today ============
//
// Today's passage to read (their plan's day, or the passage Home offers them) and today's verse to
// breathe with, for the rhythm clock's practices.

import { getExperience } from '@/lib/experience';
import { getQuizData } from '@/lib/onboardingState';
import { getActivePlan, getPlanDay, getTodayPlanDay } from '@/lib/readingPlan';
import { beginnerPlanFor } from '@/lib/home/beginner';
import { breathForToday, comfortForToday, questionsForToday } from '@/lib/home/comfort';
import { MEDITATION_CATALOG } from '@/lib/meditation/catalog';
import type { MeditationTarget } from '@/lib/meditation/storage';


export interface Reading {
  refs: { book: string; chapter: number }[];
  label: string;
  title?: string;
}

const chapterLabel = (book: string, chapter: number) => `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;

/** Today's plan reading, or the passage Home offers them (comfort in a hard season, their first reading otherwise) */
export function todaysReading(): Reading {
  const plan = getActivePlan();
  if (plan) {
    const day = getPlanDay(plan.planId, getTodayPlanDay(plan).day);
    if (day?.chapters.length) {
      const refs = day.chapters.map(c => ({ book: c.book, chapter: c.chapter }));
      return { refs, label: `Day ${day.day} · ${refs.map(r => chapterLabel(r.book, r.chapter)).join(', ')}` };
    }
  }
  const daily = getExperience().dailyPassage;
  if (daily) {
    const c = daily === 'questions' ? questionsForToday() : comfortForToday();
    return { refs: [{ book: c.book, chapter: c.chapter }], label: chapterLabel(c.book, c.chapter), title: c.title };
  }
  const f = beginnerPlanFor(getQuizData()?.spiritualBackground).firstReading;
  return { refs: [{ book: f.book, chapter: f.chapter }], label: chapterLabel(f.book, f.chapter), title: f.title };
}

/**
 * Practices with a page of their own: where they open, the same from Home, Practices and the
 * clock. Scripture meditation opens the Meditate page; a study opens the Bible on today's plan
 * reading (when there is a plan) with the study pane open. Null for practices that run in place.
 */
export function practiceRoute(id: string): { path: string; state?: Record<string, unknown> } | null {
  if (id === 'meditate') return { path: '/meditate' };
  if (id === 'study') {
    const plan = getActivePlan();
    const first = plan ? getPlanDay(plan.planId, getTodayPlanDay(plan).day)?.chapters[0] : undefined;
    return { path: '/bible', state: { ...(first ? { initialReference: { book: first.book, chapter: first.chapter } } : {}), guided: {} } };
  }
  return null;
}

export function breathTarget(): MeditationTarget | null {
  const id = breathForToday();
  for (const c of MEDITATION_CATALOG) {
    const v = c.verses.find(x => x.id === id);
    if (v) return { ...v, truth: c.truth };
  }
  return null;
}

