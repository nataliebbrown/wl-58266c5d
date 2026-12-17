// ============ Which thread a lesson is about ============
//
// Learn lessons that cover one of the Bible's threads (the Lamb, the shepherd, covenant…) get that
// thread beside them. Matched on the lesson's own words; nothing is guessed when nothing clearly matches.

import { THEMES, type Theme } from './themes';

const KEYWORDS: Record<string, string[]> = {
  presence: ['presence', 'tabernacle', 'temple', 'dwell'],
  lamb: ['lamb', 'sacrifice', 'passover', 'atonement'],
  offspring: ['offspring', 'seed', 'messiah', 'genealogy'],
  kingdom: ['kingdom', 'king'],
  exodus: ['exodus', 'redemption', 'deliverance'],
  shepherd: ['shepherd', 'flock'],
  bread: ['bread', 'manna'],
  water: ['water', 'thirst'],
  light: ['light', 'darkness'],
  rest: ['rest', 'sabbath'],
  spirit: ['holy spirit', 'spirit of god'],
  wilderness: ['wilderness'],
  'exile-return': ['exile', 'return'],
  priest: ['priest', 'mediator'],
  'new-creation': ['new creation', 'eden', 'garden'],
  bride: ['bride', 'bridegroom'],
  firstborn: ['firstborn'],
  mountain: ['mountain', 'sinai', 'zion'],
  name: ['name of god', 'names of god', 'yahweh'],
  glory: ['glory of god', 'glory of the lord', 'shekinah'],
};

export interface LessonThreadMatch {
  theme: Theme;
  /** The word that matched most (what to ask Sophia to trace if the thread isn't published yet) */
  keyword: string;
}

const count = (t: string, w: string) => t.match(new RegExp(`\\b${w.replace(/\s+/g, '\\s+')}s?\\b`, 'g'))?.length ?? 0;

/**
 * The thread a lesson is most clearly about, or none. Its words have to be in the lesson's title or
 * description (what the lesson is about), and come up at least three times in all.
 */
export function threadForLesson(text: string, heading: string): LessonThreadMatch | null {
  const t = ` ${text.toLowerCase()} `;
  const h = ` ${heading.toLowerCase()} `;
  let best: { id: string; hits: number; keyword: string } | null = null;
  for (const [id, words] of Object.entries(KEYWORDS)) {
    let hits = 0;
    let top = { word: words[0], n: 0 };
    if (!words.some(w => count(h, w) > 0)) continue;
    for (const w of words) {
      const n = count(t, w);
      hits += n;
      if (n > top.n) top = { word: w, n };
    }
    if (hits >= 3 && (!best || hits > best.hits)) best = { id, hits, keyword: top.word };
  }
  const theme = best && THEMES.find(x => x.id === best!.id);
  return theme ? { theme, keyword: best!.keyword } : null;
}
