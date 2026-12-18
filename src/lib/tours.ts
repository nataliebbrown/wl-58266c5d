// ============ Page tours: what Sophia shows on the page they land on ============
//
// After "Where would you like to begin?", each choice lands on its page and this
// tour plays once there. A step points at a part of the page (a CSS selector,
// usually a [data-tour-id]) or, with no target, sits in the middle.

export interface TourStepDef {
  target: string | null;
  title?: string;
  text: string;
}

export type TourId = 'guided-study' | 'deep-dive' | 'plan' | 'home' | 'rhythm' | 'chat' | 'bible-read' | 'bible-study';

const id = (name: string) => `[data-tour-id="${name}"]`;

/** The Bible's basics, shared by the two tours that land there */
const BIBLE_BASICS: TourStepDef[] = [
  { target: '[data-reader-column]', title: 'The Bible', text: 'This is the full Bible. Tap any verse to highlight it, ask Sophia about it, start a discovery, or meditate on it.' },
  { target: id('bible-books'), title: 'Any book, any chapter', text: 'Pick a book and chapter here. Fold this away when you want more room to read.' },
  { target: id('bible-mode'), title: 'Read or study', text: 'Read is just you and the text. Study opens tools beside it: cross-references, original words, notes and guided studies.' },
];

const PLAN_DAY: TourStepDef = { target: id('plan-day-bar'), title: 'Today’s reading', text: 'These are today’s chapters. Read at your own pace, and mark the day as read here when you’re done. Reading a chapter for a minute counts too.' };

