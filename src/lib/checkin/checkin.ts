// ============ The daily check-in: your heart, and you and God ============
//
// Each day, two questions, answered together (skippable, no streaks):
//   "How is your heart today?"  an inner weather: energy (up/down) by heavy-to-light (left/right),
//                               in four areas (storm, bright, rain, still water)
//   "How are you feeling about God today?"  your star placed near or far from His light, and on the
//                               settled or the wrestling side
// The answers shape the day: how Sophia speaks, which card comes first on Home, a passage for today,
// a practice to try, and (once reviewed) a short prayer. Kept on this device only for now.

import { dateKey } from '@/lib/activityLog';
import { previewingDrafts } from '@/lib/drafts';

// ---- How is your heart today? ----

export type HeartArea = 'storm' | 'bright' | 'rain' | 'still';

export interface HeartWord {
  id: string;
  word: string;
  meaning: string;
  area: HeartArea;
  /** -1 heavy … 1 light */
  x: number;
  /** -1 low energy … 1 high energy */
  y: number;
  /** The passages for this feeling (src/lib/start/startAnywhere.ts) */
  feeling: string;
  /** A word that calls for care (resources, and a gentler Sophia) */
  care?: boolean;
}

const h = (id: string, word: string, meaning: string, x: number, y: number, feeling: string, care = false): HeartWord => ({
  id,
  word,
  meaning,
  area: y >= 0 ? (x < 0 ? 'storm' : 'bright') : x < 0 ? 'rain' : 'still',
  x,
  y,
  feeling,
  ...(care ? { care } : {}),
});

export const HEART_WORDS: HeartWord[] = [
  // Storm: unsettled, lots of energy
  h('anxious', 'Anxious', 'Worried about what might happen', -0.45, 0.55, 'anxious'),
  h('overwhelmed', 'Overwhelmed', 'More than you can carry right now', -0.75, 0.75, 'overwhelmed'),
  h('frustrated', 'Frustrated', 'Blocked, and it’s wearing on you', -0.35, 0.3, 'angry'),
  h('angry', 'Angry', 'Hurt or wronged, and fired up about it', -0.8, 0.45, 'angry'),
  h('restless', 'Restless', 'Unable to settle', -0.2, 0.7, 'anxious'),
  h('afraid', 'Afraid', 'Sensing danger or loss ahead', -0.65, 0.2, 'afraid'),
  h('stressed', 'Stressed', 'Pulled in too many directions', -0.15, 0.5, 'anxious'),
  h('irritable', 'Irritable', 'Easily rubbed the wrong way', -0.55, 0.38, 'angry'),
  h('panicked', 'Panicked', 'Alarmed, your heart racing', -0.5, 0.9, 'afraid'),
  h('guilty', 'Guilty', 'Carrying something you regret', -0.5, 0.05, 'ashamed'),
  h('confused', 'Confused', 'Not sure what to make of things', -0.1, 0.15, 'doubting'),
  // Bright: light, lots of energy
  h('joyful', 'Joyful', 'Full of gladness', 0.75, 0.6, 'joyful'),
  h('hopeful', 'Hopeful', 'Expecting good things', 0.35, 0.35, 'hopeful'),
  h('excited', 'Excited', 'Eager and full of energy', 0.55, 0.85, 'joyful'),
  h('grateful', 'Grateful', 'Aware of the gifts in your life', 0.7, 0.25, 'grateful'),
  h('inspired', 'Inspired', 'Stirred to create or to act', 0.25, 0.7, 'joyful'),
  h('confident', 'Confident', 'Steady and sure of yourself', 0.45, 0.15, 'hopeful'),
  h('loved', 'Loved', 'Known and cared for', 0.65, 0.05, 'grateful'),
  h('playful', 'Playful', 'Light and ready to laugh', 0.9, 0.45, 'joyful'),
  h('energized', 'Energized', 'Ready to go', 0.2, 0.92, 'joyful'),
  h('curious', 'Curious', 'Wanting to know more', 0.05, 0.4, 'curious'),
  h('encouraged', 'Encouraged', 'Strengthened to keep going', 0.55, 0.42, 'hopeful'),
  h('awe', 'In awe', 'Struck by something bigger than you', 0.85, 0.85, 'joyful'),
  // Rain: heavy, low energy
  h('sad', 'Sad', 'Feeling a loss', -0.55, -0.4, 'sad'),
  h('tired', 'Tired', 'Low on energy and worn out', -0.25, -0.65, 'tired'),
  h('lonely', 'Lonely', 'Missing connection with others', -0.7, -0.25, 'lonely'),
  h('discouraged', 'Discouraged', 'Losing heart', -0.4, -0.2, 'sad'),
  h('numb', 'Numb', 'Feeling very little at all', -0.3, -0.85, 'sad', true),
  h('hopeless', 'Hopeless', 'Unable to see a way forward', -0.8, -0.7, 'sad', true),
  h('ashamed', 'Ashamed', 'Wanting to hide', -0.75, -0.05, 'ashamed'),
  h('grieving', 'Grieving', 'Mourning someone or something', -0.9, -0.45, 'sad'),
  h('disappointed', 'Disappointed', 'It didn’t go the way you hoped', -0.15, -0.3, 'sad'),
  h('weary', 'Weary', 'Tired deep down, not just in body', -0.55, -0.72, 'tired'),
  h('bored', 'Bored', 'Nothing much is stirring', -0.05, -0.75, 'tired'),
  h('stuck', 'Stuck', 'Not sure how to move forward', -0.3, -0.05, 'lost'),
  // Still water: light, low energy
  h('peaceful', 'Peaceful', 'Quiet inside', 0.55, -0.45, 'peaceful'),
  h('content', 'Content', 'Things are enough as they are', 0.75, -0.25, 'peaceful'),
  h('rested', 'Rested', 'Renewed and refreshed', 0.35, -0.7, 'peaceful'),
  h('calm', 'Calm', 'Steady and unhurried', 0.25, -0.25, 'peaceful'),
  h('secure', 'Secure', 'Safe and held', 0.8, -0.65, 'peaceful'),
  h('reflective', 'Reflective', 'Thoughtful, looking inward', 0.15, -0.5, 'curious'),
  h('relieved', 'Relieved', 'A weight has lifted', 0.55, -0.1, 'peaceful'),
  h('comforted', 'Comforted', 'Held through something hard', 0.3, -0.9, 'peaceful'),
  h('prayerful', 'Prayerful', 'Turning your heart toward God', 0.02, -0.25, 'peaceful'),
  h('tender', 'Tender', 'Soft-hearted and open', 0.6, -0.85, 'peaceful'),
  h('patient', 'Patient', 'Willing to wait', 0.95, -0.4, 'peaceful'),
];

