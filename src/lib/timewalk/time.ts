// ============ Moving through time ============
//
// The time scrubber works in scholarly years (negative = BC). People's lifespans and the events'
// years in the TimeWalk data follow the traditional (Ussher) chronology, so a scholarly year is
// mapped into the traditional range of the same era before working out who's alive and how old
// they are — "Moses is 80" lands at the exodus whichever dates you prefer.

import type { BibleReference } from '@/lib/bibleApi';
import { ERAS, WORLD_EVENTS, WORLD_POWERS, type Era } from './eras';
import type { PersonSummary, TimelineEvent } from './data';

export const TIME_START = -2100;
export const TIME_END = 100;

/** "1921–1635 BC", "5 BC – AD 30", "AD 30 – c. 68", "c. AD 96" -> [from, to] in signed years */
export function parseTraditional(label: string): [number, number] | null {
  const nums = [...label.matchAll(/(AD\s*)?(\d{1,4})(\s*BC)?/g)].map(m => ({ n: Number(m[2]), ad: !!m[1] }));
  if (!nums.length) return null;
  const bc = /BC/.test(label);
  const sign = (i: number) => {
    const v = nums[i];
    if (v.ad) return v.n;
    // "5 BC – AD 30": the first is BC; "1921–1635 BC": both BC
    if (bc && (!/AD/.test(label) || i === 0)) return -v.n;
    return v.n;
  };
  const a = sign(0);
  const b = nums.length > 1 ? sign(1) : a;
  return [Math.min(a, b), Math.max(a, b)];
}

/** The era a scholarly year falls in (the later one where ranges overlap) */
export function eraAt(year: number): Era | undefined {
  const inRange = ERAS.filter(e => e.range && year >= e.range[0] && year <= e.range[1]);
  return inRange[inRange.length - 1] ?? ERAS.filter(e => e.range).reduce<Era | undefined>((best, e) => (!best || Math.abs(e.sort - year) < Math.abs(best.sort - year) ? e : best), undefined);
}

/**
 * Matching moments in the two chronologies, [scholarly, traditional]: where each reckoning puts the
 * same event. Between them, years are spread evenly. (The exodus uses the early scholarly date,
 * which the traditional date also follows.)
 */
const ANCHORS: [number, number][] = [
  [-2100, -1921], // Abraham's call
  [-1876, -1706], // Jacob goes down to Egypt
  [-1446, -1491], // the exodus
  [-1406, -1451], // into Canaan
  [-1050, -1095], // Saul made king
  [-1010, -1055], // David king
  [-930, -975], // the kingdom divides
  [-722, -721], // Samaria falls
  [-586, -588], // Jerusalem falls
  [-538, -536], // the return
  [-430, -397], // the last of the prophets
  [-6, -5], // Jesus is born
  [30, 30],
  [95, 96],
];

/** A scholarly year in the traditional chronology (between matching moments, spread evenly) */
export function toTraditional(year: number): number {
  if (year <= ANCHORS[0][0]) return Math.round(year + (ANCHORS[0][1] - ANCHORS[0][0]));
  for (let i = 1; i < ANCHORS.length; i++) {
    const [s1, t1] = ANCHORS[i];
    if (year <= s1) {
      const [s0, t0] = ANCHORS[i - 1];
      return Math.round(t0 + ((year - s0) / (s1 - s0)) * (t1 - t0));
    }
  }
  const last = ANCHORS[ANCHORS.length - 1];
  return Math.round(year + (last[1] - last[0]));
}

/** People alive in a (traditional) year, with their age, most-mentioned first */
export function aliveAt(people: PersonSummary[], tradYear: number, limit = 8): { person: PersonSummary; age: number }[] {
  return people
    .filter(p => p.born !== null && p.died !== null && p.born! <= tradYear && p.died! >= tradYear && !/^(god|holy_spirit)_/.test(p.id))
    .sort((a, b) => b.verseCount - a.verseCount)
    .slice(0, limit)
    .map(person => ({ person, age: tradYear - person.born! }));
}

/** Events near a (traditional) year, closest first */
export function eventsNear(events: TimelineEvent[], tradYear: number, within = 40, limit = 5): TimelineEvent[] {
  return events
    .filter(e => e.year !== null && Math.abs(e.year - tradYear) <= within && !/^(Lifetime of)\b/.test(e.title))
    .sort((a, b) => Math.abs(a.year! - tradYear) - Math.abs(b.year! - tradYear))
    .slice(0, limit);
}

/** The wider world at a (scholarly) year: what had already happened, what was about to, and who ruled */
export function worldAt(year: number) {
  const before = WORLD_EVENTS.filter(e => e.year <= year).sort((a, b) => b.year - a.year).slice(0, 2);
  const after = WORLD_EVENTS.filter(e => e.year > year && e.year - year <= 250).sort((a, b) => a.year - b.year).slice(0, 1);
  return {
    before: before.map(e => ({ label: e.label, yearsAgo: year - e.year })),
    after: after.map(e => ({ label: e.label, yearsAhead: e.year - year })),
    powers: WORLD_POWERS.filter(p => p.from <= year && p.to >= year).map(p => p.name),
  };
}

