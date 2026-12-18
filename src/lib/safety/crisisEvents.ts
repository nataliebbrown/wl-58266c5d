// ============ Asking for the crisis pop-up from anywhere ============
//
// Any place Sophia listens (chat, /talk, Home, lessons, the Bible) reports a crisis here, and the
// one CrisisHost at the app's root shows the help. So no conversation with her can miss it.

import type { CrisisResult } from '@/lib/crisisDetection';

export const CRISIS_EVENT = 'wl:crisis';

export function reportCrisis(result: CrisisResult) {
  window.dispatchEvent(new CustomEvent<CrisisResult>(CRISIS_EVENT, { detail: result }));
}
