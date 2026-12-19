// ============ Where to begin: six starting points, three suggested per persona ============
//
// A first-time reader chooses how to begin instead of being pushed one way.
// Every one of the 750 personas (5 backgrounds x 5 learning styles x 5 community
// preferences x 6 seasons) gets three of the six suggested, scored from all four
// answers, each with a one-line reason. The other three stay one tap away.

import type { CommunityPreference, CurrentSeason, LearningStyle, SpiritualBackground } from '@/types/onboarding';
import { getPersonaName } from '@/lib/personaNames';

export type StartId = 'deep-dive' | 'plan' | 'anywhere' | 'guided-study' | 'rhythm' | 'sophia';

export interface StartingPoint {
  id: StartId;
  title: string;
  description: string;
}

/** In the order they're listed when not suggested */
export const STARTING_POINTS: StartingPoint[] = [
  { id: 'deep-dive', title: 'Go deeper in a familiar passage', description: 'Sophia walks you slowly through a passage you know, and shows you what’s been there all along.' },
  { id: 'plan', title: 'Read through the Bible', description: 'A reading plan through the whole Bible, a few chapters a day, at your own pace.' },
  { id: 'anywhere', title: 'Start wherever you want', description: 'Open the Bible to any book or chapter and read.' },
  { id: 'guided-study', title: 'Follow a guided study', description: 'SOAP, Inductive, Lectio Divina and more: a passage, step by step, beside the text.' },
  { id: 'rhythm', title: 'Choose your daily practices', description: 'A few simple ways to spend time with God each day: prayer, gratitude, an evening look back.' },
  { id: 'sophia', title: 'Talk with Sophia', description: 'Bring a question, a doubt, or whatever’s on your heart. No pressure, just conversation.' },
];

export const getStartingPoint = (id: StartId) => STARTING_POINTS.find(p => p.id === id)!;

export interface PersonaAnswers {
  background: SpiritualBackground;
  learning: LearningStyle;
  community: CommunityPreference;
  season: CurrentSeason;
  /** Answers they skipped ("I'll personalize later"): filled with a default, but never claimed about them */
  missing?: PersonaQuestion[];
}

export type PersonaQuestion = 'background' | 'learning' | 'community' | 'season';

/** Did they answer all four welcome questions? (Only then is there a persona to describe) */
export const answeredAll = (a: PersonaAnswers) => !a.missing?.length;

type Points = Partial<Record<StartId, [points: number, reason: string]>>;

// What each answer suggests, and why (the reason shows under a suggestion)
const BY_BACKGROUND: Record<SpiritualBackground, Points> = {
  new_to_faith: {
    sophia: [3, 'Somewhere to ask anything, as you’re starting out'],
    rhythm: [2, 'Small daily habits are a good first step in faith'],
    plan: [2, 'A plan gives you a clear next step each day'],
    'deep-dive': [1, 'A good way to see how a passage fits together'],
  },
  exploring_faith: {
    sophia: [3, 'Your questions are welcome, and you can ask them here'],
    'deep-dive': [2, 'See for yourself what a well-known passage actually says'],
    anywhere: [1, 'Look around at your own pace'],
  },
  believer_going_deeper: {
    'deep-dive': [3, 'Fresh eyes on passages you already know'],
    'guided-study': [2, 'A study method to slow down and go deeper'],
    plan: [1, 'Read the whole story again, start to finish'],
  },
  pastor_leader: {
    'guided-study': [3, 'Study methods you can use and teach'],
    'deep-dive': [2, 'New angles on passages you preach and teach'],
    rhythm: [2, 'Time with God for your own soul, not just for others'],
  },
  seminary_student: {
    'guided-study': [3, 'Structured study, with the original languages close by'],
    'deep-dive': [2, 'Close reading with cross-references and context'],
    anywhere: [1, 'Go straight to the text you’re studying'],
  },
};

const BY_LEARNING: Record<LearningStyle, Points> = {
  reading_reflection: {
    plan: [2, 'You learn by reading and reflecting'],
    rhythm: [1, 'Quiet daily reflection suits how you learn'],
  },
  visual_learner: {
    'deep-dive': [2, 'You learn visually, and the passage is drawn out on the page'],
    anywhere: [1, 'Explore the Bible your own way'],
  },
  conversation_discussion: {
    sophia: [3, 'You learn by talking things through'],
  },
  hands_on_interactive: {
    'guided-study': [2, 'You learn by doing, step by step'],
    rhythm: [1, 'Practices you can put into action each day'],
  },
  connections_patterns: {
    'deep-dive': [2, 'You love seeing how Scripture connects'],
    'guided-study': [1, 'Trace a word or theme across the Bible'],
  },
};

