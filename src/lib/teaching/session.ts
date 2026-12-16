// ============ Behind the Text with Sophia: your journal page for each one ============
//
// Every teaching you open becomes its own journal page: your answers to Sophia's
// questions along the way, your debrief, and when you finished. Chapter recaps get
// a page too. What you write also reaches your constellation (when Sophia may
// notice what you write), and finishing a teaching lights its passage's stars.

import { lightPassage } from '@/lib/constellation/light';
import { noticeWriting } from '@/lib/constellation/notice';
import { blocksOf, getLocalTeaching } from './generate';
import type { Teaching } from './types';

const KEY = 'wl-teaching-sessions';

export interface DebriefAnswers {
  remember: Record<number, string>;
  word?: string;
  connect?: string;
  respond?: string;
  /** Skipped activities (by key: "remember-0", "word", "connect", "respond") */
  skipped: string[];
}

export interface TeachingSession {
  /** The teaching's id, or "chapter:Book:ch" for a chapter recap */
  id: string;
  kind: 'teaching' | 'chapter';
  book: string;
  chapter: number;
  start?: number;
  end?: number;
  /** "Romans 8:25–30" or "Romans 8" */
  label: string;
  title: string;
  startedAt: string;
  updatedAt: string;
  completedAt?: string;
  /** Your answers to Sophia's questions: by stop id ("s1", "god") or recap prompt */
  answers: Record<string, string>;
  debrief: DebriefAnswers;
  debriefDone?: boolean;
  /** Where they were in it (step index), so it picks up there */
  position?: number;
}

function readAll(): Record<string, TeachingSession> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

function writeAll(all: Record<string, TeachingSession>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
    window.dispatchEvent(new Event('journal:changed'));
  } catch {
    /* storage full */
  }
}

export function getSessions(): TeachingSession[] {
  return Object.values(readAll()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function getSession(id: string): TeachingSession | null {
  return readAll()[id] ?? null;
}

const emptyDebrief = (): DebriefAnswers => ({ remember: {}, skipped: [] });

/** Open (or reopen) the journal page for a teaching */
export function openSession(t: Teaching): TeachingSession {
  const all = readAll();
  if (all[t.id]) return all[t.id];
  const now = new Date().toISOString();
  const s: TeachingSession = { id: t.id, kind: 'teaching', book: t.book, chapter: t.chapter, start: t.start, end: t.end, label: t.label, title: t.title, startedAt: now, updatedAt: now, answers: {}, debrief: emptyDebrief() };
  all[t.id] = s;
  writeAll(all);
  return s;
}

/** The journal page for a chapter recap */
export function openChapterSession(book: string, chapter: number): TeachingSession {
  const id = chapterSessionId(book, chapter);
  const all = readAll();
  if (all[id]) return all[id];
  const now = new Date().toISOString();
  const label = `${book === 'Psalms' ? 'Psalm' : book} ${chapter}`;
  const s: TeachingSession = { id, kind: 'chapter', book, chapter, label, title: `Chapter recap: ${label}`, startedAt: now, updatedAt: now, answers: {}, debrief: emptyDebrief() };
  all[id] = s;
  writeAll(all);
  return s;
}

export const chapterSessionId = (book: string, chapter: number) => `chapter:${book}:${chapter}`;

function update(id: string, change: (s: TeachingSession) => void): TeachingSession | null {
  const all = readAll();
  const s = all[id];
  if (!s) return null;
  change(s);
  s.updatedAt = new Date().toISOString();
  writeAll(all);
  return s;
}

/** Writing reaches the constellation too (only when they've said Sophia may notice) */
function notice(s: TeachingSession, text: string) {
  if (text.trim().length < 40) return;
  noticeWriting(text, { source: 'journal', label: `Behind the Text · ${s.label}`, refId: `teaching-writing:${s.id}`, ref: s.kind === 'teaching' ? `${s.book} ${s.chapter}` : undefined, gather: true });
}

/** An answer to one of Sophia's questions */
export function saveAnswer(id: string, key: string, text: string) {
  const s = update(id, x => {
    if (text.trim()) x.answers[key] = text;
    else delete x.answers[key];
  });
  if (s) notice(s, text);
  return s;
}

export function saveDebrief(id: string, change: (d: DebriefAnswers) => void) {
  const s = update(id, x => change(x.debrief));
  if (s) notice(s, [Object.values(s.debrief.remember).join(' '), s.debrief.word, s.debrief.connect, s.debrief.respond].filter(Boolean).join(' '));
  return s;
}

/** Finished the teaching: its passage's stars shine (once) */
export function completeTeaching(t: Teaching) {
  const s = update(t.id, x => {
    x.completedAt ??= new Date().toISOString();
  });
  lightPassage(t.book, t.chapter, 'study', { refId: `teaching:${t.id}`, label: `Behind the Text · ${t.label}` });
  return s;
}

/** Where they are in the teaching (kept quietly, without touching the page's date) */
export function savePosition(id: string, position: number) {
  const all = readAll();
  if (!all[id] || all[id].position === position) return;
  all[id].position = position;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}

export function finishDebrief(id: string) {
  return update(id, x => {
    x.debriefDone = true;
    x.completedAt ??= new Date().toISOString();
  });
}

/** How much of a chapter they've been taught: each block, and whether it's done */
export function chapterProgress(book: string, chapter: number, lastVerse: number) {
  const all = readAll();
  const blocks = blocksOf(lastVerse).map(b => {
    const id = `teaching:${book}:${chapter}:${b.start}-${b.end}`;
    return { ...b, id, done: !!all[id]?.completedAt };
  });
  return { blocks, done: blocks.filter(b => b.done).length, complete: blocks.length > 0 && blocks.every(b => b.done) };
}

/** Everything a chapter recap draws on: each finished teaching, and what they wrote */
export function chapterRecapData(book: string, chapter: number, lastVerse: number) {
  const all = readAll();
  return chapterProgress(book, chapter, lastVerse)
    .blocks.map(b => ({ teaching: getLocalTeaching(b.id), session: all[b.id] ?? null }))
    .filter((x): x is { teaching: Teaching; session: TeachingSession | null } => !!x.teaching);
}

export function deleteSession(id: string) {
  const all = readAll();
  delete all[id];
  writeAll(all);
}
