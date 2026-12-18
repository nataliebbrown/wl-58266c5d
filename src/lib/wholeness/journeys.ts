// ============ Journeys: a few days or weeks with God ============
//
// Multi-day paths (stewardship, fasting, forgiveness, boundaries). Each day runs in the guided
// player: the day's teaching and passage, its steps, then "What did this show you about God?".
// Safety questions come before a journey (or a part of one) begins. They can stop at any time,
// without guilt. Progress is kept on this device.

import type { GuidedPractice, GuidedStep } from '@/lib/today/guided';
import type { Journey, JourneyDay, JourneyPart, SafetyScreen } from './types';
import { STEWARDSHIP } from './content/stewardship';
import { FASTING } from './content/fasting';
import { FORGIVENESS } from './content/forgiveness';
import { BOUNDARIES } from './content/boundaries';

export const JOURNEYS: Journey[] = [STEWARDSHIP, FORGIVENESS, ...FASTING, BOUNDARIES];
export const getJourney = (id: string) => JOURNEYS.find(j => j.id === id);

export interface JourneyProgress {
  startedAt: string;
  /** Days done, as "partId:dayIndex" */
  done: string[];
  /** Safety answers by part ('journey' for the whole journey): passed, or redirected */
  safety: Record<string, 'ok' | 'redirected'>;
  /** They began day 1 (answering the safety questions alone isn't beginning) */
  begun?: boolean;
  finishedAt?: string;
}

const KEY = 'wl-journeys';
export const JOURNEYS_EVENT = 'journeys:changed';

function readAll(): Record<string, JourneyProgress> {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}
function writeAll(all: Record<string, JourneyProgress>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  window.dispatchEvent(new Event(JOURNEYS_EVENT));
}

export const progressOf = (id: string): JourneyProgress | null => readAll()[id] ?? null;

export function startJourney(id: string) {
  const all = readAll();
  if (!all[id] || all[id].finishedAt) all[id] = { startedAt: new Date().toISOString(), done: [], safety: all[id]?.safety ?? {}, begun: true };
  else all[id] = { ...all[id], begun: true };
  writeAll(all);
}

/** Stop (and forget) a journey: no guilt, they can begin again any time */
export function stopJourney(id: string) {
  const all = readAll();
  delete all[id];
  writeAll(all);
}

export function answerSafety(id: string, part: string, result: 'ok' | 'redirected') {
  const all = readAll();
  const p = all[id] ?? { startedAt: new Date().toISOString(), done: [], safety: {} };
  p.safety = { ...p.safety, [part]: result };
  // A later part set aside for safety, after days already walked: the journey is complete
  const j = getJourney(id);
  if (result === 'redirected' && j && p.done.length && !p.finishedAt && !nextDay(j, p)) p.finishedAt = new Date().toISOString();
  all[id] = p;
  writeAll(all);
}

export const dayKey = (part: JourneyPart, index: number) => `${part.id}:${index}`;

/** Every day in order, with where it is */
export function allDays(j: Journey): { part: JourneyPart; index: number; day: JourneyDay; number: number }[] {
  let n = 0;
  return j.parts.flatMap(part => part.days.map((day, index) => ({ part, index, day, number: ++n })));
}

/** The next day to do, or null when finished. A part whose safety answers redirected is skipped. */
export function nextDay(j: Journey, p = progressOf(j.id)) {
  // Not for them (a safety answer before the journey): no days to offer, the alternative instead
  if (!p || p.safety.journey === 'redirected') return null;
  return allDays(j).find(d => !p.done.includes(dayKey(d.part, d.index)) && p.safety[d.part.id] !== 'redirected') ?? null;
}

/** The safety questions that must be answered before the next day, if any */
export function pendingSafety(j: Journey, p = progressOf(j.id)): { part: string; screen: SafetyScreen } | null {
  if (j.safety && !p?.safety.journey) return { part: 'journey', screen: j.safety };
  const next = nextDay(j, p ?? { startedAt: '', done: [], safety: {} });
  if (next?.part.safety && !p?.safety[next.part.id]) return { part: next.part.id, screen: next.part.safety };
  return null;
}

export function completeDay(j: Journey, part: JourneyPart, index: number) {
  const all = readAll();
  const p = all[j.id] ?? { startedAt: new Date().toISOString(), done: [], safety: {} };
  const k = dayKey(part, index);
  if (!p.done.includes(k)) p.done = [...p.done, k];
  all[j.id] = p;
  if (!nextDay(j, p)) p.finishedAt = new Date().toISOString();
  // (The guided player logs the day as a practice, `journey:<id>`)
  writeAll(all);
}

/**
 * Where they are with a journey:
 *   new: not begun (safety questions answered or not)
 *   underway: day 1 begun or done, days still to come
 *   finished: every day they could walk is done (a part set aside for safety counts as complete)
 *   redirected: a safety answer meant another way was suggested before any day was walked
 */
export type JourneyState = 'new' | 'underway' | 'finished' | 'redirected';
export function journeyState(j: Journey, p = progressOf(j.id)): JourneyState {
  if (!p) return 'new';
  if (p.finishedAt) return 'finished';
  if (nextDay(j, p)) return p.begun || p.done.length ? 'underway' : 'new';
  if (p.done.length) return 'finished';
  return Object.values(p.safety).includes('redirected') ? 'redirected' : 'new';
}

/** Journeys underway (begun, not finished, not redirected) */
export const journeysUnderway = () => JOURNEYS.filter(j => journeyState(j) === 'underway');

/** A day, as a guided practice: the teaching and passage, the day's steps, then back to God */
export function dayPractice(j: Journey, part: JourneyPart, index: number): GuidedPractice {
  const day = part.days[index];
  const number = allDays(j).findIndex(d => d.part.id === part.id && d.index === index) + 1;
  const teach: GuidedStep = {
    id: 'teaching',
    kind: 'read',
    title: `Day ${number}`,
    prompt: day.title,
    body: day.teaching,
    verse: day.passage,
  };
  const back: GuidedStep = {
    id: 'reveals-god',
    kind: 'reveals-god',
    title: 'Back to God',
    prompt: 'What did today show you about God?',
    hint: 'However small. You can add it to your Portraits of God.',
    placeholder: 'God is…',
  };
  return {
    id: `journey:${j.id}`,
    name: `${j.name} · Day ${number}`,
    intro: number === 1 ? j.intro : part.days.length > 1 || j.parts.length > 1 ? `Day ${number} of ${allDays(j).length}: ${day.title}.` : day.title,
    activity: 'practice',
    steps: [teach, ...day.steps, back],
    closing: day.action ? `For today: ${day.action}` : j.closing,
  };
}
