// ============ The journal, in one place ============
//
// Everything a person writes or saves, from every corner of the app, read straight from
// where it's stored (nothing is moved or copied, so nothing can be lost):
//   - notes and daily pages (Home's journal card), and guided studies saved to the journal
//   - lesson journals, lesson reflections, and notes in a lesson's text (highlights, comments, sticky notes)
//   - Behind the Text pages and chapter recaps
//   - saved insights
//   - Portraits of God

import { getAllLessonJournalEntries, getAllReflectionEntries, getGeneralJournalEntries } from '@/lib/journalStorage';
import { getSessions } from '@/lib/teaching/session';
import { getAllInsights } from '@/lib/insights';
import { getPortraitEntries, getAttribute } from '@/lib/portraits';
import { dateKey } from '@/lib/activityLog';
import { allAnnotations, type Annotation } from '@/lib/curriculum/annotations';
import { reflectionRows, splitReflectionBlock } from './reflections';
import { REF_RE, parseRef, plainText, prayersIn, tagsIn } from '@/components/journal/editor/refs';

export type JournalKind = 'note' | 'daily' | 'study' | 'teaching' | 'lesson' | 'reflection' | 'insight' | 'portrait';

export interface JournalItem {
  /** e.g. "note:abc", "lesson:xyz", "portrait:p-1" */
  key: string;
  kind: JournalKind;
  /** The id in its own store */
  id: string;
  title: string;
  preview: string;
  /** Everything searchable */
  text: string;
  updatedAt: string;
  createdAt: string;
  /** A passage it's about, e.g. "Romans 8:28" */
  passage?: string;
  /** #tags written in it */
  tags: string[];
  /** Prayers in it */
  prayers: { answered: number; praying: number };
  /** Every Bible book it mentions (filled in after) */
  books?: string[];
}

/** Bible books mentioned in a piece of text */
export function booksIn(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(new RegExp(REF_RE.source, 'g'))) {
    const r = parseRef(m[0]);
    if (r) out.add(r.book);
  }
  return [...out];
}

export type CollectionId = 'all' | 'today' | 'daily' | 'notes' | 'prayers' | 'studies' | 'lessons' | 'insights' | 'portraits';

export const COLLECTIONS: { id: CollectionId; label: string }[] = [
  { id: 'all', label: 'All entries' },
  { id: 'today', label: 'Today' },
  { id: 'daily', label: 'Daily pages' },
  { id: 'notes', label: 'Notes' },
  { id: 'prayers', label: 'Prayers' },
  { id: 'studies', label: 'Studies' },
  { id: 'lessons', label: 'Lessons' },
  { id: 'insights', label: 'Insights' },
  { id: 'portraits', label: 'Portraits of God' },
];

export const KIND_LABEL: Record<JournalKind, string> = {
  note: 'Note',
  daily: 'Daily page',
  study: 'Guided study',
  teaching: 'Behind the Text',
  lesson: 'Lesson',
  reflection: 'Reflection',
  insight: 'Insight',
  portrait: 'Portrait of God',
};

export const todayPageId = (d = new Date()) => `home-${dateKey(d)}`;

const clean = (s: string) => s.replace(/\s+/g, ' ').trim();
const firstLine = (s: string) => clean(s.split('\n').find(l => l.trim()) ?? '');

/** A passage reference anywhere in the text (for the chip in the list) */
const PASSAGE = /\b((?:[1-3]\s)?[A-Z][a-z]+(?:\s(?:of\s)?[A-Z][a-z]+)?)\s(\d{1,3})(?::(\d{1,3})(?:[–-]\d{1,3})?)?\b/;
function passageIn(text: string): string | undefined {
  const m = text.match(PASSAGE);
  return m && /^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalms?|Proverbs|Ecclesiastes|Song|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation)/.test(m[1].replace(/^[1-3]\s/, ''))
    ? m[0]
    : undefined;
}

/**
 * Every journal item, newest first. `lessonTitle` names lessons and `lessonQuestions` gives their
 * reflection questions (from the reader's curriculum, so they can be searched).
 */
