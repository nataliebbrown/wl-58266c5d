// ============ Read aloud ============
//
// Speaks text with the device's own built-in voice (no key, nothing sent anywhere). Used by the
// meditation breaths and the study's slow readings. Sophia's own voice (Sage) is separate: it only
// ever reads its signed replies and fixed scripts (supabase/functions/sophia-voice).

export interface Playback {
  /** Resolves when playback finishes (or is stopped) */
  done: Promise<void>;
  stop: () => void;
}

export function canReadAloud(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/** Nothing to prepare for the device's voice (kept so callers can warm up audio if that changes) */
export async function prepare(_text: string): Promise<void> {}

/** Speak text at a gentle pace */
export function play(text: string, { rate = 0.9 }: { rate?: number } = {}): Playback {
  if (!text.trim() || !canReadAloud()) return { done: Promise.resolve(), stop: () => {} };
  const synth = window.speechSynthesis;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = rate;
  let resolve!: () => void;
  const done = new Promise<void>(r => (resolve = r));
  utterance.onend = () => resolve();
  utterance.onerror = () => resolve();
  synth.cancel();
  synth.speak(utterance);
  return {
    done,
    stop: () => {
      synth.cancel();
      resolve();
    },
  };
}
