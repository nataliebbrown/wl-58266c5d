import { useEffect, useState } from 'react';
import { ArrowRight, Check } from 'lucide-react';
import type { Exercise } from '@/types/curriculum';
import { exerciseTypeMeta } from './exerciseTypes';
import { getExerciseProgress, type ExerciseProgress } from '@/lib/curriculum/exercises';
import { ExerciseModal } from './ExerciseModal';


interface ExercisesTabContentProps {
  exercises: Exercise[];
  lessonId: string;
  lessonTitle: string;
  onAskSophia?: (prompt: string) => void;
}

/** Where you are with each exercise (kept in step as you work) */
function useProgress(lessonId: string, count: number) {
  const read = () => Array.from({ length: count }, (_, i) => getExerciseProgress(lessonId, i));
  const [all, setAll] = useState<(ExerciseProgress | null)[]>(read);
  useEffect(() => {
    setAll(read());
    const on = () => setAll(read());
    window.addEventListener('exercise-progress', on);
    return () => window.removeEventListener('exercise-progress', on);
  }, [lessonId, count]); // eslint-disable-line react-hooks/exhaustive-deps
  return all;
}

export function ExercisesTabContent({ exercises, lessonId, lessonTitle, onAskSophia }: ExercisesTabContentProps) {
  const [openAt, setOpenAt] = useState<number | null>(null);
  const progress = useProgress(lessonId, exercises.length);

  if (exercises.length === 0) {
    return <p className="text-sm text-foreground/40 py-6 text-center">No exercises for this lesson.</p>;
  }

  return (
    <div className="space-y-4">
      {exercises.map((exercise, i) => {
        const meta = exerciseTypeMeta[exercise.type];
        const p = progress[i];
        const begun = p && Object.keys(p.answers).length > 0;
        return (
          <button
            key={i}
            type="button"
            onClick={() => setOpenAt(i)}
            className="group block w-full text-left border border-border/20 rounded-xl p-4 hover:bg-foreground/[0.02] hover:border-foreground/20 dark:hover:bg-wl-olive-300/5 transition-colors"
          >
            <div className="flex items-start gap-3">
              <span className="flex-shrink-0 mt-0.5">
                <span className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider ${meta.color}`}>{meta.label}</span>
              </span>
              <div className="min-w-0 flex-1">
                <h4 className="text-sm font-semibold text-foreground mb-1.5">{exercise.title}</h4>
                <p className="text-sm text-foreground/60 leading-relaxed whitespace-pre-line">{exercise.instructions}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground/70 group-hover:text-foreground">
                  {p?.done ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" /> Done · open it again
                    </>
                  ) : begun ? (
                    <>
                      Continue <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </>
                  ) : (
                    <>
                      Start the exercise <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </span>
              </div>
            </div>
          </button>
        );
      })}
      {openAt !== null && (
        <ExerciseModal open onClose={() => setOpenAt(null)} lessonId={lessonId} lessonTitle={lessonTitle} index={openAt} exercise={exercises[openAt]} onAskSophia={onAskSophia} />
      )}
    </div>
  );
}
