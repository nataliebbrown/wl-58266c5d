import { motion } from 'framer-motion';
import type { Lesson } from '@/types/curriculum';

interface LessonHeroProps {
  lesson: Lesson;
}

export function LessonHero({ lesson }: LessonHeroProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5, ease: 'easeOut' }}
      className="neutral-card learn-card learn-hero relative h-28 sm:h-36 overflow-hidden"
    >
      {/* Title overlay */}
      <div className="relative z-10 flex items-end h-full px-6 pb-5">
        <h1 className="text-2xl sm:text-3xl font-bodoni font-semibold text-foreground leading-tight">
          {lesson.title}
        </h1>
      </div>
    </motion.div>
  );
}
