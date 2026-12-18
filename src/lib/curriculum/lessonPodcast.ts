// ============ A lesson as a podcast, read by Sophia ============
//
// The podcast's words come straight from the stored lesson (never written by an AI on the fly): a short
// welcome, the lesson's teaching section by section, and a question to carry away. Each part is
// recorded in Sophia's voice only when someone first presses play on it, then saved for everyone
// (sophia-voice, `{ lesson, part }`). The server keeps its own copy of these words
// (supabase/functions/_shared/lessons.json, from scripts/export-lessons.ts), so it only ever reads them.

import type { Curriculum, Lesson } from '@/types/curriculum';

/** The longest a part can be (characters), so each records in one go */
const MAX_PART = 4500;

/** Markdown as it should sound: no marks, headings and list items as sentences */
export function spokenMarkdown(md: string): string {
  const sentence = (s: string) => (/[.!?:…”"’)]$/.test(s) ? s : `${s}.`);
  return md
    .replace(/\{\{[^}]+\}\}/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .split('\n')
    .map(line => {
      const t = line.trim();
      if (!t) return '';
      const heading = t.match(/^#{1,6}\s+(.*)$/);
      if (heading) return sentence(heading[1]);
      const item = t.match(/^(?:[-*•]|\d+[.)])\s+(.*)$/);
      if (item) return sentence(item[1]);
      return t.replace(/^>\s?/, '');
    })
    .join('\n')
    // list items and lines of one paragraph join into one paragraph
    .replace(/([^\n])\n(?=[^\n])/g, '$1 ')
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1$2')
    .replace(/_(.+?)_/g, '$1')
    .replace(/[`~]/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/** Paragraphs grouped into parts no longer than MAX_PART */
function packParagraphs(paras: string[]): string[] {
  const parts: string[] = [];
  let cur: string[] = [];
  let len = 0;
  for (const p of paras) {
    if (cur.length && len + p.length > MAX_PART) {
      parts.push(cur.join('\n\n'));
      cur = [];
      len = 0;
    }
    cur.push(p);
    len += p.length + 2;
  }
  if (cur.length) parts.push(cur.join('\n\n'));
  return parts;
}

/** The podcast: a welcome with the lesson's opening, each section of the teaching, and a closing question */
export function podcastParts(lesson: Pick<Lesson, 'title' | 'description' | 'teachingContent' | 'reflectionQuestions'>, pathTitle: string): string[] {
  const md = lesson.teachingContent ?? '';
  // Split at the main (##) sections; the text before the first is the opening
  const blocks = md.split(/\n(?=##\s)/);
  const paras = (b: string) => spokenMarkdown(b).split(/\n{2,}/).map(p => p.trim()).filter(Boolean);
  const welcome = `This is ${pathTitle}, with Sophia. Today’s lesson: ${lesson.title.replace(/[.!?]$/, '')}. ${lesson.description.replace(/[.!?]?$/, '.')}`;
  const parts: string[] = [];
  // The welcome leads into the lesson's opening (or, when it starts with a section, into that section)
  const opening = paras(blocks.shift() ?? '');
  parts.push(...packParagraphs([welcome, ...opening]));
  for (const b of blocks) parts.push(...packParagraphs(paras(b)));
  const q = lesson.reflectionQuestions?.[0];
  parts.push(
    [q ? `Before we finish, a question to carry with you. ${q}` : 'Before we finish, take a quiet moment with what you’ve heard.', 'Thank you for listening. Take what you’ve heard into your time with God today.'].join('\n\n'),
  );
  return parts;
}

/** Every lesson with teaching, as podcast parts, by lesson id */
export function allPodcasts(curricula: Curriculum[]): Record<string, { title: string; parts: string[] }> {
  const out: Record<string, { title: string; parts: string[] }> = {};
  for (const c of curricula)
    for (const p of c.phases)
      for (const m of p.modules)
        for (const s of m.sections)
          for (const l of s.lessons) if (l.teachingContent) out[l.id] = { title: l.title, parts: podcastParts(l, c.title) };
  return out;
}