export const HEART_AREAS: Record<HeartArea, { name: string; colour: string }> = {
  storm: { name: 'Stormy', colour: '#d9775f' },
  bright: { name: 'Bright', colour: '#f0bd57' },
  rain: { name: 'Rainy', colour: '#6f93c8' },
  still: { name: 'Still water', colour: '#6fb59a' },
};

// ---- How are you feeling about God today? ----

export type GodPlace = 'near-settled' | 'near-wrestling' | 'far-settled' | 'far-wrestling';

export interface GodWord {
  id: string;
  word: string;
  meaning: string;
  place: GodPlace;
  /** -1 settled … 1 wrestling */
  x: number;
  /** -1 above … 1 below (only spreads the words out) */
  y: number;
}

/** Near words sit close to His light; far words further out. Settled on the left, wrestling on the right. */
const g = (id: string, word: string, meaning: string, place: GodPlace, angle: number): GodWord => {
  const far = place.startsWith('far');
  const r = far ? 0.78 : 0.4;
  const side = place.endsWith('wrestling') ? 1 : -1;
  const a = (angle * Math.PI) / 180;
  return { id, word, meaning, place, x: side * Math.cos(a) * r, y: Math.sin(a) * r };
};

export const GOD_WORDS: GodWord[] = [
  g('loved', 'Loved', 'Sure of His love for you', 'near-settled', -50),
  g('grateful-god', 'Grateful', 'Thankful for what He’s done', 'near-settled', -10),
  g('trusting', 'Trusting', 'Leaning on Him', 'near-settled', 25),
  g('in-awe', 'In awe', 'Struck by how great He is', 'near-settled', 60),
  g('longing', 'Longing', 'Wanting more of Him', 'near-wrestling', -50),
  g('seeking', 'Seeking', 'Looking for Him, and asking', 'near-wrestling', -10),
  g('convicted', 'Convicted', 'Aware of something He’s asking you to change', 'near-wrestling', 25),
  g('wrestling', 'Wrestling', 'Working something out with Him', 'near-wrestling', 60),
  g('quiet', 'Quiet', 'Not much seems to be happening', 'far-settled', -45),
  g('dry', 'Dry', 'Faith feels thin or flat', 'far-settled', -5),
  g('motions', 'Going through the motions', 'Doing the things, feeling little', 'far-settled', 35),
  g('unsure', 'Unsure', 'Not sure what you think about Him', 'far-settled', 70),
  g('distant', 'Distant', 'He feels far away', 'far-wrestling', -55),
  g('doubting', 'Doubting', 'Questioning what’s true', 'far-wrestling', -20),
  g('disappointed', 'Disappointed', 'He didn’t do what you hoped', 'far-wrestling', 12),
  g('hurt', 'Hurt', 'Carrying pain you connect with Him', 'far-wrestling', 42),
  g('angry-god', 'Angry at God', 'Upset with Him, and that’s allowed', 'far-wrestling', 70),
];

