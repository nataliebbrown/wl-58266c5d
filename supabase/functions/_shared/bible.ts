// @ts-nocheck - Deno runtime file, not processed by VS Code TypeScript
//
// Bible text for Sophia's server: the 66 books (generated from src/lib/bibleApi.ts)
// and the Berean Standard Bible from bible.helloao.org (public domain), the same
// source the app's reader uses, with poetry lines joined the same way.

/** [name, USFM code, chapters] */
export const BOOKS: [string, string, number][] = [
  ["Genesis", "GEN", 50],
  ["Exodus", "EXO", 40],
  ["Leviticus", "LEV", 27],
  ["Numbers", "NUM", 36],
  ["Deuteronomy", "DEU", 34],
  ["Joshua", "JOS", 24],
  ["Judges", "JDG", 21],
  ["Ruth", "RUT", 4],
  ["1 Samuel", "1SA", 31],
  ["2 Samuel", "2SA", 24],
  ["1 Kings", "1KI", 22],
  ["2 Kings", "2KI", 25],
  ["1 Chronicles", "1CH", 29],
  ["2 Chronicles", "2CH", 36],
  ["Ezra", "EZR", 10],
  ["Nehemiah", "NEH", 13],
  ["Esther", "EST", 10],
  ["Job", "JOB", 42],
  ["Psalms", "PSA", 150],
  ["Proverbs", "PRO", 31],
  ["Ecclesiastes", "ECC", 12],
  ["Song of Solomon", "SNG", 8],
  ["Isaiah", "ISA", 66],
  ["Jeremiah", "JER", 52],
  ["Lamentations", "LAM", 5],
  ["Ezekiel", "EZK", 48],
  ["Daniel", "DAN", 12],
  ["Hosea", "HOS", 14],
  ["Joel", "JOL", 3],
  ["Amos", "AMO", 9],
  ["Obadiah", "OBA", 1],
  ["Jonah", "JON", 4],
  ["Micah", "MIC", 7],
  ["Nahum", "NAM", 3],
  ["Habakkuk", "HAB", 3],
  ["Zephaniah", "ZEP", 3],
  ["Haggai", "HAG", 2],
  ["Zechariah", "ZEC", 14],
  ["Malachi", "MAL", 4],
  ["Matthew", "MAT", 28],
  ["Mark", "MRK", 16],
  ["Luke", "LUK", 24],
  ["John", "JHN", 21],
  ["Acts", "ACT", 28],
  ["Romans", "ROM", 16],
  ["1 Corinthians", "1CO", 16],
  ["2 Corinthians", "2CO", 13],
  ["Galatians", "GAL", 6],
  ["Ephesians", "EPH", 6],
  ["Philippians", "PHP", 4],
  ["Colossians", "COL", 4],
  ["1 Thessalonians", "1TH", 5],
  ["2 Thessalonians", "2TH", 3],
  ["1 Timothy", "1TI", 6],
  ["2 Timothy", "2TI", 4],
  ["Titus", "TIT", 3],
  ["Philemon", "PHM", 1],
  ["Hebrews", "HEB", 13],
  ["James", "JAS", 5],
  ["1 Peter", "1PE", 5],
  ["2 Peter", "2PE", 3],
  ["1 John", "1JN", 5],
  ["2 John", "2JN", 1],
  ["3 John", "3JN", 1],
  ["Jude", "JUD", 1],
  ["Revelation", "REV", 22],
];

export function bookInfo(name: string) {
  const b = BOOKS.find(([n]) => n.toLowerCase() === name.trim().toLowerCase());
  return b ? { name: b[0], usfm: b[1], chapters: b[2] } : null;
}

export type Verse = { n: number; text: string };

const cache = new Map<string, Promise<Verse[]>>();

/** One chapter of the BSB, verse by verse */
export function chapterVerses(book: string, chapter: number): Promise<Verse[]> {
  const info = bookInfo(book);
  if (!info || chapter < 1 || chapter > info.chapters) return Promise.resolve([]);
  const key = `${info.usfm}/${chapter}`;
  let p = cache.get(key);
  if (!p) {
    p = fetch(`https://bible.helloao.org/api/BSB/${key}.json`)
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        const out: Verse[] = [];
        for (const item of data?.chapter?.content ?? []) {
          if (item.type !== "verse" || !item.number) continue;
          const text = (item.content ?? [])
            .map(part => (typeof part === "string" ? part : part?.text ?? ""))
            .join(" ")
            .replace(/\s+/g, " ")
            .replace(/\s+([,.;:!?’”)])/g, "$1")
            .replace(/([“‘(])\s+/g, "$1")
            .trim();
          if (text) out.push({ n: item.number, text });
        }
        return out;
      })
      .catch(() => []);
    cache.set(key, p);
  }
  return p;
}
