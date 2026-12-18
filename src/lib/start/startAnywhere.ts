// ============ Start wherever you like ============
//
// "Start wherever you want" (where to begin) opens one open question: type a verse, a question or a
// feeling, or browse the Bible as a library, by what you're feeling, or by the big questions.
// Approved by the user up front (2026-12-17). Book lines come from bookFocus.ts (already in use on Home).

import { BIBLE_BOOKS, parseReference, type BibleReference } from '@/lib/bibleApi';

// ---- The library ----

export interface Section {
  id: string;
  name: string;
  about: string;
  colour: string;
  books: string[];
}

const names = (from: string, to: string) => {
  const i = BIBLE_BOOKS.findIndex(b => b.name === from);
  const j = BIBLE_BOOKS.findIndex(b => b.name === to);
  return BIBLE_BOOKS.slice(i, j + 1).map(b => b.name);
};

export const SECTIONS: Section[] = [
  { id: 'law', name: 'The beginning and the Law', about: 'Creation, the first families, and God rescuing His people and giving them His law.', colour: '#c98b5e', books: names('Genesis', 'Deuteronomy') },
  { id: 'history', name: 'History', about: 'Israel in the promised land: judges, kings, exile and coming home.', colour: '#b5a05a', books: names('Joshua', 'Esther') },
  { id: 'wisdom', name: 'Poetry and wisdom', about: 'Prayers, songs and wisdom for real life, including the honest and the hard.', colour: '#7fa27a', books: names('Job', 'Song of Solomon') },
  { id: 'prophets', name: 'The prophets', about: 'God’s messengers calling His people back, and pointing to the King still to come.', colour: '#6f8fb8', books: names('Isaiah', 'Malachi') },
  { id: 'gospels', name: 'The Gospels', about: 'Four accounts of the life, death and resurrection of Jesus.', colour: '#d49a6a', books: names('Matthew', 'John') },
  { id: 'church', name: 'The early church', about: 'The Holy Spirit comes and the good news spreads.', colour: '#c27a8a', books: ['Acts'] },
  { id: 'letters', name: 'Letters', about: 'Letters to the first churches about faith in Jesus and life together.', colour: '#9a7fb8', books: names('Romans', 'Jude') },
  { id: 'revelation', name: 'Revelation', about: 'A vision of Jesus’ victory and all things made new.', colour: '#b88a5a', books: ['Revelation'] },
];

/** A good first chapter where chapter 1 isn't the easiest way in */
const START_AT: Record<string, number> = {
  Leviticus: 19,
  Numbers: 6,
  '1 Chronicles': 29,
  Job: 38,
  Psalms: 23,
  Proverbs: 3,
  Ecclesiastes: 3,
  Isaiah: 40,
  Jeremiah: 29,
  Ezekiel: 37,
  Daniel: 6,
  Romans: 8,
  Hebrews: 11,
  Revelation: 21,
};
export const startChapter = (book: string) => START_AT[book] ?? 1;

// ---- What you're feeling ----

export interface Passage {
  book: string;
  chapter: number;
  /** Why this one, in a line */
  line: string;
}

export interface Feeling {
  id: string;
  name: string;
  /** Also matched when typed */
  words: string[];
  colour: string;
  passages: Passage[];
}