/** "c. 1446 BC", "AD 30" */
export function yearText(y: number): string {
  const r = Math.round(y);
  return r <= 0 ? `c. ${Math.max(1, -r)} BC` : `AD ${r}`;
}

// ---- Promises across time: years between a promise and its fulfillment ----

export interface PromiseSpan {
  id: string;
  promise: { label: string; ref: BibleReference; year: number; when: string };
  fulfilled: { label: string; ref: BibleReference; year: number; when: string };
  note: string;
  caveat?: string;
  reviewed: boolean;
}

const at = (label: string, book: string, chapter: number, verse: number, year: number, when: string) => ({ label, ref: { book, chapter, verse }, year, when });

export const PROMISE_SPANS: PromiseSpan[] = [
  {
    id: 'abraham-nations',
    promise: at('Genesis 12:3', 'Genesis', 12, 3, -1900, 'promised to Abraham, c. 2000–1800 BC'),
    fulfilled: at('Galatians 3:8', 'Galatians', 3, 8, 49, 'Paul writes to the Gentile churches, c. AD 49'),
    note: '“All the families of the earth will be blessed through you”: Paul says the gospel was foretold to Abraham in this promise.', // BSB: Genesis 12:3; Galatians 3:8
    reviewed: true,
  },
  {
    id: 'david-throne',
    promise: at('2 Samuel 7:12–13', '2 Samuel', 7, 12, -995, 'promised to David, c. 1000 BC'),
    fulfilled: at('Luke 1:32–33', 'Luke', 1, 32, -6, 'announced to Mary, c. 6 BC'),
    note: 'A son of David whose kingdom will have no end: the angel gives the same promise to Mary.',
    reviewed: true,
  },
  {
    id: 'psalm-22',
    promise: at('Psalm 22:18', 'Psalms', 22, 18, -990, 'a psalm of David, c. 1000 BC'),
    fulfilled: at('John 19:24', 'John', 19, 24, 31, 'at the cross, AD 30/33'),
    note: '“They divide my garments among them”: John says the soldiers did this “to fulfill the Scripture”.', // BSB: Psalm 22:18; John 19:24
    reviewed: true,
  },
  {
    id: 'isaiah-7',
    promise: at('Isaiah 7:14', 'Isaiah', 7, 14, -734, 'Isaiah to King Ahaz, c. 735 BC'),
    fulfilled: at('Matthew 1:22–23', 'Matthew', 1, 22, -5, 'the birth of Jesus, c. 6/4 BC'),
    note: '“Behold, the virgin will be with child and give birth to a son, and will call Him Immanuel.”', // BSB: Isaiah 7:14
    reviewed: true,
  },
  {
    id: 'micah-5',
    promise: at('Micah 5:2', 'Micah', 5, 2, -710, 'Micah, c. 700 BC'),
    fulfilled: at('Matthew 2:5–6', 'Matthew', 2, 5, -5, 'the birth in Bethlehem, c. 6/4 BC'),
    note: 'A ruler from Bethlehem, “One whose origins are of old”: the scribes quote it to Herod.', // BSB: Micah 5:2
    reviewed: true,
  },
  {
    id: 'isaiah-53',
    promise: at('Isaiah 53:5', 'Isaiah', 53, 5, -700, 'Isaiah, c. 700 BC'),
    fulfilled: at('1 Peter 2:24', '1 Peter', 2, 24, 31, 'the cross, AD 30/33'),
    note: '“By His stripes you are healed”: Peter quotes the servant song of the cross.', // BSB: 1 Peter 2:24
    caveat: 'Many scholars date Isaiah 40–55 to the exile (6th century BC); either way it was written centuries before the cross.',
    reviewed: true,
  },
  {
    id: 'jeremiah-31',
    promise: at('Jeremiah 31:31', 'Jeremiah', 31, 31, -595, 'Jeremiah, c. 600 BC'),
    fulfilled: at('Luke 22:20', 'Luke', 22, 20, 31, 'the Last Supper, AD 30/33'),
    note: 'A new covenant: “This cup is the new covenant in My blood, which is poured out for you.”', // BSB: Luke 22:20
    reviewed: true,
  },
  {
    id: 'zechariah-9',
    promise: at('Zechariah 9:9', 'Zechariah', 9, 9, -518, 'Zechariah, c. 520 BC'),
    fulfilled: at('Matthew 21:4–5', 'Matthew', 21, 4, 31, 'Jesus rides into Jerusalem, AD 30/33'),
    note: '“See, your King comes to you … humble and riding on a donkey.”', // BSB: Zechariah 9:9
    reviewed: true,
  },
];

export const promisesFor = (preview: boolean) => PROMISE_SPANS.filter(p => preview || p.reviewed);
