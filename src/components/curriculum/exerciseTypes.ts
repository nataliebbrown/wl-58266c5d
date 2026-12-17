import type { ExerciseType } from '@/types/curriculum';

export const exerciseTypeMeta: Record<ExerciseType, { label: string; color: string }> = {
  reflection: { label: 'Reflection', color: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300' },
  translation: { label: 'Translation', color: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300' },
  analysis: { label: 'Analysis', color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' },
  application: { label: 'Application', color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300' },
  discussion: { label: 'Discussion', color: 'bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300' },
  research: { label: 'Research', color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' },
};