export const FEELINGS: Feeling[] = [
  { id: 'anxious', name: 'Anxious', words: ['worried', 'stressed', 'nervous', 'anxiety', 'worry', 'stress'], colour: '#d98a6a', passages: [
    { book: 'Philippians', chapter: 4, line: 'Bring everything to God in prayer, and His peace will guard your heart.' },
    { book: 'Matthew', chapter: 6, line: 'Jesus on why we don’t have to worry about tomorrow.' },
    { book: '1 Peter', chapter: 5, line: 'Cast your anxieties on Him, because He cares for you.' },
  ] },
  { id: 'overwhelmed', name: 'Overwhelmed', words: ['too much', 'swamped', 'drowning', 'overwhelm'], colour: '#d07a6e', passages: [
    { book: 'Psalms', chapter: 61, line: 'A prayer from the end of the earth: lead me to the rock that is higher than I.' },
    { book: 'Matthew', chapter: 11, line: 'Jesus invites the weary and burdened to come to Him for rest.' },
    { book: 'Isaiah', chapter: 40, line: 'God gives strength to the weary and power to the faint.' },
  ] },
  { id: 'afraid', name: 'Afraid', words: ['scared', 'fear', 'frightened', 'terrified'], colour: '#c9787a', passages: [
    { book: 'Isaiah', chapter: 41, line: 'Do not fear, for God is with you and will hold you up.' },
    { book: 'Psalms', chapter: 23, line: 'Even in the darkest valley, the shepherd is with you.' },
    { book: 'Joshua', chapter: 1, line: 'Be strong and courageous, for the Lord goes with you.' },
  ] },
  { id: 'angry', name: 'Angry', words: ['mad', 'frustrated', 'irritated', 'furious', 'anger'], colour: '#c86a5e', passages: [
    { book: 'Psalms', chapter: 4, line: 'Bringing anger honestly to God, and resting in Him anyway.' },
    { book: 'James', chapter: 1, line: 'Quick to listen, slow to speak, slow to anger.' },
    { book: 'Ephesians', chapter: 4, line: 'Anger that doesn’t become sin, and forgiveness as God forgave you.' },
  ] },
  { id: 'sad', name: 'Sad', words: ['down', 'grief', 'grieving', 'heartbroken', 'depressed', 'sorrow'], colour: '#7f9bc4', passages: [
    { book: 'Psalms', chapter: 34, line: 'The Lord is near to the brokenhearted.' },
    { book: 'John', chapter: 11, line: 'Jesus weeps with His friends before He raises Lazarus.' },
    { book: 'Revelation', chapter: 21, line: 'A day is coming when God will wipe away every tear.' },
  ] },
  { id: 'lonely', name: 'Lonely', words: ['alone', 'isolated', 'left out', 'forgotten'], colour: '#7590bd', passages: [
    { book: 'Psalms', chapter: 139, line: 'There is nowhere you can go that God is not already there.' },
    { book: 'Deuteronomy', chapter: 31, line: 'The Lord goes before you; He will never leave you.' },
    { book: 'John', chapter: 15, line: 'Jesus calls His followers friends.' },
  ] },
  { id: 'tired', name: 'Tired', words: ['exhausted', 'weary', 'burned out', 'burnt out', 'drained', 'worn out'], colour: '#8aa3c9', passages: [
    { book: 'Matthew', chapter: 11, line: 'Jesus offers rest to everyone who is weary.' },
    { book: 'Psalms', chapter: 23, line: 'He makes you lie down and restores your soul.' },
    { book: '1 Kings', chapter: 19, line: 'God feeds a worn-out prophet and lets him sleep before He speaks.' },
  ] },
  { id: 'ashamed', name: 'Ashamed', words: ['guilty', 'guilt', 'shame', 'regret'], colour: '#9a8ab8', passages: [
    { book: 'Psalms', chapter: 51, line: 'A prayer for a clean heart, after a great failure.' },
    { book: 'Romans', chapter: 8, line: 'There is no condemnation for those who are in Christ Jesus.' },
    { book: 'Luke', chapter: 15, line: 'The father runs to welcome his son home.' },
  ] },
  { id: 'doubting', name: 'Doubting', words: ['doubt', 'unsure', 'skeptical', 'questioning', 'confused'], colour: '#a09ab8', passages: [
    { book: 'Psalms', chapter: 13, line: 'How long, O Lord? An honest prayer from someone who feels forgotten.' },
    { book: 'Mark', chapter: 9, line: 'I believe; help my unbelief.' },
    { book: 'John', chapter: 20, line: 'Jesus meets Thomas in his doubt.' },
  ] },
  { id: 'lost', name: 'Lost', words: ['searching', 'directionless', 'stuck', 'empty'], colour: '#b8a07a', passages: [
    { book: 'Luke', chapter: 15, line: 'Three stories about a God who searches for what is lost.' },
    { book: 'Jeremiah', chapter: 29, line: 'You will seek Me and find Me when you search with all your heart.' },
    { book: 'John', chapter: 14, line: 'Jesus: the way, the truth and the life.' },
  ] },
  { id: 'hopeful', name: 'Hopeful', words: ['hope', 'expectant', 'optimistic'], colour: '#e0b45e', passages: [
    { book: 'Romans', chapter: 15, line: 'The God of hope fills you with joy and peace.' },
    { book: 'Lamentations', chapter: 3, line: 'His mercies are new every morning.' },
    { book: 'Isaiah', chapter: 40, line: 'Those who wait on the Lord will renew their strength.' },
  ] },
  { id: 'grateful', name: 'Grateful', words: ['thankful', 'blessed', 'thanks'], colour: '#d9b45a', passages: [
    { book: 'Psalms', chapter: 100, line: 'Enter His gates with thanksgiving.' },
    { book: 'Psalms', chapter: 103, line: 'A song that counts up all of God’s kindness.' },
    { book: 'Colossians', chapter: 3, line: 'Let the peace of Christ rule in your hearts, and be thankful.' },
  ] },
  { id: 'joyful', name: 'Joyful', words: ['happy', 'joy', 'excited', 'glad', 'cheerful'], colour: '#e3a95a', passages: [
    { book: 'Psalms', chapter: 16, line: 'In His presence there is fullness of joy.' },
    { book: 'Philippians', chapter: 4, line: 'Rejoice in the Lord always.' },
    { book: 'Psalms', chapter: 98, line: 'Sing a new song for the wonderful things He has done.' },
  ] },
  { id: 'peaceful', name: 'Peaceful', words: ['calm', 'peace', 'content', 'still', 'relaxed'], colour: '#7fb39a', passages: [
    { book: 'Psalms', chapter: 46, line: 'Be still, and know that I am God.' },
    { book: 'John', chapter: 14, line: 'Jesus leaves His peace with you.' },
    { book: 'Psalms', chapter: 131, line: 'A quiet soul, like a weaned child with its mother.' },
  ] },
  { id: 'curious', name: 'Curious', words: ['wondering', 'interested', 'curiosity'], colour: '#8ab39a', passages: [
    { book: 'John', chapter: 1, line: 'Meet Jesus at the very beginning.' },
    { book: 'Psalms', chapter: 19, line: 'The heavens declare the glory of God.' },
    { book: 'Acts', chapter: 17, line: 'Paul speaks with curious thinkers in Athens about the unknown God.' },
  ] },
];

