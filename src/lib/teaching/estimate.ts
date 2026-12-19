// ============ Behind the Text with Sophia: how long a teaching takes ============
//
// One estimate, used both on the Study card (before it opens) and in the opened
// teaching's header, so the two never disagree.

import { BLOCK, readTeachings } from './generate';
import type { Teaching } from './types';

/** Minutes for a teaching we have: the intro, each stop, the thread, the debrief */
export function teachingMinutes(t: Pick<Teaching, 'stops' | 'thread'>): number {
  return Math.round(2 + t.stops.length * 3.5 + (t.thread ? 3 : 0) + 2.5);
}

/** Before it's written: a teaching has 3 to 5 stops, with or without a thread (see teachingMinutes) */
export const TEACHING_MINUTES_RANGE: [number, number] = [15, 25];

/** "about 18 minutes" when the teaching is known, else the honest range */
export function teachingDuration(t: Pick<Teaching, 'stops' | 'thread'> | null | undefined): string {
  return t ? `about ${teachingMinutes(t)} minutes` : `about ${TEACHING_MINUTES_RANGE[0]}–${TEACHING_MINUTES_RANGE[1]} minutes`;
}

/** The teaching already kept on this device for the block holding this verse, if any */
export function keptTeachingFor(book: string, chapter: number, verse: number, kept: Record<string, Teaching> = readTeachings()): Teaching | null {
  const start = Math.floor((Math.max(1, verse) - 1) / BLOCK) * BLOCK + 1;
  const prefix = `teaching:${book}:${chapter}:${start}-`;
  const key = Object.keys(kept).find(k => k.startsWith(prefix));
  return key ? kept[key] : null;
}
