import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NotebookPen } from 'lucide-react';
import { useLessonJournal } from '@/hooks/useLessonJournal';
import { getGeneralJournalEntry, saveGeneralJournalEntry, SAVE_FAILED_MESSAGE } from '@/lib/journalStorage';
import { FloatingWindow } from './FloatingWindow';
import { CrisisCard } from '@/components/safety/CrisisCard';

// ============ The journal, floating over the page ============
//
// Notes beside what you're reading: a lesson's journal in Learn (the same notes as its Journal tab),
// or notes on the chapter you're studying in the Bible (an entry in your Journal, "Notes on John 3").
// Whether it's open is remembered, so it stays with you from lesson to lesson.

/** Where it floats: Learn's lessons and the Bible each remember their own */
export type FloatingPlace = 'learn' | 'bible';
const openKey = (place: FloatingPlace) => `wl-floating-journal-${place}`;

function isOpen(place: FloatingPlace): boolean {
  try {
    return localStorage.getItem(openKey(place)) === '1';
  } catch {
    return false;
  }
}
function setOpenFor(place: FloatingPlace, open: boolean) {
  try {
    if (open) localStorage.setItem(openKey(place), '1');
    else localStorage.removeItem(openKey(place));
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event('floating-journal'));
}
/** Open or closed, kept in step across the page */
export function useFloatingJournal(place: FloatingPlace): [boolean, (open: boolean) => void] {
  const [open, setOpen] = useState(() => isOpen(place));
  useEffect(() => {
    const on = () => setOpen(isOpen(place));
    window.addEventListener('floating-journal', on);
    return () => window.removeEventListener('floating-journal', on);
  }, [place]);
  return [open, (o: boolean) => setOpenFor(place, o)];
}

const area =
  'h-full min-h-[160px] w-full resize-none bg-transparent px-4 py-3 text-[14px] leading-relaxed text-foreground placeholder:text-foreground/30 focus:outline-none';

/** A lesson's notes, floating */
export function FloatingLessonJournal({ lessonId, lessonTitle, onClose }: { lessonId: string; lessonTitle?: string; onClose: () => void }) {
  const navigate = useNavigate();
  const { text, setText, isSaving, lastSaved, saveFailed } = useLessonJournal(lessonId);
  return (
    <FloatingWindow
      storageKey="wl-floating-journal-box-learn"
      title="Journal"
      subtitle={lessonTitle}
      icon={<NotebookPen className="h-3.5 w-3.5 shrink-0 text-foreground/50" />}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between text-[11px] text-foreground/40">
          {!isSaving && saveFailed ? <span role="alert" className="text-destructive">{SAVE_FAILED_MESSAGE}</span> : <span>{isSaving ? 'Saving…' : lastSaved ? 'Saved' : 'Saved as you type'}</span>}
          <button type="button" onClick={() => navigate('/journal')} className="hover:text-foreground/70">
            All entries →
          </button>
        </div>
      }
    >
      <textarea autoFocus value={text} onChange={e => setText(e.target.value)} placeholder="Notes as you go: what stands out, questions, prayers…" className={area} />
      <CrisisCard text={text} className="mx-3 mb-3" />
    </FloatingWindow>
  );
}

/** Notes on a Bible chapter, floating; kept as an entry in the Journal */
export function FloatingPassageJournal({ book, chapter, onClose }: { book: string; chapter: number; onClose: () => void }) {
  const navigate = useNavigate();
  const id = `notes-${book.replace(/\s+/g, '_')}-${chapter}`;
  const title = `Notes on ${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;
  const [text, setText] = useState(() => getGeneralJournalEntry(id)?.text ?? '');
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'failed'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout>>();

  // Another chapter: its own notes
  useEffect(() => {
    setText(getGeneralJournalEntry(id)?.text ?? '');
    setState('idle');
  }, [id]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const change = (next: string) => {
    setText(next);
    setState('saving');
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const had = getGeneralJournalEntry(id);
      const now = new Date().toISOString();
      // Nothing written yet: no empty entry in the journal
      if (!had && !next.trim()) return setState('idle');
      const ok = saveGeneralJournalEntry({ id, title, text: next, createdAt: had?.createdAt ?? now, updatedAt: now, format: 'md' });
      setState(ok ? 'saved' : 'failed');
    }, 500);
  };

  return (
    <FloatingWindow
      storageKey="wl-floating-journal-box-bible"
      title={title}
      subtitle="Saved to your Journal"
      icon={<NotebookPen className="h-3.5 w-3.5 shrink-0 text-foreground/50" />}
      onClose={onClose}
      footer={
        <div className="flex items-center justify-between text-[11px] text-foreground/40">
          {state === 'failed' ? <span role="alert" className="text-destructive">{SAVE_FAILED_MESSAGE}</span> : <span>{state === 'saving' ? 'Saving…' : state === 'saved' ? 'Saved' : 'Saved as you type'}</span>}
          <button type="button" onClick={() => navigate('/journal')} className="hover:text-foreground/70">
            All entries →
          </button>
        </div>
      }
    >
      <textarea autoFocus value={text} onChange={e => change(e.target.value)} placeholder={`What is God showing you in ${book === 'Psalms' ? 'Psalm' : book} ${chapter}?`} className={area} />
      <CrisisCard text={text} className="mx-3 mb-3" />
    </FloatingWindow>
  );
}
