// ============ An exercise, done right here ============
//
// A large window: the steps down the side, one step at a time in the middle (a text box, a table, a
// checklist, a passage with its Hebrew or Greek, a choice), Sophia's feedback on any step, and the
// whole thing kept in the Journal when it's done. Saved on this device as you go.

import { CONNECTION_MESSAGE, friendlyError } from '@/lib/aiRequest';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, ChevronDown, Lightbulb, Loader2, NotebookPen, Plus, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { useDarkMode } from '@/components/layout/DarkModeContext';
import type { Exercise } from '@/types/curriculum';
import { fetchPassage, parseReference } from '@/lib/bibleApi';
import { formatTranslit, getVerseWords, type OriginalWord } from '@/lib/originalLanguage';
import {
  answerText,
  exerciseEntryId,
  getExercisePlan,
  getExerciseProgress,
  getStepFeedback,
  logExerciseDone,
  saveExerciseProgress,
  saveExerciseToJournal,
  stepStarted,
  tableRows,
  wordCount,
  type ExercisePlan,
  type ExerciseProgress,
  type ExerciseStep,
  type StepAnswer,
} from '@/lib/curriculum/exercises';
import { exerciseTypeMeta } from './exerciseTypes';
import { CrisisCard } from '@/components/safety/CrisisCard';

const fresh = (): ExerciseProgress => ({ answers: {}, feedback: {}, step: 0, done: false, updatedAt: new Date().toISOString() });

/** Where an original-language word goes when tapped: the box you were last typing in */
type Target = { kind: 'text' } | { kind: 'cell'; r: number; c: number } | { kind: 'choice' };
type Caret = { target: Target; start: number; end: number };

const field =
  'w-full rounded-xl border border-foreground/12 bg-foreground/[0.02] px-3.5 py-2.5 text-[15px] leading-relaxed text-foreground placeholder:text-foreground/30 focus:border-foreground/30 focus:outline-none focus:ring-0';

