// ============ Talk with Sophia: a first conversation ============
//
// "Talk with Sophia" (where to begin) opens a first conversation where Sophia speaks first, with a
// question shaped by their answers, with the words shown (and read aloud in its voice once they turn
// its voice on). Its opening lines
// live on the server (supabase/functions/_shared/first-conversation.json) so its voice can read them
// by name; its replies are read aloud only with chat-sophia's signature on them.
//
// The opening lines are hand-written and were approved 2026-12-17 (docs/first-conversation-review.md).

import FIRST from '../../../supabase/functions/_shared/first-conversation.json';
import { previewingDrafts } from '@/lib/drafts';
import { BIBLE_BOOKS, type BibleReference } from '@/lib/bibleApi';

export interface Opening {
  key: string;
  text: string;
  replies: string[];
}

const OPENINGS = FIRST.openings as Record<string, { text: string; replies: string[] }>;

export const firstConversationAvailable = () => FIRST.reviewed || previewingDrafts();

/** Their season speaks first when it's a hard one or a questioning one; otherwise their background */
export function openingFor(background: string | null | undefined, season: string | null | undefined): Opening {
  const key = season && ['questions_doubts', 'difficult_situation'].includes(season) ? season : background && OPENINGS[background] ? background : 'default';
  return { key, ...OPENINGS[key] };
}

// ---- Its voice ----

const VOICE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-voice`;
const spoken = new Map<string, { p: Promise<string>; at: number }>();
/** A reply's recording is private: its signed link stops working after an hour, so a fresh one is asked for before then */
const REPLY_LINK_MS = 50 * 60 * 1000;

/** A recording of its opening line, or of one of its signed replies */
export function sophiaVoice(what: { opening: string } | { reply: string; sig: string }): Promise<string> {
  const isReply = !('opening' in what);
  const key = 'opening' in what ? `o:${what.opening}` : `r:${what.sig}`;
  const hit = spoken.get(key);
  if (hit && (!isReply || Date.now() - hit.at < REPLY_LINK_MS)) return hit.p;
  const p = fetch(VOICE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}` },
    body: JSON.stringify(what),
  }).then(async res => {
    const body = await res.json().catch(() => ({}));
    if (!res.ok || !body.url) throw new Error(body.error ?? 'Sophia’s voice isn’t available right now.');
    return body.url as string;
  });
  p.catch(() => spoken.delete(key));
  spoken.set(key, { p, at: Date.now() });
  return p;
}

// Its voice is off until they turn it on (each spoken reply costs voice credits). Only an explicit
// 'on' counts; unset (or the old default) means off.
const VOICE_KEY = 'wl-sophia-voice';
export const voiceOn = (): boolean => {
  try {
    return localStorage.getItem(VOICE_KEY) === 'on';
  } catch {
    return false;
  }
};
export function setVoiceOn(on: boolean) {
  try {
    localStorage.setItem(VOICE_KEY, on ? 'on' : 'off');
  } catch {
    /* ignore */
  }
}

// ---- A passage it mentioned ----

const BOOKS = [...BIBLE_BOOKS].sort((a, b) => b.name.length - a.name.length);
const BOOK_RE = new RegExp(`\\b(${BOOKS.map(b => b.name.replace(/ /g, '\\s')).join('|')}|Psalm)\\s+(\\d{1,3})(?::(\\d{1,3}))?`, 'g');

/** The first Bible passage named in its words ("John 3:16" -> John 3, verse 16) */
export function findPassage(text: string): { ref: BibleReference; label: string } | null {
  for (const m of text.matchAll(BOOK_RE)) {
    const book = m[1] === 'Psalm' ? 'Psalms' : m[1].replace(/\s+/g, ' ');
    const info = BIBLE_BOOKS.find(b => b.name === book);
    const chapter = Number(m[2]);
    if (!info || chapter < 1 || chapter > info.chapters) continue;
    const verse = m[3] ? Number(m[3]) : undefined;
    return { ref: { book, chapter, ...(verse ? { verse } : {}) }, label: `${book === 'Psalms' ? 'Psalm' : book} ${chapter}${verse ? `:${verse}` : ''}` };
  }
  return null;
}

// ---- Home's tour afterwards ----

const TOUR_KEY = 'wl-talk-tour';

export function queueTalkTour(t: { conversationId: string | null; kept: boolean }) {
  try {
    localStorage.setItem(TOUR_KEY, JSON.stringify(t));
  } catch {
    /* storage unavailable */
  }
}

export function peekTalkTour(): { conversationId: string | null; kept: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(TOUR_KEY) ?? 'null');
    return v ? { conversationId: typeof v.conversationId === 'string' ? v.conversationId : null, kept: !!v.kept } : null;
  } catch {
    return null;
  }
}

export function clearTalkTour() {
  try {
    localStorage.removeItem(TOUR_KEY);
  } catch {
    /* ignore */
  }
}