const BY_COMMUNITY: Record<CommunityPreference, Points> = {
  individual_study: {
    plan: [1, 'Something steady to do on your own'],
    anywhere: [1, 'Study on your own, wherever you like'],
  },
  small_group: {
    'guided-study': [1, 'Methods that work well in a small group too'],
  },
  group_leader: {
    'guided-study': [2, 'Methods you can lead others through'],
  },
  seeking_community: {
    sophia: [1, 'Someone to talk with while you find your people'],
    rhythm: [1, 'Steady habits while you look for community'],
  },
  both_personal_group: {},
};

const BY_SEASON: Record<CurrentSeason, Points> = {
  deeper_relationship: {
    rhythm: [3, 'You want a closer relationship with God, and daily time with Him builds it'],
    sophia: [1, 'Someone to reflect with along the way'],
  },
  questions_doubts: {
    sophia: [3, 'You have questions, and this is a safe place to ask them'],
    'deep-dive': [1, 'Look closely at what the text really says'],
  },
  difficult_situation: {
    rhythm: [2, 'In a hard season, small daily moments with God help'],
    sophia: [2, 'Someone to talk with when things are hard'],
  },
  ministry_preparation: {
    'guided-study': [2, 'Good preparation for ministry'],
    plan: [1, 'Know the whole Bible, start to finish'],
  },
  understand_bible: {
    plan: [2, 'You want to understand the Bible, and reading it through helps'],
    'deep-dive': [1, 'See how a passage fits together'],
    'guided-study': [1, 'Methods that help you understand a passage'],
  },
  spiritual_growth: {
    rhythm: [2, 'You want to grow, and daily practices help'],
    plan: [1, 'Steady growth through Scripture'],
  },
};

/** Breaks ties in a steady way: the order that suits most people first */
const TIE_ORDER: StartId[] = ['deep-dive', 'sophia', 'rhythm', 'plan', 'guided-study', 'anywhere'];

export interface Suggestion {
  id: StartId;
  /** Why it suits them (their strongest reason) */
  reason: string;
}

/**
 * The starting points that suit this persona best, strongest first (three by default). Only the
 * answers they actually gave count, so a reason never claims something they didn't say; with none
 * given, each suggestion is simply described.
 */
export function suggestedStarts(answers: PersonaAnswers, count = 3): Suggestion[] {
  const score: Record<StartId, number> = { 'deep-dive': 0, plan: 0, anywhere: 0, 'guided-study': 0, rhythm: 0, sophia: 0 };
  const best: Partial<Record<StartId, [number, string]>> = {};
  const skipped = new Set(answers.missing ?? []);
  const given: Points[] = [
    skipped.has('background') ? {} : BY_BACKGROUND[answers.background],
    skipped.has('learning') ? {} : BY_LEARNING[answers.learning],
    skipped.has('community') ? {} : BY_COMMUNITY[answers.community],
    skipped.has('season') ? {} : BY_SEASON[answers.season],
  ];
  for (const points of given) {
    for (const [id, [pts, reason]] of Object.entries(points) as [StartId, [number, string]][]) {
      score[id] += pts;
      if (!best[id] || pts > best[id]![0]) best[id] = [pts, reason];
    }
  }
  return [...TIE_ORDER]
    .sort((a, b) => score[b] - score[a] || TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b))
    .slice(0, count)
    .map(id => ({ id, reason: best[id]?.[1] ?? getStartingPoint(id).description }));
}

// ============ Understanding your persona ============

const BACKGROUND_TEXT: Record<SpiritualBackground, [answer: string, meaning: string]> = {
  new_to_faith: ['You’re new to faith and the Bible', 'Everything here starts simply: no assumed knowledge, and no question too basic.'],
  exploring_faith: ['You’re exploring faith', 'Your questions are welcome. You’ll find honest answers from Scripture, at your own pace.'],
  believer_going_deeper: ['You’ve walked with God for years and want to go deeper', 'Expect fresh eyes on familiar passages, and studies that slow you down.'],
  pastor_leader: ['You lead others in ministry', 'Tools for preparing and teaching, and space for your own soul too.'],
  seminary_student: ['You’re studying theology', 'Original languages, context and cross-references are close at hand.'],
};

const LEARNING_TEXT: Record<LearningStyle, string> = {
  reading_reflection: 'You learn best by reading and reflecting',
  visual_learner: 'You learn best by seeing',
  conversation_discussion: 'You learn best by talking things through',
  hands_on_interactive: 'You learn best by doing',
  connections_patterns: 'You learn best by seeing how things connect',
};

