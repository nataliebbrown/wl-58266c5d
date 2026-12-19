// ============ "Be there" scenes: Sophia's picture of the setting, and its voice ============
//
// Written once per scene by the sophia-scene function (shared), kept on this device too, and read
// aloud by sophia-voice ({ scene }) the first time someone presses play.

import type { BibleReference } from '@/lib/bibleApi';
import type { Season, StagePlace, TimeOfDay } from './stage';
import { AiRequestError, postJson, serverMessage } from '@/lib/aiRequest';

const SCENE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-scene`;
const VOICE_URL = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sophia-voice`;
const KEY = 'wl-timewalk-scenes';

export interface SceneText {
  key: string;
  setting: string;
  facts: { label: string; text: string }[];
}

const localKey = (placeId: string, ref: BibleReference, time: TimeOfDay, season?: Season) => `${placeId}|${ref.book}|${ref.chapter}|${ref.verse ?? ''}|${ref.endVerse ?? ''}|${time}|${season ?? ''}`;
function readAll(): Record<string, SceneText> {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
}

export function savedScene(placeId: string, ref: BibleReference, time: TimeOfDay, season?: Season): SceneText | undefined {
  return readAll()[localKey(placeId, ref, time, season)];
}

export async function getScene(input: {
  place: StagePlace;
  title: string;
  ref: BibleReference & { label: string };
  era: { name: string; dates: string };
  time: TimeOfDay;
  season?: Season;
}): Promise<SceneText> {
  const k = localKey(input.place.id, input.ref, input.time, input.season);
  const kept = readAll()[k];
  if (kept) return kept;
  const { ok, body } = await postJson<{ scene?: SceneText; error?: string }>(SCENE_URL, {
    placeId: input.place.id,
    place: { name: input.place.name, lng: input.place.lng, lat: input.place.lat, type: input.place.type },
    title: input.title,
    ref: { book: input.ref.book, chapter: input.ref.chapter, verse: input.ref.verse, endVerse: input.ref.endVerse, label: input.ref.label },
    era: input.era,
    time: input.time,
    season: input.season,
  });
  if (!ok || !body.scene?.setting) throw new AiRequestError(serverMessage(body, 'Sophia couldn’t set this scene just now. Please try again.'));
  const scene = body.scene;
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readAll(), [k]: scene }));
  } catch {
    /* it's saved on the server too */
  }
  return scene;
}

/** Sophia reading the scene's setting: recorded the first time anyone presses play, then shared */
export async function sceneVoice(sceneKey: string): Promise<string> {
  const { ok, body } = await postJson<{ url?: string; error?: string }>(VOICE_URL, { scene: sceneKey });
  if (!ok || !body.url) throw new AiRequestError(serverMessage(body, 'Couldn’t play Sophia’s voice just now.'));
  return body.url;
}
