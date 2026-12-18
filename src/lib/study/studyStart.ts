// ============ Follow a guided study: where it begins ============
//
// "Follow a guided study" (where to begin) asks two things (how much time, and what to study) and
// Sophia picks the method that suits them, so they start a study rather than a list of methods.

import { BIBLE_BOOKS, parseReference, type BibleReference } from '@/lib/bibleApi';
import { getMethod, fillTemplate } from '@/lib/studyMethods/methods';

export const TIMES = [10, 20, 30] as const;
export type Minutes = (typeof TIMES)[number];

interface Answers {
  background?: string | null;
  style?: string | null;
  community?: string | null;
  season?: string | null;
}

/** A passage Sophia suggests for who they are and their season */
export function suggestPassage(a: Answers): { ref: BibleReference; why: string } {
  if (a.season === 'difficult_situation') return { ref: { book: 'Psalms', chapter: 23 }, why: 'A short psalm to rest in: the Lord as your shepherd.' };
  if (a.season === 'questions_doubts') return { ref: { book: 'Psalms', chapter: 13 }, why: 'An honest prayer from someone with questions, and where it ends up.' };
  switch (a.background) {
    case 'new_to_faith':
      return { ref: { book: 'Mark', chapter: 1 }, why: 'Jesus begins: short, vivid, and a good first study.' };
    case 'exploring_faith':
      return { ref: { book: 'Luke', chapter: 15 }, why: 'Three stories Jesus told about what God is like.' };
    case 'believer_going_deeper':
      return { ref: { book: 'Romans', chapter: 8 }, why: 'A chapter rich enough to study for a lifetime.' };
    case 'pastor_leader':
      return { ref: { book: 'John', chapter: 15 }, why: 'Abiding in Christ: for your own soul before you lead others.' };
    case 'seminary_student':
      return { ref: { book: 'Romans', chapter: 3 }, why: 'Righteousness from God, a passage worth reading closely.' };
    default:
      return { ref: { book: 'Philippians', chapter: 4 }, why: 'Joy, peace and contentment, from a letter written in prison.' };
  }
}

/** Sophia's pick of a method: by how much time they have, then how they learn and who they study with */
export function suggestMethod(a: Answers, minutes: Minutes): { id: string; why: string } {
  const leads = a.community === 'group_leader' || a.community === 'small_group';
  if (a.season === 'difficult_situation') return { id: 'lectio', why: 'Slow and gentle: read, reflect, pray and rest.' };
  if (leads && minutes >= 20) return { id: 'discovery', why: 'Simple and practical, and it works just as well when you lead it with a group.' };
  if (a.style === 'connections_patterns') return { id: 'word', why: 'You love seeing connections: follow one word through Scripture.' };
  if (minutes === 10) return a.style === 'reading_reflection' ? { id: 'lectio', why: 'A quiet, listening way through a short passage.' } : { id: 'soap', why: 'One verse, about ten minutes, and a prayer to finish.' };
  if (a.background === 'seminary_student' || a.background === 'pastor_leader' || a.season === 'understand_bible') return { id: 'inductive', why: 'Observe, interpret, respond: the way to really understand a passage.' };
  if (a.background === 'new_to_faith' || a.background === 'exploring_faith') return { id: 'soap', why: 'A simple way to start: one verse, what it shows, and how to respond.' };
  if (a.style === 'reading_reflection') return { id: 'lectio', why: 'Reading slowly and listening: it suits how you learn.' };
  return minutes === 30 ? { id: 'inductive', why: 'You have time to go deep: observe, interpret, respond.' } : { id: 'soap', why: 'Focused and practical, in about the time you have.' };
}

/** A passage they typed ("John 3", "psalm 23"), if it's a real chapter */
export function readPassage(text: string): BibleReference | null {
  const r = parseReference(text.trim().replace(/^psalm\b/i, 'Psalms').replace(/\s+/g, ' '));
  if (!r) return null;
  const book = BIBLE_BOOKS.find(b => b.name.toLowerCase() === r.book.toLowerCase());
  return book && r.chapter >= 1 && r.chapter <= book.chapters ? { book: book.name, chapter: r.chapter } : null;
}

export const passageName = (r: BibleReference) => `${r.book === 'Psalms' ? 'Psalm' : r.book} ${r.chapter}`;

/** For leaders: the study as questions to bring to a group (their own answers left out) */
export function groupGuide(methodId: string, passage: BibleReference, person?: string, word?: string): string {
  const m = getMethod(methodId);
  if (!m) return '';
  const label = passageName(passage);
  const vars = { passage: label, person, word };
  const qs = m.steps.map((s, i) => `${i + 1}. ${s.title}: ${fillTemplate(s.prompt, vars)}`);
  return [`${m.name} · ${label}`, '', `Read ${label} aloud together, then talk through:`, '', ...qs, '', 'Close by praying together about what you discovered.'].join('\n');
}
