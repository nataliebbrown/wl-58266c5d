// ============ The constellation's light: moments, brightness, connections, seasons ============
//
// Every time a reader meets God somewhere in the app (a chapter read, a study,
// a discovery, a highlight, what they write), the stars it touches get a little
// light. Light fades slowly (a three-week half-life), so the sky shows the
// season they're in now; the full record stays, so it can also show how that
// has changed over the months. Stars lit by the same moment connect.

import { STARS, STAR_IDS, getStar } from './stars';
import { starsForPassage } from './passageStars';
import { appAwareOn } from '@/lib/sophia/awareness';

export type LightSource = 'reading' | 'plan' | 'discovery' | 'study' | 'highlight' | 'insight' | 'portrait' | 'journal' | 'chat' | 'practice';

export interface LightMoment {
  id: string;
  at: string;
  stars: string[];
  source: LightSource;
  /** "Romans 8", "Journal: Tuesday", "Chat with Sophia" */
  label: string;
  /** Where to go back to it, e.g. "Romans 8" or a journal entry id */
  ref?: string;
  /** For not counting the same thing twice */
  refId?: string;
  weight: number;
  /** What they wrote sounded heavy (grief, crisis, fear): Sophia leads with comfort */
  tender?: boolean;
}

/** How much each kind of moment adds (writing in their own words counts most) */
const WEIGHT: Record<LightSource, number> = {
  reading: 1,
  plan: 1.2,
  highlight: 0.6,
  insight: 1.5,
  discovery: 2,
  study: 2.5,
  chat: 1.5,
  practice: 1.5,
  journal: 2,
  portrait: 3,
};

const KEY = 'wl-constellation-light';
const MAX_MOMENTS = 3000;
/** Light halves every three weeks */
const HALF_LIFE_DAYS = 21;
const DAY = 86_400_000;

// ---- Storage ----

export function getMoments(): LightMoment[] {
  try {
    const raw = localStorage.getItem(KEY);
    const all: LightMoment[] = raw ? JSON.parse(raw) : [];
    return Array.isArray(all) ? all : [];
  } catch {
    return [];
  }
}

function saveMoments(all: LightMoment[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all.slice(0, MAX_MOMENTS)));
  } catch {
    /* storage full: the oldest light is the least missed */
  }
}

/** Replace the whole record (after merging with the copy saved to their account) */
export function replaceMoments(all: LightMoment[]) {
  saveMoments([...all].sort((a, b) => b.at.localeCompare(a.at)));
  try {
    window.dispatchEvent(new Event('constellation:light'));
  } catch {
    /* not in a browser */
  }
}

