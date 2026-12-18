// ============ The big story ============
//
// "Read through the Bible" (where to begin) first walks through the Bible's story in nine moments,
// then offers three ways through: the big story (thirty key chapters, one a day), chronological, or
// Bible order. This holds the moments, the thirty days, which part of the story each book tells
// (to draw each plan's path), and the guide for Day 1.
//
// DRAFTS: hand-written spiritual content, shown only once `reviewed` is true or when previewing with
// ?drafts=1. Until then "Read through the Bible" opens the plan page as before. Review list:
// docs/big-story-review.md.

import { previewingDrafts } from '@/lib/drafts';

export const BIG_STORY_REVIEWED = false;

export const bigStoryAvailable = () => BIG_STORY_REVIEWED || previewingDrafts();

/** One moment in the story, with the colours of its scene */
export interface StoryMoment {
  id: string;
  title: string;
  line: string;
  /** Where it's told ("Genesis 1–2") */
  told: string;
  /** Scene colours: top and bottom of the sky, and its light */
  sky: [string, string];
  glow: string;
}

export const STORY_MOMENTS: StoryMoment[] = [
  { id: 'creation', title: 'In the beginning', line: 'God makes a good world, and makes people in His image to know Him and to care for it.', told: 'Genesis 1–2', sky: ['#1d3a5f', '#e9b97a'], glow: '#ffe7b3' },
  { id: 'break', title: 'The break', line: 'People turn away from God, and sin and death come into the world. But God makes a promise.', told: 'Genesis 3–11', sky: ['#2a2238', '#7a4a52'], glow: '#d98a6a' },
  { id: 'promise', title: 'A promise to Abraham', line: 'God chooses one family and promises that through it, all the nations of the earth will be blessed.', told: 'Genesis 12–50', sky: ['#1b2a4a', '#c79a62'], glow: '#f6d39a' },
  { id: 'rescue', title: 'Rescued', line: 'God frees His people from slavery in Egypt, leads them through the sea, and gives them His law.', told: 'Exodus to Deuteronomy', sky: ['#3b2a1f', '#d7a061'], glow: '#ffd08a' },
  { id: 'kingdom', title: 'A land and a king', line: 'Israel comes into the promised land, and God promises King David a kingdom that will last forever.', told: 'Joshua to 2 Samuel, and the Psalms', sky: ['#24391f', '#b9a65c'], glow: '#f1e3a0' },
  { id: 'exile', title: 'Exile and return', line: 'The people turn away again and are carried into exile. God brings them home, and the prophets point to a King still to come.', told: '1 Kings to Malachi', sky: ['#1c1f3a', '#6c5a7e'], glow: '#c9b6e6' },
  { id: 'jesus', title: 'Jesus', line: 'God Himself comes. Jesus heals and teaches, dies on the cross for our sin, and rises again.', told: 'Matthew, Mark, Luke and John', sky: ['#3a2316', '#f0b066'], glow: '#fff1c9' },
  { id: 'church', title: 'The church', line: 'The Holy Spirit comes, and the good news about Jesus spreads from Jerusalem to the ends of the earth.', told: 'Acts and the letters', sky: ['#18324a', '#7fb0c9'], glow: '#d6f0ff' },
  { id: 'new', title: 'All things new', line: 'Jesus will return, and God will live with His people in a world made new, with no more tears.', told: 'Revelation', sky: ['#2b1f45', '#f2c6a0'], glow: '#fff6e6' },
];

/** Which moment a book (or part of Genesis) belongs to, to draw a plan's path through the story */
export function momentOf(book: string, chapter = 1): number {
  if (book === 'Genesis') return chapter <= 2 ? 0 : chapter <= 11 ? 1 : 2;
  if (book === 'Job') return 2;
  if (['Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'].includes(book)) return 3;
  if (['Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel', 'Psalms', 'Proverbs', 'Ecclesiastes', 'Song of Solomon'].includes(book)) return 4;
  if (['Matthew', 'Mark', 'Luke', 'John'].includes(book)) return 6;
  if (book === 'Revelation') return 8;
  const nt = ['Acts', 'Romans', '1 Corinthians', '2 Corinthians', 'Galatians', 'Ephesians', 'Philippians', 'Colossians', '1 Thessalonians', '2 Thessalonians', '1 Timothy', '2 Timothy', 'Titus', 'Philemon', 'Hebrews', 'James', '1 Peter', '2 Peter', '1 John', '2 John', '3 John', 'Jude'];
  if (nt.includes(book)) return 7;
  return 5;
}

