// ============ People web: how two people are connected, and where ============
//
// From the TimeWalk profiles (Theographic Bible Metadata, CC BY-SA): a family tie when one is
// recorded (father, mother, child, sibling, spouse), and the verses that name them both.
// Profiles list every verse for most people, but only a sample for the most-named (David lists
// 60 of 896), so the verses found are the ones that can be shown, not always all of them.

import type { BibleReference } from '@/lib/bibleApi';
import { parseStepRef } from '@/lib/originalLanguage';
import type { PersonDetail, PersonSummary } from '@/lib/timewalk/data';

export interface Connection {
  /** e.g. "James is Mary’s son" (only when the data records the tie) */
  tie: string | null;
  /** Verses naming both, in Bible order (as many as the profiles show) */
  shared: { raw: string; ref: BibleReference; label: string }[];
}

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);
const possessive = (n: string) => (n.endsWith('s') ? `${n}’` : `${n}’s`);

/** How B relates to A, from A's family lists */
function tieFrom(aDetail: PersonDetail, bId: string, b: PersonSummary): string | null {
  const g = b.gender;
  if (aDetail.father.includes(bId)) return 'father';
  if (aDetail.mother.includes(bId)) return 'mother';
  if (aDetail.children.includes(bId)) return g === 'f' ? 'daughter' : g === 'm' ? 'son' : 'child';
  if (aDetail.siblings.includes(bId)) return g === 'f' ? 'sister' : g === 'm' ? 'brother' : 'sibling';
  if (aDetail.partners.includes(bId)) return g === 'f' ? 'wife' : g === 'm' ? 'husband' : 'spouse';
  return null;
}

export function connectionBetween(
  a: { id: string; summary: PersonSummary; detail: PersonDetail | null },
  b: { id: string; summary: PersonSummary; detail: PersonDetail | null },
  nameOf: (p: PersonSummary) => string
): Connection {
  // Read the tie from either side's family lists ("B is A's father", or from B's lists the other way round)
  let tie: string | null = null;
  const asB = a.detail ? tieFrom(a.detail, b.id, b.summary) : null;
  if (asB) tie = `${nameOf(b.summary)} is ${possessive(nameOf(a.summary))} ${asB}`;
  else {
    const asA = b.detail ? tieFrom(b.detail, a.id, a.summary) : null;
    if (asA) tie = `${nameOf(a.summary)} is ${possessive(nameOf(b.summary))} ${asA}`;
  }
  const bRefs = new Set(b.detail?.refs ?? []);
  const shared = (a.detail?.refs ?? [])
    .filter(r => bRefs.has(r))
    .flatMap(raw => {
      const ref = parseStepRef(raw.split('-')[0]);
      return ref ? [{ raw, ref, label: `${short(ref.book)} ${ref.chapter}:${ref.verse}` }] : [];
    });
  return { tie, shared };
}