// ---- The big questions ----

export const QUESTIONS: string[] = [
  'Who is God?',
  'Who is Jesus?',
  'Can I trust the Bible?',
  'Why is there suffering?',
  'What happens when we die?',
  'How do I pray?',
  'What does it mean to be saved?',
  'Does God really care about me?',
];

// ---- Reading what they typed ----

export type Understood =
  | { kind: 'passage'; ref: BibleReference; label: string }
  | { kind: 'feeling'; feeling: Feeling }
  | { kind: 'question'; text: string }
  | { kind: 'topic'; text: string };

const label = (r: BibleReference) => `${r.book === 'Psalms' ? 'Psalm' : r.book} ${r.chapter}${r.verse ? `:${r.verse}` : ''}`;

/** A reference opens the Bible, a feeling shows its passages, a question goes to Sophia, anything else becomes a topic to ask her about */
export function understand(input: string): Understood | null {
  const text = input.trim();
  if (!text) return null;
  // "psalm 23", "1 cor 13" (the reader's own parser, with Psalm/Psalms forgiven)
  const asRef = parseReference(text.replace(/^psalm\b/i, 'Psalms').replace(/\s+/g, ' '));
  if (asRef) {
    const book = BIBLE_BOOKS.find(b => b.name.toLowerCase() === asRef.book.toLowerCase());
    if (book && asRef.chapter >= 1 && asRef.chapter <= book.chapters) {
      const ref = { ...asRef, book: book.name };
      return { kind: 'passage', ref, label: label(ref) };
    }
  }
  const lower = text.toLowerCase().replace(/[.!]+$/, '');
  const feeling = FEELINGS.find(f => lower === f.id || lower.includes(f.name.toLowerCase()) || f.words.some(w => new RegExp(`\\b${w}\\b`).test(lower)));
  if (feeling && lower.split(/\s+/).length <= 6) return { kind: 'feeling', feeling };
  if (text.endsWith('?') || /^(who|what|why|how|where|when|is|are|can|does|do|did|will|should)\b/i.test(text) || text.split(/\s+/).length >= 5) return { kind: 'question', text };
  return { kind: 'topic', text };
}

/** Which way of browsing to show first: questions for explorers, the library for visual learners and students, feelings in a hard season */
export function firstTab(background?: string | null, style?: string | null, season?: string | null): 'books' | 'feelings' | 'questions' {
  if (season === 'difficult_situation') return 'feelings';
  if (background === 'exploring_faith' || season === 'questions_doubts') return 'questions';
  if (style === 'visual_learner' || background === 'seminary_student') return 'books';
  return 'books';
}
