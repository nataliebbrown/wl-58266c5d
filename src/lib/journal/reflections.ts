// ============ Lesson reflections, read tidily in the Journal ============
//
// Reflection answers are kept on their own (journalStorage.ts), by question number. Older lesson
// notes may still hold a copied "--- Reflection Answers ---" block (kept when an answer was later
// cleared, so nothing was lost). The Journal never shows that block raw: it reads it as question and
// answer, and the notes box holds only what was written as notes.

import { REFLECTION_MARKER } from '@/lib/journalStorage';

export interface QA {
  question: string;
  answer: string;
}

/** Saved answers with their questions, in order. A question not loaded reads "Question 2". */
export function reflectionRows(answers: Record<number, string>, questions: string[] = []): QA[] {
  return Object.entries(answers)
    .map(([i, a]) => ({ i: Number(i), a: (a ?? '').trim() }))
    .filter(r => Number.isFinite(r.i) && r.a)
    .sort((x, y) => x.i - y.i)
    .map(r => ({ question: questions[r.i]?.trim() || `Question ${r.i + 1}`, answer: r.a }));
}

/**
 * Lesson notes split into what they wrote as notes, and any copied reflection block (read as Q/A).
 * `block` is the raw block, so saving the notes can keep it exactly as it was.
 */
export function splitReflectionBlock(text: string): { notes: string; earlier: QA[]; block: string } {
  const at = text.indexOf(REFLECTION_MARKER);
  if (at < 0) return { notes: text, earlier: [], block: '' };
  const before = text.slice(0, at).trimEnd();
  const lines = text.slice(at + REFLECTION_MARKER.length).split('\n');
  const earlier: QA[] = [];
  let i = 0;
  // Q/A pairs, separated by blank lines; the first line that isn't one ends the block
  while (i < lines.length) {
    if (!lines[i].trim()) {
      i++;
      continue;
    }
    const q = lines[i].match(/^Q: (.*)$/);
    const a = lines[i + 1]?.match(/^A: (.*)$/);
    if (!q || !a) break;
    earlier.push({ question: q[1].trim() || 'A question', answer: a[1].trim() });
    i += 2;
  }
  const blockEnd = at + REFLECTION_MARKER.length + lines.slice(0, i).join('\n').length + (i > 0 ? 1 : 0);
  const block = text.slice(at, Math.min(blockEnd, text.length)).trimEnd();
  const after = lines.slice(i).join('\n').trim();
  return { notes: [before, after].filter(Boolean).join('\n\n'), earlier: earlier.filter(e => e.answer), block };
}

/** The notes to store: what they typed, with the old block kept at the end (unchanged) */
export function joinReflectionBlock(notes: string, block: string): string {
  if (!block) return notes;
  return notes.trim() ? `${notes.trimEnd()}\n\n${block}` : block;
}
