// ============ First steps, explained (new to faith; exploring) ============
//
// For someone new to all this, Home's "Start here" says why each step matters and how to do it, the
// first reading opens with a guide beside it, the first prayer is a simple one (thank, tell, ask), and
// once the three steps are done a first week of short readings follows. Explorers get their own
// version that doesn't assume belief.
//
// Hand-written spiritual content, reviewed and approved 2026-12-17 (docs/first-steps-review.md).
// New wording added here starts as `reviewed: false` (shown only with ?drafts=1) until it's reviewed.
// Every quoted verse is the BSB's wording.

import { previewingDrafts } from '@/lib/drafts';
import { dateKey, getActivities } from '@/lib/activityLog';
import type { GuidedPractice } from '@/lib/today/guided';
import type { BeginnerPlan, PersonaId } from './beginner';

export interface StepCopy {
  why: string;
  more: string;
  how?: string;
  examples?: { label: string; prompt: string }[];
}

/** Beside a passage: before reading (who wrote it, what to look for), after (one question) */
export interface ReadingGuide {
  id: string;
  book: string;
  chapter: number;
  /** "Your first reading" / "Day 3 of your first week" */
  label: string;
  title: string;
  who: string;
  lookFor: string;
  question: string;
  /** Under the question */
  questionNote?: string;
  /** Something small to do afterwards */
  practice?: string;
}

export interface WeekDay {
  title: string;
  book: string;
  chapter: number;
  why: string;
  lookFor: string;
  question: string;
  practice?: string;
}

export interface FirstStepsCopy {
  title: string;
  intro: string;
  steps: Record<string, StepCopy>;
  reading: ReadingGuide;
  /** A first prayer in plain words, in place of the full one (new to faith only) */
  prayer?: GuidedPractice;
  week: { title: string; intro: string; days: WeekDay[] };
  reviewed: boolean;
}

// ================================================================

