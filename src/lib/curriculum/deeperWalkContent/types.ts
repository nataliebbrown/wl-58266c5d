import type { Lesson } from '@/types/curriculum';

/** Everything a Deeper Walk lesson has beyond its outline (id, title and description stay in deeperWalk.ts) */
export type LessonContent = Omit<Lesson, 'id' | 'title' | 'description'>;