export function getJournalItems(
  lessonTitle: (lessonId: string) => string | undefined = () => undefined,
  lessonQuestions: (lessonId: string) => string[] | undefined = () => undefined,
): JournalItem[] {
  const items: JournalItem[] = [];

  for (const e of getGeneralJournalEntries()) {
    if (!e.text.trim() && !e.title.trim()) continue;
    const kind: JournalKind = e.id.startsWith('home-') ? 'daily' : e.id.startsWith('study-') ? 'study' : 'note';
    // Markdown (or a plain page holding a prayer or verse block) is read as plain words
    const body = (e.format === 'md' || /^:::(prayer|verse)\b/m.test(e.text) ? plainText(e.text) : e.text).trim();
    const title = e.title.trim() || firstLine(body) || 'Untitled';
    items.push({
      key: `note:${e.id}`,
      kind,
      id: e.id,
      title,
      preview: clean(body.replace(title, '')).slice(0, 140),
      text: `${e.title}\n${body}`,
      updatedAt: e.updatedAt,
      createdAt: e.createdAt,
      passage: passageIn(`${e.title} ${body}`),
      // #tags count in the title too
      tags: tagsIn(`${e.title}\n${body}`),
      prayers: prayersIn(e.text),
    });
  }

  const lessonEntries = getAllLessonJournalEntries();
  // Notes in a lesson's text, by lesson
  const marks = new Map<string, Annotation[]>();
  for (const a of allAnnotations()) marks.set(a.lessonId, [...(marks.get(a.lessonId) ?? []), a]);
  const lessonIds = new Set([...lessonEntries.map(e => e.lessonId), ...marks.keys()]);
  for (const lessonId of lessonIds) {
    const e = lessonEntries.find(l => l.lessonId === lessonId);
    const split = splitReflectionBlock(e?.text ?? '');
    const body = split.notes.trim();
    // Answers from an older copied block (not saved anywhere else)
    const earlier = split.earlier.map(q => `${q.question}\n${q.answer}`).join('\n');
    const inText = [...(marks.get(lessonId) ?? [])].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    if (!body && !earlier && !inText.length) continue;
    const markText = inText.map(a => `${a.quote}\n${a.text ?? ''}`).join('\n');
    const markPreview = inText.length ? `${inText.length} note${inText.length === 1 ? '' : 's'} in the text: “${clean(inText[0].text || inText[0].quote)}”` : '';
    const latest = [e?.updatedAt ?? '', ...inText.map(a => a.updatedAt)].sort().pop()!;
    items.push({
      key: `lesson:${lessonId}`,
      kind: 'lesson',
      id: lessonId,
      title: lessonTitle(lessonId) ?? 'Lesson journal',
      preview: clean(body || split.earlier[0]?.answer || markPreview).slice(0, 140),
      text: [body, earlier, markText].filter(Boolean).join('\n'),
      updatedAt: latest,
      createdAt: [e?.updatedAt, ...inText.map(a => a.createdAt)].filter((x): x is string => !!x).sort()[0] ?? latest,
      tags: tagsIn(body),
      prayers: { answered: 0, praying: 0 },
    });
  }

  for (const r of getAllReflectionEntries()) {
    const rows = reflectionRows(r.answers, lessonQuestions(r.lessonId));
    items.push({
      key: `reflection:${r.lessonId}`,
      kind: 'reflection',
      id: r.lessonId,
      title: `${lessonTitle(r.lessonId) ?? 'Lesson'} · Reflections`,
      preview: clean(rows[0]?.answer ?? '').slice(0, 140),
      text: rows.map(q => `${q.question}\n${q.answer}`).join('\n'),
      // Reflections don't keep a date: sort them with their lesson's journal if there is one
      updatedAt: lessonEntries.find(l => l.lessonId === r.lessonId)?.updatedAt ?? '1970-01-01T00:00:00.000Z',
      createdAt: '1970-01-01T00:00:00.000Z',
      tags: [],
      prayers: { answered: 0, praying: 0 },
    });
  }

  for (const s of getSessions()) {
    const answers = [...Object.values(s.answers), ...Object.values(s.debrief.remember), s.debrief.word, s.debrief.connect, s.debrief.respond].filter((x): x is string => !!x?.trim());
    items.push({
      key: `teaching:${s.id}`,
      kind: 'teaching',
      id: s.id,
      title: s.kind === 'chapter' ? s.title : `${s.label} · ${s.title}`,
      preview: clean(answers[0] ?? (s.completedAt ? 'Finished' : 'In progress')).slice(0, 140),
      text: `${s.title}\n${answers.join('\n')}`,
      updatedAt: s.updatedAt,
      createdAt: s.startedAt,
      passage: s.label,
      tags: [],
      prayers: { answered: 0, praying: 0 },
    });
  }

  for (const i of getAllInsights()) {
    items.push({
      key: `insight:${i.id}`,
      kind: 'insight',
      id: i.id,
      title: i.title || 'Insight',
      preview: clean(i.content).slice(0, 140),
      text: `${i.title}\n${i.content}\n${i.tags.join(' ')}`,
      updatedAt: i.createdAt,
      createdAt: i.createdAt,
      passage: i.source?.reference,
      tags: i.tags.map(t => t.toLowerCase()),
      prayers: { answered: 0, praying: 0 },
    });
  }

  for (const p of getPortraitEntries()) {
    const names = p.attributeIds.map(id => getAttribute(id)?.name).filter(Boolean).join(', ');
    items.push({
      key: `portrait:${p.id}`,
      kind: 'portrait',
      id: p.id,
      title: names ? `God is ${names.toLowerCase()}` : 'Portrait of God',
      preview: clean(p.text).slice(0, 140),
      text: `${names}\n${p.text}\n${p.reference ?? ''}`,
      updatedAt: p.createdAt,
      createdAt: p.createdAt,
      passage: p.reference,
      tags: [],
      prayers: { answered: 0, praying: 0 },
    });
  }

  for (const i of items) i.books = booksIn(`${i.passage ?? ''}\n${i.text}`);
  return items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

/** Items in a collection */
export function inCollection(items: JournalItem[], c: CollectionId, now = new Date()): JournalItem[] {
  const today = dateKey(now);
  switch (c) {
    case 'all':
      return items;
    case 'today':
      return items.filter(i => i.id === todayPageId(now) || (i.updatedAt && dateKey(new Date(i.updatedAt)) === today));
    case 'daily':
      return items.filter(i => i.kind === 'daily');
    case 'notes':
      return items.filter(i => i.kind === 'note');
    case 'prayers':
      return items.filter(i => i.prayers.answered + i.prayers.praying > 0);
    case 'studies':
      return items.filter(i => i.kind === 'study' || i.kind === 'teaching');
    case 'lessons':
      return items.filter(i => i.kind === 'lesson' || i.kind === 'reflection');
    case 'insights':
      return items.filter(i => i.kind === 'insight');
    case 'portraits':
      return items.filter(i => i.kind === 'portrait');
  }
}

/** Every tag used, most used first */
export function allTags(items: JournalItem[]): { tag: string; count: number }[] {
  const n = new Map<string, number>();
  for (const i of items) for (const t of i.tags) n.set(t, (n.get(t) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([tag, count]) => ({ tag, count }));
}

/** Search: every word must appear (title, text, passage) */
export function search(items: JournalItem[], q: string): JournalItem[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter(i => {
    const hay = `${i.title}\n${i.text}\n${i.passage ?? ''}\n${KIND_LABEL[i.kind]}`.toLowerCase();
    return words.every(w => hay.includes(w));
  });
}

/** Group by when: Today, Yesterday, Previous 7 days, Previous 30 days, then by month */
export function groupByDate(items: JournalItem[], now = new Date()): { label: string; items: JournalItem[] }[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const DAY = 86_400_000;
  const groups: { label: string; items: JournalItem[] }[] = [];
  const put = (label: string, item: JournalItem) => {
    const g = groups[groups.length - 1];
    if (g && g.label === label) g.items.push(item);
    else groups.push({ label, items: [item] });
  };
  for (const item of items) {
    const t = new Date(item.updatedAt).getTime();
    if (!Number.isFinite(t) || t < 86_400_000) put('Earlier', item);
    else if (t >= start) put('Today', item);
    else if (t >= start - DAY) put('Yesterday', item);
    else if (t >= start - 7 * DAY) put('Previous 7 days', item);
    else if (t >= start - 30 * DAY) put('Previous 30 days', item);
    else {
      const d = new Date(t);
      put(d.toLocaleDateString('en-US', { month: 'long', year: d.getFullYear() === now.getFullYear() ? undefined : 'numeric' }), item);
    }
  }
  return groups;
}

/** Old links into the journal (Home, studies, Behind the Text) → the item they mean */
export function keyFromLink(entryId: string | undefined | null): string | null {
  if (!entryId) return null;
  if (entryId.startsWith('teaching-')) return `teaching:${entryId.slice('teaching-'.length)}`;
  if (entryId.startsWith('lesson-')) return `lesson:${entryId.slice('lesson-'.length)}`;
  if (entryId.startsWith('reflection-')) return `reflection:${entryId.slice('reflection-'.length)}`;
  if (/^(note|lesson|reflection|teaching|insight|portrait):/.test(entryId)) return entryId;
  return `note:${entryId}`;
}
