// Writes supabase/functions/_shared/exercises.json: every Learn exercise by lesson id, so the
// sophia-exercise function only sets up (and gives feedback on) exercises that are really in the
// curriculum. Run after changing an exercise: npx vite-node scripts/export-exercises.ts
import { writeFileSync } from 'node:fs';
import { allExercises } from '../src/lib/curriculum/exerciseIndex';

writeFileSync('supabase/functions/_shared/exercises.json', JSON.stringify(allExercises(), null, 1) + '\n');
console.log(`${Object.keys(allExercises()).length} lessons with exercises`);
