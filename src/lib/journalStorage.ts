import { noticeWriting, takeBackLight } from '@/lib/constellation/notice';
const STORAGE_KEY = 'wholelicity-journal';
const REFLECTION_KEY = 'wholelicity-reflections';

/** Shown when the browser won't keep what they wrote (the words stay on screen) */
export const SAVE_FAILED_MESSAGE = 'Couldn’t save. Your browser storage may be full.';

/** Write to storage; false when the browser refuses (full, or private mode) */
function write(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (e) {
    console.error(`Couldn't save ${key}:`, e);
    return false;
  }
}

// ============ Reflection answers kept out of lesson notes ============
//
// Reflection answers used to be copied into the lesson's notes as a
// "--- Reflection Answers ---" block, so the notes box showed them, and anything
// typed after the block was lost on the next answer. Answers now live only in
// their own store (the Journal tab shows them above the notes). Older notes are
// cleaned once: a copied Q/A pair is taken out only when that answer is still
// saved on its own; everything else (including notes typed after it) stays.

export const REFLECTION_MARKER = '--- Reflection Answers ---';

export function removeCopiedReflections(text: string, savedAnswers: string[]): string {
  const at = text.indexOf(REFLECTION_MARKER);
  if (at < 0) return text;
  const before = text.slice(0, at).trimEnd();
  let rest = text.slice(at + REFLECTION_MARKER.length).replace(/^\n/, '');
  const answers = savedAnswers.map(a => a.trim()).filter(Boolean).sort((a, b) => b.length - a.length);
  const kept: string[] = [];
  // Take Q/A pairs off the front while they match a saved answer
  for (;;) {
    rest = rest.replace(/^\s*\n/, '');
    const q = rest.match(/^Q: [^\n]*\n/);
    if (!q) break;
    const afterQ = rest.slice(q[0].length);
    if (!afterQ.startsWith('A: ')) break;
    const body = afterQ.slice(3);
    const hit = answers.find(a => body.startsWith(a) && (body.length === a.length || body[a.length] === '\n'));
    if (hit === undefined) {
      // Not saved anywhere else (an answer later cleared): kept, so nothing is lost
      const end = body.indexOf('\n');
      const pair = q[0] + 'A: ' + (end < 0 ? body : body.slice(0, end));
      kept.push(pair.trimEnd());
      rest = end < 0 ? '' : body.slice(end + 1);
      continue;
    }
    rest = body.slice(hit.length).replace(/^\n/, '');
  }
  const tail = rest.trim();
  const parts = [before, kept.length ? `${REFLECTION_MARKER}\n${kept.join('\n\n')}` : '', tail].filter(Boolean);
  return parts.join('\n\n');
}

interface JournalEntry {
  text: string;
  updatedAt: string;
}

interface JournalStore {
  [lessonId: string]: JournalEntry;
}

function getStore(): JournalStore {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return migrateStore(JSON.parse(stored));
  } catch (e) {
    console.error('Error reading journal store:', e);
  }
  return {};
}

/** Older notes with copied reflection answers: cleaned once (and saved, when storage allows) */
function migrateStore(store: JournalStore): JournalStore {
  if (!Object.values(store).some(e => e?.text?.includes(REFLECTION_MARKER))) return store;
  const reflections = getReflectionStore();
  let changed = false;
  for (const [lessonId, entry] of Object.entries(store)) {
    if (!entry?.text?.includes(REFLECTION_MARKER)) continue;
    const cleaned = removeCopiedReflections(entry.text, Object.values(reflections[lessonId] ?? {}));
    if (cleaned === entry.text) continue;
    changed = true;
    if (cleaned.trim()) store[lessonId] = { ...entry, text: cleaned };
    else delete store[lessonId];
  }
  if (changed) saveStore(store);
  return store;
}

function saveStore(store: JournalStore): boolean {
  return write(STORAGE_KEY, store);
}

export function getJournalEntry(lessonId: string): string {
  const store = getStore();
  return store[lessonId]?.text ?? '';
}

export function getJournalUpdatedAt(lessonId: string): string | null {
  const store = getStore();
  return store[lessonId]?.updatedAt ?? null;
}

