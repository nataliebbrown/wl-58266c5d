// ============ Pattern Explorer: what you've read ============
//
// Chapters read in the Bible reader (each one on screen for a minute, logged as "read:<book>:<chapter>:<date>")
// and reading-plan days marked read. Lets the arc web light up the part of the story you've walked.

import { getActivities, type ActivityEvent } from '@/lib/activityLog';
import { getActivePlan, getPlanDay } from '@/lib/readingPlan';

export const chapterKey = (book: string, chapter: number) => `${book}:${chapter}`;

export function readChapters(events: ActivityEvent[] = getActivities()): Set<string> {
  const read = new Set<string>();
  for (const e of events) {
    if (!e.refId?.startsWith('read:')) continue;
    const [, book, chapter] = e.refId.split(':');
    if (book && chapter) read.add(chapterKey(book, Number(chapter)));
  }
  const plan = getActivePlan();
  if (plan) for (const d of plan.completedDays) getPlanDay(plan.planId, d)?.chapters.forEach(c => read.add(chapterKey(c.book, c.chapter)));
  return read;
}
