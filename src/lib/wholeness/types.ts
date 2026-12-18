// ============ Living whole: the shapes of the written content ============
//
// Everything in src/lib/wholeness/content/ is hand-written, stored (never generated at runtime),
// and a DRAFT until reviewed (docs/wholeness-review.md). Scripture is the Berean Standard Bible,
// quoted word for word.

import type { GuidedStep } from '@/lib/today/guided';
import type { AreaId } from './areas';

/** One day of a journey. The app adds "What did this show you about God?" at the end of every day. */
export interface JourneyDay {
  title: string;
  /** Short teaching: plain paragraphs separated by a blank line (\n\n). **bold** allowed. No headings. */
  teaching: string;
  /** The passage for the day (shown before the steps) */
  passage?: { text: string; reference: string };
  /** The day's guided steps: 'write', 'pause' (with seconds), or 'read' (with body). Not 'reveals-god'. */
  steps: GuidedStep[];
  /** One small thing to do today, shown at the end */
  action?: string;
}

/** Asked before a journey (or a part of one) begins. Any "yes" leads to `redirect` instead. */
export interface SafetyScreen {
  title: string;
  intro: string;
  /** Yes/no questions */
  questions: string[];
  redirect: {
    message: string;
    /** Resources to point to (no phone numbers: the app doesn't know their country) */
    resources?: string[];
    /** Another journey id to offer instead */
    alternative?: string;
  };
}

export interface JourneyPart {
  id: string;
  name: string;
  intro: string;
  days: JourneyDay[];
  /** Asked before this part begins */
  safety?: SafetyScreen;
}

export interface Journey {
  id: string;
  area: AreaId;
  name: string;
  /** One line, for lists */
  description: string;
  /** A paragraph shown before they begin */
  intro: string;
  minutesPerDay: number;
  parts: JourneyPart[];
  /** Asked before they begin at all */
  safety?: SafetyScreen;
  /** Shown when the whole journey is finished */
  closing: string;
  /** Also listed in Learn as a short path */
  learnPath?: boolean;
}

export interface MemoryVerse {
  id: string;
  reference: string;
  text: string;
  area: AreaId;
  /** A few words: what it's for ("When you're afraid") */
  theme: string;
}

export type ThoughtCategory = 'worth' | 'fear' | 'control' | 'shame' | 'future' | 'people' | 'body' | 'money' | 'faith';

export interface ThoughtTruth {
  id: string;
  /** The thought as it sounds in someone's head ("I'm not enough") */
  thought: string;
  category: ThoughtCategory;
  /** God's truth beside it, in one or two plain sentences */
  truth: string;
  verse: { text: string; reference: string };
}

export interface WalkScript {
  id: string;
  name: string;
  description: string;
  anchor: { text: string; reference: string };
  /** 8 to 10 short prompts, spread across the walk */
  prompts: string[];
  closing: string;
}

export type NeighbourSetting = 'home' | 'work' | 'street' | 'church' | 'hard';

export interface NeighbourIdea {
  id: string;
  setting: NeighbourSetting;
  /** A concrete act of love, one sentence */
  text: string;
}