/** Save a lesson's notes. False when the browser couldn't keep them. */
export function saveJournalEntry(lessonId: string, text: string): boolean {
  const store = getStore();
  const emptied = text.trim() === '';
  if (emptied) {
    delete store[lessonId];
  } else {
    store[lessonId] = { text, updatedAt: new Date().toISOString() };
  }
  if (!saveStore(store)) return false;
  if (emptied) takeBackLight([`lesson-journal:${lessonId}`]);
  // With their permission, Sophia notices what this reaches toward (once they pause)
  else noticeWriting(text, { source: 'journal', label: 'Lesson journal', refId: `lesson-journal:${lessonId}` });
  return true;
}

// ============ Reflection Answers ============

interface ReflectionAnswers {
  [questionIndex: number]: string;
}

interface ReflectionStore {
  [lessonId: string]: ReflectionAnswers;
}

function getReflectionStore(): ReflectionStore {
  try {
    const stored = localStorage.getItem(REFLECTION_KEY);
    if (stored) return JSON.parse(stored);
  } catch (e) {
    console.error('Error reading reflection store:', e);
  }
  return {};
}

function saveReflectionStore(store: ReflectionStore): boolean {
  return write(REFLECTION_KEY, store);
}

export function getReflectionAnswers(lessonId: string): ReflectionAnswers {
  return getReflectionStore()[lessonId] ?? {};
}

/** Save one reflection answer. False when the browser couldn't keep it. */
export function saveReflectionAnswer(lessonId: string, questionIndex: number, answer: string): boolean {
  const store = getReflectionStore();
  if (!store[lessonId]) store[lessonId] = {};
  const emptied = answer.trim() === '';
  if (emptied) {
    delete store[lessonId][questionIndex];
    if (Object.keys(store[lessonId]).length === 0) delete store[lessonId];
  } else {
    store[lessonId][questionIndex] = answer;
  }
  if (!saveReflectionStore(store)) return false;
  const refId = `reflection:${lessonId}:${questionIndex}`;
  if (emptied) takeBackLight([refId]);
  else noticeWriting(answer, { source: 'journal', label: 'Lesson reflection', refId });
  return true;
}

// ============ General Journal Entries ============

const GENERAL_KEY = 'wholelicity-general-journal';

export interface GeneralJournalEntry {
  id: string;
  title: string;
  text: string;
  createdAt: string;
  updatedAt: string;
  /** 'md' once written in the journal's editor (older entries are plain text) */
  format?: 'md';
}

function getGeneralStore(): GeneralJournalEntry[] {
  try {
    const stored = localStorage.getItem(GENERAL_KEY);
    if (stored) return JSON.parse(stored);
  } catch (e) {
    console.error('Error reading general journal store:', e);
  }
  return [];
}

function saveGeneralStore(entries: GeneralJournalEntry[]): boolean {
  return write(GENERAL_KEY, entries);
}

export function getGeneralJournalEntries(): GeneralJournalEntry[] {
  return getGeneralStore().sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
}

export function getGeneralJournalEntry(id: string): GeneralJournalEntry | null {
  return getGeneralStore().find(e => e.id === id) ?? null;
}

/** Save a journal entry. False when the browser couldn't keep it. */
export function saveGeneralJournalEntry(entry: GeneralJournalEntry): boolean {
  const store = getGeneralStore();
  const idx = store.findIndex(e => e.id === entry.id);
  if (idx >= 0) {
    store[idx] = entry;
  } else {
    store.push(entry);
  }
  if (!saveGeneralStore(store)) return false;
  noticeWriting(entry.text, { source: 'journal', label: `Journal · ${entry.title}`, refId: `journal:${entry.id}` });
  return true;
}

/** Delete a journal entry; its light leaves the constellation. False when the browser couldn't save the change. */
export function deleteGeneralJournalEntry(id: string): boolean {
  const store = getGeneralStore().filter(e => e.id !== id);
  if (!saveGeneralStore(store)) return false;
  takeBackLight([`journal:${id}`]);
  return true;
}

// ============ Aggregation Helpers ============

export function getAllLessonJournalEntries(): { lessonId: string; text: string; updatedAt: string }[] {
  const store = getStore();
  return Object.entries(store)
    .filter(([, entry]) => entry.text.trim() !== '')
    .map(([lessonId, entry]) => ({ lessonId, text: entry.text, updatedAt: entry.updatedAt }));
}

export function getAllReflectionEntries(): { lessonId: string; answers: ReflectionAnswers }[] {
  const store = getReflectionStore();
  return Object.entries(store)
    .filter(([, answers]) => Object.values(answers).some(a => a.trim() !== ''))
    .map(([lessonId, answers]) => ({ lessonId, answers }));
}