const NEW_TO_FAITH: FirstStepsCopy = {
  title: 'Your first steps with Jesus',
  intro: 'Three small steps to begin. There’s no rush, and no wrong way to start.',
  steps: {
    read: {
      why: 'Meet Jesus, the one the whole Bible points to.',
      more: 'The Bible is one long story about God and people, and Jesus is at the center of it. John wrote his book so readers could come to know who Jesus is: “These are written so that you may believe that Jesus is the Christ, the Son of God” (John 20:31). Chapter 1 starts at the very beginning.',
      how: 'About 5 minutes. It’s okay if parts are confusing: tap any verse and ask Sophia.',
    },
    sophia: {
      why: 'Questions are part of faith, not a sign you’re behind.',
      more: 'Sophia answers from the Bible, in plain words. Ask anything, even the questions that feel too basic to ask out loud.',
      examples: [
        { label: 'Who is Jesus?', prompt: 'Who is Jesus? Explain it simply, as if I’m new to all of this.' },
        { label: 'Why read the Bible?', prompt: 'Why do Christians read the Bible? I’m new to this.' },
        { label: 'What is prayer?', prompt: 'What is prayer, and how do I start? I’ve never really prayed before.' },
      ],
    },
    pray: {
      why: 'Prayer is simply talking with God.',
      more: 'There are no special words and no right way to sound. Jesus taught His friends to pray (Matthew 6:9–13), and the Bible promises, “The LORD is near to all who call on Him” (Psalm 145:18).',
      how: 'One minute is enough. I’ll guide you through three simple parts: thank, tell, ask.',
    },
  },
  reading: {
    id: 'first-john-1',
    book: 'John',
    chapter: 1,
    label: 'Your first reading',
    title: 'Meet Jesus in John 1',
    who: 'John was one of Jesus’ closest friends. Years later he wrote down what he had seen, so that others could come to know Jesus too.',
    lookFor: 'John calls Jesus “the Word.” As you read, notice what John says the Word is like, and what the Word does.',
    question: 'What stood out to you about Jesus?',
    questionNote: 'There are no wrong answers. Even one sentence is enough.',
  },
  prayer: {
    id: 'pray-first',
    name: 'Your first prayer',
    intro:
      'Prayer is simply talking with God, the way you’d talk with someone who loves you. Write as much or as little as you like, or just say the words in your head. If you’re not sure what to say, you could start here: “God, thank You for today. I’m still learning who You are. Please help me know You. Amen.”',
    activity: 'prayer',
    steps: [
      { id: 'thank', kind: 'write', title: 'Thank', prompt: 'Thank God for one good thing from today.', hint: 'Big or small: a person, a meal, a quiet moment. Every good thing comes from Him.', placeholder: 'God, thank You for…' },
      { id: 'tell', kind: 'write', title: 'Tell', prompt: 'Tell God how you’re really doing.', hint: 'You don’t need special words. He already knows, and He still wants to hear it from you.', placeholder: 'Today I feel…' },
      {
        id: 'ask',
        kind: 'write',
        title: 'Ask',
        prompt: 'Ask God for what you need, or for someone you care about.',
        hint: 'Jesus invites us to ask.',
        placeholder: 'Please help…',
        verse: { text: 'Ask, and it will be given to you; seek, and you will find; knock, and the door will be opened to you.', reference: 'Matthew 7:7' },
      },
      { id: 'amen', kind: 'pause', title: 'Amen', prompt: 'Rest a moment with God. Many people end a prayer with “Amen,” which means “so be it.”', seconds: 15 },
    ],
    closing: 'That’s prayer. He hears you. “The LORD is near to all who call on Him, to all who call out to Him in truth.” (Psalm 145:18)',
  },
  week: {
    title: 'Your first week with Jesus',
    intro: 'Seven short readings, one a day, each with something to look for.',
    days: [
      {
        title: 'God’s love for the lost',
        book: 'Luke',
        chapter: 15,
        why: 'Jesus tells three stories about something lost and then found, to show how God feels about people who have wandered from Him.',
        lookFor: 'How does each story end, and who is celebrating?',
        question: 'What do these stories tell you about how God sees you?',
        practice: 'Tonight, thank God for one way He has found you.',
      },
      {
        title: 'How Jesus taught us to pray',
        book: 'Matthew',
        chapter: 6,
        why: 'In the middle of His most famous teaching, Jesus gives His friends a prayer to pray. Christians call it the Lord’s Prayer.',
        lookFor: 'Find the prayer in verses 9–13. What does Jesus ask for first?',
        question: 'Which line of the prayer means the most to you today?',
        practice: 'Pray the Lord’s Prayer slowly, one line at a time.',
      },
      {
        title: 'A new beginning',
        book: 'John',
        chapter: 3,
        why: 'A religious leader named Nicodemus comes to Jesus at night with questions, and Jesus tells him about being born again. This chapter holds the Bible’s best-known verse, John 3:16.',
        lookFor: 'What does Jesus say about why God sent Him?',
        question: 'What would a new beginning with God look like for you?',
      },
      {
        title: 'Jesus meets an outsider',
        book: 'John',
        chapter: 4,
        why: 'Jesus stops to talk with a woman other people avoided, and offers her “living water.”',
        lookFor: 'How does Jesus treat her, and how does she change by the end?',
        question: 'Is there something you’ve been thirsty for that only God can give?',
      },
      {
        title: 'The Lord is my shepherd',
        book: 'Psalms',
        chapter: 23,
        why: 'This short song, written by King David, pictures God as a shepherd who guides, provides, and stays near, even in the darkest valley.',
        lookFor: 'Count the things the shepherd does.',
        question: 'Which picture of God here do you need most this week?',
        practice: 'Read it again slowly before you go to sleep.',
      },
      {
        title: 'Why the cross',
        book: 'Luke',
        chapter: 23,
        why: 'Jesus is put to death on a cross. Christians believe He died in our place, so that we could be forgiven and brought back to God.',
        lookFor: 'Notice what Jesus says to the people around Him, even while He is suffering.',
        question: 'What surprises you about how Jesus responds?',
      },
      {
        title: 'He is risen',
        book: 'Luke',
        chapter: 24,
        why: 'Three days later, Jesus’ tomb is empty. Christians call this the resurrection, and it changes everything: death is not the end.',
        lookFor: 'Notice how Jesus’ friends go from confused and afraid to full of joy.',
        question: 'What would it mean for you that Jesus is alive?',
        practice: 'Tell God, or a friend, one thing you’ve learned this week.',
      },
    ],
  },
  reviewed: true,
};

