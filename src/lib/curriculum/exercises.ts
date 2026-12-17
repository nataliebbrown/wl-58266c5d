// ============ Learn exercises, done in the app ============
//
// Sophia sets each exercise up once as a few steps (sophia-exercise, shared by everyone): a text box,
// a table to fill in, a checklist, a passage to read, a choice. What you write stays on this device,
// saved as you go, and can be kept in your Journal as an entry.

import type { Exercise } from '@/types/curriculum';
import { logActivity } from '@/lib/activityLog';
import { getExperience } from '@/lib/experience';
import { getGeneralJournalEntry, saveGeneralJournalEntry } from '@/lib/journalStorage';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-exercise`;
const headers = { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` };

export type StepKind = 'write' | 'table' | 'checklist' | 'passage' | 'choose';

export interface ExerciseStep {
  title: string;
  prompt: string;
  kind: StepKind;
  placeholder: string;
  words: number;
  columns: string[];
  rowLabels: string[];
  /** the heading over the row labels */
  labelHeading?: string;
  rows: number;
  items: string[];
  options: string[];
  refs: string[];
  hint: string;
}

export interface ExercisePlan {
  goal: string;
  minutes: number;
  steps: ExerciseStep[];
}

/** What you've written for one step */
export interface StepAnswer {
  text?: string;
  /** table rows, each a list of cells */
  cells?: string[][];
  checks?: boolean[];
  choice?: string;
}

export interface ExerciseProgress {
  answers: Record<number, StepAnswer>;
  feedback: Record<number, string>;
  step: number;
  done: boolean;
  savedToJournal?: boolean;
  updatedAt: string;
}

// ============ The plan ============

const plans = new Map<string, Promise<ExercisePlan>>();

async function call<T>(body: object): Promise<T> {
  const res = await fetch(FUNCTION_URL, { method: 'POST', headers, body: JSON.stringify(body) });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? 'Something went wrong. Please try again.');
  return out as T;
}

export function getExercisePlan(lessonId: string, index: number): Promise<ExercisePlan> {
  const key = `${lessonId}:${index}`;
  let p = plans.get(key);
  if (!p) {
    p = call<{ plan: ExercisePlan }>({ lessonId, index }).then(o => o.plan);
    p.catch(() => plans.delete(key));
    plans.set(key, p);
  }
  return p;
}

export async function getStepFeedback(lessonId: string, index: number, step: number, answer: string): Promise<string> {
  const o = await call<{ feedback: string }>({ lessonId, index, step, answer, mode: 'feedback', depth: getExperience().depth });
  return o.feedback;
}

// ============ Progress, on this device ============

const progressKey = (lessonId: string, index: number) => `wl-exercise:${lessonId}:${index}`;

export function getExerciseProgress(lessonId: string, index: number): ExerciseProgress | null {
  try {
    const raw = localStorage.getItem(progressKey(lessonId, index));
    return raw ? (JSON.parse(raw) as ExerciseProgress) : null;
  } catch {
    return null;
  }
}

export function saveExerciseProgress(lessonId: string, index: number, p: ExerciseProgress) {
  try {
    localStorage.setItem(progressKey(lessonId, index), JSON.stringify({ ...p, updatedAt: new Date().toISOString() }));
  } catch {
    /* storage full or blocked: the work stays on screen */
  }
  window.dispatchEvent(new Event('exercise-progress'));
}

/** Has anything been written for this step? */
export function stepStarted(step: ExerciseStep, a: StepAnswer | undefined): boolean {
  if (!a) return false;
  return !!(a.text?.trim() || a.choice?.trim() || a.checks?.some(Boolean) || a.cells?.some(r => r.some(c => c.trim())));
}

export const wordCount = (text = '') => (text.trim() ? text.trim().split(/\s+/).length : 0);

/** The rows a table starts with: its labels, or the number asked for */
export function tableRows(step: ExerciseStep, a: StepAnswer | undefined): string[][] {
  const width = step.columns.length;
  const fixed = step.rowLabels.length;
  const count = Math.max(fixed || step.rows || 3, a?.cells?.length ?? 0);
  return Array.from({ length: count }, (_, r) => Array.from({ length: width }, (_, c) => a?.cells?.[r]?.[c] ?? ''));
}

// ============ As one answer (for Sophia) and as a Journal entry ============

const cell = (s: string) => s.replace(/\|/g, '\\|').replace(/\n+/g, ' ').trim();

function table(step: ExerciseStep, a: StepAnswer | undefined): string {
  const labelled = step.rowLabels.length > 0;
  const head = labelled ? [step.labelHeading ?? '', ...step.columns] : step.columns;
  const rows = tableRows(step, a)
    .map((r, i) => (labelled ? [step.rowLabels[i] ?? '', ...r] : r))
    .filter((r, i) => (labelled && i < step.rowLabels.length) || r.some(c => c.trim()));
  if (!rows.length) return '';
  return [`| ${head.map(cell).join(' | ')} |`, `| ${head.map(() => '---').join(' | ')} |`, ...rows.map(r => `| ${r.map(cell).join(' | ')} |`)].join('\n');
}

/** One step's work, in plain words */
export function answerText(step: ExerciseStep, a: StepAnswer | undefined): string {
  const parts: string[] = [];
  if (step.kind === 'choose' && a?.choice) parts.push(`Chose: ${a.choice}`);
  if (step.kind === 'checklist') parts.push(step.items.map((it, i) => `- [${a?.checks?.[i] ? 'x' : ' '}] ${it}`).join('\n'));
  if (step.kind === 'table') parts.push(table(step, a));
  if (a?.text?.trim()) parts.push(a.text.trim());
  return parts.filter(Boolean).join('\n\n');
}

export function exerciseMarkdown(ex: Exercise, lessonTitle: string, plan: ExercisePlan, p: ExerciseProgress): string {
  const out = [`*From the lesson ${lessonTitle}*`, `> ${ex.instructions.replace(/\n+/g, ' ')}`];
  plan.steps.forEach((s, i) => {
    const work = answerText(s, p.answers[i]);
    out.push(`## ${s.title}`, work || '_Not written yet_');
    if (p.feedback[i]) out.push(`> **Sophia:** ${p.feedback[i].replace(/\n+/g, ' ')}`);
  });
  return out.join('\n\n');
}

export const exerciseEntryId = (lessonId: string, index: number) => `exercise-${lessonId}-${index}`;

/** Keep it in the Journal (one entry per exercise, updated if saved again) */
export function saveExerciseToJournal(lessonId: string, index: number, ex: Exercise, lessonTitle: string, plan: ExercisePlan, p: ExerciseProgress) {
  const id = exerciseEntryId(lessonId, index);
  const now = new Date().toISOString();
  const earlier = getGeneralJournalEntry(id);
  saveGeneralJournalEntry({ id, title: ex.title, text: exerciseMarkdown(ex, lessonTitle, plan, p), createdAt: earlier?.createdAt ?? now, updatedAt: now, format: 'md' });
}

export function logExerciseDone(lessonId: string, index: number, ex: Exercise) {
  logActivity({ type: 'study', label: `Exercise · ${ex.title}`, refId: `exercise:${lessonId}:${index}` });
}
