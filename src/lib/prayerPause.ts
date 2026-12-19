// ============ A pause to pray before opening the Word ============
//
// Before the first time in Scripture each day (by default), a quiet moment: be still, ask God to
// speak, and (if they'd like) pray a written prayer. How often it comes is theirs to choose, here and
// in Settings. Kept on this device.

import { getExperience, type PrayerVariant } from '@/lib/experience';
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
  // Until they choose: once a day, or only when they ask for someone exploring faith (src/lib/experience.ts)
  const reminder = getExperience().prayer.defaultReminder;
  try {
    return { reminder, introduced: false, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { reminder, introduced: false };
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
    { text: '“Be still and know that I am God.”', cite: c('Psalm 46:10', 'Psalms', 46, 10) }, // BSB: Psalm 46:10
    { text: '“Open my eyes that I may see wondrous things from Your law.”', cite: c('Psalm 119:18', 'Psalms', 119, 18) }, // BSB: Psalm 119:18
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

// ---- For their season (drafts until reviewed: docs/experience-review.md) ----
//
// The same pause, worded for where they are: a hard season, questions or doubts, or exploring faith.
// Approved 2026-12-17. New wording added here starts as reviewed: false (shown only with ?drafts=1); until then everyone sees the
// words above. Quotations are the Berean Standard Bible.

export interface PauseWords {
  heading: string;
  body: string;
  verses: { text: string; cite: Cite }[];
  why: string;
  prayer: { line: string; cite?: Cite }[];
  reviewed: boolean;
}

export const PAUSE_VARIANTS: Record<Exclude<PrayerVariant, 'standard'>, PauseWords> = {
  'hard-days': {
    heading: 'Before you open the Word, rest a moment.',
    body: 'You don’t have to bring anything but yourself today. God is close to the brokenhearted. Breathe, and let Him meet you here.',
    verses: [
      { text: '“The LORD is near to the brokenhearted; He saves the contrite in spirit.”', cite: c('Psalm 34:18', 'Psalms', 34, 18) },
      { text: '“Come to Me, all you who are weary and burdened, and I will give you rest.”', cite: c('Matthew 11:28', 'Matthew', 11, 28) },
    ],
    why: 'On hard days, reading can feel like one more thing to do. It isn’t. It’s a place to be held, and a short prayer is enough.',
    prayer: [
      { line: 'Lord, I’m tired, and I don’t have many words today.' },
      { line: 'You see what I’m carrying.' },
      { line: 'You are near to the brokenhearted;', cite: c('Psalm 34:18', 'Psalms', 34, 18) },
      { line: 'come close to me now.' },
      { line: 'Give me rest, as You promised.', cite: c('Matthew 11:28', 'Matthew', 11, 28) },
      { line: 'Speak gently to me through Your Word, and let me find You in it.' },
      { line: 'Amen.' },
    ],
    reviewed: true,
  },
  doubt: {
    heading: 'Before you open the Word, bring your questions.',
    body: 'You don’t have to have it all figured out to come. God isn’t afraid of honest questions. Ask Him to meet you in them.',
    verses: [
      { text: '“I do believe; help my unbelief!”', cite: c('Mark 9:24', 'Mark', 9, 24) },
      { text: '“You will seek Me and find Me when you search for Me with all your heart.”', cite: c('Jeremiah 29:13', 'Jeremiah', 29, 13) },
    ],
    why: 'Doubt and faith often sit side by side. Bringing your questions to God, rather than hiding them, is itself a kind of trust.',
    prayer: [
      { line: 'God, I come with questions, and some doubts too.' },
      { line: 'I believe; help my unbelief.', cite: c('Mark 9:24', 'Mark', 9, 24) },
      { line: 'Show me what is true, and give me the honesty to see it.' },
      { line: 'When I seek You, let me find You.', cite: c('Jeremiah 29:13', 'Jeremiah', 29, 13) },
      { line: 'Give me wisdom where I lack it.', cite: c('James 1:5', 'James', 1, 5) },
      { line: 'Meet me in what I read today. Amen.' },
    ],
    reviewed: true,
  },
  exploring: {
    heading: 'Before you read, a quiet moment.',
    body: 'Many people find it helps to pause before reading and ask God, if He’s there, to make Himself known. You’re welcome to, or simply take a breath and begin.',
    verses: [
      { text: '“You will seek Me and find Me when you search for Me with all your heart.”', cite: c('Jeremiah 29:13', 'Jeremiah', 29, 13) },
      { text: '“…though He is not far from each one of us.”', cite: c('Acts 17:27', 'Acts', 17, 27) },
    ],
    why: 'There’s no test here and nothing you have to believe first. Just an open door, if you want it.',
    prayer: [
      { line: 'God, if You are there, I’d like to know You.' },
      { line: 'I come with an open mind and honest questions.' },
      { line: 'You are not far from any of us;', cite: c('Acts 17:27', 'Acts', 17, 27) },
      { line: 'help me see what is really here as I read.' },
      { line: 'Amen.' },
    ],
    reviewed: true,
  },
};

const previewing = () => {
  try {
    return localStorage.getItem('wl-preview-drafts') === '1';
  } catch {
    return false;
  }
};

/** The words for this person's pause: their season's (once reviewed), or the standard ones */
export function pauseWords(variant = getExperience().prayer.variant): Omit<PauseWords, 'reviewed'> {
  const v = variant !== 'standard' ? PAUSE_VARIANTS[variant] : null;
  if (v && (v.reviewed || previewing())) return v;
  return { ...PAUSE, prayer: PRAYER };
}
