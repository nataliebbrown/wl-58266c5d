// ============ Where scholars differ (the study tool, and its cards in Behind the Text) ============

import { useEffect, useState } from 'react';
import { ChevronDown, Loader2, Scale } from 'lucide-react';
import { KIND_LABEL, getScholarNotes, questionsFor, type ScholarNotes, type ScholarQuestion } from '@/lib/scholars';
import { friendlyError } from '@/lib/aiRequest';
import { TryAgainNote } from '@/components/ui/try-again-note';

const one = (book: string) => (book === 'Psalms' ? 'Psalm' : book);
const verseLabel = (q: ScholarQuestion) => (q.verses[0] === q.verses[1] ? `v. ${q.verses[0]}` : `vv. ${q.verses[0]}–${q.verses[1]}`);

export function useScholarNotes(book: string, chapter: number) {
  const [state, setState] = useState<{ notes: ScholarNotes | null; loading: boolean; error: string | null }>({ notes: null, loading: true, error: null });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    setState({ notes: null, loading: true, error: null });
    getScholarNotes(book, chapter)
      .then(notes => live && setState({ notes, loading: false, error: null }))
      .catch(e => live && setState({ notes: null, loading: false, error: friendlyError(e, 'Sophia couldn’t read the notes on this chapter just now. Please try again.') }));
    return () => {
      live = false;
    };
  }, [book, chapter, attempt]);
  return { ...state, retry: () => setAttempt(a => a + 1) };
}

/** One open question: what's agreed, the views (fairly), what's unknown, and what it shows of God */
export function QuestionCard({ q, defaultOpen = false }: { q: ScholarQuestion; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-2xl border border-foreground/12 bg-foreground/[0.03]">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className="flex w-full items-start gap-3 px-4 py-3.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/50">
            {KIND_LABEL[q.kind]} · {verseLabel(q)}
          </span>
          <span className="mt-0.5 block text-[15px] leading-snug text-foreground/90">{q.question}</span>
        </span>
        <ChevronDown className={`mt-1 size-4 shrink-0 text-foreground/40 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="flex flex-col gap-3 px-4 pb-4">
          {q.agreed && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Broadly agreed</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-foreground/80">{q.agreed}</p>
            </div>
          )}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">{q.views.length > 1 ? 'The main views' : 'What’s proposed'}</p>
            <ul className="mt-1 flex flex-col gap-2">
              {q.views.map((v, i) => (
                <li key={i} className="border-l-2 border-foreground/20 pl-3">
                  <p className="text-[14px] leading-relaxed text-foreground/85">{v.view}</p>
                  {v.heldBy && <p className="text-[12px] text-foreground/50">{v.heldBy}</p>}
                </li>
              ))}
            </ul>
          </div>
          {q.unknown && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Still unknown</p>
              <p className="mt-0.5 text-[14px] leading-relaxed text-foreground/80">{q.unknown}</p>
            </div>
          )}
          {q.god && (
            <p className="rounded-xl bg-[#3977C4]/[0.08] px-3 py-2 text-[14px] leading-relaxed text-foreground/85">
              <span className="font-medium text-[#3977C4] dark:text-[#79A4D8]">Either way: </span>
              {q.god}
            </p>
          )}
          <p className="text-[12px] text-foreground/40">Source: {q.source.label}</p>
        </div>
      )}
    </div>
  );
}

/** The study tool: the chapter's open questions (the tapped verse's first) */
export function ScholarsPanel({ book, chapter, focusVerse }: { book: string; chapter: number; focusVerse: number | null }) {
  const { notes, loading, error, retry } = useScholarNotes(book, chapter);
  if (loading)
    return (
      <div className="flex items-center gap-2 py-6 text-sm text-foreground/50">
        <Loader2 className="size-4 animate-spin" /> Reading the notes and commentaries on {one(book)} {chapter}…
      </div>
    );
  if (error) return <TryAgainNote message={error} onRetry={retry} className="py-4" />;
  const all = notes?.questions ?? [];
  const here = focusVerse ? questionsFor(notes, focusVerse, focusVerse) : [];
  const rest = focusVerse ? all.filter(q => !here.includes(q)) : all;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[13px] leading-relaxed text-foreground/60">
        Where interpreters land differently, where words or manuscripts allow more than one reading, and what’s still unknown. Only questions the notes and commentaries actually raise.
      </p>
      {all.length === 0 ? (
        <p className="rounded-2xl border border-foreground/12 px-4 py-4 text-[14px] leading-relaxed text-foreground/70">
          No significant disagreements among scholars on {one(book)} {chapter}. The study notes and commentaries read it the same way.
        </p>
      ) : (
        <>
          {focusVerse && here.length > 0 && <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">On verse {focusVerse}</p>}
          {here.map((q, i) => (
            <QuestionCard key={`h${i}`} q={q} defaultOpen={i === 0} />
          ))}
          {focusVerse && here.length === 0 && <p className="text-[13px] text-foreground/50">Nothing debated on verse {focusVerse} itself.</p>}
          {rest.length > 0 && focusVerse && <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-foreground/45">Elsewhere in {one(book)} {chapter}</p>}
          {rest.map((q, i) => (
            <QuestionCard key={`r${i}`} q={q} defaultOpen={!focusVerse && i === 0} />
          ))}
        </>
      )}
    </div>
  );
}

export { Scale as ScholarsIcon };
