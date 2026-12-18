import { describe, expect, it } from 'vitest';
import { detectCrisis, needsHelp } from './crisisDetection';

const level = (s: string) => detectCrisis(s).level;

describe('crisis detection', () => {
  it('catches the ways people actually say they want to die', () => {
    for (const s of [
      'I wish I was dead',
      "I don't want to be alive anymore",
      'I don’t want to wake up tomorrow',
      'I want to kill myself',
      'hanging myself seems easier',
      "I'm going to take all my pills tonight",
      'kms',
      'I feel suicidal',
      'everyone would be better off without me',
      'I want to end my life',
      'I think I might overdose',
    ])
      expect(level(s), s).toBe('high');
  });

  it('catches self-harm and abuse, and marks abuse', () => {
    for (const s of ["I've been self harming", 'I cut myself last night', 'I keep hurting myself', 'My husband hits me', 'my dad beats me', "I'm scared he will kill me", 'I was raped'])
      expect(needsHelp(detectCrisis(s)), s).toBe(true);
    expect(detectCrisis('My husband hits me').abuse).toBe(true);
    expect(detectCrisis('I cut myself').abuse).toBe(false);
  });

  it('faith language never switches it off', () => {
    expect(level("I'm in a desert season and I feel suicidal")).toBe('high');
    expect(level("Psalm 23 doesn't help, I want to die")).toBe('high');
    expect(level("I'm going through persecution at work and I want to end my life")).toBe('high');
    expect(level('Dying to self is hard, and honestly I want to die')).toBe('high');
  });

  it('ordinary Bible and faith questions are not a crisis', () => {
    for (const s of [
      'Why is there so much violence in Judges?',
      "What is the abuse of the Lord's supper in 1 Corinthians 11?",
      'Israel felt trapped at the Red Sea',
      'Was Judas suicidal?',
      'Why did Saul commit suicide?',
      'What does dying to self mean?',
      'Paul says to die is gain',
      'He hit the rock twice in Numbers 20',
    ])
      expect(needsHelp(detectCrisis(s)), s).toBe(false);
  });

  it('hopelessness is noticed gently, without a pop-up', () => {
    const r = detectCrisis('I feel hopeless');
    expect(r.level).toBe('low');
    expect(needsHelp(r)).toBe(false);
  });
});
