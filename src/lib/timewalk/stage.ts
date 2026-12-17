// ============ TimeWalk's stage: the living map, journeys, empires and scenes ============
//
// Each era plays out on a map: where the camera sits and how it feels (season, sound), the
// journeys people made (stop by stop, each tied to the verse that says so), and roughly where
// the powers of the day ruled. Places come from OpenBible.info (CC BY) via stage-places.json.
//
// Hand-written content (routes, scenes) is DRAFT until reviewed, like Pattern Explorer:
// hidden from users unless previewing drafts (?drafts=1). Review list: docs/timewalk-review.md.

import type { BibleReference } from '@/lib/bibleApi';

export interface StagePlace {
  id: string;
  name: string;
  lng: number;
  lat: number;
  type: string;
  /** OpenBible's confidence in the identification (0–1000) */
  confidence: number;
}

let placesPromise: Promise<Map<string, StagePlace>> | null = null;
export function getStagePlaces(): Promise<Map<string, StagePlace>> {
  placesPromise ??= fetch(`${import.meta.env.BASE_URL}data/timewalk/stage-places.json`)
    .then(r => (r.ok ? r.json() : {}))
    .then((raw: Record<string, [string, number, number, string, number]>) => new Map(Object.entries(raw).map(([id, [name, lng, lat, type, confidence]]) => [id, { id, name, lng, lat, type, confidence }])))
    .catch(() => {
      placesPromise = null;
      return new Map();
    });
  return placesPromise;
}

/** Ambient sound for a scene or era (made in the browser, never recorded) */
export type Soundscape = 'wind' | 'water' | 'market' | 'night' | 'desert';
export type Season = 'spring' | 'summer' | 'autumn' | 'winter';

/** Where the camera sits for an era, and how it feels */
export interface EraStage {
  eraId: string;
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
  sound: Soundscape;
  /** Your own art for the arrival and mood (src/assets), when there is one */
  backdrop?: string;
}

const short = (b: string) => (b === 'Psalms' ? 'Psalm' : b);
const r = (book: string, chapter: number, verse?: number, endVerse?: number): BibleReference & { label: string } => ({
  book,
  chapter,
  ...(verse ? { verse } : {}),
  ...(endVerse ? { endVerse } : {}),
  label: `${short(book)} ${chapter}${verse ? `:${verse}` : ''}${endVerse ? `–${endVerse}` : ''}`,
});

export type TimeOfDay = 'dawn' | 'day' | 'dusk' | 'night';

/** How a "Be there" scene feels: the time of day and season (from what Scripture says), and its sound */
export interface SceneFeel {
  time?: TimeOfDay;
  season?: Season;
  sound?: Soundscape;
  /** Why the scene is set this way (shown with it), e.g. "the sun had set" */
  why?: string;
}

/** Another moment at the same place, with its own scene */
export interface ExtraScene extends SceneFeel {
  title: string;
  ref: BibleReference & { label: string };
}

export interface RouteStop {
  placeId: string;
  /** What happens here, in a few words */
  label: string;
  ref: BibleReference & { label: string };
  scene?: SceneFeel;
  extra?: ExtraScene[];
}

export interface Route {
  id: string;
  eraId: string;
  title: string;
  who: string;
  stops: RouteStop[];
  /** Where the route or a location is debated */
  caveat?: string;
  reviewed: boolean;
}