const EXPLORING: FirstStepsCopy = {
  title: 'A few ways to look around',
  intro: 'No commitments. Start wherever you’re curious, and bring your questions.',
  steps: {
    read: {
      why: 'Three short stories Jesus told about what God is like.',
      more: 'If you want to know what Jesus thought about God, His stories are a good place to start. He told these three to religious people who were upset that He welcomed outsiders (Luke 15:2). Read them and see what you think.',
      how: 'About 5 minutes. Tap any verse to ask Sophia what it means.',
    },
    sophia: {
      why: 'Doubts and hard questions are welcome.',
      more: 'Sophia won’t push you toward an answer. It’ll tell you what the Bible says, where people see it differently, and leave the conclusions to you.',
      examples: [
        { label: 'Can I trust the Bible?', prompt: 'Can I trust what the Bible says? I want an honest answer.' },
        { label: 'Did Jesus really exist?', prompt: 'Did Jesus really exist? What’s the historical evidence?' },
        { label: 'Why is there suffering?', prompt: 'If God is good, why is there so much suffering? I’m honestly asking.' },
      ],
    },
    insight: {
      why: 'Name one thing the reading showed you about God.',
      more: 'You don’t have to believe it yet. Just put what you noticed into words, like “God seems patient” or “I didn’t expect that.” Keeping it lets you look back on your journey later.',
      how: 'Write a sentence with Sophia, or keep one of its own.',
    },
  },
  reading: {
    id: 'first-luke-15',
    book: 'Luke',
    chapter: 15,
    label: 'Your first reading',
    title: 'Three stories about what God is like',
    who: 'Luke carefully investigated Jesus’ life from eyewitness accounts, and wrote it down in order (Luke 1:1–4).',
    lookFor: 'Each story has something lost, someone searching, and a celebration. Who is searching, and why?',
    question: 'Did anything here surprise you about what God is like?',
    questionNote: 'Honest answers are the best ones, including “I’m not sure.”',
  },
  week: {
    title: 'A week of honest looking',
    intro: 'Seven short readings for someone still deciding. Each asks a real question, and there are no wrong answers.',
    days: [
      {
        title: 'Who did Jesus say He was?',
        book: 'Mark',
        chapter: 8,
        why: 'Jesus asks His friends the question at the heart of everything: “Who do you say I am?” (Mark 8:29).',
        lookFor: 'What do people say about Jesus, and what does He say about Himself?',
        question: 'Who do you think Jesus is, today?',
      },
      {
        title: 'Honest with God',
        book: 'Psalms',
        chapter: 13,
        why: 'A short prayer from someone who feels forgotten by God: “How long, O LORD?” The Bible makes room for doubt and complaint.',
        lookFor: 'How does the writer’s mood change from the start to the end?',
        question: 'If you were completely honest with God, what would you say?',
      },
      {
        title: 'Questions at night',
        book: 'John',
        chapter: 3,
        why: 'Nicodemus, a respected teacher, comes to Jesus quietly at night with questions, and Jesus takes him seriously.',
        lookFor: 'What doesn’t Nicodemus understand, and how does Jesus answer him?',
        question: 'What question would you bring to Jesus?',
      },
      {
        title: 'What Jesus taught',
        book: 'Matthew',
        chapter: 5,
        why: 'The start of Jesus’ most famous teaching, the Sermon on the Mount. It turns ordinary ideas about who is blessed upside down.',
        lookFor: 'Who does Jesus call “blessed”? Is it who you would expect?',
        question: 'Which line challenges you the most?',
      },
      {
        title: 'Fully known',
        book: 'Psalms',
        chapter: 139,
        why: 'A poem about a God who knows a person completely and is never far away.',
        lookFor: 'What does the writer say God knows about him?',
        question: 'How does it feel to imagine being fully known?',
      },
      {
        title: 'Why the cross',
        book: 'Luke',
        chapter: 23,
        why: 'Jesus is executed on a Roman cross. Christians believe His death was not a defeat but the way God brings people back to Himself.',
        lookFor: 'How does Jesus treat the people around Him, including a criminal beside Him?',
        question: 'What do you make of how Jesus faced His death?',
      },
      {
        title: 'The doubter',
        book: 'John',
        chapter: 20,
        why: 'Jesus’ friend Thomas won’t believe Jesus has risen until he sees for himself, and Jesus meets him in his doubt.',
        lookFor: 'What does Jesus offer Thomas?',
        question: 'What would it take for you to believe, and is it okay to keep asking?',
      },
    ],
  },
  reviewed: true,
};

export const FIRST_STEPS: Partial<Record<PersonaId, FirstStepsCopy>> = {
  new_to_faith: NEW_TO_FAITH,
  exploring_faith: EXPLORING,
};

