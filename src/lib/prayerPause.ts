// ============ A pause to pray before opening the Word ============
//
// Before the first time in Scripture each day (by default), a quiet moment: be still, ask God to
// speak, and (if they'd like) pray a written prayer. How often it comes is theirs to choose, here and
// in Settings. Kept on this device.

import type { BibleReference } from '@/lib/bibleApi';
import { dateKey, logActivity } from '@/lib/activityLog';

export type PrayerReminder = 'daily' | 'always' | 'ask' | 'never';

export const REMINDER_OPTIONS: { id: PrayerReminder; label: string }[] = [
  { id: 'daily', label: 'Before my first time in the Word each day' },
  { id: 'always', label: 'Every time I open Scripture' },
  { id: 'ask', label: 'Only when I ask' },
  { id: 'never', label: 'Don’t remind me' },
];

interface State {
  reminder: PrayerReminder;
  /** They've seen the first, fuller version (and chosen how often) */
  introduced: boolean;
  /** The last day it was shown */
  lastShown?: string;
}

const KEY = 'wl-prayer-pause';

export function getPrayerPause(): State {
  try {
    return { reminder: 'daily', introduced: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { reminder: 'daily', introduced: false };
  }
}

function save(next: Partial<State>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...getPrayerPause(), ...next }));
  } catch {
    /* it just isn't kept */
  }
}

export const setPrayerReminder = (reminder: PrayerReminder) => save({ reminder, introduced: true });

/** Whether to pause before Scripture now */
export function prayerDue(now = new Date()): boolean {
  const s = getPrayerPause();
  if (s.reminder === 'never' || s.reminder === 'ask') return false;
  if (s.reminder === 'always') return true;
  return s.lastShown !== dateKey(now);
}

/** Shown (and closed, however they closed it): not again today */
export const markPrayerShown = (now = new Date()) => save({ lastShown: dateKey(now), introduced: true });

/** They prayed: it counts toward prayer in their rhythm (once a day) */
export function logPrayed(now = new Date()) {
  logActivity({ type: 'prayer', label: 'Prayed before opening the Word', refId: `prayer:word:${dateKey(now)}` });
}

// ---- The words ----

type Cite = { label: string; ref: BibleReference };
const c = (label: string, book: string, chapter: number, verse: number): Cite => ({ label, ref: { book, chapter, verse } });

export const PAUSE = {
  heading: 'Before you open the Word, pause.',
  body: 'The same God who spoke these words is here to speak them to you. Quiet your heart, set down your own voice for a moment, and make room for His.',
  verses: [
    { text: '“Be still, and know that I am God.”', cite: c('Psalm 46:10', 'Psalms', 46, 10) },
    { text: '“Open my eyes, that I may see wondrous things from Your law.”', cite: c('Psalm 119:18', 'Psalms', 119, 18) },
  ],
  why: 'Scripture isn’t only a book to study; it’s where God speaks. Taking a moment to quiet yourself and ask Him to speak turns reading into listening.',
};

export const PRAYER: { line: string; cite?: Cite }[] = [
  { line: 'Father, I come to Your Word to meet You, not just to learn about You.' },
  { line: 'Quiet the noise in me: my hurry, my worries, my own opinions.' },
  { line: 'Speak, Lord, for Your servant is listening.', cite: c('1 Samuel 3:10', '1 Samuel', 3, 10) },
  { line: 'Open my eyes to see what is really here.', cite: c('Psalm 119:18', 'Psalms', 119, 18) },
  { line: 'By Your Spirit, lead me into Your truth,', cite: c('John 16:13', 'John', 16, 13) },
  { line: 'and give me wisdom where I lack it.', cite: c('James 1:5', 'James', 1, 5) },
  { line: 'Let Your word dwell in me richly,', cite: c('Colossians 3:16', 'Colossians', 3, 16) },
  { line: 'and make me not just a hearer, but a doer.', cite: c('James 1:22', 'James', 1, 22) },
  { line: 'I’m here, and I’m listening. In Jesus’ name, amen.' },
];
