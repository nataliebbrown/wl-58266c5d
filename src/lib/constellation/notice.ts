// ============ Sophia reads what they write (with their permission) ============
//
// When they've said yes, what they write (journal entries, lesson reflections,
// chats with Sophia, study write-ups) is read by Sophia (server:
// sophia-constellation) for the ways of God it reaches toward, and those stars
// shine. It waits until they pause writing, reads the whole piece once, and a
// later edit replaces that piece's light rather than adding more.

import { STARS } from './stars';
import { addLight, type LightSource } from './light';

const FUNCTION_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-constellation`;
const CONSENT_KEY = 'wl-constellation-reading';
/** Wait this long after the last keystroke before reading */
const PAUSE_MS = 8000;
const MIN_CHARS = 40;

export type ReadingConsent = 'on' | 'off' | null;

export function readingConsent(): ReadingConsent {
  try {
    const v = localStorage.getItem(CONSENT_KEY);
    return v === 'on' || v === 'off' ? v : null;
  } catch {
    return null;
  }
}

export function setReadingConsent(v: 'on' | 'off') {
  try {
    localStorage.setItem(CONSENT_KEY, v);
    window.dispatchEvent(new Event('constellation:consent'));
  } catch {
    /* ignore */
  }
}

const timers = new Map<string, number>();
const lastRead = new Map<string, string>();
/** Chats arrive a message at a time: gathered per conversation and day */
const gathered = new Map<string, string>();

/**
 * Let Sophia read a piece of writing (once they've paused). `refId` names the piece
 * (a journal entry, a chat on a day); `gather` adds to what's already there for it.
 */
export function noticeWriting(text: string, opts: { source: LightSource; label: string; refId: string; ref?: string; gather?: boolean }) {
  if (readingConsent() !== 'on') return;
  const piece = opts.gather ? `${gathered.get(opts.refId) ?? ''}\n${text}`.trim().slice(-4000) : text.trim();
  if (opts.gather) gathered.set(opts.refId, piece);
  if (piece.length < MIN_CHARS) return;
  window.clearTimeout(timers.get(opts.refId));
  timers.set(
    opts.refId,
    window.setTimeout(() => void read(piece, opts), PAUSE_MS)
  );
}

async function read(text: string, opts: { source: LightSource; label: string; refId: string; ref?: string }) {
  timers.delete(opts.refId);
  if (lastRead.get(opts.refId) === text) return;
  lastRead.set(opts.refId, text);
  try {
    const res = await fetch(FUNCTION_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
      body: JSON.stringify({ text, source: opts.source, stars: STARS.map(s => ({ id: s.id, name: s.name })) }),
    });
    if (!res.ok) return;
    const body: { stars?: string[]; tender?: boolean } = await res.json();
    if (body.stars?.length) addLight({ stars: body.stars, source: opts.source, label: opts.label, ref: opts.ref, refId: opts.refId, tender: body.tender, replace: true });
  } catch {
    /* offline or busy: their writing still counts next time they edit it */
    lastRead.delete(opts.refId);
  }
}