/** This person's first steps, if they're new or exploring and the words are reviewed (or previewed) */
export function firstStepsFor(persona: PersonaId): FirstStepsCopy | null {
  const c = FIRST_STEPS[persona];
  return c && (c.reviewed || previewingDrafts()) ? c : null;
}

/** "Start here" with the why and how for each step, the guided first reading, and the first prayer */
export function withFirstSteps(plan: BeginnerPlan, persona: PersonaId): BeginnerPlan {
  const c = firstStepsFor(persona);
  if (!c) return plan;
  return {
    ...plan,
    title: c.title,
    intro: c.intro,
    steps: plan.steps.map(st => {
      const copy = c.steps[st.id];
      const next = copy ? { ...st, ...copy } : st;
      if (st.kind === 'read' && st.book === c.reading.book && st.chapter === c.reading.chapter) return { ...next, guide: c.reading.id };
      if (st.kind === 'practice' && st.practiceId === 'pray' && c.prayer) return { ...next, practiceId: c.prayer.id, label: 'Pray for one minute', detail: 'A simple first prayer: thank, tell, ask' };
      return next;
    }),
  };
}

/** The first prayer, for Home's rhythm card to open */
export function firstPrayer(id: string): GuidedPractice | undefined {
  for (const c of Object.values(FIRST_STEPS)) if (c?.prayer?.id === id && (c.reviewed || previewingDrafts())) return c.prayer;
  return undefined;
}

// ---- Guides beside a passage ----

/** The first reading's guide, or a day of the first week ("week:new_to_faith:3") */
export function guideById(id: string): ReadingGuide | null {
  for (const [persona, c] of Object.entries(FIRST_STEPS)) {
    if (!c || !(c.reviewed || previewingDrafts())) continue;
    if (c.reading.id === id) return c.reading;
    const m = id.match(/^week:([a-z_]+):(\d+)$/);
    if (m && m[1] === persona) {
      const i = Number(m[2]) - 1;
      const d = c.week.days[i];
      if (d) return { id, book: d.book, chapter: d.chapter, label: `Day ${i + 1} of 7 · ${c.week.title}`, title: d.title, who: d.why, lookFor: d.lookFor, question: d.question, practice: d.practice };
    }
  }
  return null;
}

// ---- The first week ----

const WEEK_KEY = 'wl-first-week';

export function startFirstWeek(persona: PersonaId) {
  try {
    localStorage.setItem(WEEK_KEY, JSON.stringify({ persona, startedAt: new Date().toISOString() }));
  } catch {
    /* storage unavailable */
  }
}

export function getFirstWeek(): { persona: PersonaId; startedAt: string; dismissed?: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(WEEK_KEY) ?? 'null');
    return v && typeof v.startedAt === 'string' ? v : null;
  } catch {
    return null;
  }
}

const OFFER_KEY = 'wl-first-week-offer';

/** "Start here" has gone (closed, or its third day) before they began the first week: offer it once more, until they say no */
export function firstWeekOffered(persona: PersonaId): boolean {
  if (!firstStepsFor(persona) || getFirstWeek()) return false;
  try {
    return localStorage.getItem(OFFER_KEY) !== 'no';
  } catch {
    return false;
  }
}

export function declineFirstWeek() {
  try {
    localStorage.setItem(OFFER_KEY, 'no');
  } catch {
    /* ignore */
  }
}

export function dismissFirstWeek() {
  const w = getFirstWeek();
  if (!w) return;
  try {
    localStorage.setItem(WEEK_KEY, JSON.stringify({ ...w, dismissed: true }));
  } catch {
    /* ignore */
  }
}

/** When each day was read (since the week began), the day to show, and whether today's is done */
export function weekProgress(days: WeekDay[], startedAt: string, events = getActivities(), now = new Date()) {
  const since = new Date(startedAt).getTime();
  const readOn = days.map(d => {
    const e = events.find(x => x.refId?.startsWith(`read:${d.book}:${d.chapter}:`) && new Date(x.at).getTime() >= since);
    return e ? dateKey(e.at) : null;
  });
  const doneCount = readOn.filter(Boolean).length;
  const next = readOn.findIndex(r => !r);
  const today = dateKey(now);
  // One a day: once a day is read today, the next waits for tomorrow
  const readToday = readOn.some(r => r === today);
  return { readOn, doneCount, finished: next === -1, current: next === -1 ? days.length - 1 : next, waiting: next !== -1 && readToday };
}
