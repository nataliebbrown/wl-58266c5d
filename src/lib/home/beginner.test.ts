import { beforeEach, describe, expect, it } from 'vitest';
import { getPractice, getRhythm, saveRhythm } from '@/lib/today/practices';
import { createSession, saveSession } from '@/lib/studyMethods/sessions';
import { BEGINNER_PLANS, activeDayCount, beginnerPlanFor, daysWithUs, forPassage, graduateHome, isBeginner, isStepDone, lastDayOfStartHere, markAskedSophia, personaFor, recordVisitDay } from './beginner';

// A plain in-memory store, so the test doesn't depend on the runtime's localStorage
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  },
});

describe('beginner Home', () => {
  beforeEach(() => localStorage.clear());

  it('gives every persona three steps and a first reading', () => {
    for (const [id, plan] of Object.entries(BEGINNER_PLANS)) {
      expect(plan.steps, id).toHaveLength(3);
      expect(new Set(plan.steps.map(s => s.id)).size, id).toBe(3);
      plan.steps.forEach(s => {
        if (s.kind === 'practice') expect(getPractice(s.practiceId), id).toBeDefined();
      });
      expect(plan.firstReading.chapter, id).toBeGreaterThan(0);
    }
  });

  it('falls back to the default plan for unknown backgrounds', () => {
    expect(personaFor(null)).toBe('default');
    expect(personaFor('something_else')).toBe('default');
    expect(beginnerPlanFor('pastor_leader').title).toBe('For your own soul first');
  });

  it('checks off the Sophia step once they ask her something', () => {
    const step = BEGINNER_PLANS.new_to_faith.steps.find(s => s.kind === 'sophia')!;
    expect(isStepDone(step)).toBe(false);
    markAskedSophia();
    expect(isStepDone(step)).toBe(true);
  });

  it('starts everyone with the four daily practices, and moves the old two-practice starters up to four', () => {
    expect(getRhythm()).toEqual(['scripture', 'pray', 'gratitude', 'examen']);
    localStorage.setItem('wl-today-rhythm', JSON.stringify(['pray', 'scripture']));
    expect(getRhythm()).toEqual(['scripture', 'pray', 'gratitude', 'examen']);
    // A rhythm they chose themselves stays
    saveRhythm(['scripture', 'pray']);
    expect(getRhythm()).toEqual(['scripture', 'pray']);
  });

  it('graduates after three active days, or when they ask to', () => {
    expect(isBeginner()).toBe(true);
    const days = ['2026-01-01', '2026-01-02', '2026-01-03'].map((d, i) => ({ id: String(i), type: 'reading', at: `${d}T12:00:00`, label: 'x' }));
    localStorage.setItem('wl-activity-log', JSON.stringify(days));
    expect(activeDayCount()).toBe(3);
    expect(isBeginner()).toBe(false);
    localStorage.clear();
    graduateHome();
    expect(isBeginner()).toBe(false);
  });

  it('ties study steps to the passage in focus, in its own language', () => {
    const nt = forPassage(BEGINNER_PLANS.seminary_student, { book: 'Romans', chapter: 3 });
    expect(nt.steps.map(s => s.label)).toEqual(['Try an inductive study of Romans 3', 'Explore a Greek word in Romans 3', 'Save something God showed you']);
    const ot = forPassage(BEGINNER_PLANS.seminary_student, { book: 'Psalms', chapter: 23 });
    expect(ot.steps[1].label).toBe('Explore a Hebrew word in Psalm 23');
    // No placeholder left anywhere
    for (const plan of Object.values(BEGINNER_PLANS)) forPassage(plan, { book: 'John', chapter: 1 }).steps.forEach(s => expect(s.label + s.detail).not.toMatch(/[{}]/));
  });

  it('checks off a study only once it is really under way', () => {
    const [inductive, word] = forPassage(BEGINNER_PLANS.seminary_student, { book: 'Romans', chapter: 3 }).steps;
    // Opened, nothing done yet
    const s = createSession('inductive', { book: 'Romans', chapter: 3 });
    saveSession(s);
    const w = createSession('word', { book: 'Romans', chapter: 3 });
    saveSession(w);
    expect(isStepDone(inductive)).toBe(false);
    expect(isStepDone(word)).toBe(false);
    saveSession({ ...s, answers: { observe: 'God is just and the justifier' } });
    expect(isStepDone(inductive)).toBe(true);
    expect(isStepDone(word)).toBe(false);
    saveSession({ ...w, word: 'righteousness', original: { strong: 'G1343', word: 'δικαιοσύνη', translit: 'dikaiosynē', gloss: 'righteousness', verse: 21 } });
    expect(isStepDone(word)).toBe(true);
  });

  it('counts days they open Home too, says so on day two, and steps aside on day three', () => {
    recordVisitDay(new Date('2026-12-01T09:00:00'));
    recordVisitDay(new Date('2026-12-01T21:00:00'));
    expect(daysWithUs()).toBe(1);
    expect(lastDayOfStartHere()).toBe(false);
    recordVisitDay(new Date('2026-12-02T09:00:00'));
    expect(daysWithUs()).toBe(2);
    expect(lastDayOfStartHere()).toBe(true);
    expect(isBeginner()).toBe(true);
    recordVisitDay(new Date('2026-12-03T09:00:00'));
    expect(isBeginner()).toBe(false);
  });

  it('checks off a reading step only for that chapter', () => {
    const step = BEGINNER_PLANS.new_to_faith.steps.find(s => s.kind === 'read')!;
    const log = (refId: string) => localStorage.setItem('wl-activity-log', JSON.stringify([{ id: refId, type: 'reading', label: 'x', at: '2026-12-01T09:00:00', refId }]));
    log('read:Genesis:1:2026-12-01');
    expect(isStepDone(step)).toBe(false);
    log('read:John:1:2026-12-01');
    expect(isStepDone(step)).toBe(true);
  });
});
