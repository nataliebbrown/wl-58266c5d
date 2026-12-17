// ============ Your experience: the four quiz answers as dials ============
//
// Every one of the 750 personas is four answers, and each answer turns one dial:
//   - background (Q1) sets depth and vocabulary
//   - learning style (Q2) picks the default format
//   - community (Q3) decides what's shared
//   - season (Q4) sets the tone, and wins when dials disagree
// When they conflict: season's tone, then background's depth, then style's format, then community.
// Features read what they need from experienceFor(); nothing else looks at the raw answers.

import { useEffect, useState } from 'react';
import { getQuizData, type QuizData } from '@/lib/onboardingState';
import type { CommunityPreference, CurrentSeason, LearningStyle, SpiritualBackground } from '@/types/onboarding';

export type Format = 'text' | 'visual' | 'talk' | 'hands-on' | 'patterns';
export type Depth = 'plain' | 'standard' | 'deep' | 'academic';
export type Sharing = 'quiet' | 'group' | 'lead' | 'seeking' | 'both';
/** Which written prayer the pause before Scripture offers */
export type PrayerVariant = 'standard' | 'hard-days' | 'doubt' | 'exploring';
/** Home's optional cards, in the order they're shown */
export type HomeCard = 'breathe' | 'study' | 'continue' | 'timewalk' | 'constellation' | 'week' | 'journal' | 'deeper' | 'lead' | 'community';

export interface Experience {
  background: SpiritualBackground | null;
  style: LearningStyle | null;
  community: CommunityPreference | null;
  season: CurrentSeason | null;

  /** A hard season: no counts or progress bars, shorter and gentler readings, comfort first */
  gentle: boolean;
  /** Questions or doubts: honest questions welcomed, lament and evidence offered */
  doubting: boolean;
  /** Vocabulary and depth (new readers and explorers get plain words) */
  depth: Depth;
  /** Terms a newcomer might not know are explained where they appear */
  plainWords: boolean;
  /** Wording may assume faith ("worship", "your walk with God"); not for explorers */
  assumesFaith: boolean;

  format: Format;
  sharing: Sharing;

  prayer: { variant: PrayerVariant; defaultReminder: 'daily' | 'ask'; openWritten: boolean };
  home: { order: HomeCard[]; breatheFirst: boolean };
  bible: {
    /** Behind the Text starts with Sophia speaking (rather than reading it yourself) */
    teachingAudioFirst: boolean;
    /** The original-language words are shown open */
    originalOpen: boolean;
    /** Show where a passage happens on a map */
    showMap: boolean;
    /** After each teaching step: questions to bring to a group */
    groupQuestions: boolean;
    /** "Teach this": an outline for a sermon or lesson */
    teachOutline: boolean;
    /** The study panel's first view in study mode */
    studyTab: 'tools' | 'original' | 'places' | 'threads' | 'sophia' | 'guided';
    /** Guided study methods to suggest first */
    methodsFirst: string[];
  };
  learn: {
    /** A lesson's tabs after "Lesson", in order */
    tabs: ('reflection' | 'exercises' | 'resources' | 'journal')[];
  };
  timewalk: {
    /** The era TimeWalk opens on (when nothing else asks for one) */
    era: string | null;
    /** The tab it opens on: evidence first for explorers and doubters */
    tab: 'timeline' | 'finds';
  };
  journal: {
    /** Page templates offered with "New" (leaders: sermon notes, a pastoral conversation) */
    templates: ('sermon' | 'care')[];
    /** Offer sharing (the share button); kept out of the way for those who study alone */
    share: boolean;
  };
  /** The day's reading when there's no plan: a passage to rest in, or one that asks honest questions */
  dailyPassage: 'comfort' | 'questions' | null;
  /** The rhythm they start with (until they choose their own) */
  rhythm: string[];
  /** The reading plan to suggest */
  plan: 'canonical' | 'chronological';
  /** How Sophia speaks to them (added to her instructions in every conversation) */
  sophiaNotes: string[];
}

const DEPTH: Record<SpiritualBackground, Depth> = {
  new_to_faith: 'plain',
  exploring_faith: 'plain',
  believer_going_deeper: 'deep',
  pastor_leader: 'deep',
  seminary_student: 'academic',
};

const FORMAT: Record<LearningStyle, Format> = {
  reading_reflection: 'text',
  visual_learner: 'visual',
  conversation_discussion: 'talk',
  hands_on_interactive: 'hands-on',
  connections_patterns: 'patterns',
};

