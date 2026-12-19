import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Trash2 } from 'lucide-react';
import { useLessonJournal } from '@/hooks/useLessonJournal';
import { useGeneralJournal } from '@/hooks/useGeneralJournal';
import { getReflectionAnswers, SAVE_FAILED_MESSAGE } from '@/lib/journalStorage';
import { CrisisCard } from '@/components/safety/CrisisCard';
import { ANNOTATIONS_EVENT, COLOURS, annotationsFor } from '@/lib/curriculum/annotations';
import { joinReflectionBlock, reflectionRows, splitReflectionBlock } from '@/lib/journal/reflections';

// ============ General Entry Editor ============

function GeneralEditor({
  entryId,
  onDelete,
}: {
  entryId: string;
  onDelete: () => void;
}) {
  const { entry, setTitle, setText, isSaving, saveFailed } = useGeneralJournal(entryId);
  if (!entry) return null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <input
          type="text"
          value={entry.title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Entry title..."
          className="flex-1 text-sm font-medium text-foreground bg-transparent border-none outline-none placeholder:text-foreground/25"
        />
        <div className="flex items-center gap-2">
          {!isSaving && saveFailed ? (
            <span role="alert" className="text-[11px] text-destructive">{SAVE_FAILED_MESSAGE}</span>
          ) : (
            <span className="text-[10px] text-foreground/30">
              {isSaving ? 'Saving...' : 'Saved'}
            </span>
          )}
          <button
            onClick={onDelete}
            className="p-1 rounded hover:bg-destructive/10 text-foreground/25 hover:text-destructive transition-colors"
            title="Delete entry"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
      <textarea
        value={entry.text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write your thoughts..."
        rows={6}
        className="w-full p-3 rounded-lg border border-border/20 bg-white/50 dark:bg-wl-olive-300/5 text-sm text-foreground leading-relaxed placeholder:text-foreground/25 resize-y focus:outline-none focus:ring-1 focus:ring-hl-green/30 focus:border-hl-green/30 transition-colors"
      />
      <CrisisCard text={entry.text} />
    </div>
  );
}

// ============ Lesson Entry Editor ============

/** A lesson in the Journal: reflection answers (read here, answered in the lesson), notes, and notes in the text */
function LessonEditor({
  lessonId,
  reflectionQuestions,
}: {
  lessonId: string;
  reflectionQuestions?: string[];
}) {
  const navigate = useNavigate();
  const { text, setText, isSaving, lastSaved, saveFailed } = useLessonJournal(lessonId);
  const answered = reflectionRows(getReflectionAnswers(lessonId), reflectionQuestions);
  // Older notes may hold a copied block of answers: read as questions and answers, never raw
  const { notes, earlier, block } = splitReflectionBlock(text);
  const [, setMarksVersion] = useState(0);
  useEffect(() => {
    const on = () => setMarksVersion(v => v + 1);
    window.addEventListener(ANNOTATIONS_EVENT, on);
    return () => window.removeEventListener(ANNOTATIONS_EVENT, on);
  }, []);
  const marks = annotationsFor(lessonId).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const label = 'text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45';

  return (
    <div className="space-y-7">
      {(answered.length > 0 || earlier.length > 0) && (
        <section className="space-y-3" aria-label="Reflections">
          <p className={label}>Reflections</p>
          {[...answered, ...earlier].map((item, i) => (
            <div key={i} className="border-l-2 border-hl-green/30 pl-3">
              <p className="text-[13px] leading-relaxed text-foreground/55">{item.question}</p>
              <p className="mt-1 whitespace-pre-line text-[15px] leading-relaxed text-foreground/85">{item.answer}</p>
            </div>
          ))}
          <button type="button" onClick={() => navigate('/learn', { state: { openLesson: lessonId } })} className="text-[12px] font-medium text-foreground/60 underline-offset-2 hover:text-foreground hover:underline">
            Answer or change these in the lesson
          </button>
        </section>
      )}

      {/* Free-form notes */}
      <section>
        <div className="mb-1.5 flex items-center justify-between">
          <p className={label}>Notes</p>
          {!isSaving && saveFailed ? (
            <span role="alert" className="text-[11px] text-destructive">{SAVE_FAILED_MESSAGE}</span>
          ) : (
            <span className="text-[11px] text-foreground/35">{isSaving ? 'Saving…' : lastSaved ? 'Saved' : ''}</span>
          )}
        </div>
        <textarea
          value={notes}
          onChange={e => setText(joinReflectionBlock(e.target.value, block))}
          placeholder="Write your notes…"
          aria-label="Notes"
          rows={5}
          className="w-full resize-y rounded-lg border border-border/20 bg-white/50 p-3 text-sm leading-relaxed text-foreground transition-colors placeholder:text-foreground/25 focus:border-hl-green/30 focus:outline-none focus:ring-1 focus:ring-hl-green/30 dark:bg-wl-olive-300/5"
        />
        <CrisisCard text={notes} />
      </section>

      {/* Highlights, margin comments and sticky notes made in the lesson's text */}
      {marks.length > 0 && (
        <section className="space-y-3" aria-label="Notes in the text">
          <p className={label}>Notes in the text</p>
          <ul className="space-y-3">
            {marks.map(m => (
              <li key={m.id} className="space-y-1">
                <p className="text-[14px] leading-relaxed text-foreground/80">
                  <mark className="rounded-[3px] px-0.5 text-foreground" style={{ background: COLOURS[m.colour]?.mark ?? COLOURS.yellow.mark }}>
                    {m.quote}
                  </mark>
                </p>
                {m.text?.trim() && (
                  <p className="whitespace-pre-line pl-3 text-[13.5px] leading-relaxed text-foreground/70">
                    <span className="text-foreground/45">{m.kind === 'note' ? 'Sticky note: ' : 'Comment: '}</span>
                    {m.text}
                  </p>
                )}
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => navigate('/learn', { state: { openLesson: lessonId } })} className="text-[12px] font-medium text-foreground/60 underline-offset-2 hover:text-foreground hover:underline">
            Open the lesson
          </button>
        </section>
      )}
    </div>
  );
}

// ============ Unified Editor ============

interface JournalEntryEditorProps {
  type: 'general' | 'lesson' | 'reflection';
  id: string;
  lessonId?: string;
  /** Shown by the page above the editor */
  lessonTitle?: string;
  reflectionQuestions?: string[];
  onDelete?: () => void;
}

export function JournalEntryEditor({
  type,
  id,
  lessonId,
  reflectionQuestions,
  onDelete,
}: JournalEntryEditorProps) {
  if (type === 'general') {
    return <GeneralEditor entryId={id} onDelete={onDelete ?? (() => {})} />;
  }

  // Both 'lesson' and 'reflection' types use the lesson editor
  return (
    <LessonEditor
      lessonId={lessonId ?? id}
      reflectionQuestions={reflectionQuestions}
    />
  );
}