export const ROUTES: Route[] = [
  {
    id: 'abraham',
    eraId: 'patriarchs',
    title: 'Abraham’s journey',
    who: 'Abraham',
    stops: [
      { placeId: 'a6cf75c', label: 'Terah’s family sets out from Ur', ref: r('Genesis', 11, 31) },
      { placeId: 'a6d9af3', label: 'They settle in Haran; Terah dies', ref: r('Genesis', 11, 31, 32) },
      { placeId: 'adf74d4', label: 'God promises the land to Abram’s offspring', ref: r('Genesis', 12, 6, 7) },
      { placeId: 'a64f355', label: 'An altar between Bethel and Ai', ref: r('Genesis', 12, 8) },
      { placeId: 'af301ca', label: 'Famine drives him down to Egypt', ref: r('Genesis', 12, 10), scene: { sound: 'water' } },
      { placeId: 'a64f355', label: 'Back to the altar at Bethel; Lot goes east', ref: r('Genesis', 13, 3, 4) },
      {
        placeId: 'aeb9e97',
        label: 'He settles by the oaks of Mamre, at Hebron',
        ref: r('Genesis', 13, 18),
        extra: [
          {
            title: '“Look toward heaven, and count the stars”',
            ref: r('Genesis', 15, 5),
            time: 'night',
            why: 'Genesis 15 doesn’t name the place; Abram had settled by the oaks of Mamre (13:18).',
          },
        ],
      },
      { placeId: 'a3f5814', label: 'Sojourning in Gerar', ref: r('Genesis', 20, 1) },
      { placeId: 'ad2f6c2', label: 'A well and a covenant at Beersheba', ref: r('Genesis', 21, 31, 33) },
      { placeId: 'aac1fcf', label: '“God will provide”: the mountain in the land of Moriah', ref: r('Genesis', 22, 2, 14), scene: { time: 'dawn', why: 'Abraham set out “early in the morning” (22:3).' } },
      { placeId: 'ae00861', label: 'He buries Sarah in the cave of Machpelah', ref: r('Genesis', 23, 19) },
    ],
    caveat:
      '“Ur of the Chaldeans” is usually identified with Tell el-Muqayyar in southern Iraq; some scholars propose a northern Ur nearer Haran. The land of Moriah is traditionally linked with Jerusalem’s temple mount (2 Chronicles 3:1).',
    reviewed: false,
  },
  {
    id: 'jacob',
    eraId: 'patriarchs',
    title: 'Jacob’s journey',
    who: 'Jacob',
    stops: [
      { placeId: 'ad2f6c2', label: 'He leaves Beersheba, fleeing Esau', ref: r('Genesis', 28, 10) },
      { placeId: 'a64f355', label: 'The ladder to heaven: “Surely the LORD is in this place”', ref: r('Genesis', 28, 11, 19), scene: { time: 'night', why: 'He stopped there “because the sun had set” (28:11).' } },
      { placeId: 'a6d9af3', label: 'Twenty years with Laban in Haran', ref: r('Genesis', 29, 4) },
      { placeId: 'ae5bfe9', label: 'The angels of God meet him at Mahanaim', ref: r('Genesis', 32, 1, 2) },
      { placeId: 'a8a9ff9', label: 'He wrestles with God at Peniel and is named Israel', ref: r('Genesis', 32, 24, 31), scene: { time: 'dawn', why: 'They wrestled “until daybreak”; the sun rose as he passed Peniel (32:24, 31).' } },
      { placeId: 'a0905b5', label: 'He builds shelters at Succoth', ref: r('Genesis', 33, 17) },
      { placeId: 'adf74d4', label: 'He buys land at Shechem and builds an altar', ref: r('Genesis', 33, 18, 20) },
      { placeId: 'a64f355', label: 'Back to Bethel: God renews the promise', ref: r('Genesis', 35, 6, 12) },
      { placeId: 'af4e985', label: 'Rachel dies on the way to Ephrath (Bethlehem)', ref: r('Genesis', 35, 19) },
      { placeId: 'a85151a', label: 'He comes home to Isaac at Hebron', ref: r('Genesis', 35, 27) },
      { placeId: 'af301ca', label: '“Do not be afraid to go down to Egypt”', ref: r('Genesis', 46, 3, 6), scene: { sound: 'water' } },
    ],
    caveat: 'Peniel, Mahanaim and Succoth lie east of the Jordan near the Jabbok; their exact sites are debated.',
    reviewed: false,
  },
  {
    id: 'joseph',
    eraId: 'patriarchs',
    title: 'Joseph sold into Egypt',
    who: 'Joseph',
    stops: [
      { placeId: 'a85151a', label: 'Jacob sends Joseph from the Valley of Hebron', ref: r('Genesis', 37, 14) },
      { placeId: 'adf74d4', label: 'He looks for his brothers at Shechem', ref: r('Genesis', 37, 14) },
      { placeId: 'ab635e4', label: 'At Dothan they sell him to traders', ref: r('Genesis', 37, 17, 28) },
      { placeId: 'af301ca', label: 'Sold in Egypt, then raised up by God', ref: r('Genesis', 41, 41), scene: { sound: 'market' } },
    ],
    reviewed: false,
  },
];

/** Roughly where the powers of the day ruled (coarse outlines, always labeled as approximate) */
export interface PowerShape {
  id: string;
  name: string;
  eraIds: string[];
  /** [lng, lat] ring */
  ring: [number, number][];
}

export const POWERS: PowerShape[] = [
  {
    id: 'egypt-mk',
    name: 'Middle Kingdom Egypt',
    eraIds: ['patriarchs'],
    ring: [
      [29.7, 31.2], [31.0, 31.6], [32.4, 31.3], [32.6, 30.0], [31.6, 27.4], [32.9, 24.2], [32.8, 22.0],
      [31.3, 22.0], [30.9, 24.4], [30.4, 27.4], [30.6, 29.6], [29.7, 31.2],
    ],
  },
  {
    id: 'mesopotamia',
    name: 'City-states of Mesopotamia',
    eraIds: ['patriarchs'],
    ring: [
      [41.6, 36.8], [43.6, 36.6], [45.0, 35.4], [46.6, 33.4], [48.6, 30.6], [47.6, 29.8], [45.6, 30.4],
      [43.6, 31.9], [42.0, 34.0], [40.4, 35.6], [41.6, 36.8],
    ],
  },
];

export const ERA_STAGES: EraStage[] = [
  // From the Nile to the Euphrates: the world the patriarchs walked
  { eraId: 'patriarchs', center: [37.6, 32.2], zoom: 4.7, pitch: 45, bearing: -12, sound: 'desert' },
];

export const stageFor = (eraId: string) => ERA_STAGES.find(s => s.eraId === eraId);
export const routesFor = (eraId: string, preview: boolean) => ROUTES.filter(rt => rt.eraId === eraId && (preview || rt.reviewed));
export const powersFor = (eraId: string) => POWERS.filter(p => p.eraIds.includes(eraId));

/** Straight-line distance between two places, in km (journeys on foot ran a good deal longer) */
export function distanceKm(a: { lng: number; lat: number }, b: { lng: number; lat: number }): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