/** Where they were with God, as a colour (the month view) */
export const GOD_PLACES: Record<GodPlace, { name: string; colour: string }> = {
  'near-settled': { name: 'Close and settled', colour: '#fff4cf' },
  'near-wrestling': { name: 'Close and wrestling', colour: '#f2a7c6' },
  'far-settled': { name: 'Far and settled', colour: '#b5b5bd' },
  'far-wrestling': { name: 'Far and wrestling', colour: '#a98df0' },
};

// ---- Storage (this device) ----

export interface CheckIn {
  date: string;
  at: string;
  heart: { id: string; x: number; y: number };
  god: { id: string; x: number; y: number };
  note?: string;
}

const KEY = 'wl-checkins';
const SKIP_KEY = 'wl-checkin-skipped';

export function getCheckIns(): CheckIn[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export function saveCheckIn(c: Omit<CheckIn, 'date' | 'at'>, now = new Date()): CheckIn {
  const entry: CheckIn = { ...c, date: dateKey(now), at: now.toISOString() };
  // One a day: checking in again replaces today's
  const rest = getCheckIns().filter(x => x.date !== entry.date);
  try {
    localStorage.setItem(KEY, JSON.stringify([entry, ...rest].slice(0, 400)));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event('checkin:changed'));
  return entry;
}

export const todaysCheckIn = (now = new Date()): CheckIn | null => getCheckIns().find(c => c.date === dateKey(now)) ?? null;

export function skipToday(now = new Date()) {
  try {
    localStorage.setItem(SKIP_KEY, dateKey(now));
  } catch {
    /* ignore */
  }
}
export const skippedToday = (now = new Date()): boolean => {
  try {
    return localStorage.getItem(SKIP_KEY) === dateKey(now);
  } catch {
    return false;
  }
};

export const heartWord = (id: string) => HEART_WORDS.find(w => w.id === id);
export const godWord = (id: string) => GOD_WORDS.find(w => w.id === id);

/** The words nearest a point, nearest first */
export function nearest<T extends { x: number; y: number }>(words: T[], x: number, y: number, n = 5): T[] {
  return [...words].sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y)).slice(0, n);
}

// ---- How the day changes ----

export interface DayShape {
  heart: HeartWord;
  god: GodWord;
  /** A heavy heart: comfort first, a minute to breathe on Home */
  gentle: boolean;
  /** The feeling whose passages to offer today */
  feeling: string;
  /** A practice to try today */
  practice: 'meditate' | 'pray' | 'gratitude' | 'examen';
  care: boolean;
}

export function shapeOf(c: CheckIn | null): DayShape | null {
  if (!c) return null;
  const heart = heartWord(c.heart.id);
  const god = godWord(c.god.id);
  if (!heart || !god) return null;
  const heavy = heart.area === 'rain' || heart.area === 'storm';
  // Wrestling far from God: Scripture that asks hard questions too
  const feeling = god.place === 'far-wrestling' ? 'doubting' : god.place === 'far-settled' && !heavy ? 'lost' : heart.feeling;
  const practice = god.place === 'far-wrestling' ? 'pray' : heart.area === 'storm' ? 'meditate' : heart.area === 'rain' ? 'pray' : heart.area === 'bright' ? 'gratitude' : 'examen';
  return { heart, god, gentle: heavy, feeling, practice, care: !!heart.care };
}

