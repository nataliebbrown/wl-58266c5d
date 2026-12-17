// ============ Scripture references and #tags in journal text ============

import { BIBLE_BOOKS, getBook } from '@/lib/bibleApi';

const NAMES = [...BIBLE_BOOKS.map(b => b.name), 'Psalm', 'Song of Songs']
  .sort((a, b) => b.length - a.length)
  .map(n => n.replace(/ /g, '\\s'));
/** "Romans 8:28", "1 John 4:7-12", "Psalm 23", "Song of Solomon 2:4" */
export const REF_RE = new RegExp(`\\b(${NAMES.join('|')})\\s(\\d{1,3})(?::(\\d{1,3})(?:\\s?[–-]\\s?(\\d{1,3}))?)?\\b`, 'g');
export const TAG_RE = /(^|\s)#([A-Za-z][\w-]{1,30})\b/g;

export interface ParsedRef {
  book: string;
  chapter: number;
  verse?: number;
  endVerse?: number;
  label: string;
}

export function parseRef(text: string): ParsedRef | null {
  const m = new RegExp(REF_RE.source).exec(text.trim());
  if (!m) return null;
  const raw = m[1].replace(/\s+/g, ' ');
  const name = raw === 'Psalm' ? 'Psalms' : raw === 'Song of Songs' ? 'Song of Solomon' : raw;
  const book = getBook(name);
  if (!book) return null;
  const chapter = Number(m[2]);
  if (chapter < 1 || chapter > book.chapters) return null;
  const verse = m[3] ? Number(m[3]) : undefined;
  const endVerse = m[4] ? Number(m[4]) : undefined;
  return { book: book.name, chapter, verse, endVerse, label: m[0] };
}

/** Every #tag in a piece of text, lowercased, without duplicates */
export function tagsIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(TAG_RE)) out.add(m[2].toLowerCase());
  return [...out];
}

/** Prayers in a journal entry's text (saved as :::prayer blocks) */
export function prayersIn(text: string): { answered: number; praying: number } {
  let answered = 0;
  let praying = 0;
  for (const m of text.matchAll(/^:::prayer(.*)$/gm)) {
    if (/answered="[^"]+"/.test(m[1])) answered++;
    else praying++;
  }
  return { answered, praying };
}

/** Markdown as plain reading text (for list previews and search) */
export function plainText(md: string): string {
  return md
    .replace(/^:::(prayer|verse)\b.*$/gm, '')
    .replace(/^:::\s*$/gm, '')
    // Tables: drop the divider rows, keep the cells' words
    .replace(/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/gm, '')
    .replace(/^\s*\|(.*)\|\s*$/gm, (_, cells: string) => cells.split('|').map(c => c.trim()).filter(Boolean).join(' · '))
    // Code blocks and underline
    .replace(/^```.*$/gm, '')
    .replace(/<\/?u>/g, '')
    .replace(/~~(.*?)~~/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^>\s?/gm, '')
    .replace(/^\s*[-*+]\s+\[[ xX]\]\s+/gm, '')
    .replace(/^\s*[-*+]\s+/gm, '')
    .replace(/^\s*\d+\.\s+/gm, '')
    .replace(/(\*\*|__|==)(.*?)\1/g, '$2')
    .replace(/(\*\*|__|==)(.*?)\1/g, '$2')
    .replace(/(\*|_)(.*?)\1/g, '$2')
    .replace(/<mark[^>]*>(.*?)<\/mark>/g, '$1')
    .replace(/&nbsp;/g, ' ');
}