/** Add light to these stars (skipped when the same refId was already counted) */
export function addLight(m: { stars: string[]; source: LightSource; label: string; ref?: string; refId?: string; at?: string; weight?: number; tender?: boolean; replace?: boolean }): LightMoment | null {
  const stars = [...new Set(m.stars.filter(s => STAR_IDS.has(s)))].slice(0, 5);
  if (!stars.length) return null;
  let all = getMoments();
  if (m.refId && all.some(x => x.refId === m.refId)) {
    // The same thing again: skipped, unless it's a newer reading of it (an edited journal entry)
    if (!m.replace) return null;
    all = all.filter(x => x.refId !== m.refId);
  }
  const moment: LightMoment = {
    id: `l-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: m.at ?? new Date().toISOString(),
    stars,
    source: m.source,
    label: m.label,
    ref: m.ref,
    refId: m.refId,
    weight: m.weight ?? WEIGHT[m.source],
    ...(m.tender ? { tender: true } : {}),
  };
  saveMoments([moment, ...all].sort((a, b) => b.at.localeCompare(a.at)));
  try {
    window.dispatchEvent(new Event('constellation:light'));
  } catch {
    /* not in a browser */
  }
  return moment;
}

// ---- Taking light back (a deleted entry leaves the sky) ----

const REMOVED_KEY = 'wl-constellation-removed';
const MAX_REMOVED = 5000;

/** Ids of moments taken back on purpose, so syncing never brings them back */
export function getRemovedIds(): Set<string> {
  try {
    const raw = localStorage.getItem(REMOVED_KEY);
    const ids: unknown = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(ids) ? ids.filter((x): x is string => typeof x === 'string') : []);
  } catch {
    return new Set();
  }
}

export function rememberRemoved(ids: Iterable<string>) {
  const all = getRemovedIds();
  const before = all.size;
  for (const id of ids) all.add(id);
  if (all.size === before) return;
  try {
    localStorage.setItem(REMOVED_KEY, JSON.stringify([...all].slice(-MAX_REMOVED)));
  } catch {
    /* storage full */
  }
}

/**
 * Take back the light from these pieces (by refId), e.g. when a journal entry or
 * portrait is deleted. Returns what was removed, so a restore can put it back.
 */
export function removeLight(refIds: string[]): LightMoment[] {
  const gone = new Set(refIds);
  const all = getMoments();
  const removed = all.filter(m => m.refId && gone.has(m.refId));
  if (!removed.length) return [];
  rememberRemoved(removed.map(m => m.id));
  replaceMoments(all.filter(m => !(m.refId && gone.has(m.refId))));
  return removed;
}

/** Put light back (restoring a deleted entry): as new moments, on their original dates */
export function restoreLight(moments: LightMoment[]) {
  for (const m of moments) {
    addLight({ stars: m.stars, source: m.source, label: m.label, ref: m.ref, refId: m.refId, at: m.at, weight: m.weight, tender: m.tender, replace: true });
  }
}

/** Light from a passage (reading, plan, highlight, discovery…) */
export function lightPassage(book: string, chapter: number, source: LightSource, opts: { endChapter?: number; refId?: string; label?: string; extraStars?: string[]; at?: string } = {}) {
  const stars = [...(opts.extraStars ?? []), ...starsForPassage(book, chapter, opts.endChapter)];
  const place = `${book === 'Psalms' ? 'Psalm' : book} ${chapter}${opts.endChapter && opts.endChapter !== chapter ? `–${opts.endChapter}` : ''}`;
  return addLight({ stars, source, label: opts.label ?? place, ref: place, refId: opts.refId, at: opts.at });
}

/** "Romans 8:29" / "Psalm 23" → light from that passage */
export function lightReference(reference: string, source: LightSource, opts: { refId?: string; label?: string; extraStars?: string[]; at?: string } = {}) {
  const m = reference.match(/^(.+?)\s+(\d+)(?::\d+)?/);
  if (!m) return opts.extraStars?.length ? addLight({ stars: opts.extraStars, source, label: opts.label ?? reference, refId: opts.refId, at: opts.at }) : null;
  const book = m[1] === 'Psalm' ? 'Psalms' : m[1];
  return lightPassage(book, Number(m[2]), source, { refId: opts.refId, label: opts.label, extraStars: opts.extraStars, at: opts.at });
}

// ---- Reading the sky ----

const decay = (at: string, now: number) => Math.pow(0.5, (now - new Date(at).getTime()) / DAY / HALF_LIFE_DAYS);

/** Light per star right now (faded by age) */
export function brightness(moments = getMoments(), now = Date.now()): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of moments) {
    const w = m.weight * decay(m.at, now) / m.stars.length ** 0.5;
    for (const s of m.stars) out[s] = (out[s] ?? 0) + w;
  }
  return out;
}

/** 0–1 for drawing (the brightest star is 1; a little light is still visible) */
export function glow(moments = getMoments(), now = Date.now()): Record<string, number> {
  const b = brightness(moments, now);
  const max = Math.max(1, ...Object.values(b));
  return Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Math.min(1, Math.sqrt(v / max))]));
}

/** When each star was first lit */
export function firstMet(moments = getMoments()): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of moments) for (const s of m.stars) if (!out[s] || m.at < out[s]) out[s] = m.at;
  return out;
}

export interface Connection {
  a: string;
  b: string;
  /** 0–1 */
  strength: number;
  /** Times they lit together */
  count: number;
}

/** Stars lit by the same moment, or on the same day, connect (stronger when recent and repeated) */
export function connections(moments = getMoments(), now = Date.now(), max = 24): Connection[] {
  const pairs: Record<string, { w: number; n: number }> = {};
  const add = (x: string, y: string, w: number) => {
    if (x === y) return;
    const k = x < y ? `${x}|${y}` : `${y}|${x}`;
    pairs[k] = { w: (pairs[k]?.w ?? 0) + w, n: (pairs[k]?.n ?? 0) + 1 };
  };
  // Same moment
  for (const m of moments) {
    const w = decay(m.at, now);
    for (let i = 0; i < m.stars.length; i++) for (let j = i + 1; j < m.stars.length; j++) add(m.stars[i], m.stars[j], w);
  }
  // Same day (each moment's lead star), more gently
  const byDay: Record<string, Set<string>> = {};
  for (const m of moments) (byDay[m.at.slice(0, 10)] ??= new Set()).add(m.stars[0]);
  for (const [day, set] of Object.entries(byDay)) {
    const list = [...set];
    const w = 0.5 * decay(`${day}T12:00:00`, now);
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) add(list[i], list[j], w);
  }
  const ranked = Object.entries(pairs)
    .filter(([, v]) => v.n >= 2)
    .sort((x, y) => y[1].w - x[1].w)
    .slice(0, max);
  const top = ranked[0]?.[1].w ?? 1;
  return ranked.map(([k, v]) => {
    const [a, b] = k.split('|');
    return { a, b, strength: Math.min(1, v.w / top), count: v.n };
  });
}

/** Moments that lit this star, newest first */
export function momentsFor(starId: string, moments = getMoments()): LightMoment[] {
  return moments.filter(m => m.stars.includes(starId));
}

// ---- Seasons and shifts ----

const FEEDBACK_KEY = 'wl-constellation-feedback';
/** "Not really" on a noticing: leave that star out of it for two weeks */
export function setNotResonating(starIds: string[]) {
  try {
    const all = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? '{}');
    for (const id of starIds) all[id] = new Date().toISOString();
    localStorage.setItem(FEEDBACK_KEY, JSON.stringify(all));
  } catch {
    /* ignore */
  }
}
function quieted(now = Date.now()): Set<string> {
  try {
    const all: Record<string, string> = JSON.parse(localStorage.getItem(FEEDBACK_KEY) ?? '{}');
    return new Set(Object.entries(all).filter(([, at]) => now - new Date(at).getTime() < 14 * DAY).map(([id]) => id));
  } catch {
    return new Set();
  }
}

/** Light gathered in a window (no fading), per star */
function windowLight(moments: LightMoment[], fromMs: number, toMs: number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of moments) {
    const t = new Date(m.at).getTime();
    if (t < fromMs || t >= toMs) continue;
    for (const s of m.stars) out[s] = (out[s] ?? 0) + m.weight / m.stars.length ** 0.5;
  }
  return out;
}

const ranked = (light: Record<string, number>, min: number, skip = new Set<string>()) =>
  Object.entries(light)
    .filter(([id, v]) => v >= min && !skip.has(id))
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => id);

/** The stars of this season: what keeps coming up in the last two weeks */
export function season(moments = getMoments(), now = Date.now()): string[] {
  return ranked(windowLight(moments, now - 14 * DAY, now + 1), 2.5, quieted(now)).slice(0, 3);
}

/** How it has changed: the leading stars of each month they've been here, oldest first */
export function journey(moments = getMoments()): { month: string; stars: string[] }[] {
  const byMonth: Record<string, LightMoment[]> = {};
  for (const m of moments) (byMonth[m.at.slice(0, 7)] ??= []).push(m);
  return Object.keys(byMonth)
    .sort()
    .map(month => ({ month, stars: ranked(windowLight(byMonth[month], 0, Infinity), 1).slice(0, 3) }))
    .filter(x => x.stars.length);
}

/** A shift: what led the month before is not what leads now */
export function shift(moments = getMoments(), now = Date.now()): { from: string; to: string } | null {
  const before = ranked(windowLight(moments, now - 60 * DAY, now - 30 * DAY), 3);
  const lately = ranked(windowLight(moments, now - 30 * DAY, now + 1), 3);
  if (!before[0] || !lately[0] || before[0] === lately[0] || lately.slice(0, 2).includes(before[0])) return null;
  return { from: before[0], to: lately[0] };
}

/** Stars met for the first time this week */
export function newStars(moments = getMoments(), now = Date.now()): string[] {
  const met = firstMet(moments);
  return Object.entries(met)
    .filter(([, at]) => now - new Date(at).getTime() < 7 * DAY)
    .sort((a, b) => b[1].localeCompare(a[1]))
    .map(([id]) => id);
}

// ---- What Sophia notices ----

export interface Noticing {
  kind: 'season' | 'shift' | 'new';
  stars: string[];
  /** In Sophia's voice; always an invitation, never a diagnosis */
  text: string;
  question?: string;
}

const names = (ids: string[]) => {
  const n = ids.map(id => getStar(id)?.name.replace(/^The /, 'the ') ?? id);
  return n.length < 3 ? n.join(' and ') : `${n.slice(0, -1).join(', ')}, and ${n[n.length - 1]}`;
};

export function noticings(moments = getMoments(), now = Date.now()): Noticing[] {
  const out: Noticing[] = [];
  const s = season(moments, now);
  if (s.length) {
    out.push({
      kind: 'season',
      stars: s,
      text: s.length === 1 ? `Lately you keep coming back to ${names(s)}.` : `Lately you keep meeting ${names(s)}.`,
      question: `Is that something you’re needing from Him right now?`,
    });
  }
  const sh = shift(moments, now);
  if (sh) {
    out.push({
      kind: 'shift',
      stars: [sh.from, sh.to],
      text: `A month ago it was ${names([sh.from])}. Now it’s ${names([sh.to])}. Something may have changed in how God is meeting you.`,
    });
  }
  const fresh = newStars(moments, now).filter(id => !s.includes(id)).slice(0, 1);
  if (fresh.length) {
    const star = getStar(fresh[0])!;
    out.push({ kind: 'new', stars: fresh, text: `This week you met ${star.name.replace(/^The /, 'the ')} for the first time (${star.anchor}).` });
  }
  return out;
}

/** For Sophia: where the reader is, so she can lean in gently (never presume, always invite) */
export function constellationContext(moments = getMoments(), now = Date.now()): string {
  // Only once they've let Sophia see what they're doing in the app
  if (!appAwareOn() || !moments.length) return '';
  const n = noticings(moments, now);
  // Something they wrote this week sounded heavy
  const tender = moments.some(m => m.tender && now - new Date(m.at).getTime() < 7 * DAY);
  if (!n.length && !tender) return '';
  return [
    'What the reader’s time in the app suggests (from what they read, study and write; treat as a gentle hunch, never a diagnosis):',
    ...n.map(x => `- ${x.text}`),
    tender ? '- Something they wrote this week sounded heavy (grief, fear or pain). Lead with comfort and presence; don’t analyze, and don’t mention what they wrote unless they bring it up.' : '',
    'If it fits the conversation, lean into this: speak to how God meets people this way in Scripture, and invite rather than assume (you might ask whether it resonates). Don’t mention “the constellation” unless they do.',
  ]
    .filter(Boolean)
    .join('\n');
}

/** The whole sky, for the page */
export function sky(now = Date.now()) {
  const moments = getMoments();
  return {
    moments,
    glow: glow(moments, now),
    met: firstMet(moments),
    connections: connections(moments, now),
    season: season(moments, now),
    noticings: noticings(moments, now),
    journey: journey(moments),
    stars: STARS,
  };
}