const COMMUNITY_TEXT: Record<CommunityPreference, string> = {
  individual_study: 'You like to study on your own',
  small_group: 'You study with a small group',
  group_leader: 'You lead a group',
  seeking_community: 'You’re looking for community',
  both_personal_group: 'You study on your own and with others',
};

const SEASON_TEXT: Record<CurrentSeason, string> = {
  deeper_relationship: 'You want a closer relationship with God',
  questions_doubts: 'You’re working through questions or doubts',
  difficult_situation: 'You’re in a hard season',
  ministry_preparation: 'You’re preparing for ministry',
  understand_bible: 'You want to understand the Bible better',
  spiritual_growth: 'You want to keep growing',
};

/** What each answer changes about how the app meets them */
const LEARNING_INSIGHT: Record<LearningStyle, string> = {
  reading_reflection: 'Passages come with room to pause: reflection questions, journaling, and a quiet reading view.',
  visual_learner: 'Maps, timelines and your constellation help you see where a passage sits and what it shows of God.',
  conversation_discussion: 'Sophia is your study partner. Ask it anything, right in the middle of a passage, and think out loud.',
  hands_on_interactive: 'Guided studies and daily practices give you something to do with what you read.',
  connections_patterns: 'Cross-references and themes trace how one passage echoes across the whole of Scripture.',
};

const COMMUNITY_INSIGHT: Record<CommunityPreference, string> = {
  individual_study: 'Everything works on your own, at your pace. Nothing here needs a group.',
  small_group: 'Studies come with discussion questions you can carry into your group.',
  group_leader: 'Context and ready-made discussion questions help you lead with confidence.',
  seeking_community: 'As you go, you’ll find ways to share what you’re learning with others reading too.',
  both_personal_group: 'Time alone with God, plus questions worth bringing to the people you study with.',
};

const SEASON_INSIGHT: Record<CurrentSeason, string> = {
  deeper_relationship: 'Your practices and your constellation keep your attention on knowing God Himself, not just facts about Him.',
  questions_doubts: 'Hard questions get honest answers from Scripture, and no one will rush you past them.',
  difficult_situation: 'Psalms of lament, words of comfort and a gentler pace. Sophia leads with presence, not advice.',
  ministry_preparation: 'Deeper study tools, original languages and help preparing to teach.',
  understand_bible: 'Context, the big story and how each book fits, so the Bible starts to make sense as a whole.',
  spiritual_growth: 'Steady daily practices and fresh passages, so growth keeps happening week by week.',
};

const BACKGROUND_INSIGHT: Record<SpiritualBackground, [strength: string, invitation: string, insight: string]> = {
  new_to_faith: [
    'You come with fresh eyes. Things others skim past can still surprise you.',
    'Start small and steady. A few verses a day go further than a long read once a week.',
    'Plain-language explanations, and the big story of the Bible before the details.',
  ],
  exploring_faith: [
    'You ask honest questions, and that’s where real understanding begins.',
    'Let your questions lead you into the text itself, not just around it. Jesus welcomed honest seekers.',
    'No assumptions about what you believe. You can look at what Scripture says and decide for yourself.',
  ],
  believer_going_deeper: [
    'You know the story well, so you can see its threads and its depths.',
    'Familiar passages can go quiet. Slow down and read them as if for the first time.',
    'Fewer basics, more depth: word studies, context and how a passage points to Christ.',
  ],
  pastor_leader: [
    'You carry Scripture to others and know how much it matters.',
    'It’s easy to read only to prepare. Keep some time with God that’s just for you.',
    'Tools for preparing and teaching, alongside space for your own soul.',
  ],
  seminary_student: [
    'You bring tools most readers don’t have: languages, history and theology.',
    'Let study turn into worship. Knowing about God is meant to lead to knowing Him.',
    'Original languages, scholarly context and cross-references are close at hand.',
  ],
};

// ---- The profile summary: their four answers, told as one short paragraph ----

const BACKGROUND_SUMMARY: Record<SpiritualBackground, string> = {
  new_to_faith: 'You’re new to faith',
  exploring_faith: 'You’re exploring faith',
  believer_going_deeper: 'You’ve walked with God for years',
  pastor_leader: 'You lead others in ministry',
  seminary_student: 'You’re studying theology',
};

const LEARNING_FOCUS: Record<LearningStyle, string> = {
  reading_reflection: 'unhurried reading and reflection',
  visual_learner: 'maps, timelines and seeing the bigger picture',
  conversation_discussion: 'conversations with Sophia',
  hands_on_interactive: 'guided studies and daily practices',
  connections_patterns: 'tracing themes across Scripture',
};

