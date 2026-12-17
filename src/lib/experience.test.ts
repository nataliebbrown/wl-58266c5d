import { describe, expect, it } from 'vitest';
import { experienceFor } from './experience';
import { getPractice } from './today/practices';
import { BREATHE_IDS, COMFORT, QUESTIONS } from './home/comfort';
import { MEDITATION_CATALOG } from './meditation/catalog';

const B = ['new_to_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student', 'exploring_faith'];
const L = ['reading_reflection', 'visual_learner', 'conversation_discussion', 'hands_on_interactive', 'connections_patterns'];
const C = ['individual_study', 'small_group', 'group_leader', 'seeking_community', 'both_personal_group'];
const S = ['deeper_relationship', 'questions_doubts', 'difficult_situation', 'ministry_preparation', 'understand_bible', 'spiritual_growth'];
const ALL = B.flatMap(b => L.flatMap(l => C.flatMap(c => S.map(s => ({ spiritualBackground: b, learningStyle: l, communityPreference: c, currentSeason: s })))));

describe('experience', () => {
  it('gives all 750 personas a complete experience', () => {
    expect(ALL).toHaveLength(750);
    for (const q of ALL) {
      const x = experienceFor(q);
      expect(new Set(x.home.order).size).toBe(x.home.order.length);
      expect(x.sophiaNotes.length).toBeGreaterThan(0);
    }
  });

  it("a hard season's tone wins over every other answer", () => {
    for (const q of ALL.filter(q => q.currentSeason === 'difficult_situation')) {
      const x = experienceFor(q);
      expect(x.gentle).toBe(true);
      expect(x.home.order[0]).toBe('breathe');
      expect(x.home.order).not.toContain('week');
      expect(x.prayer.variant).toBe('hard-days');
      expect(x.bible.teachingAudioFirst).toBe(false);
    }
  });

  it('explorers get plain words, no assumed faith, and prayer only when they ask', () => {
    const x = experienceFor({ spiritualBackground: 'exploring_faith', learningStyle: 'reading_reflection', communityPreference: 'individual_study', currentSeason: 'questions_doubts' });
    expect(x).toMatchObject({ plainWords: true, assumesFaith: false, doubting: true, prayer: { defaultReminder: 'ask', variant: 'doubt' } });
  });

  it('every persona starts with real practices, and the hard-day verses are in the catalog', () => {
    for (const q of ALL) expect(experienceFor(q).rhythm.every(id => !!getPractice(id))).toBe(true);
    const ids = new Set(MEDITATION_CATALOG.flatMap(c => c.verses.map(v => v.id)));
    expect(BREATHE_IDS.every(id => ids.has(id))).toBe(true);
    expect(COMFORT.length).toBeGreaterThan(5);
    expect(QUESTIONS.length).toBeGreaterThan(5);
  });

  it('missing answers fall back to a sensible default', () => {
    const x = experienceFor({ spiritualBackground: null, learningStyle: null, communityPreference: null, currentSeason: null });
    expect(x).toMatchObject({ gentle: false, depth: 'standard', format: 'text', sharing: 'quiet' });
  });
});
