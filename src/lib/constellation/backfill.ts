// ============ The constellation from what's already there ============
//
// The first time the sky is opened, everything the reader has already done
// lights it: chapters read, studies finished, insights saved, verses
// highlighted, and Portraits of God. Each counts once (by refId), on its own date.

import { getReadingHistory } from '@/lib/bibleApi';
import { getAllHighlights } from '@/lib/highlights';
import { getAllInsights } from '@/lib/insights';
import { getPortraitEntries } from '@/lib/portraits';
import { getSessions } from '@/lib/studyMethods/sessions';
import { dateKey } from '@/lib/activityLog';
import { addLight, lightPassage, lightReference } from './light';

const KEY = 'wl-constellation-backfilled';

/** Light the sky from the record so far, once. True when anything was added. */
export function backfillConstellation(): boolean {
  try {
    if (localStorage.getItem(KEY) === '1') return false;
    localStorage.setItem(KEY, '1');
  } catch {
    return false;
  }
  let added = 0;
  const count = (x: unknown) => (x ? added++ : 0);
  for (const h of getReadingHistory()) {
    if (h.timestamp) count(lightPassage(h.book, h.chapter, 'reading', { refId: `read:${h.book}:${h.chapter}:${dateKey(h.timestamp)}`, at: h.timestamp }));
  }
  for (const s of getSessions()) {
    if (s.status === 'complete') count(lightPassage(s.passage.book, s.passage.chapter, 'study', { refId: `study:${s.id}`, at: s.completedAt ?? s.updatedAt }));
  }
  for (const i of getAllInsights()) {
    const ref = i.source && 'reference' in i.source ? (i.source as { reference?: string }).reference : undefined;
    if (ref) count(lightReference(ref, 'insight', { refId: `insight:${i.id}`, label: i.title, at: i.createdAt }));
  }
  for (const h of getAllHighlights()) {
    count(lightPassage(h.book, h.chapter, 'highlight', { refId: `hl:${h.book}:${h.chapter}:${h.verse}`, label: `${h.book === 'Psalms' ? 'Psalm' : h.book} ${h.chapter}:${h.verse}`, at: h.createdAt }));
  }
  for (const p of getPortraitEntries()) {
    count(addLight({ stars: p.attributeIds, source: 'portrait', label: p.reference ? `Portraits of God · ${p.reference}` : 'Portraits of God', refId: `portrait:${p.id}`, at: p.createdAt }));
  }
  return added > 0;
}
