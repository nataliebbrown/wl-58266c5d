// Every lesson's exercises, by lesson id (the server keeps a copy: supabase/functions/_shared/exercises.json)
import type { Exercise } from '@/types/curriculum';
import { deeperWalkCurriculum, exploringFaithCurriculum, foundationsCurriculum, pastoralLeadershipCurriculum, theologicalStudiesCurriculum } from './index';
import { withDeeperWalkContent } from './deeperWalkContent';
import { DEEPER_WALK_CONTENT } from './deeperWalkContent/all';

export type ExerciseIndex = Record<string, { lesson: string; exercises: Exercise[] }>;

export function allExercises(): ExerciseIndex {
  const out: ExerciseIndex = {};
  const walk = (node: unknown) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) return node.forEach(walk);
    const o = node as Record<string, unknown>;
    if (typeof o.id === 'string' && Array.isArray(o.exercises) && o.exercises.length)
      out[o.id] = { lesson: String(o.title ?? ''), exercises: (o.exercises as Exercise[]).map(({ title, type, instructions }) => ({ title, type, instructions })) };
    Object.values(o).forEach(walk);
  };
  // The Deeper Walk's exercises whether or not they're reviewed yet (the server needs every lesson's)
  [foundationsCurriculum, withDeeperWalkContent(deeperWalkCurriculum, { content: DEEPER_WALK_CONTENT, always: true }), pastoralLeadershipCurriculum, theologicalStudiesCurriculum, exploringFaithCurriculum].forEach(walk);
  return out;
}