/** A textarea that grows with what's written */
function Grow({ value, onChange, onCaret, minRows = 1, className = '', ...rest }: { value: string; onChange: (v: string) => void; onCaret?: (start: number, end: number) => void; minRows?: number } & Omit<React.TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + 2}px`;
  }, [value]);
  const caret = (e: React.SyntheticEvent<HTMLTextAreaElement>) => onCaret?.(e.currentTarget.selectionStart, e.currentTarget.selectionEnd);
  return <textarea ref={ref} dir={rest.dir ?? 'ltr'} rows={minRows} value={value} onChange={e => (onChange(e.target.value), caret(e))} onSelect={caret} onFocus={caret} className={`resize-none overflow-hidden ${className}`} {...rest} />;
}

/** Hebrew with its vowels but without cantillation marks or the verse-end mark, for learners */
const plainOriginal = (w: string) => w.replace(/[\u0591-\u05AF\u05BD\u05C0\u05C3]/g, '').trim();

/** A passage to read, in English with its Hebrew or Greek words (tap one to put it where you're writing) */
function PassagePanel({ refText, onWord }: { refText: string; onWord: (w: string) => void }) {
  const ref = useMemo(() => parseReference(refText.replace(/^Psalm /, 'Psalms ')), [refText]);
  const [text, setText] = useState<string | null>(null);
  const [words, setWords] = useState<{ n: number; words: OriginalWord[] }[] | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  useEffect(() => {
    if (!ref) return;
    fetchPassage(ref, { translation: 'BSB' })
      .then(p => setText(p.verses.length ? p.verses.map(v => `${v.number} ${v.text}`).join(' ') : p.text))
      .catch(() => setText('Couldn’t load this passage.'));
  }, [ref]);
  useEffect(() => {
    if (!ref || !showOriginal || words) return;
    const from = ref.verse ?? 1;
    const to = Math.min(ref.endVerse ?? ref.verse ?? 1, from + 11);
    Promise.all(Array.from({ length: to - from + 1 }, (_, i) => getVerseWords(ref.book, ref.chapter, from + i).then(w => ({ n: from + i, words: w }))))
      .then(setWords)
      .catch(() => setWords([]));
  }, [ref, showOriginal, words]);
  if (!ref) return null;
  const ot = (words?.[0]?.words[0]?.strong ?? 'H').startsWith('H');
  return (
    <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.025] p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/50">{refText}</p>
        <button type="button" onClick={() => setShowOriginal(o => !o)} aria-expanded={showOriginal} className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] text-[#3977C4] hover:bg-foreground/[0.05] dark:text-[#79A4D8]">
          {showOriginal ? 'Hide' : 'Show'} the original <ChevronDown className={`h-3.5 w-3.5 transition-transform ${showOriginal ? 'rotate-180' : ''}`} />
        </button>
      </div>
      <p className="mt-2 max-h-48 overflow-y-auto font-scripture text-[16px] leading-7 text-foreground/80">{text ?? '…'}</p>
      {showOriginal && (
        <div className="mt-3 border-t border-foreground/[0.08] pt-3">
          {!words ? (
            <p className="text-[12px] text-foreground/40">Loading…</p>
          ) : !words.some(v => v.words.length) ? (
            <p className="text-[12px] text-foreground/40">The original isn’t available for this passage.</p>
          ) : (
            <>
              <p className="mb-2 text-[11px] text-foreground/45">Tap a word to put it where you’re writing.</p>
              {words.map(v => (
                <div key={v.n} dir={ot ? 'rtl' : 'ltr'} className="mb-2 flex flex-wrap gap-1.5">
                  <span className="self-center text-[10px] text-foreground/35">{v.n}</span>
                  {v.words.map((w, i) => (
                    <button key={i} type="button" onMouseDown={e => e.preventDefault()} onClick={() => onWord(plainOriginal(w.original))} title={`${formatTranslit(w.translit)} · ${w.gloss}`} className="flex flex-col items-center rounded-lg border border-foreground/10 bg-background px-2 py-1 hover:border-foreground/30">
                      <span className={`${ot ? 'font-scripture text-[19px]' : 'font-scripture text-[16px]'} leading-tight text-foreground`}>{plainOriginal(w.original)}</span>
                      <span dir="ltr" className="text-[10px] text-foreground/45">{formatTranslit(w.translit)}</span>
                    </button>
                  ))}
                </div>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}

/** The place to work, by kind of step */
function Workspace({ step, answer, set, onCaret }: { step: ExerciseStep; answer: StepAnswer | undefined; set: (a: StepAnswer) => void; onCaret: (c: Caret) => void }) {
  const a = answer ?? {};
  const words = wordCount(a.text);
  const notes = (label: string, placeholder: string, minRows = 3) => (
    <>
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-medium text-foreground/55">{label}</span>
      <Grow minRows={minRows} value={a.text ?? ''} onChange={text => set({ ...a, text })} onCaret={(start, end) => onCaret({ target: { kind: 'text' }, start, end })} placeholder={placeholder} className={field} />
    </label>
      <CrisisCard text={a.text ?? ''} />
    </>
  );

  if (step.kind === 'write')
    return (
      <div>
        <Grow aria-label={step.title} minRows={8} value={a.text ?? ''} onChange={text => set({ ...a, text })} onCaret={(start, end) => onCaret({ target: { kind: 'text' }, start, end })} placeholder={step.placeholder || 'Write here…'} className={`${field} min-h-[220px]`} />
        <CrisisCard text={a.text ?? ''} />
        <p className="mt-1.5 text-right text-[11px] text-foreground/40">
          {words} {step.words ? `of about ${step.words} words` : words === 1 ? 'word' : 'words'}
          {step.words > 0 && words >= step.words && <Check className="ml-1 inline h-3 w-3" />}
        </p>
      </div>
    );

  if (step.kind === 'table') {
    const rows = tableRows(step, a);
    const labelled = step.rowLabels.length > 0;
    const setCell = (r: number, c: number, v: string) => set({ ...a, cells: rows.map((row, i) => (i === r ? row.map((x, j) => (j === c ? v : x)) : row)) });
    return (
      <div>
        <div className="overflow-x-auto rounded-2xl border border-foreground/10">
          <table className="w-full min-w-[560px] border-collapse text-[14px]">
            <thead>
              <tr className="bg-foreground/[0.035]">
                {labelled && <th className="w-28 px-3 py-2 text-left text-[12px] font-semibold text-foreground/65">{step.labelHeading ?? ''}</th>}
                {step.columns.map(c => (
                  <th key={c} className="px-3 py-2 text-left text-[12px] font-semibold text-foreground/65">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r} className="border-t border-foreground/[0.07] align-top">
                  {labelled && (
                    <th scope="row" dir="auto" className="px-3 py-2 text-left font-medium text-foreground/75">
                      {step.rowLabels[r] ?? ''}
                    </th>
                  )}
                  {row.map((v, c) => (
                    <td key={c} className="p-1">
                      <Grow
                        dir="auto"
                        aria-label={`${step.columns[c]}, row ${r + 1}`}
                        value={v}
                        onChange={x => setCell(r, c, x)}
                        onCaret={(start, end) => onCaret({ target: { kind: 'cell', r, c }, start, end })}
                        className="w-full rounded-lg bg-transparent px-2 py-1.5 text-[14px] leading-snug text-foreground placeholder:text-foreground/25 hover:bg-foreground/[0.03] focus:bg-foreground/[0.04] focus:outline-none"
                        placeholder="…"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!labelled && rows.length < 30 && (
          <button type="button" onClick={() => set({ ...a, cells: [...rows, step.columns.map(() => '')] })} className="mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[12px] text-foreground/55 hover:bg-foreground/[0.05] hover:text-foreground">
            <Plus className="h-3.5 w-3.5" /> Add a row
          </button>
        )}
        <div className="mt-4">{notes('Notes (optional)', 'Anything you noticed along the way…', 2)}</div>
      </div>
    );
  }

  if (step.kind === 'checklist') {
    const checks = step.items.map((_, i) => !!a.checks?.[i]);
    return (
      <div className="space-y-4">
        <ul className="space-y-1.5">
          {step.items.map((it, i) => (
            <li key={i}>
              <label className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition-colors ${checks[i] ? 'border-emerald-600/25 bg-emerald-600/[0.06]' : 'border-foreground/10 hover:bg-foreground/[0.03]'}`}>
                <input type="checkbox" checked={checks[i]} onChange={() => set({ ...a, checks: checks.map((x, j) => (j === i ? !x : x)) })} className="peer sr-only" />
                <span aria-hidden className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border peer-focus-visible:ring-2 peer-focus-visible:ring-foreground/30 ${checks[i] ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-foreground/25'}`}>
                  {checks[i] && <Check className="h-3.5 w-3.5" />}
                </span>
                <span dir="auto" className={`text-[15px] leading-snug ${checks[i] ? 'text-foreground/55 line-through decoration-foreground/25' : 'text-foreground/85'}`}>
                  {it}
                </span>
              </label>
            </li>
          ))}
        </ul>
        {notes('Notes (optional)', 'How did it go? What do you want to practice again?')}
      </div>
    );
  }

  if (step.kind === 'choose') {
    const other = !!a.choice && !step.options.includes(a.choice);
    return (
      <div className="space-y-4">
        <div role="radiogroup" aria-label={step.title} className="grid gap-2 sm:grid-cols-2">
          {step.options.map(o => (
            <button key={o} type="button" role="radio" aria-checked={a.choice === o} onClick={() => set({ ...a, choice: o })} className={`rounded-xl border px-3.5 py-3 text-left text-[14px] leading-snug transition-colors ${a.choice === o ? 'border-foreground/40 bg-foreground/[0.06] text-foreground' : 'border-foreground/10 text-foreground/75 hover:bg-foreground/[0.03]'}`}>
              {o}
            </button>
          ))}
        </div>
        <input
          dir="auto"
          value={other ? a.choice : ''}
          onChange={e => set({ ...a, choice: e.target.value })}
          onSelect={e => onCaret({ target: { kind: 'choice' }, start: e.currentTarget.selectionStart ?? 0, end: e.currentTarget.selectionEnd ?? 0 })}
          placeholder="Or something else…"
          className={field}
        />
        {notes('Why this one? (optional)', 'What drew you to it…', 2)}
      </div>
    );
  }

  // passage: read it (shown above), then note what you see
  return notes('What do you notice?', step.placeholder || 'Words that stand out, questions, connections…', 5);
}

