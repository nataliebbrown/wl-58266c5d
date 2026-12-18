// ============ The constellation, saved to their account ============
//
// Signed in, every moment of light is also kept in Supabase (constellation_moments,
// readable only by its owner), so the sky follows them to every device. The local
// copy stays the one the app reads; this merges the two whenever something changes.

import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { getMoments, getRemovedIds, rememberRemoved, replaceMoments, type LightMoment } from './light';

interface Row {
  id: string;
  data: LightMoment;
}
// The table isn't in the generated types yet
type Query = PromiseLike<{ data: Row[] | null; error: unknown }> & {
  eq: (c: string, v: string) => Query;
  in: (c: string, v: string[]) => Query;
};
const table = () =>
  (supabase as unknown as {
    from: (t: string) => {
      select: (c: string) => Query;
      upsert: (rows: object[], o?: object) => PromiseLike<{ error: unknown }>;
      delete: () => Query;
    };
  }).from('constellation_moments');

/** When a moment was made (ids are "l-<ms>-…") */
const madeAt = (m: LightMoment) => Number(m.id.split('-')[1]) || new Date(m.at).getTime();

/** A moment taken back (its entry was deleted): kept in their account as a marker so no device brings it back */
type Tombstone = { id: string; at: string; removed: true };
const isTombstone = (m: unknown): m is Tombstone => !!m && typeof m === 'object' && (m as { removed?: unknown }).removed === true;

/** Both copies together: each moment once, and for an edited entry only its newest reading. Removed moments stay removed. */
export function mergeMoments(a: LightMoment[], b: LightMoment[], removed: Set<string> = new Set()): LightMoment[] {
  const gone = new Set(removed);
  for (const m of [...a, ...b]) if (isTombstone(m)) gone.add(m.id);
  const byId = new Map<string, LightMoment>();
  for (const m of [...a, ...b]) if (m?.id && Array.isArray(m.stars) && !isTombstone(m) && !gone.has(m.id)) byId.set(m.id, m);
  const byRef = new Map<string, LightMoment>();
  const out: LightMoment[] = [];
  for (const m of byId.values()) {
    if (!m.refId) {
      out.push(m);
      continue;
    }
    const had = byRef.get(m.refId);
    if (!had || madeAt(m) > madeAt(had)) byRef.set(m.refId, m);
  }
  return [...out, ...byRef.values()].sort((x, y) => y.at.localeCompare(x.at));
}

let running: Promise<void> | null = null;

export async function syncConstellation(userId: string): Promise<void> {
  if (running) return running;
  running = (async () => {
    const { data, error } = await table().select('id, data').eq('user_id', userId);
    if (error || !data) return;
    const local = getMoments();
    const remoteAll = data.map(r => r.data as LightMoment | Tombstone);
    const remoteTombstones = new Set(remoteAll.filter(isTombstone).map(t => t.id));
    const remote = remoteAll.filter((m): m is LightMoment => !isTombstone(m));
    // Taken back here or on another device
    const removed = getRemovedIds();
    for (const id of remoteTombstones) removed.add(id);
    rememberRemoved(remoteTombstones);
    const merged = mergeMoments(local, remote, removed);
    const keep = new Set(merged.map(m => m.id));
    const remoteIds = new Set(remote.map(m => m.id));
    const push = merged.filter(m => !remoteIds.has(m.id));
    // Removed here: marked in their account (so other devices drop it too)
    const mark: Tombstone[] = [...removed].filter(id => !remoteTombstones.has(id)).map(id => ({ id, at: remote.find(m => m.id === id)?.at ?? new Date().toISOString(), removed: true }));
    const drop = remote.filter(m => !keep.has(m.id) && !removed.has(m.id)).map(m => m.id);
    for (let i = 0; i < push.length; i += 500) {
      await table().upsert(push.slice(i, i + 500).map(m => ({ user_id: userId, id: m.id, at: m.at, data: m })), { onConflict: 'user_id,id' });
    }
    for (let i = 0; i < mark.length; i += 500) {
      await table().upsert(mark.slice(i, i + 500).map(t => ({ user_id: userId, id: t.id, at: t.at, data: t })), { onConflict: 'user_id,id' });
    }
    if (drop.length) await table().delete().eq('user_id', userId).in('id', drop);
    const localIds = new Set(local.map(m => m.id));
    if (merged.length !== local.length || merged.some(m => !localIds.has(m.id))) replaceMoments(merged);
  })()
    .catch(() => {
      /* offline: the next change tries again */
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/** While signed in: sync now, and a few seconds after any new light */
export function useConstellationSync(userId: string | null) {
  useEffect(() => {
    if (!userId) return;
    let timer = 0;
    syncConstellation(userId);
    const onLight = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => syncConstellation(userId), 4000);
    };
    window.addEventListener('constellation:light', onLight);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('constellation:light', onLight);
    };
  }, [userId]);
}
