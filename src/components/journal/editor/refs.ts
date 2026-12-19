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
  for (const p of splitPrayers(text).prayers) {
    if (p.answered) answered++;
    else praying++;
  }
  return { answered, praying };
}

/** A prayer written in an entry: its own words, and the day it was answered (if it has been) */
export interface PrayerText {
  text: string;
  answered?: string;
}

const PRAYER_OPEN = /^:::prayer\b(.*)$/;
const BLOCK_CLOSE = /^:::\s*$/;
const answeredIn = (attrs: string) => attrs.match(/answered="([^"]+)"/)?.[1];

/**
 * Splits an entry into its prayers (as plain words) and the rest of its markdown. Also reads a
 * prayer squashed onto one line (":::prayer Babe's healing :::").
 */
export function splitPrayers(md: string): { prayers: PrayerText[]; rest: string } {
  const prayers: PrayerText[] = [];
  const rest: string[] = [];
  const lines = md.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    const open = line.match(PRAYER_OPEN);
    if (!open) {
      rest.push(lines[i]);
      continue;
    }
    // One line: ":::prayer {answered="…"} words :::"
    const inline = open[1].match(/^\s*(\{[^}]*\})?\s*(.*?)\s*:::\s*$/);
    if (inline && inline[2]) {
      prayers.push({ text: oneLine(inline[2]), answered: answeredIn(inline[1] ?? '') });
      continue;
    }
    const attrs = open[1].match(/^\s*(\{[^}]*\})?\s*(.*)$/);
    const body: string[] = attrs?.[2] ? [attrs[2]] : [];
    let j = i + 1;
    while (j < lines.length && !BLOCK_CLOSE.test(lines[j].trim())) body.push(lines[j++]);
    i = j;
    const text = oneLine(plainText(body.join('\n')));
    if (text) prayers.push({ text, answered: answeredIn(attrs?.[1] ?? '') });
  }
  return { prayers, rest: rest.join('\n') };
}

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim();

/** An entry as short plain text for a preview: no markup, prayers left out (show them with `splitPrayers`) */
export function previewText(md: string): string {
  return oneLine(plainText(splitPrayers(md).rest));
}

/** Markdown as plain reading text (for list previews and search) */
export function plainText(md: string): string {
  return md
    // A block squashed onto one line keeps its words
    .replace(/^:::(?:prayer|verse)\b\s*(?:\{[^}]*\})?\s*(.+?)\s*:::\s*$/gm, '$1')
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