export const TOURS: Record<TourId, TourStepDef[]> = {
  // Read through the Bible, Day 1: they chose to read
  'bible-read': [
    PLAN_DAY,
    { target: '[data-reader-column]', title: 'Tap any verse', text: 'Tap a verse to highlight it, ask Sophia about it, or meditate on it.' },
    { target: id('bible-text-size'), title: 'Make it comfortable', text: 'Change the size of the text here.' },
    { target: id('bible-sophia'), title: 'Sophia reads with you', text: 'Sophia knows the passage you’re in. Ask her anything as you read, even the questions that feel basic.' },
    { target: id('bible-mode'), title: 'Ready to go deeper?', text: 'Switch to Study any time for tools beside the text: Behind the Text, the original words, cross-references and guided studies.' },
  ],
  // …or to study
  'bible-study': [
    PLAN_DAY,
    { target: id('study-behind-the-text'), title: 'Behind the Text', text: 'Sophia teaches you through the passage: the setting, the original words, and what it shows of God. About 8 minutes, to read or listen.' },
    { target: id('study-guided'), title: 'Study it yourself', text: 'Or work through the passage yourself, step by step, with a method like SOAP or an inductive study.' },
    { target: id('study-tools'), title: 'Look closer', text: 'Tap a verse in the text, then open its cross-references, the original Hebrew or Greek, notes, places and setting here.' },
    { target: id('study-toggle'), title: 'Study and Sophia', text: 'This pane has two sides: your study on one, Sophia on the other. Switch any time; your place is kept.' },
    { target: id('bible-mode'), title: 'Just reading?', text: 'Switch to Read any time for just you and the text.' },
  ],
  'guided-study': [
    ...BIBLE_BASICS,
    { target: id('study-toggle'), title: 'Study and Sophia', text: 'This pane has two sides: your study on one, Sophia on the other. Switch any time; your place is kept.' },
    { target: id('guided-methods'), title: 'Pick a way in', text: 'Each method walks you through the passage step by step, and always asks what it shows about God. When a step asks for a verse, tap it in the text. It stays marked while you study.' },
    { target: id('study-tools-back'), title: 'Study tools', text: 'Back here are the tools for the verse you tap: cross-references, the original Hebrew or Greek, study notes, places and setting.' },
    { target: id('all-studies'), title: 'Pick up where you left off', text: 'Every study is saved. Find them all here, and finished ones go to your journal.' },
    { target: id('bible-resize'), title: 'Make room', text: 'Drag this edge to widen the pane when you’re writing.' },
  ],
  'deep-dive': [
    { target: id('discovery-card'), title: 'Your discovery', text: 'Sophia walks you through this passage: the context, a thread that runs through Scripture, and ways to go deeper. Open each section in turn.' },
    { target: '[data-reader-column]', title: 'On the page', text: 'The passage is marked up right in the Bible. Tap a marked phrase to see its note.' },
    { target: id('discovery-ask'), title: 'Ask about it', text: 'Ask Sophia about anything here. She already knows the passage and the notes.' },
    { target: null, title: 'A discovery on any passage', text: 'Anywhere in the Bible, tap a verse and choose Discovery. Sophia writes one for that passage.' },
    { target: id('discovery-dismiss'), title: 'Back to reading', text: 'Close the discovery to go back to the plain text. You can always return to it.' },
  ],
  plan: [
    { target: id('plan-choices'), title: 'Two ways through', text: 'Bible order goes Genesis to Revelation. Chronological follows the story as it happened. No dates, no deadlines: you pick up with the next day each time.' },
    { target: null, title: 'Each day', text: 'Once you choose, today’s reading shows here and on Home. Mark it read when you’re done, and the next day is ready tomorrow.' },
    { target: null, title: 'Any reading counts', text: 'Reading any chapter in the Bible also checks off Read Scripture in your daily rhythm.' },
  ],
  home: [
    { target: id('nav-tabs'), title: 'Getting around', text: 'Home is your day at a glance. Bible to read and study, Chat to talk with Sophia, Learn for your learning path, and Journal for what you write.' },
    { target: id('nav-more'), title: 'More', text: 'Meditate, Insights, Patterns, TimeWalk and Journey live under More.' },
    { target: id('nav-search'), title: 'Search', text: 'Find any verse, passage or insight.' },
    { target: id('nav-profile'), title: 'You', text: 'Your profile and settings, including light and dark mode.' },
    { target: '[data-tour="scripture-card"]', title: 'Today', text: 'Today’s reading and your next steps, in the middle of Home.' },
    { target: '[data-tour="rhythm-card"]', title: 'Your practices', text: 'A few simple practices each day. They check off as you do them.' },
    { target: '[data-tour="sophia-panel"]', title: 'Sophia', text: 'Sophia is here on Home too, following your day. Ask her anything.' },
  ],
  rhythm: [
    { target: '[data-tour="rhythm-card"]', title: 'Your daily practices', text: 'Four simple practices to start: reading Scripture, prayer, gratitude, and an evening look back. Morning ones come first in the morning, evening ones at night.' },
    { target: id('rhythm-edit'), title: 'Make it yours', text: 'Add or remove practices here: meditation, rest, fasting, serving and more.' },
    { target: '[data-tour="rhythm-card"]', title: 'How they check off', text: 'Guided practices check off when you finish them, reading when you’ve read a chapter, and the rest when you mark them done. A fresh start every day.' },
    { target: '[data-tour="scripture-card"]', title: 'Today’s reading', text: 'Your reading for today is here in the middle.' },
    { target: id('home-journal'), title: 'Write it down', text: 'A page for today in your journal: what you noticed about God, or a prayer.' },
  ],
  chat: [
    { target: id('chat-main'), title: 'Talk with Sophia', text: 'This is your space with Sophia. Ask about a passage, a question you’ve carried, or what’s on your heart.' },
    { target: id('chat-input'), title: 'Ask anything', text: 'Type or speak here. She answers from Scripture and keeps God at the center.' },
    { target: id('chat-sidebar'), title: 'Your conversations', text: 'Every conversation is saved here, so you can pick any of them back up.' },
    { target: null, title: 'Save what helps', text: 'When something Sophia says helps, save it as an insight. Your insights gather in your Constellation.' },
    { target: null, title: 'Sophia goes with you', text: 'She’s also beside the Bible as you read, and on Home, following your day.' },
  ],
};

// ---- Handing a tour to the page they land on ----

const KEY = 'wl-pending-tour';

export function queueTour(tour: TourId) {
  try {
    sessionStorage.setItem(KEY, tour);
  } catch {
    /* then the page just opens without a tour */
  }
}

/** The queued tour, if it's one of these (left queued until it starts, so a re-render can't lose it) */
export function peekTour(accept: TourId[]): TourId | null {
  try {
    const t = sessionStorage.getItem(KEY) as TourId | null;
    return t && accept.includes(t) ? t : null;
  } catch {
    return null;
  }
}

/** It's started: it won't play again */
export function clearTour() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}
