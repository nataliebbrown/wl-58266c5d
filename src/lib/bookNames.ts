// ============ Bible book names, the way people type them ============
//
// "jn", "Jhn", "1jn", "1 cor", "1co", "ps", "gen", "rom", "Song of Songs"…  findBook turns any
// of these into the book; parseLooseReference reads a whole reference the same way
// ("jn 3 16", "1co 13:4-7", "rom 8.28"). Used by search; the reader's own parsing is unchanged.

import { BIBLE_BOOKS, type BibleBook, type BibleReference } from './bibleApi';

/** Short forms that aren't simply the start of the book's name (or would be ambiguous) */
const ALIASES: Record<string, string> = {
  gn: 'Genesis', ge: 'Genesis',
  exo: 'Exodus', exod: 'Exodus',
  lv: 'Leviticus', le: 'Leviticus',
  nm: 'Numbers', nb: 'Numbers', nu: 'Numbers',
  dt: 'Deuteronomy', de: 'Deuteronomy',
  jos: 'Joshua', jsh: 'Joshua',
  jdg: 'Judges', jdgs: 'Judges', jg: 'Judges',
  rth: 'Ruth', ru: 'Ruth',
  '1sm': '1 Samuel', '2sm': '2 Samuel',
  '1kgs': '1 Kings', '2kgs': '2 Kings', '1kg': '1 Kings', '2kg': '2 Kings',
  '1chr': '1 Chronicles', '2chr': '2 Chronicles', '1ch': '1 Chronicles', '2ch': '2 Chronicles',
  ne: 'Nehemiah',
  est: 'Esther', es: 'Esther',
  jb: 'Job',
  ps: 'Psalms', psa: 'Psalms', psalm: 'Psalms', pss: 'Psalms', psm: 'Psalms',
  pr: 'Proverbs', prv: 'Proverbs', prov: 'Proverbs',
  ec: 'Ecclesiastes', ecc: 'Ecclesiastes', qoh: 'Ecclesiastes',
  sos: 'Song of Solomon', sng: 'Song of Solomon', song: 'Song of Solomon', songofsongs: 'Song of Solomon', canticles: 'Song of Solomon',
  is: 'Isaiah',
  jr: 'Jeremiah',
  la: 'Lamentations',
  ezk: 'Ezekiel', eze: 'Ezekiel',
  dn: 'Daniel', da: 'Daniel',
  ho: 'Hosea',
  jl: 'Joel', joe: 'Joel',
  am: 'Amos',
  ob: 'Obadiah', obd: 'Obadiah',
  jnh: 'Jonah', jon: 'Jonah',
  mc: 'Micah', mi: 'Micah',
  na: 'Nahum', nam: 'Nahum',
  hb: 'Habakkuk',
  zp: 'Zephaniah', zep: 'Zephaniah',
  hg: 'Haggai',
  zc: 'Zechariah', zec: 'Zechariah',
  ml: 'Malachi',
  mt: 'Matthew', mat: 'Matthew', matt: 'Matthew',
  mk: 'Mark', mrk: 'Mark', mr: 'Mark',
  lk: 'Luke', luk: 'Luke',
  jn: 'John', jhn: 'John', joh: 'John',
  ac: 'Acts', act: 'Acts',
  rm: 'Romans', ro: 'Romans', rom: 'Romans',
  '1co': '1 Corinthians', '2co': '2 Corinthians',
  ga: 'Galatians',
  eph: 'Ephesians',
  php: 'Philippians', phil: 'Philippians', pp: 'Philippians',
  col: 'Colossians',
  '1th': '1 Thessalonians', '2th': '2 Thessalonians',
  '1ti': '1 Timothy', '2ti': '2 Timothy',
  ti: 'Titus',
  phm: 'Philemon', phlm: 'Philemon', philem: 'Philemon',
  jas: 'James', jm: 'James',
  '1pt': '1 Peter', '2pt': '2 Peter', '1pe': '1 Peter', '2pe': '2 Peter',
  '1jn': '1 John', '2jn': '2 John', '3jn': '3 John', '1jhn': '1 John', '2jhn': '2 John', '3jhn': '3 John', '1jo': '1 John', '2jo': '2 John', '3jo': '3 John', '1joh': '1 John', '2joh': '2 John', '3joh': '3 John',
  jud: 'Jude', jde: 'Jude',
  re: 'Revelation', rv: 'Revelation', rev: 'Revelation', revelations: 'Revelation',
};

const ORDINALS: [RegExp, string][] = [
  [/^(?:iii|3rd|third)\s*/, '3'],
  [/^(?:ii|2nd|second)\s*/, '2'],
  [/^(?:i|1st|first)\s+/, '1'],
];

/** "1 Cor." → "1cor", "First John" → "1john", "Song of Songs" → "songofsongs" */
export function normalizeBookName(name: string): string {
  let s = name.toLowerCase().trim();
  for (const [re, n] of ORDINALS) {
    if (re.test(s)) {
      s = n + s.replace(re, '');
      break;
    }
  }
  return s.replace(/[^a-z0-9]/g, '');
}

const key = (b: BibleBook) => normalizeBookName(b.name);

/** The book for a name or abbreviation, or undefined when it's unknown or could be more than one */
export function findBook(name: string): BibleBook | undefined {
  const n = normalizeBookName(name);
  if (!n || !/[a-z]/.test(n)) return undefined;
  const exact = BIBLE_BOOKS.find(b => key(b) === n || normalizeBookName(b.abbreviation) === n);
  if (exact) return exact;
  const alias = ALIASES[n];
  if (alias) return BIBLE_BOOKS.find(b => b.name === alias);
  // The start of exactly one book's name ("gen", "deut", "1cor", "phili")
  const letters = n.replace(/^\d/, '');
  if (letters.length < 2) return undefined;
  const starts = BIBLE_BOOKS.filter(b => key(b).startsWith(n));
  return starts.length === 1 ? starts[0] : undefined;
}

// Book, then chapter, then optionally verse (":" "." or a space) and an end verse
const REF = /^\s*((?:[123]|i{1,3}|1st|2nd|3rd|first|second|third)?\s*[a-z][a-z.\s]*?)\s*(\d+)(?:\s*[:.\s]\s*(\d+)(?:\s*[-–—]\s*(\d+))?)?\s*$/i;

/** "jn 3 16", "1co 13:4-7", "rom 8.28", "ps 23" → a reference; null if it isn't one */
export function parseLooseReference(input: string): BibleReference | null {
  const m = input.match(REF);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book) return null;
  let chapter = parseInt(m[2], 10);
  let verse = m[3] ? parseInt(m[3], 10) : undefined;
  let endVerse = m[4] ? parseInt(m[4], 10) : undefined;
  // One-chapter books are cited by verse: "Jude 3" is Jude 1:3
  if (book.chapters === 1 && verse === undefined && chapter > 1) {
    verse = chapter;
    chapter = 1;
  }
  if (chapter < 1 || chapter > book.chapters) return null;
  if (verse !== undefined && verse < 1) return null;
  if (endVerse !== undefined && (verse === undefined || endVerse <= verse)) endVerse = undefined;
  return { book: book.name, chapter, verse, endVerse };
}
