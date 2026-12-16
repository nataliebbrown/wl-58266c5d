import { CheckCircle2, Circle, BookOpen } from 'lucide-react';
import { isLessonComplete, getCurrentModuleInfo } from '@/lib/curriculum/curriculumProgress';
import type { Curriculum } from '@/types/curriculum';

interface LessonSidebarProps {
  curriculum: Curriculum;
  lessonId: string;
  onLessonClick: (id: string) => void;
  onOpenBible: () => void;
}

/** The one accent on Learn pages: the current lesson, progress, and what's done */
const ACCENT_TEXT = 'text-[#3977C4] dark:text-[#79A4D8]';
const ACCENT_BG = 'bg-[#3977C4] dark:bg-[#79A4D8]';

export function LessonSidebar({ curriculum, lessonId, onLessonClick, onOpenBible }: LessonSidebarProps) {
  const moduleInfo = getCurrentModuleInfo(curriculum, lessonId);

  const completed = moduleInfo?.moduleProgress.completed ?? 0;
  const total = moduleInfo?.moduleProgress.total ?? 0;
  const percentage = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* Module progress */}
      {moduleInfo && (
        <div className="neutral-card learn-card p-5">
          <h3 className="text-[15px] font-semibold text-foreground">{moduleInfo.moduleTitle}</h3>
          {/* The section's name only when it says something new */}
          {moduleInfo.sectionTitle && moduleInfo.sectionTitle !== moduleInfo.moduleTitle && (
            <p className="mt-0.5 text-[13px] text-foreground/60">{moduleInfo.sectionTitle}</p>
          )}
          <div className="mt-4 mb-2.5 flex items-end justify-between">
            <span className="text-[28px] font-semibold leading-none text-foreground">{percentage}%</span>
            <span className="text-[13px] text-foreground/60">
              {completed} of {total} lessons
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-foreground/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentage}>
            <div className={`h-full rounded-full ${ACCENT_BG} transition-[width] duration-500`} style={{ width: `${percentage}%` }} />
          </div>
        </div>
      )}

      {/* The section's lessons */}
      {moduleInfo && (
        <div className="neutral-card learn-card overflow-hidden py-2">
          <h4 className="px-5 pt-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/55">{moduleInfo.sectionTitle}</h4>
          <div>
            {moduleInfo.lessons.map(lesson => {
              const current = lesson.id === lessonId;
              const done = isLessonComplete(lesson.id);
              return (
                <button
                  key={lesson.id}
                  onClick={() => onLessonClick(lesson.id)}
                  aria-current={current ? 'step' : undefined}
                  className={`relative flex w-full items-center gap-3 px-5 py-2.5 text-left transition-colors ${current ? 'bg-foreground/[0.06]' : 'hover:bg-foreground/[0.04]'}`}
                >
                  {/* The current lesson: a thin accent bar */}
                  {current && <span aria-hidden className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full ${ACCENT_BG}`} />}
                  <span className="flex-shrink-0">
                    {done ? (
                      <CheckCircle2 className={`h-4 w-4 ${ACCENT_TEXT}`} />
                    ) : current ? (
                      <span className="block h-4 w-4 rounded-full border-2 border-[#3977C4] dark:border-[#79A4D8]" />
                    ) : (
                      <Circle className="h-4 w-4 text-foreground/30" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={`block truncate text-sm leading-snug ${current ? 'font-medium text-foreground' : 'text-foreground/80'}`}>{lesson.title}</span>
                    {lesson.estimatedMinutes && <span className="text-xs text-foreground/55">{lesson.estimatedMinutes} min</span>}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Open the Bible beside the lesson */}
      <button onClick={onOpenBible} className="neutral-card learn-card w-full p-4 text-left transition-colors hover:bg-foreground/[0.03]">
        <span className="flex items-center gap-3">
          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-foreground/[0.07]">
            <BookOpen className={`h-5 w-5 ${ACCENT_TEXT}`} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-foreground">Open Bible</span>
            <span className="text-xs text-foreground/60">Read referenced scriptures</span>
          </span>
        </span>
      </button>
    </div>
  );
}
