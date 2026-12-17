// ============ Reading a chapter counts ============
//
// One place that records "they read this chapter today": the Bible reader (after a minute on a
// chapter) and the rhythm sky (after reading it there) both use it, so Home's rhythm, the reading
// card, a reading plan and the constellation all agree.

import { dateKey, getActivities, logActivity } from '@/lib/activityLog';
import { lightPassage } from '@/lib/constellation/light';
import { syncPlanWithReading } from '@/lib/readingPlan';

export function markChapterRead(book: string, chapter: number): void {
  const refId = `read:${book}:${chapter}:${dateKey(new Date())}`;
  if (getActivities().some(e => e.refId === refId)) return;
  logActivity({ type: 'reading', label: `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`, refId });
  lightPassage(book, chapter, 'reading', { refId });
  // Reading the last of a plan day's chapters marks that day read
  syncPlanWithReading();
  window.dispatchEvent(new Event('home:progress'));
}
