// ============ Where you are in Learn, kept in the address ============
//
// /learn                                  the overview
// /learn?phase=P                          a phase
// /learn?phase=P&module=M                 a module
// /learn?phase=P&module=M&lesson=L        a lesson
//
// Each step is its own history entry, so the browser's Back goes
// lesson → module → phase → overview, and a refresh keeps your place.
// From elsewhere in the app, open a lesson with
//   navigate('/learn', { state: { openLesson: lessonId } })
// or link straight to /learn?lesson=<lessonId> (its phase and module are filled in).

import type { Curriculum } from '@/types/curriculum';
import { findLessonPosition } from './curriculumProgress';

export interface LearnPlace {
  phase?: string | null;
  module?: string | null;
  lesson?: string | null;
}

/** The search string for a place ("" for the overview) */
export function learnSearch(place: LearnPlace): string {
  const p = new URLSearchParams();
  if (place.phase) p.set('phase', place.phase);
  if (place.phase && place.module) p.set('module', place.module);
  if (place.lesson) p.set('lesson', place.lesson);
  const s = p.toString();
  return s ? `?${s}` : '';
}

/** Read the place from a search string; a lesson's phase and module come from the curriculum when missing */
export function readLearnPlace(search: string, curriculum?: Curriculum): Required<{ [K in keyof LearnPlace]: string | null }> {
  const p = new URLSearchParams(search);
  let phase = p.get('phase');
  let module = p.get('module');
  const lesson = p.get('lesson');
  if (lesson && curriculum && (!phase || !module)) {
    const pos = findLessonPosition(curriculum, lesson);
    if (pos) {
      phase = curriculum.phases[pos.phaseIndex].id;
      module = curriculum.phases[pos.phaseIndex].modules[pos.moduleIndex].id;
    }
  }
  return { phase, module: phase ? module : null, lesson };
}

/** A lesson's full place (phase and module included) */
export function lessonPlace(curriculum: Curriculum, lessonId: string): { phase: string | null; module: string | null; lesson: string } {
  const pos = findLessonPosition(curriculum, lessonId);
  if (!pos) return { phase: null, module: null, lesson: lessonId };
  const phase = curriculum.phases[pos.phaseIndex];
  return { phase: phase.id, module: phase.modules[pos.moduleIndex].id, lesson: lessonId };
}

/** One step up: lesson → module → phase → overview */
export function parentPlace(place: LearnPlace): LearnPlace {
  if (place.lesson) return { phase: place.phase, module: place.module };
  if (place.module) return { phase: place.phase };
  return {};
}
