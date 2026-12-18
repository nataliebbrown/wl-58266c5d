// ============ Go deeper in a familiar passage: where it begins ============
//
// "Go deeper in a familiar passage" (where to begin) offers three well-known passages picked for who
// they are (and how they are today), each with a hook that makes it worth seeing again, or one they
// love. It opens Sophia's discovery of it: the three hand-written ones, or hers (written once, checked
// against the BSB, saved). Passages and hooks approved by the user up front (2026-12-17).

import { BIBLE_BOOKS, parseReference } from '@/lib/bibleApi';
import type { DiscoveryRequest } from '@/lib/discovery/generate';
import type { DayShape } from '@/lib/checkin/checkin';

export interface FamiliarPassage {
  id: string;
  label: string;
  hook: string;
  /** Opens this discovery (a hand-written one by any of its verses, otherwise Sophia's on this exact passage) */
  request: DiscoveryRequest;
  /** One of the three hand-written discoveries */
  handWritten?: string;
}

export const PASSAGES: Record<string, FamiliarPassage> = {
  'romans-8': { id: 'romans-8', label: 'Romans 8:28–30', hook: 'You know “all things work together for good.” Keep reading: verse 29 says what that good is.', request: { book: 'Romans', chapter: 8, verse: 28 }, handWritten: 'romans-8' },
  'psalm-23': { id: 'psalm-23', label: 'Psalm 23', hook: 'You know “The LORD is my shepherd.” Notice where the psalm stops talking about God and starts talking to Him.', request: { book: 'Psalms', chapter: 23, verse: 1 }, handWritten: 'psalm-23' },
  'john-3': { id: 'john-3', label: 'John 3:14–16', hook: 'Everyone knows John 3:16. Two verses earlier, Jesus explains it with a bronze snake on a pole.', request: { book: 'John', chapter: 3, verse: 14 }, handWritten: 'john-3' },
  'luke-15': { id: 'luke-15', label: 'Luke 15:20–24', hook: 'The son rehearsed a speech. Watch what the father does before he can finish it.', request: { book: 'Luke', chapter: 15, start: 20, end: 24 } },
  'matthew-5': { id: 'matthew-5', label: 'Matthew 5:3–10', hook: 'Jesus’ first words in His great sermon turn the world’s idea of “blessed” upside down.', request: { book: 'Matthew', chapter: 5, start: 3, end: 10 } },
  'john-15': { id: 'john-15', label: 'John 15:1–8', hook: 'Before He asks for any work, Jesus asks His friends to remain in Him.', request: { book: 'John', chapter: 15, start: 1, end: 8 } },
  'john-21': { id: 'john-21', label: 'John 21:15–19', hook: 'Peter denied Jesus three times. Here Jesus asks him three questions.', request: { book: 'John', chapter: 21, start: 15, end: 19 } },
  'john-1': { id: 'john-1', label: 'John 1:1–5', hook: 'Before Bethlehem, John goes back to the very beginning.', request: { book: 'John', chapter: 1, start: 1, end: 5 } },
  'philippians-2': { id: 'philippians-2', label: 'Philippians 2:5–11', hook: 'Many think this was an early Christian hymn: Jesus going all the way down, and God lifting Him all the way up.', request: { book: 'Philippians', chapter: 2, start: 5, end: 11 } },
  'psalm-46': { id: 'psalm-46', label: 'Psalm 46:4–11', hook: '“Be still, and know that I am God” was first heard over a world in uproar.', request: { book: 'Psalms', chapter: 46, start: 4, end: 11 } },
  'matthew-11': { id: 'matthew-11', label: 'Matthew 11:25–30', hook: 'Jesus’ invitation to the weary, and what His “easy yoke” really means.', request: { book: 'Matthew', chapter: 11, start: 25, end: 30 } },
  'john-20': { id: 'john-20', label: 'John 20:24–29', hook: 'Thomas wanted proof. Notice how Jesus answers his doubt.', request: { book: 'John', chapter: 20, start: 24, end: 29 } },
  'psalm-139': { id: 'psalm-139', label: 'Psalm 139:7–12', hook: 'Nowhere is too far, and no darkness too dark, for God.', request: { book: 'Psalms', chapter: 139, start: 7, end: 12 } },
};

const BY_BACKGROUND: Record<string, string[]> = {
  new_to_faith: ['john-3', 'psalm-23', 'luke-15'],
  exploring_faith: ['luke-15', 'john-3', 'matthew-5'],
  believer_going_deeper: ['romans-8', 'psalm-23', 'john-3'],
  pastor_leader: ['john-15', 'john-21', 'psalm-23'],
  seminary_student: ['romans-8', 'john-1', 'philippians-2'],
};

/** Three passages for them: their season first when it's hard or questioning, tipped by today's check-in */
export function pickPassages(background?: string | null, season?: string | null, today?: DayShape | null): FamiliarPassage[] {
  let ids = season === 'difficult_situation' ? ['psalm-23', 'psalm-46', 'matthew-11'] : season === 'questions_doubts' ? ['john-20', 'psalm-139', 'luke-15'] : (BY_BACKGROUND[background ?? ''] ?? ['psalm-23', 'john-3', 'luke-15']);
  // How they are today: a heavy heart gets the shepherd first; far and wrestling, Thomas
  const first = today?.god.place === 'far-wrestling' ? 'john-20' : today?.gentle ? 'psalm-23' : null;
  if (first && ids[0] !== first) ids = [first, ...ids.filter(id => id !== first)].slice(0, 3);
  return ids.map(id => PASSAGES[id]);
}

/** A passage they love, typed ("John 3:16", "psalm 23"): Sophia's discovery around that verse */
export function readLoved(text: string): { request: DiscoveryRequest; label: string } | null {
  const r = parseReference(text.trim().replace(/^psalm\b/i, 'Psalms').replace(/\s+/g, ' '));
  if (!r) return null;
  const book = BIBLE_BOOKS.find(b => b.name.toLowerCase() === r.book.toLowerCase());
  if (!book || r.chapter < 1 || r.chapter > book.chapters) return null;
  const name = book.name === 'Psalms' ? 'Psalm' : book.name;
  return { request: { book: book.name, chapter: r.chapter, verse: r.verse ?? 1 }, label: `${name} ${r.chapter}${r.verse ? `:${r.verse}` : ''}` };
}
