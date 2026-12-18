// Writes supabase/functions/_shared/lessons.json: every lesson's podcast words by lesson id, so
// sophia-voice only ever reads the curriculum's own lessons aloud. Run after changing a lesson's
// teaching: npx vite-node scripts/export-lessons.ts
import { writeFileSync } from 'node:fs';
import { allLessonPodcasts } from '../src/lib/curriculum/podcastIndex';

const all = allLessonPodcasts();
writeFileSync('supabase/functions/_shared/lessons.json', JSON.stringify(all) + '\n');
console.log(`${Object.keys(all).length} lessons with a podcast`);
