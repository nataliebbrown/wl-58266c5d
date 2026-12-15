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
  { id: 'rhythm', title: 'Build a daily rhythm', description: 'A few simple ways to spend time with God each day: prayer, gratitude, an evening look back.' },
  { id: 'sophia', title: 'Talk with Sophia', description: 'Bring a question, a doubt, or whatever’s on your heart. No pressure, just conversation.' },
];

export const getStartingPoint = (id: StartId) => STARTING_POINTS.find(p => p.id === id)!;

export interface PersonaAnswers {
  background: SpiritualBackground;
  learning: LearningStyle;
  community: CommunityPreference;
  season: CurrentSeason;
}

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

/** The three starting points that suit this persona best, strongest first */
export function suggestedStarts(answers: PersonaAnswers): Suggestion[] {
  const score: Record<StartId, number> = { 'deep-dive': 0, plan: 0, anywhere: 0, 'guided-study': 0, rhythm: 0, sophia: 0 };
  const best: Partial<Record<StartId, [number, string]>> = {};
  for (const points of [BY_BACKGROUND[answers.background], BY_LEARNING[answers.learning], BY_COMMUNITY[answers.community], BY_SEASON[answers.season]]) {
    for (const [id, [pts, reason]] of Object.entries(points) as [StartId, [number, string]][]) {
      score[id] += pts;
      if (!best[id] || pts > best[id]![0]) best[id] = [pts, reason];
    }
  }
  return [...TIE_ORDER]
    .sort((a, b) => score[b] - score[a] || TIE_ORDER.indexOf(a) - TIE_ORDER.indexOf(b))
    .slice(0, 3)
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

export interface PersonaProfile {
  /** "The Holistic Veteran" */
  name: string;
  /** Their four answers, in plain words */
  answers: { label: string; text: string }[];
  /** What that means for how the app meets them */
  meaning: string;
}

export function describePersona(a: PersonaAnswers): PersonaProfile {
  const [bgText, meaning] = BACKGROUND_TEXT[a.background];
  return {
    name: getPersonaName(a.background, a.learning, a.community, a.season),
    answers: [
      { label: 'Where you are', text: bgText },
      { label: 'How you learn', text: LEARNING_TEXT[a.learning] },
      { label: 'Community', text: COMMUNITY_TEXT[a.community] },
      { label: 'This season', text: SEASON_TEXT[a.season] },
    ],
    meaning,
  };
}

// ============ From saved quiz answers ============

const ONE = <T extends string>(value: string | null | undefined, options: readonly T[], fallback: T): T =>
  value && (options as readonly string[]).includes(value) ? (value as T) : fallback;

/** Their answers from the quiz (missing ones fall back to the most common choice) */
export function answersFrom(quiz: { spiritualBackground?: string | null; learningStyle?: string | null; communityPreference?: string | null; currentSeason?: string | null }): PersonaAnswers {
  return {
    background: ONE(quiz.spiritualBackground, ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student'] as const, 'new_to_faith'),
    learning: ONE(quiz.learningStyle, ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns'] as const, 'reading_reflection'),
    community: ONE(quiz.communityPreference, ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group'] as const, 'both_personal_group'),
    season: ONE(quiz.currentSeason, ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth'] as const, 'spiritual_growth'),
  };
}