const SEASON_FOCUS: Record<CurrentSeason, string> = {
  deeper_relationship: 'drawing closer to God Himself',
  questions_doubts: 'finding honest answers',
  difficult_situation: 'finding comfort and His nearness',
  ministry_preparation: 'preparing to serve others',
  understand_bible: 'seeing how the whole Bible fits together',
  spiritual_growth: 'steady, ongoing growth',
};

const lower = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

function profileSummary(a: PersonaAnswers) {
  return [
    `${BACKGROUND_SUMMARY[a.background]}, and ${lower(LEARNING_TEXT[a.learning])}.`,
    `${COMMUNITY_TEXT[a.community]}, and right now ${lower(SEASON_TEXT[a.season])}.`,
    `So your time here leans on ${LEARNING_FOCUS[a.learning]}, with a focus on ${SEASON_FOCUS[a.season]}.`,
  ].join(' ');
}

/** A verse for the season they’re in */
const SEASON_VERSE: Record<CurrentSeason, { text: string; ref: string }> = {
  deeper_relationship: { text: 'Draw near to God, and he will draw near to you.', ref: 'James 4:8' },
  questions_doubts: { text: 'I believe; help my unbelief!', ref: 'Mark 9:24' },
  difficult_situation: { text: 'The LORD is near to the brokenhearted and saves the crushed in spirit.', ref: 'Psalm 34:18' },
  ministry_preparation: { text: 'Do your best to present yourself to God as one approved, a worker who has no need to be ashamed, rightly handling the word of truth.', ref: '2 Timothy 2:15' },
  understand_bible: { text: 'Your word is a lamp to my feet and a light to my path.', ref: 'Psalm 119:105' },
  spiritual_growth: { text: 'Grow in the grace and knowledge of our Lord and Savior Jesus Christ.', ref: '2 Peter 3:18' },
};

export interface PersonaProfile {
  /** "The Holistic Veteran" */
  name: string;
  /** Their four answers, in plain words, and what each one changes here */
  answers: { label: string; text: string; insight: string }[];
  /** Their four answers as one short paragraph */
  summary: string;
  /** What people in their place often bring */
  strength: string;
  /** A gentle invitation for where they are */
  invitation: string;
  /** A verse for their season */
  verse: { text: string; ref: string };
  /** What that means for how the app meets them */
  meaning: string;
}

export function describePersona(a: PersonaAnswers): PersonaProfile {
  const [bgText, meaning] = BACKGROUND_TEXT[a.background];
  return {
    name: getPersonaName(a.background, a.learning, a.community, a.season),
    answers: [
      { label: 'Where you are', text: bgText, insight: BACKGROUND_INSIGHT[a.background][2] },
      { label: 'How you learn', text: LEARNING_TEXT[a.learning], insight: LEARNING_INSIGHT[a.learning] },
      { label: 'Community', text: COMMUNITY_TEXT[a.community], insight: COMMUNITY_INSIGHT[a.community] },
      { label: 'This season', text: SEASON_TEXT[a.season], insight: SEASON_INSIGHT[a.season] },
    ],
    meaning,
    summary: profileSummary(a),
    strength: BACKGROUND_INSIGHT[a.background][0],
    invitation: BACKGROUND_INSIGHT[a.background][1],
    verse: SEASON_VERSE[a.season],
  };
}

// ============ From saved quiz answers ============

const ONE = <T extends string>(value: string | null | undefined, options: readonly T[], fallback: T): T =>
  value && (options as readonly string[]).includes(value) ? (value as T) : fallback;

const isOneOf = (value: string | null | undefined, options: readonly string[]) => !!value && options.includes(value);

/** Their answers from the quiz (missing ones fall back to the most common choice, and are listed as missing) */
export function answersFrom(quiz: { spiritualBackground?: string | null; learningStyle?: string | null; communityPreference?: string | null; currentSeason?: string | null }): PersonaAnswers {
  const missing = (
    [
      ['background', quiz.spiritualBackground, ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student']],
      ['learning', quiz.learningStyle, ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns']],
      ['community', quiz.communityPreference, ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group']],
      ['season', quiz.currentSeason, ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth']],
    ] as const
  )
    .filter(([, value, options]) => !isOneOf(value, options))
    .map(([q]) => q as PersonaQuestion);
  return {
    ...(missing.length ? { missing } : {}),
    background: ONE(quiz.spiritualBackground, ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student'] as const, 'new_to_faith'),
    learning: ONE(quiz.learningStyle, ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns'] as const, 'reading_reflection'),
    community: ONE(quiz.communityPreference, ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group'] as const, 'both_personal_group'),
    season: ONE(quiz.currentSeason, ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth'] as const, 'spiritual_growth'),
  };
}
