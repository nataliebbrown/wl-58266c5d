import { useNavigate } from 'react-router-dom';
import { ArrowRight, Sparkles, Waypoints } from 'lucide-react';
import type { Lesson } from '@/types/curriculum';
import { threadForLesson } from '@/lib/patterns/lessonThreads';
import { biblePosition } from '@/lib/patterns/views';
import { useDraftPreview } from '@/components/timewalk/useDateSystem';
import { DraftBadge } from '@/components/timewalk/FindCard';
import { BibleLine } from './BibleLine';

const NAMED: Record<string, string> = {
  'holy spirit': 'the Holy Spirit',
  'spirit of god': 'the Spirit of God',
  'name of god': 'the names of God',
  'names of god': 'the names of God',
  yahweh: 'the name Yahweh',
  'glory of god': 'the glory of God',
  'glory of the lord': 'the glory of the Lord',
  'new creation': 'new creation',
};

/** Beside a Learn lesson that covers one of the Bible's threads: walk it, or have Sophia trace it */
export function LessonThread({ lesson }: { lesson: Lesson }) {
  const navigate = useNavigate();
  const preview = useDraftPreview();
  const text = [lesson.title, lesson.description, lesson.teachingContent, ...(lesson.keyPoints ?? []).map(k => JSON.stringify(k)), ...(lesson.objectives ?? [])].filter(Boolean).join(' ');
  const match = threadForLesson(text, `${lesson.title} ${lesson.description}`);
  if (!match) return null;
  const { theme, keyword } = match;
  // How to say it in a sentence
  const named = NAMED[keyword] ?? keyword;
  const walkable = preview || theme.reviewed;

  return (
    <section className="learn-card mt-6 rounded-3xl px-5 py-5">
      <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-foreground/50">
        <Waypoints className="h-3.5 w-3.5" /> A thread through the whole Bible
      </p>
      {walkable ? (
        <>
          <p className="mt-2 font-serif text-xl text-foreground/90">
            {theme.title}
            {!theme.reviewed && <DraftBadge />}
          </p>
          <p className="mt-1 text-sm leading-relaxed text-foreground/60">{theme.summary}</p>
          <div className="mt-3">
            <BibleLine positions={theme.points.map(p => biblePosition(p.ref))} compact />
          </div>
          <button type="button" onClick={() => navigate(`/patterns?view=themes&thread=${theme.id}`)} className="mt-3 inline-flex items-center gap-1.5 text-sm text-foreground/70 transition-colors hover:text-foreground">
            Walk this thread · {theme.points.length} stops <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-foreground/65">This lesson is about {named}, which runs all through Scripture. See where it appears, from Genesis to Revelation.</p>
          <button type="button" onClick={() => navigate(`/patterns?view=themes&trace=${encodeURIComponent(keyword)}`)} className="mt-3 inline-flex items-center gap-1.5 text-sm text-foreground/70 transition-colors hover:text-foreground">
            <Sparkles className="h-3.5 w-3.5" /> Trace {named} with Sophia <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </>
      )}
    </section>
  );
}