const HEART_TONE: Record<HeartArea, string> = {
  storm: 'Be steady and calm. Help them slow down; don’t add to their load.',
  rain: 'Be gentle and brief. Comfort before teaching, and no pressure.',
  bright: 'Share their gladness. It may be a good day to go a little deeper.',
  still: 'An unhurried, reflective pace suits them today.',
};
const GOD_TONE: Record<GodPlace, string> = {
  'near-settled': 'They feel close to God and settled. Celebrate with them; worship and gratitude fit.',
  'near-wrestling': 'They feel close to God but are working something out. Engage honestly, ask good questions, and don’t rush to resolve it.',
  'far-settled': 'Faith feels quiet or dry for them. Many faithful people have known dry seasons; suggest small, simple steps, never guilt.',
  'far-wrestling': 'God feels distant or they are struggling with Him. Welcome honesty, including anger or disappointment (lament is biblical, as in Psalm 13 and Psalm 22). Listen first; don’t correct or lecture.',
};

/** For Sophia: how they are today, and how to speak with them */
export function checkInNotes(c: CheckIn | null = todaysCheckIn()): string[] {
  const s = shapeOf(c);
  if (!s) return [];
  const notes = [
    `Today their heart feels "${s.heart.word}" (${s.heart.meaning.toLowerCase()}). ${HEART_TONE[s.heart.area]}`,
    `About God today they feel "${s.god.word}" (${s.god.meaning.toLowerCase()}). ${GOD_TONE[s.god.place]}`,
  ];
  if (c?.note) notes.push(`What they added about today: "${c.note.slice(0, 200)}"`);
  if (s.care) notes.push('They chose a word that can signal real distress. Gently check how they are doing, and if they seem at risk, encourage them to reach out to someone they trust or a crisis line (988 in the US).');
  return notes;
}

/** What Sophia says when they finish */
export function sophiaReply(s: DayShape): string {
  const heart = { storm: 'Thank you for telling me. Let’s take today one step at a time.', rain: 'Thank you for telling me. Let’s keep today gentle.', bright: 'I’m glad. Let’s make the most of today together.', still: 'Good. Let’s take today slowly.' }[s.heart.area];
  const god = { 'near-settled': 'It’s good to hear you feel close to Him.', 'near-wrestling': 'Wrestling with God is part of knowing Him.', 'far-settled': 'Quiet seasons are part of faith too.', 'far-wrestling': 'You can bring all of it to Him, even this.' }[s.god.place];
  return `${heart} ${god}`;
}

// ---- A short prayer for where they are (approved 2026-12-17: docs/checkin-review.md) ----

export const PRAYERS_REVIEWED = true;

const HEART_PRAYER: Record<HeartArea, string> = {
  storm: 'God, my heart is racing. Quiet me with Your presence. I give You what I can’t control. Be my peace today. Amen.',
  rain: 'God, I feel heavy today. Thank You that You are near to the brokenhearted. Hold me, and help me take the next small step. Amen.',
  bright: 'God, thank You for the good in this day. Let my joy point back to You, and help me share it. Amen.',
  still: 'God, thank You for this quiet. Meet me in it, and help me know You more today. Amen.',
};
const GOD_PRAYER: Record<GodPlace, string> = {
  'near-settled': 'God, thank You for Your love. I want to stay close to You today. Amen.',
  'near-wrestling': 'God, I’m working something out with You. Thank You that I can bring You my questions. Lead me into what is true. Amen.',
  'far-settled': 'God, faith feels quiet right now. Thank You that You are faithful even when I don’t feel it. Keep me close. Amen.',
  'far-wrestling': 'God, You feel far away, and I’m not sure what I think. I’m bringing that to You honestly. Please meet me here. Amen.',
};

export const ALL_PRAYERS = { heart: HEART_PRAYER, god: GOD_PRAYER };

/** Their prayer for today: about God when they're wrestling or far, otherwise about their heart */
export function prayerFor(s: DayShape): string | null {
  if (!PRAYERS_REVIEWED && !previewingDrafts()) return null;
  return s.god.place === 'near-settled' ? HEART_PRAYER[s.heart.area] : GOD_PRAYER[s.god.place];
}
