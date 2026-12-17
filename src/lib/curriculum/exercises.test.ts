import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allExercises } from './exerciseIndex';
import { answerText, exerciseMarkdown, stepStarted, tableRows, type ExercisePlan, type ExerciseStep } from './exercises';

const step = (o: Partial<ExerciseStep>): ExerciseStep => ({ title: 'T', prompt: 'P', kind: 'write', placeholder: '', words: 0, columns: [], rowLabels: [], rows: 0, items: [], options: [], refs: [], hint: '', ...o });

describe('exercises', () => {
  it("the server's copy matches the curriculum (run scripts/export-exercises.ts after editing one)", () => {
    const saved = JSON.parse(readFileSync('supabase/functions/_shared/exercises.json', 'utf8'));
    expect(saved).toEqual(allExercises());
  });

  it('starts a table with its labels or the rows asked for, and keeps added rows', () => {
    const labelled = step({ kind: 'table', columns: ['Gender', 'Number'], rowLabels: ['a', 'b', 'c'] });
    expect(tableRows(labelled, undefined)).toEqual([['', ''], ['', ''], ['', '']]);
    const open = step({ kind: 'table', columns: ['X', 'Y'], rows: 2 });
    expect(tableRows(open, { cells: [['1', '2'], ['3', '4'], ['5', '6']] })).toHaveLength(3);
  });

  it('writes a step as plain words and a table as markdown (pipes escaped)', () => {
    const t = step({ kind: 'table', columns: ['Part of speech'], rowLabels: ['בָּרָא'], labelHeading: 'Hebrew word' });
    expect(answerText(t, { cells: [['verb | qal']] })).toBe('| Hebrew word | Part of speech |\n| --- | --- |\n| בָּרָא | verb \\| qal |');
    const c = step({ kind: 'checklist', items: ['Read aloud', 'Listen'] });
    expect(answerText(c, { checks: [true, false], text: 'Went well' })).toBe('- [x] Read aloud\n- [ ] Listen\n\nWent well');
    expect(stepStarted(c, { checks: [false, false] })).toBe(false);
    expect(stepStarted(c, { checks: [false, true] })).toBe(true);
  });

  it('keeps the exercise in the Journal with each step and Sophia’s feedback', () => {
    const plan: ExercisePlan = { goal: 'g', minutes: 10, steps: [step({ title: 'Reflect' }), step({ title: 'Later' })] };
    const md = exerciseMarkdown({ title: 'Ex', type: 'reflection', instructions: 'Do it.' }, 'Lesson', plan, { answers: { 0: { text: 'My thoughts' } }, feedback: { 0: 'Lovely.' }, step: 0, done: true, updatedAt: '' });
    expect(md).toContain('## Reflect\n\nMy thoughts\n\n> **Sophia:** Lovely.');
    expect(md).toContain('## Later\n\n_Not written yet_');
  });
});
