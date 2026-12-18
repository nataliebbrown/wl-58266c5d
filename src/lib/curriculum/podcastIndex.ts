// Every lesson's podcast words, by lesson id (the server keeps a copy: supabase/functions/_shared/lessons.json)
import { deeperWalkCurriculum, exploringFaithCurriculum, foundationsCurriculum, pastoralLeadershipCurriculum, theologicalStudiesCurriculum } from './index';
import { withDeeperWalkContent } from './deeperWalkContent';
import { DEEPER_WALK_CONTENT } from './deeperWalkContent/all';
import { allPodcasts } from './lessonPodcast';

export function allLessonPodcasts() {
  return allPodcasts([foundationsCurriculum, withDeeperWalkContent(deeperWalkCurriculum, { content: DEEPER_WALK_CONTENT, always: true }), pastoralLeadershipCurriculum, theologicalStudiesCurriculum, exploringFaithCurriculum]);
}
