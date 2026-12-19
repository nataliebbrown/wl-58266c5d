// ============ How much of the Bible they've read ============
//
// Settings → Activity. Counted from the activity log: every chapter read in the reader or the rhythm
// sky is logged as "read:Book:Chapter:date", and a finished reading-plan day as "reading:plan:day"
// (its chapters come from the plan). The reader's short recent list fills in chapters read before
// the log existed. A chapter read twice counts once.

import { dateKey, getActivities, type ActivityEvent } from '@/lib/activityLog';
import { getReadingHistory } from '@/lib/bibleApi';
import { getPlanDay, type ReadingPlanId } from '@/lib/readingPlan';

export interface ReadingStats {
  /** Different chapters read */
  chapters: number;
  /** Days they read Scripture */
  days: number;
}

type PlanChapters = (planId: string, day: number) => { book: string; chapter: number }[] | undefined;
const planChapters: PlanChapters = (planId, day) => {
  try {
    return getPlanDay(planId as ReadingPlanId, day)?.chapters;
  } catch {
    return undefined;
  }
};

export function readingStats(
  events: ActivityEvent[] = getActivities(),
  history: { book: string; chapter: number }[] = getReadingHistory(),
  chaptersOfPlanDay: PlanChapters = planChapters,
): ReadingStats {
  const chapters = new Set<string>();
  const days = new Set<string>();
  for (const e of events) {
    if (e.type !== 'reading') continue;
    days.add(dateKey(e.at));
    const read = e.refId?.match(/^read:(.+):(\d+):\d{4}-\d{2}-\d{2}$/);
    if (read) {
      chapters.add(`${read[1]}:${read[2]}`);
      continue;
    }
    const plan = e.refId?.match(/^reading:(.+):(\d+)$/);
    if (plan) for (const c of chaptersOfPlanDay(plan[1], Number(plan[2])) ?? []) chapters.add(`${c.book}:${c.chapter}`);
  }
  for (const h of history) chapters.add(`${h.book}:${h.chapter}`);
  return { chapters: chapters.size, days: days.size };
}
