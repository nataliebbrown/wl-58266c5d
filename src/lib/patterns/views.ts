// ============ Pattern Explorer: views, lenses and the doors in ============
//
// The nine views are grouped into three lenses, and the landing offers four questions
// ("doors") that lead into them. Hand-written views stay hidden until their content is
// reviewed (see docs/patterns-review.md); the data-driven ones are always available.

import { BIBLE_BOOKS, type BibleReference } from '@/lib/bibleApi';
import { PROMISES } from './promises';
import { COVENANTS, NAMES_OF_GOD, REPEATED_PATTERNS, STORY_PLACES } from './stories';

export type ViewId = 'arcs' | 'themes' | 'promises' | 'repeated' | 'quotes' | 'line' | 'places' | 'covenants' | 'names' | 'words' | 'people';
export type LensId = 'story' | 'threads' | 'world';

export interface ViewDef {
  id: ViewId;
  label: string;
  blurb: string;
  lens: LensId;
  /** Hand-written items (a view with none reviewed is hidden unless previewing drafts) */
  items?: { reviewed: boolean }[];
}

export const VIEWS: ViewDef[] = [
  { id: 'line', lens: 'story', label: 'Promised line', blurb: 'The family line from Adam to Jesus, through which God kept His promise.' },
  { id: 'covenants', lens: 'story', label: 'Covenants', blurb: 'The great promises God bound Himself to, and how they meet in Christ.', items: COVENANTS },
  { id: 'promises', lens: 'story', label: 'Promises', blurb: 'Old Testament promises and pictures, and how they are fulfilled in Christ.', items: PROMISES },
  // Always open: Sophia can trace a thread on request, even before the hand-written ones are reviewed
  { id: 'themes', lens: 'threads', label: 'Threads', blurb: 'Images that run from Genesis to Revelation. Pick one and walk it from start to finish, or ask Sophia to trace one.' },
  { id: 'repeated', lens: 'threads', label: 'Patterns', blurb: 'Things God does again and again across the story.', items: REPEATED_PATTERNS },
  { id: 'quotes', lens: 'threads', label: 'OT in the NT', blurb: 'Where the New Testament quotes the Old, and which books it quotes most.' },
  { id: 'names', lens: 'threads', label: 'Names of God', blurb: 'The names God is known by, each revealing something about Him.', items: NAMES_OF_GOD },
  { id: 'words', lens: 'threads', label: 'Word threads', blurb: 'Follow a Hebrew or Greek word through the whole Bible.' },
  { id: 'places', lens: 'world', label: 'Places', blurb: 'Places that return at turning points in the story.', items: STORY_PLACES },
  { id: 'people', lens: 'world', label: 'People web', blurb: 'Who appears with whom: the people most often named in the same verses.' },
  { id: 'arcs', lens: 'world', label: 'Every connection', blurb: 'Every chapter of the Bible, joined by the cross-references readers find most often.' },
];

export const LENSES: { id: LensId; title: string; sub: string }[] = [
  { id: 'story', title: 'The story', sub: 'The promise God made, and the line He kept it through' },
  { id: 'threads', title: 'Threads', sub: 'Images, words and names that run the whole way through' },
  { id: 'world', title: 'The world', sub: 'The places, people and connections of the story' },
];

export const getView = (id: string | null | undefined) => VIEWS.find(v => v.id === id);

export function isAvailable(id: ViewId, preview: boolean): boolean {
  const v = getView(id);
  if (!v) return false;
  return !v.items || preview || v.items.some(i => i.reviewed);
}

export const viewsIn = (lens: LensId, preview: boolean) => VIEWS.filter(v => v.lens === lens && isAvailable(v.id, preview));

export interface Door {
  id: string;
  title: string;
  sub: string;
  /** Where it leads: the first of these with something to show */
  targets: ViewId[];
  /** What it says when it leads somewhere other than its first choice */
  subFor?: Partial<Record<ViewId, string>>;
}

export const DOORS: Door[] = [
  { id: 'promise', title: 'Follow a promise', sub: 'What God said, and where He kept it', targets: ['promises', 'covenants', 'line'], subFor: { line: 'What God promised, and the family line He kept it through, from Adam to Jesus' } },
  { id: 'thread', title: 'Trace a thread', sub: 'One image, like the lamb or living water, from the first book to the last', targets: ['themes', 'repeated', 'words'], subFor: { repeated: 'Things God does again and again across the story', words: 'Follow a Hebrew or Greek word from the first book to the last' } },
  { id: 'jesus', title: 'See Jesus in the Old Testament', sub: 'Where the New Testament quotes the Old, and the family line God kept for the Messiah', targets: ['quotes', 'line'] },
  { id: 'land', title: 'Walk the land', sub: 'The places and people the story keeps returning to', targets: ['places', 'people'], subFor: { people: 'The people the story keeps returning to, and who appears with whom' } },
];

export const doorSub = (door: Door, target: ViewId) => door.subFor?.[target] ?? door.sub;

export const doorTarget = (door: Door, preview: boolean): ViewId | null => door.targets.find(t => isAvailable(t, preview)) ?? null;

// ---- Where a passage sits along the whole Bible (0 = Genesis 1, 1 = Revelation 22) ----

const TOTAL_CHAPTERS = BIBLE_BOOKS.reduce((n, b) => n + b.chapters, 0);
const CHAPTERS_BEFORE = new Map<string, number>();
BIBLE_BOOKS.reduce((n, b) => (CHAPTERS_BEFORE.set(b.name, n), n + b.chapters), 0);

export function biblePosition(ref: Pick<BibleReference, 'book' | 'chapter'>): number {
  const before = CHAPTERS_BEFORE.get(ref.book);
  if (before === undefined) return 0;
  return Math.min(1, Math.max(0, (before + ref.chapter - 0.5) / TOTAL_CHAPTERS));
}

/** Where the New Testament begins along the line */
export const NT_START = biblePosition({ book: 'Matthew', chapter: 1 });

/** "1 Kings 8:10–11" -> the end verse of a range label (when it has one in the same chapter) */
export function endVerseFromLabel(label: string): number | undefined {
  const m = label.match(/:\d+[–-](\d+)$/);
  return m ? Number(m[1]) : undefined;
}
