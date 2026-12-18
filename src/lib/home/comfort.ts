// ============ For hard days: a short passage to rest in ============
//
// In a hard season Home offers one comfort or lament passage a day instead of a reading plan's
// next step. The titles are the passage's own words (Berean Standard Bible, as in the meditation
// catalog's "grieving" and "weary" verses).

import { dateKey } from '@/lib/activityLog';
import { MEDITATION_CATALOG } from '@/lib/meditation/catalog';
import { getIntention, type IntentionFocus } from '@/lib/today/practices';

export interface ComfortPassage {
  title: string;
  book: string;
  chapter: number;
  /** Where to open (the passage's heart) */
  verse: number;
  label: string;
}

export const COMFORT: ComfortPassage[] = [
  { title: 'The LORD is near to the brokenhearted', book: 'Psalms', chapter: 34, verse: 15, label: 'Psalm 34' },
  { title: 'Come to Me, all you who are weary and burdened', book: 'Matthew', chapter: 11, verse: 25, label: 'Matthew 11:25–30' },
  { title: 'Be still, and know that I am God', book: 'Psalms', chapter: 46, verse: 1, label: 'Psalm 46' },
  { title: 'In God alone my soul finds rest', book: 'Psalms', chapter: 62, verse: 1, label: 'Psalm 62' },
  { title: 'He leads me beside quiet waters', book: 'Psalms', chapter: 23, verse: 1, label: 'Psalm 23' },
  { title: 'The God of all comfort', book: '2 Corinthians', chapter: 1, verse: 3, label: '2 Corinthians 1:3–7' },
  { title: 'He heals the brokenhearted', book: 'Psalms', chapter: 147, verse: 1, label: 'Psalm 147' },
  { title: 'Those who wait upon the LORD will renew their strength', book: 'Isaiah', chapter: 40, verse: 27, label: 'Isaiah 40:27–31' },
];

/** Today's passage (a new one each day, the same all day) */
export function comfortForToday(now = new Date()): ComfortPassage {
  const k = dateKey(now);
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COMFORT[h % COMFORT.length];
}

/** A Scripture meditation for today, from the meditation catalog's verses for hard days */
export const BREATHE_IDS = ['psalms-34-18', 'matthew-11-28', 'psalms-46-10', 'psalms-62-1', '2-corinthians-1-3', 'psalms-147-3', 'psalms-23-2'];
export function breathForToday(now = new Date(), opts: { intention?: boolean } = {}): string {
  const d = Math.floor(now.getTime() / 86_400_000);
  // Every other day, one for the intention they've set (not on a hard day: those keep to comfort)
  if (opts.intention && d % 2 === 0) {
    const focus = getIntention()?.focus;
    const cat = focus && INTENTION_MEDITATIONS[focus];
    const verses = cat ? MEDITATION_CATALOG.find(c => c.id === cat)?.verses : undefined;
    if (verses?.length) return verses[Math.floor(d / 2) % verses.length].id;
  }
  return BREATHE_IDS[d % BREATHE_IDS.length];
}

/** The meditation catalog's group that fits each intention (none for those it doesn't fit) */
const INTENTION_MEDITATIONS: Partial<Record<IntentionFocus, string>> = {
  peace: 'anxious',
  rest: 'weary',
  trust: 'uncertain',
  gratitude: 'grateful',
  'knowing-god': 'worship',
  prayer: 'worship',
};

// ============ For honest questions (a season of questions or doubts) ============
//
// Scripture that asks the hard questions itself: laments, Job, John the Baptist in prison, Thomas.
// Titles are the passage's own words (Berean Standard Bible, checked).

export const QUESTIONS: ComfortPassage[] = [
  { title: 'How long, O LORD? Will You forget me forever?', book: 'Psalms', chapter: 13, verse: 1, label: 'Psalm 13' },
  { title: 'Are You the One who was to come?', book: 'Matthew', chapter: 11, verse: 2, label: 'Matthew 11:2–6' },
  { title: 'Stop doubting and believe', book: 'John', chapter: 20, verse: 24, label: 'John 20:24–29' },
  { title: 'I do believe; help my unbelief!', book: 'Mark', chapter: 9, verse: 17, label: 'Mark 9:17–27' },
  { title: 'Why are you downcast, O my soul?', book: 'Psalms', chapter: 42, verse: 1, label: 'Psalm 42' },
  { title: 'God is the strength of my heart', book: 'Psalms', chapter: 73, verse: 1, label: 'Psalm 73' },
  { title: 'How long, O LORD, must I call for help?', book: 'Habakkuk', chapter: 1, verse: 1, label: 'Habakkuk 1' },
  { title: 'Where were you when I laid the foundations of the earth?', book: 'Job', chapter: 38, verse: 1, label: 'Job 38' },
];

export function questionsForToday(now = new Date()): ComfortPassage {
  const k = dateKey(now);
  let h = 7;
  for (const ch of k) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return QUESTIONS[h % QUESTIONS.length];
}