/** Thirty key chapters, one a day */
export interface StoryDay {
  book: string;
  chapter: number;
  title: string;
  lookFor: string;
}

export const BIG_STORY: StoryDay[] = [
  { book: 'Genesis', chapter: 1, title: 'In the beginning', lookFor: 'What does God say about everything He makes?' },
  { book: 'Genesis', chapter: 3, title: 'The break', lookFor: 'What does God do after the man and woman hide from Him?' },
  { book: 'Genesis', chapter: 12, title: 'A promise to Abraham', lookFor: 'What does God promise, and who will be blessed through it?' },
  { book: 'Genesis', chapter: 15, title: 'Counting the stars', lookFor: 'What does Abram do with God’s promise, and how does God respond?' },
  { book: 'Exodus', chapter: 3, title: 'The burning bush', lookFor: 'What name does God give Himself, and why has He come down?' },
  { book: 'Exodus', chapter: 14, title: 'Through the sea', lookFor: 'Who does the fighting, and what are the people told to do?' },
  { book: 'Exodus', chapter: 20, title: 'Ten words', lookFor: 'What does God remind His people of before He gives the commandments?' },
  { book: 'Joshua', chapter: 1, title: 'Be strong and courageous', lookFor: 'What does God promise Joshua, again and again?' },
  { book: '1 Samuel', chapter: 16, title: 'A shepherd boy chosen', lookFor: 'What does God look at, when people look at appearances?' },
  { book: '2 Samuel', chapter: 7, title: 'A forever king', lookFor: 'What does God promise about David’s family?' },
  { book: 'Psalms', chapter: 23, title: 'The Lord is my shepherd', lookFor: 'Count the things the shepherd does.' },
  { book: '1 Kings', chapter: 18, title: 'Fire on the mountain', lookFor: 'What is Elijah asking the people to decide?' },
  { book: 'Isaiah', chapter: 53, title: 'The suffering servant', lookFor: 'Who is wounded, and for whose sake?' },
  { book: 'Jeremiah', chapter: 31, title: 'A new covenant', lookFor: 'What will God write, and where will He write it?' },
  { book: 'Daniel', chapter: 6, title: 'The lions’ den', lookFor: 'What does Daniel keep doing, even when it’s dangerous?' },
  { book: 'Nehemiah', chapter: 8, title: 'Home again', lookFor: 'How do the people respond when they hear God’s Word read aloud?' },
  { book: 'Luke', chapter: 2, title: 'Jesus is born', lookFor: 'Who hears the news first, and what do they do?' },
  { book: 'Mark', chapter: 1, title: 'Jesus begins', lookFor: 'What does Jesus announce, and who does He call to follow Him?' },
  { book: 'Matthew', chapter: 5, title: 'A new way to live', lookFor: 'Who does Jesus call “blessed”?' },
  { book: 'John', chapter: 3, title: 'Born again', lookFor: 'What does Jesus say about why God sent Him?' },
  { book: 'Luke', chapter: 15, title: 'Lost and found', lookFor: 'Who is celebrating at the end of each story?' },
  { book: 'John', chapter: 11, title: 'The resurrection and the life', lookFor: 'What does Jesus say about Himself before He raises Lazarus?' },
  { book: 'Luke', chapter: 22, title: 'The last supper', lookFor: 'What does Jesus say the bread and the cup mean?' },
  { book: 'Luke', chapter: 23, title: 'The cross', lookFor: 'What does Jesus say to the people around Him?' },
  { book: 'Luke', chapter: 24, title: 'He is risen', lookFor: 'How do Jesus’ friends go from confused to full of joy?' },
  { book: 'Acts', chapter: 2, title: 'The Spirit comes', lookFor: 'What does Peter tell the crowd to do?' },
  { book: 'Acts', chapter: 9, title: 'Saul meets Jesus', lookFor: 'How does Jesus change the man who was hunting His followers?' },
  { book: 'Romans', chapter: 8, title: 'No condemnation', lookFor: 'What can separate us from God’s love?' },
  { book: 'Ephesians', chapter: 2, title: 'Saved by grace', lookFor: 'What has God done, and what part do we play?' },
  { book: 'Revelation', chapter: 21, title: 'All things new', lookFor: 'What will God take away, and where will He live?' },
];

/** Every whole-Bible plan begins in Genesis 1: a word before Day 1 */
export const DAY_ONE = {
  title: 'In the beginning',
  about: 'Genesis means “beginnings.” It opens the whole Bible with how God made the world, and made people to know Him.',
  lookFor: 'What does God say about everything He makes? And what makes people different from the rest of creation?',
};