const SHARING: Record<CommunityPreference, Sharing> = {
  individual_study: 'quiet',
  small_group: 'group',
  group_leader: 'lead',
  seeking_community: 'seeking',
  both_personal_group: 'both',
};

/** Home's cards, by format (the most useful first); the journal and week stay near the end */
const HOME_ORDER: Record<Format, HomeCard[]> = {
  text: ['study', 'continue', 'journal', 'constellation', 'timewalk', 'week'],
  visual: ['study', 'timewalk', 'continue', 'constellation', 'week', 'journal'],
  talk: ['study', 'continue', 'constellation', 'timewalk', 'journal', 'week'],
  'hands-on': ['study', 'continue', 'breathe', 'timewalk', 'week', 'constellation', 'journal'],
  patterns: ['study', 'constellation', 'continue', 'timewalk', 'week', 'journal'],
};

const asType = <T extends string>(v: string | null | undefined, all: readonly T[]): T | null => (v && (all as readonly string[]).includes(v) ? (v as T) : null);
const BACKGROUNDS = ['new_to_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student', 'exploring_faith'] as const;
const STYLES = ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns'] as const;
const COMMUNITIES = ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group'] as const;
const SEASONS = ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth'] as const;

export function experienceFor(quiz: Pick<QuizData, 'spiritualBackground' | 'learningStyle' | 'communityPreference' | 'currentSeason'>): Experience {
  const background = asType(quiz.spiritualBackground, BACKGROUNDS);
  const style = asType(quiz.learningStyle, STYLES);
  const community = asType(quiz.communityPreference, COMMUNITIES);
  const season = asType(quiz.currentSeason, SEASONS);

  const gentle = season === 'difficult_situation';
  const doubting = season === 'questions_doubts';
  const exploring = background === 'exploring_faith';
  const depth = background ? DEPTH[background] : 'standard';
  const format = style ? FORMAT[style] : 'text';
  const sharing = community ? SHARING[community] : 'quiet';
  const leads = sharing === 'lead' || background === 'pastor_leader' || season === 'ministry_preparation';

  // Season's tone wins: a hard season keeps Home quiet whatever the format
  const order = [...HOME_ORDER[format]];
  // Leaders: this week's passage to prepare; those seeking community: a way toward it
  if (sharing === 'lead' && !gentle) order.unshift('lead');
  if (sharing === 'seeking' && !gentle) order.splice(order.indexOf('continue') + 1, 0, 'community');
  // Visual learners wanting to understand the Bible: TimeWalk is the way in
  if (format === 'visual' && season === 'understand_bible') order.splice(0, order.length, 'timewalk', ...order.filter(c => c !== 'timewalk'));
  // Long-time believers: a way further in (Threads and Pattern Explorer), after their reading
  if (depth === 'deep' || depth === 'academic') order.splice(order.indexOf('continue') + 1, 0, 'deeper');
  const home = { order: gentle ? (['breathe', ...order.filter(c => c !== 'week' && c !== 'breathe')] as HomeCard[]) : order, breatheFirst: gentle };

  const notes: string[] = [];
  if (gentle) notes.push('They are walking through a difficult situation. Be especially gentle and unhurried. Listen first; comfort before teaching. Keep answers short. If they mention being unsafe or in crisis, point them to real help.');
  if (doubting) notes.push('They are working through questions or doubts. Welcome honest questions without rushing to tidy answers, acknowledge what is hard, and offer evidence and reasons where they help, never pressure.');
  if (exploring) notes.push('They are exploring faith. Do not assume they believe or pray; explain rather than presume, and invite rather than instruct.');
  if (depth === 'plain') notes.push('Use plain, everyday words. Explain any church or Bible term the first time you use it.');
  if (depth === 'academic') notes.push('They are studying theology: precise terms, original-language detail and scholarly positions (named fairly) are welcome.');
  if (depth === 'deep') notes.push(background === 'pastor_leader' ? 'They lead in ministry: go beneath the surface, and keep in mind they may teach this to others.' : 'They have known the Bible for years and want to go deeper: skip the basics and show what is beneath the surface.');
  if (season === 'deeper_relationship') notes.push('They want a deeper relationship with God: keep pointing past information to knowing Him, and invite prayer.');
  if (season === 'understand_bible') notes.push('They want to understand the Bible better: give context (who, when, why) and show how the passage fits the whole story.');
  if (season === 'spiritual_growth') notes.push('They are pursuing growth and formation: connect what they read to practices and daily life.');
  if (season === 'ministry_preparation') notes.push('They are preparing for ministry or leadership: help them think about how to teach and shepherd others with this.');
  if (format === 'text') notes.push('They learn by reading and reflecting: give them something worth sitting with, and room to think.');
  if (format === 'visual') notes.push('They learn visually: use word pictures, places and images, and mention maps or TimeWalk when it helps.');
  if (format === 'talk') notes.push('They learn through conversation: ask a good question back and keep it a dialogue.');
  if (format === 'hands-on') notes.push('They learn by doing: suggest one small thing to try.');
  if (format === 'patterns') notes.push('They love connections: point out where a theme or word runs through Scripture.');
  if (sharing === 'seeking') notes.push('They are looking for spiritual community: when it fits, encourage them gently toward a local church and the people God has put around them.');
  if (sharing === 'group' || sharing === 'lead') notes.push(sharing === 'lead' ? 'They lead groups: when useful, offer discussion questions they could use.' : 'They are in a small group: when useful, suggest a question to bring to the group.');

  return {
    background,
    style,
    community,
    season,
    gentle,
    doubting,
    depth,
    plainWords: depth === 'plain',
    assumesFaith: !exploring,
    format,
    sharing,
    prayer: {
      variant: gentle ? 'hard-days' : doubting ? 'doubt' : exploring ? 'exploring' : 'standard',
      // Explorers aren't asked to pray every day; everyone else is invited once a day
      defaultReminder: exploring ? 'ask' : 'daily',
      openWritten: depth === 'plain' || gentle,
    },
    home,
    bible: {
      teachingAudioFirst: format === 'talk' && !gentle,
      originalOpen: depth === 'academic',
      showMap: format === 'visual',
      groupQuestions: sharing === 'group' || sharing === 'lead' || sharing === 'both',
      teachOutline: leads,
      // Depth first (a student opens on the original words), then format
      studyTab: depth === 'academic' ? 'original' : ({ text: 'tools', visual: 'places', talk: 'sophia', 'hands-on': 'guided', patterns: 'threads' } as const)[format],
      methodsFirst:
        depth === 'academic'
          ? format === 'patterns'
            ? ['word', 'inductive']
            : ['inductive', 'word']
          : ({ text: ['lectio', 'soap'], visual: ['character', 'inductive'], talk: ['discovery', 'soap'], 'hands-on': ['soap', 'discovery'], patterns: ['word', 'inductive'] } as const)[format].slice(),
    },
    timewalk: {
      era: depth === 'plain' && !doubting ? 'jesus' : null,
      tab: exploring || doubting ? 'finds' : 'timeline',
    },
    journal: { templates: background === 'pastor_leader' || leads ? ['sermon', 'care'] : [], share: sharing !== 'quiet' },
    dailyPassage: gentle ? 'comfort' : doubting ? 'questions' : null,
    // Season first (a hard season is gentlest), then an explorer's (nothing that assumes faith)
    rhythm: gentle
      ? ['scripture', 'meditate', 'pray', 'rest']
      : exploring
        ? ['scripture', 'gratitude', 'meditate']
        : season === 'deeper_relationship'
          ? ['scripture', 'pray', 'meditate', 'gratitude']
          : season === 'ministry_preparation'
            ? ['scripture', 'pray', 'study', 'serve']
            : season === 'understand_bible'
              ? ['scripture', 'study', 'pray', 'examen']
              : ['scripture', 'pray', 'gratitude', 'examen'],
    plan: season === 'understand_bible' || format === 'visual' || format === 'patterns' ? 'chronological' : 'canonical',
    learn: {
      tabs:
        format === 'hands-on'
          ? ['exercises', 'reflection', 'resources', 'journal']
          : format === 'text'
            ? ['reflection', 'journal', 'exercises', 'resources']
            : ['reflection', 'exercises', 'resources', 'journal'],
    },
    sophiaNotes: notes,
  };
}

export function getExperience(): Experience {
  return experienceFor(getQuizData());
}

/** The experience, kept up to date when the answers change (in Settings) */
export function useExperience(): Experience {
  const [x, setX] = useState(getExperience);
  useEffect(() => {
    const on = () => setX(getExperience());
    window.addEventListener('quiz:changed', on);
    return () => window.removeEventListener('quiz:changed', on);
  }, []);
  return x;
}
