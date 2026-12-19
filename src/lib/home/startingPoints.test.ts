import { describe, expect, it } from 'vitest';
import { STARTING_POINTS, answeredAll, answersFrom, describePersona, suggestedStarts, type PersonaAnswers, type StartId } from './startingPoints';

const BACKGROUNDS = ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student'] as const;
const LEARNING = ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns'] as const;
const COMMUNITY = ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group'] as const;
const SEASONS = ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth'] as const;

const ALL: PersonaAnswers[] = BACKGROUNDS.flatMap(background =>
  LEARNING.flatMap(learning => COMMUNITY.flatMap(community => SEASONS.map(season => ({ background, learning, community, season }))))
);

describe('where to begin', () => {
  it('covers all 750 personas, each with three different starting points and a reason for each', () => {
    expect(ALL).toHaveLength(750);
    const ids = new Set(STARTING_POINTS.map(p => p.id));
    for (const a of ALL) {
      const s = suggestedStarts(a);
      expect(s).toHaveLength(3);
      expect(new Set(s.map(x => x.id)).size).toBe(3);
      s.forEach(x => {
        expect(ids.has(x.id)).toBe(true);
        expect(x.reason.length).toBeGreaterThan(0);
      });
    }
  });

  it('suggests every starting point to someone', () => {
    const seen = new Set<StartId>();
    ALL.forEach(a => suggestedStarts(a).forEach(s => seen.add(s.id)));
    expect([...seen].sort()).toEqual(STARTING_POINTS.map(p => p.id).sort());
  });

  it('fits the persona', () => {
    const ids = (a: PersonaAnswers) => suggestedStarts(a).map(s => s.id);
    // The Holistic Veteran: going deeper, reads, both alone and with others, wants to grow
    expect(ids({ background: 'believer_going_deeper', learning: 'reading_reflection', community: 'both_personal_group', season: 'spiritual_growth' })).toContain('deep-dive');
    // Talkers with doubts: Sophia first
    expect(ids({ background: 'exploring_faith', learning: 'conversation_discussion', community: 'individual_study', season: 'questions_doubts' })[0]).toBe('sophia');
    // A seminary student who leads a group: a guided study
    expect(ids({ background: 'seminary_student', learning: 'connections_patterns', community: 'group_leader', season: 'ministry_preparation' })).toContain('guided-study');
    // In a hard season: daily rhythm and someone to talk to
    const hard = ids({ background: 'new_to_faith', learning: 'reading_reflection', community: 'seeking_community', season: 'difficult_situation' });
    expect(hard).toContain('rhythm');
    expect(hard).toContain('sophia');
  });

  it('explains a persona in plain words', () => {
    const p = describePersona(answersFrom({ spiritualBackground: 'believer_going_deeper', learningStyle: 'reading_reflection', communityPreference: 'both_personal_group', currentSeason: 'spiritual_growth' }));
    expect(p.name).toBe('The Holistic Veteran');
    expect(p.answers).toHaveLength(4);
    expect(p.meaning.length).toBeGreaterThan(0);
  });

  it('falls back sensibly when answers are missing', () => {
    expect(suggestedStarts(answersFrom({}))).toHaveLength(3);
  });

  it('never claims answers they skipped', () => {
    // Skipped every question: no reasons about them, just what each one is
    const none = answersFrom({});
    expect(answeredAll(none)).toBe(false);
    const s = suggestedStarts(none, 4);
    expect(s).toHaveLength(4);
    s.forEach(x => expect(x.reason).toBe(STARTING_POINTS.find(p => p.id === x.id)!.description));
    // Only the background given: no reason drawn from the learning, community or season defaults
    const some = answersFrom({ spiritualBackground: 'believer_going_deeper' });
    expect(some.missing).toEqual(['learning', 'community', 'season']);
    const reasons = suggestedStarts(some, 4).map(x => x.reason).join(' ');
    expect(reasons).not.toMatch(/You learn|You want|You study|on your own/);
    // All four given: a persona
    expect(answeredAll(answersFrom({ spiritualBackground: 'pastor_leader', learningStyle: 'visual_learner', communityPreference: 'small_group', currentSeason: 'understand_bible' }))).toBe(true);
  });
});
