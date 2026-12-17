// ============ Walk the journey: your reading moves you along a road ============
//
// Choose a journey (Abraham from Haran, Paul's travels…) and every day you read, you walk one day's
// distance along it — about 25 km, the distance people covered on foot. Counted from the days on
// which you read Scripture (the activity log), from the day you set out. Kept on this device.

import { dateKey, getActivities } from '@/lib/activityLog';
import { distanceKm, type Route, type StagePlace } from './stage';

const KEY = 'wl-timewalk-journey';
export const KM_PER_DAY = 25;
/** Roads wind: a journey on foot runs about a fifth longer than the straight line */
const ROAD = 1.2;

export interface WalkState {
  routeId: string;
  startedAt: string;
}

export function getWalk(): WalkState | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export function startWalk(routeId: string) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ routeId, startedAt: new Date().toISOString() } satisfies WalkState));
    window.dispatchEvent(new Event('timewalk:journey'));
  } catch {
    /* it just isn't kept */
  }
}

export function stopWalk() {
  try {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event('timewalk:journey'));
  } catch {
    /* ignore */
  }
}

/** Days you've read since setting out (the day you start counts if you read that day) */
export function daysWalked(walk: WalkState, events = getActivities()): number {
  const from = dateKey(walk.startedAt);
  return new Set(events.filter(e => e.type === 'reading' && dateKey(e.at) >= from).map(e => dateKey(e.at))).size;
}

export interface WalkProgress {
  totalKm: number;
  km: number;
  /** The last stop passed (index into the route's stops) */
  leg: number;
  /** How far along the current leg (0–1) */
  t: number;
  /** Where you are now */
  at: [number, number];
  done: boolean;
}

/** Where you are along a route after walking some distance */
export function progressAlong(route: Route, places: Map<string, StagePlace>, km: number): WalkProgress | null {
  const pts = route.stops.map(s => places.get(s.placeId)).filter((p): p is StagePlace => !!p);
  if (pts.length < 2) return null;
  const legs = pts.slice(1).map((p, i) => distanceKm(pts[i], p) * ROAD);
  const totalKm = legs.reduce((a, b) => a + b, 0);
  let left = Math.min(km, totalKm);
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i] || i === legs.length - 1) {
      const t = legs[i] ? Math.min(1, left / legs[i]) : 1;
      const a = pts[i];
      const b = pts[i + 1];
      return { totalKm, km: Math.min(km, totalKm), leg: i, t, at: [a.lng + (b.lng - a.lng) * t, a.lat + (b.lat - a.lat) * t], done: km >= totalKm };
    }
    left -= legs[i];
  }
  return null;
}
