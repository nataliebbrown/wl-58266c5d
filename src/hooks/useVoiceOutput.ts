// ============ Reading replies aloud (switched off) ============
//
// This used ElevenLabs from the browser, which needed its key in the app. It's switched off: the
// Sophia overlay, flash cards and the welcome tour no longer read aloud. Sophia's real voice
// (Sage, on /talk and the lesson podcasts) is unchanged.

const noop = () => {};

export function useVoiceOutput() {
  return { speak: (_text: string) => noop(), stop: noop, isSpeaking: false, hasTTSSupport: false };
}