export function ExerciseModal({
  open,
  onClose,
  lessonId,
  lessonTitle,
  index,
  exercise,
  onAskSophia,
}: {
  open: boolean;
  onClose: () => void;
  lessonId: string;
  lessonTitle: string;
  index: number;
  exercise: Exercise;
  onAskSophia?: (prompt: string) => void;
}) {
  const navigate = useNavigate();
  const [plan, setPlan] = useState<ExercisePlan | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [p, setP] = useState<ExerciseProgress>(() => getExerciseProgress(lessonId, index) ?? fresh());
  const [finished, setFinished] = useState(false);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [hint, setHint] = useState(false);
  const [saved, setSaved] = useState<'idle' | 'saved'>('idle');
  const caret = useRef<Caret | null>(null);
  const main = useRef<HTMLDivElement>(null);
  const meta = exerciseTypeMeta[exercise.type];
  // The window is drawn outside the page, so it brings the page's theme with it
  const isDark = useDarkMode();

  useEffect(() => {
    if (!open) return;
    setError(null);
    getExercisePlan(lessonId, index)
      .then(pl => {
        setPlan(pl);
        setP(cur => ({ ...cur, step: Math.min(cur.step, pl.steps.length - 1) }));
      })
      .catch(e => setError(friendlyError(e, CONNECTION_MESSAGE)));
  }, [open, lessonId, index, attempt]);

  // Saved as you go
  const first = useRef(true);
  useEffect(() => {
    if (first.current) return void (first.current = false);
    const t = window.setTimeout(() => saveExerciseProgress(lessonId, index, p), 350);
    return () => window.clearTimeout(t);
  }, [p, lessonId, index]);

  const at = p.step;
  const step = plan?.steps[at];
  const setAnswer = useCallback((a: StepAnswer) => setP(cur => ({ ...cur, answers: { ...cur.answers, [cur.step]: a } })), []);
  const go = (n: number) => {
    setP(cur => ({ ...cur, step: n }));
    setHint(false);
    setAskError(null);
    caret.current = null;
    main.current?.scrollTo({ top: 0 });
  };

  /** Put a Hebrew or Greek word where the caret was (or at the end of the step's text) */
  const insertWord = (w: string) => {
    const a = p.answers[at] ?? {};
    const c = caret.current ?? { target: step?.kind === 'table' ? { kind: 'cell', r: 0, c: 0 } : { kind: 'text' }, start: -1, end: -1 };
    const into = (s: string) => {
      const start = c.start < 0 ? s.length : c.start;
      const end = c.end < 0 ? s.length : c.end;
      const before = s.slice(0, start);
      const pad = before && !/\s$/.test(before) ? ' ' : '';
      caret.current = { ...c, start: start + pad.length + w.length, end: start + pad.length + w.length };
      return `${before}${pad}${w}${s.slice(end)}`;
    };
    if (c.target.kind === 'cell' && step) {
      const rows = tableRows(step, a);
      const { r, c: col } = c.target;
      setAnswer({ ...a, cells: rows.map((row, i) => (i === r ? row.map((x, j) => (j === col ? into(x) : x)) : row)) });
    } else if (c.target.kind === 'choice') setAnswer({ ...a, choice: into(a.choice ?? '') });
    else setAnswer({ ...a, text: into(a.text ?? '') });
  };

  const askSophia = async () => {
    if (!plan || !step) return;
    setAsking(true);
    setAskError(null);
    try {
      const fb = await getStepFeedback(lessonId, index, at, answerText(step, p.answers[at]));
      setP(cur => ({ ...cur, feedback: { ...cur.feedback, [at]: fb } }));
    } catch (e) {
      setAskError(friendlyError(e, CONNECTION_MESSAGE));
    } finally {
      setAsking(false);
    }
  };

  const keep = (done: boolean) => {
    if (!plan) return;
    const next = { ...p, done: p.done || done, savedToJournal: true };
    saveExerciseToJournal(lessonId, index, exercise, lessonTitle, plan, next);
    saveExerciseProgress(lessonId, index, next);
    setP(next);
    setSaved('saved');
    window.setTimeout(() => setSaved('idle'), 2200);
  };
  const finish = () => {
    keep(true);
    logExerciseDone(lessonId, index, exercise);
    setFinished(true);
  };
  const openJournal = () => {
    onClose();
    navigate('/journal', { state: { entryId: exerciseEntryId(lessonId, index) } });
  };

  const last = plan ? at === plan.steps.length - 1 : false;
  const startedCount = plan ? plan.steps.filter((s, i) => stepStarted(s, p.answers[i])).length : 0;

  return (
    <Dialog open={open} onOpenChange={o => !o && onClose()}>
      <DialogContent className={`${isDark ? 'dark' : ''} flex h-[100dvh] max-w-none flex-col gap-0 overflow-hidden p-0 sm:h-[90vh] sm:w-[94vw] sm:max-w-6xl sm:rounded-3xl`}>
        {/* Header */}
        <div className="flex shrink-0 items-center gap-3 border-b border-foreground/[0.08] px-5 py-3.5 pr-12 sm:px-7">
          <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider sm:inline-block ${meta.color}`}>{meta.label}</span>
          <div className="min-w-0 flex-1">
            <DialogTitle className="truncate text-[16px] font-semibold leading-tight">{exercise.title}</DialogTitle>
            <DialogDescription className="truncate text-[12px] text-foreground/50">
              {lessonTitle}
              {plan ? ` · about ${plan.minutes} min` : ''}
            </DialogDescription>
          </div>
          {plan && !finished && (
            <button type="button" onClick={() => keep(false)} className="hidden shrink-0 items-center gap-1.5 rounded-full border border-foreground/12 px-3 py-1.5 text-[12px] text-foreground/70 hover:bg-foreground/[0.05] sm:inline-flex">
              {saved === 'saved' ? <Check className="h-3.5 w-3.5" /> : <NotebookPen className="h-3.5 w-3.5" />}
              {saved === 'saved' ? 'Saved to Journal' : p.savedToJournal ? 'Update in Journal' : 'Save to Journal'}
            </button>
          )}
        </div>

        {!plan ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            {error ? (
              <>
                <p className="text-[14px] text-foreground/60">{error}</p>
                <button type="button" onClick={() => setAttempt(n => n + 1)} className="rounded-full border border-foreground/15 px-4 py-2 text-[13px] hover:bg-foreground/[0.05]">
                  Try again
                </button>
              </>
            ) : (
              <>
                <Loader2 className="h-6 w-6 animate-spin text-foreground/35" />
                <p className="text-[14px] text-foreground/55">Sophia is setting up this exercise…</p>
                <p className="max-w-lg text-[13px] leading-relaxed text-foreground/40">{exercise.instructions}</p>
              </>
            )}
          </div>
        ) : finished ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-5 px-6 text-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
              <Check className="h-7 w-7" />
            </span>
            <div>
              <h3 className="font-playfair text-[28px] leading-tight">Well done</h3>
              <p className="mt-2 max-w-md text-[14px] leading-relaxed text-foreground/60">{plan.goal}</p>
              <p className="mt-3 text-[13px] text-foreground/45">Your work is saved in your Journal as “{exercise.title}”.</p>
            </div>
            <div className="flex flex-wrap justify-center gap-2.5">
              <button type="button" onClick={openJournal} className="inline-flex items-center gap-2 rounded-full bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90">
                <NotebookPen className="h-4 w-4" /> Open in Journal
              </button>
              <button type="button" onClick={() => setFinished(false)} className="rounded-full border border-foreground/15 px-5 py-2.5 text-sm hover:bg-foreground/[0.05]">
                Look back over it
              </button>
              <button type="button" onClick={onClose} className="rounded-full px-5 py-2.5 text-sm text-foreground/60 hover:bg-foreground/[0.05]">
                Close
              </button>
            </div>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1">
            {/* The steps */}
            <aside className="hidden w-72 shrink-0 flex-col overflow-y-auto border-r border-foreground/[0.08] px-5 py-6 md:flex">
              <p className="text-[13px] leading-relaxed text-foreground/65">{plan.goal}</p>
              <ol className="mt-5 space-y-1">
                {plan.steps.map((s, i) => {
                  const begun = stepStarted(s, p.answers[i]);
                  return (
                    <li key={i}>
                      <button type="button" onClick={() => go(i)} aria-current={i === at ? 'step' : undefined} className={`flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13px] leading-snug transition-colors ${i === at ? 'bg-foreground/[0.07] text-foreground' : 'text-foreground/60 hover:bg-foreground/[0.03]'}`}>
                        <span className={`mt-px flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px] ${begun ? 'border-emerald-600 bg-emerald-600 text-white' : i === at ? 'border-foreground/50' : 'border-foreground/20'}`}>{begun ? <Check className="h-3 w-3" /> : i + 1}</span>
                        {s.title}
                      </button>
                    </li>
                  );
                })}
              </ol>
              <details className="group mt-6 text-[12px] text-foreground/50">
                <summary className="cursor-pointer list-none hover:text-foreground/70">
                  The full instructions <ChevronDown className="inline h-3 w-3 transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-2 leading-relaxed">{exercise.instructions}</p>
              </details>
              {onAskSophia && (
                <button type="button" onClick={() => (onClose(), onAskSophia(`I'm working on the exercise "${exercise.title}" in ${lessonTitle}: ${exercise.instructions} Can you help me get started?`))} className="mt-auto pt-6 text-left text-[12px] text-foreground/50 hover:text-foreground/75">
                  <Sparkles className="mr-1 inline h-3.5 w-3.5" /> Talk it through with Sophia
                </button>
              )}
            </aside>

            {/* One step */}
            <div className="flex min-w-0 flex-1 flex-col">
              <div ref={main} className="flex-1 overflow-y-auto px-5 py-6 sm:px-10 sm:py-8">
                {step && (
                  <div className="mx-auto max-w-3xl">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-foreground/45">
                      Step {at + 1} of {plan.steps.length}
                    </p>
                    <h3 className="mt-1.5 font-playfair text-[26px] leading-tight sm:text-[30px]">{step.title}</h3>
                    <p dir="auto" className="mt-3 text-[15px] leading-relaxed text-foreground/75">
                      {step.prompt}
                    </p>
                    {step.hint && (
                      <div className="mt-2">
                        <button type="button" onClick={() => setHint(h => !h)} aria-expanded={hint} className="inline-flex items-center gap-1 text-[12px] text-foreground/45 hover:text-foreground/70">
                          <Lightbulb className="h-3.5 w-3.5" /> {hint ? 'Hide the hint' : 'Stuck? A hint'}
                        </button>
                        {hint && <p className="mt-1.5 rounded-xl bg-amber-500/[0.08] px-3 py-2 text-[13px] leading-relaxed text-foreground/70 animate-in fade-in">{step.hint}</p>}
                      </div>
                    )}

                    {step.refs.length > 0 && (
                      <div className="mt-5 space-y-3">
                        {step.refs.map(r => (
                          <PassagePanel key={r} refText={r} onWord={insertWord} />
                        ))}
                      </div>
                    )}

                    <div className="mt-6">
                      <Workspace key={at} step={step} answer={p.answers[at]} set={setAnswer} onCaret={c => (caret.current = c)} />
                    </div>

                    {/* Sophia's feedback on this step */}
                    <div className="mt-6">
                      {p.feedback[at] && (
                        <div className="mb-3 rounded-2xl border border-[#3977C4]/20 bg-[#3977C4]/[0.05] p-4 animate-in fade-in">
                          <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#3977C4] dark:text-[#79A4D8]">
                            <Sparkles className="h-3.5 w-3.5" /> Sophia
                          </p>
                          <p className="whitespace-pre-line text-[14px] leading-relaxed text-foreground/80">{p.feedback[at]}</p>
                        </div>
                      )}
                      <button type="button" onClick={askSophia} disabled={asking || !stepStarted(step, p.answers[at])} title={stepStarted(step, p.answers[at]) ? undefined : 'Write something first'} className="inline-flex items-center gap-1.5 rounded-full border border-foreground/12 px-3.5 py-1.5 text-[13px] text-foreground/70 hover:bg-foreground/[0.05] disabled:opacity-40">
                        {asking ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                        {asking ? 'Sophia is reading…' : p.feedback[at] ? 'Ask again' : 'Ask Sophia for feedback'}
                      </button>
                      {askError && <p className="mt-2 text-[12px] text-red-600/80 dark:text-red-400/80">{askError}</p>}
                    </div>
                  </div>
                )}
              </div>

              {/* Back / next */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-foreground/[0.08] px-5 py-3 sm:px-10">
                <button type="button" onClick={() => go(at - 1)} disabled={at === 0} className="inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-[13px] text-foreground/60 hover:bg-foreground/[0.05] disabled:invisible">
                  <ArrowLeft className="h-4 w-4" /> Back
                </button>
                <span className="text-[12px] text-foreground/40 md:hidden">
                  {at + 1} / {plan.steps.length}
                </span>
                <span className="hidden text-[12px] text-foreground/40 md:inline">
                  {startedCount} of {plan.steps.length} steps begun · saved as you go
                </span>
                {last ? (
                  <button type="button" onClick={finish} className="inline-flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
                    <Check className="h-4 w-4" /> Finish & save to Journal
                  </button>
                ) : (
                  <button type="button" onClick={() => go(at + 1)} className="inline-flex items-center gap-1.5 rounded-full bg-foreground px-4 py-2 text-[13px] font-medium text-background hover:opacity-90">
                    Next <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
