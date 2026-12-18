// ============ The Deeper Walk: the lessons themselves ============
//
// The outline (phases, modules, lesson titles) lives in ../deeperWalk.ts; each lesson's teaching,
// key points, Scripture, questions, exercises and resources live here, one file per part (./all.ts).
// They're written once and stored, never generated. Over 3 MB of text, so the app loads them only when
// Learn opens (loadDeeperWalkContent), not with every page.
// Hand-written spiritual content, approved by the owner on 2026-12-17. If it's ever set back to a
// draft (DEEPER_WALK_CONTENT_REVIEWED = false), preview it with ?drafts=1. Notes: docs/deeper-walk-review.md

import type { Curriculum } from '@/types/curriculum';
import { previewingDrafts } from '@/lib/drafts';
import type { LessonContent } from './types';

/** Approved by the owner (2026-12-17): the lessons are live */
export const DEEPER_WALK_CONTENT_REVIEWED = true;

/** Fired once the lessons have loaded, so Learn can show them */
export const DEEPER_WALK_LOADED = 'curriculum:deeper-walk-loaded';

let loaded: Record<string, LessonContent> | null = null;
let loading: Promise<Record<string, LessonContent>> | null = null;

/** Load every lesson's content (once) */
export function loadDeeperWalkContent(): Promise<Record<string, LessonContent>> {
  loading ??= import('./all').then(m => {
    loaded = m.DEEPER_WALK_CONTENT;
    window.dispatchEvent(new Event(DEEPER_WALK_LOADED));
    return loaded;
  });
  return loading;
}

export const deeperWalkContentLoaded = () => loaded !== null;

/**
 * The curriculum with each lesson's content filled in: from `content` if given, otherwise what has
 * loaded so far. Shown when approved (or while previewing drafts), or always with `always`.
 */
export function withDeeperWalkContent(outline: Curriculum, opts: { content?: Record<string, LessonContent>; always?: boolean } = {}): Curriculum {
  const content = opts.content ?? loaded;
  if (!content || (!opts.always && !DEEPER_WALK_CONTENT_REVIEWED && !previewingDrafts())) return outline;
  return {
    ...outline,
    phases: outline.phases.map(p => ({
      ...p,
      modules: p.modules.map(m => ({
        ...m,
        sections: m.sections.map(s => ({ ...s, lessons: s.lessons.map(l => ({ ...l, ...(content[l.id] ?? {}) })) })),
      })),
    })),
  };
}
