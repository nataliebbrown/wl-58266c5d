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
            title: '“Look to the heavens and count the stars”', // BSB: Genesis 15:5
            ref: r('Genesis', 15, 5),
            time: 'night',
            why: 'Genesis 15 doesn’t name the place; Abram had settled by the oaks of Mamre (13:18).',
          },
        ],
      },
      { placeId: 'a3f5814', label: 'Sojourning in Gerar', ref: r('Genesis', 20, 1) },
      { placeId: 'ad2f6c2', label: 'A well and a covenant at Beersheba', ref: r('Genesis', 21, 31, 33) },
      { placeId: 'aac1fcf', label: '“The LORD Will Provide”: the mountain in the land of Moriah', ref: r('Genesis', 22, 2, 14), scene: { time: 'dawn', why: 'Abraham got up “early the next morning” (22:3).' } }, // BSB: Genesis 22:14; 22:3
      { placeId: 'ae00861', label: 'He buries Sarah in the cave of Machpelah', ref: r('Genesis', 23, 19) },
    ],
    caveat:
      '“Ur of the Chaldeans” is usually identified with Tell el-Muqayyar in southern Iraq; some scholars propose a northern Ur nearer Haran. The land of Moriah is traditionally linked with Jerusalem’s temple mount (2 Chronicles 3:1).', // BSB: Genesis 11:31
    reviewed: true,
  },
  {
    id: 'jacob',
    eraId: 'patriarchs',
    title: 'Jacob’s journey',
    who: 'Jacob',
    stops: [
      { placeId: 'ad2f6c2', label: 'He leaves Beersheba, fleeing Esau', ref: r('Genesis', 28, 10) },
      { placeId: 'a64f355', label: 'The ladder to heaven: “Surely the LORD is in this place”', ref: r('Genesis', 28, 11, 19), scene: { time: 'night', why: 'He stopped there “because the sun had set” (28:11).' } }, // BSB: Genesis 28:16; 28:11
      { placeId: 'a6d9af3', label: 'Twenty years with Laban in Haran', ref: r('Genesis', 29, 4) },
      { placeId: 'ae5bfe9', label: 'The angels of God meet him at Mahanaim', ref: r('Genesis', 32, 1, 2) },
      { placeId: 'a8a9ff9', label: 'He wrestles with God at Peniel and is named Israel', ref: r('Genesis', 32, 24, 31), scene: { time: 'dawn', why: 'They wrestled “until daybreak”; the sun rose as he passed Peniel (32:24, 31).' } }, // BSB: Genesis 32:24
      { placeId: 'a0905b5', label: 'He builds shelters at Succoth', ref: r('Genesis', 33, 17) },
      { placeId: 'adf74d4', label: 'He buys land at Shechem and builds an altar', ref: r('Genesis', 33, 18, 20) },
      { placeId: 'a64f355', label: 'Back to Bethel: God renews the promise', ref: r('Genesis', 35, 6, 12) },
      { placeId: 'af4e985', label: 'Rachel dies on the way to Ephrath (Bethlehem)', ref: r('Genesis', 35, 19) },
      { placeId: 'a85151a', label: 'He comes home to Isaac at Hebron', ref: r('Genesis', 35, 27) },
      { placeId: 'af301ca', label: '“Do not be afraid to go down to Egypt”', ref: r('Genesis', 46, 3, 6), scene: { sound: 'water' } }, // BSB: Genesis 46:3
    ],
    caveat: 'Peniel, Mahanaim and Succoth lie east of the Jordan near the Jabbok; their exact sites are debated.',
    reviewed: true,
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
    reviewed: true,
  },
  {
    id: 'after-flood',
    eraId: 'beginning',
    title: 'After the flood',
    who: 'Noah’s family',
    stops: [
      { placeId: 'ab89be9', label: 'The ark comes to rest on the mountains of Ararat', ref: r('Genesis', 8, 4) },
      { placeId: 'af725b1', label: 'People settle in the plain of Shinar and build a tower', ref: r('Genesis', 11, 2, 4) },
      { placeId: 'ab8fdbc', label: 'Babel: God scatters them over the earth', ref: r('Genesis', 11, 8, 9) },
      { placeId: 'a6cf75c', label: 'Terah’s family in Ur of the Chaldeans', ref: r('Genesis', 11, 28) },
    ],
    caveat: '“The mountains of Ararat” names a region (ancient Urartu), not a single peak. The location of Eden is not known, though Genesis names the Tigris and Euphrates among its rivers.', // BSB: Genesis 8:4
    reviewed: true,
  },
  {
    id: 'exodus',
    eraId: 'exodus',
    title: 'Out of Egypt, through the wilderness',
    who: 'Moses and Israel',
    stops: [
      { placeId: 'a079b21', label: 'Israel sets out from Rameses', ref: r('Exodus', 12, 37), scene: { time: 'night', why: 'They left on the night of the Passover (12:42).' } },
      { placeId: 'aa28709', label: 'The first camp, at Succoth', ref: r('Exodus', 12, 37) },
      { placeId: 'a27d0e0', label: 'Etham, on the edge of the wilderness: the pillar of cloud and fire', ref: r('Exodus', 13, 20, 21) },
      { placeId: 'ababfd2', label: 'The sea is driven back, and Israel crosses on dry ground', ref: r('Exodus', 14, 21, 22), scene: { time: 'dawn', why: 'The east wind blew “all that night”, and the sea returned “at daybreak” (14:21, 27).', sound: 'water' } }, // BSB: Exodus 14:21, 27
      { placeId: 'ad3970d', label: 'Bitter water made sweet at Marah', ref: r('Exodus', 15, 23, 25) },
      { placeId: 'a2410c1', label: 'Elim: twelve springs and seventy palm trees', ref: r('Exodus', 15, 27) },
      { placeId: 'a0f54e4', label: 'Manna in the wilderness of Sin', ref: r('Exodus', 16, 1, 15), scene: { time: 'dawn', why: 'The manna lay on the ground “in the morning” (16:13–14).' } }, // BSB: Exodus 16:13
      { placeId: 'a05ebb7', label: 'Water from the rock at Rephidim', ref: r('Exodus', 17, 1, 6) },
      { placeId: 'abfba2a', label: 'At Mount Sinai: the covenant and the Ten Commandments', ref: r('Exodus', 19, 16, 20), scene: { time: 'dawn', why: 'On the third day, “when morning came,” there was thunder and lightning on the mountain (19:16).' } }, // BSB: Exodus 19:16
      { placeId: 'ac2cef0', label: 'Kadesh: the spies return, and the people refuse to go in', ref: r('Numbers', 13, 26, 27) },
      { placeId: 'aefaa2d', label: 'From Mount Nebo, Moses sees the promised land', ref: r('Deuteronomy', 34, 1, 4) },
    ],
    caveat:
      'The route of the exodus and the location of Mount Sinai are debated: the traditional site is Jebel Musa in southern Sinai; others propose sites in northern Sinai or in Arabia. The “Red Sea” is in Hebrew yam suph, the “Sea of Reeds”. The places shown follow traditional identifications.',
    reviewed: true,
  },
  {
    id: 'joshua',
    eraId: 'conquest',
    title: 'Into the land with Joshua',
    who: 'Joshua',
    stops: [
      { placeId: 'af64fb3', label: 'Camped at Shittim, Joshua sends two spies', ref: r('Joshua', 2, 1) },
      { placeId: 'ab94aea', label: 'Across the Jordan to Gilgal: twelve stones as a memorial', ref: r('Joshua', 4, 19, 20) },
      { placeId: 'a231f80', label: 'The walls of Jericho fall', ref: r('Joshua', 6, 15, 20), scene: { time: 'dawn', why: 'On the seventh day they “got up at dawn” (6:15).' } }, // BSB: Joshua 6:15
      { placeId: 'a63c70b', label: 'Ai is taken', ref: r('Joshua', 8, 18, 19) },
      { placeId: 'aa5cc66', label: 'An altar on Mount Ebal; the law read to all Israel', ref: r('Joshua', 8, 30, 35) },
      { placeId: 'aede336', label: 'At Gibeon the sun stands still', ref: r('Joshua', 10, 12, 13) },
      { placeId: 'a6f33c5', label: 'Hazor, head of the northern kingdoms, is burned', ref: r('Joshua', 11, 10, 11) },
      { placeId: 'aa4680a', label: 'The tabernacle set up at Shiloh', ref: r('Joshua', 18, 1) },
    ],
    caveat: 'Archaeologists debate the dates of Jericho’s and Ai’s destructions and how they fit the conquest; the identifications of Ai and Gilgal are uncertain.',
    reviewed: true,
  },
  {
    id: 'judges',
    eraId: 'conquest',
    title: 'The judges',
    who: 'Deborah, Gideon and Samson',
    stops: [
      { placeId: 'acd63ee', label: 'Deborah sends Barak down Mount Tabor', ref: r('Judges', 4, 14, 15) },
      { placeId: 'ae3cace', label: 'Gideon’s three hundred, by the spring of Harod', ref: r('Judges', 7, 1, 21), scene: { time: 'night', why: 'They attacked at “the beginning of the middle watch” of the night (7:19).' } }, // BSB: Judges 7:19
      { placeId: 'a08174b', label: 'Samson is born at Zorah', ref: r('Judges', 13, 2, 24) },
      { placeId: 'aa8edd2', label: 'At Gaza, Samson pulls down the temple of Dagon', ref: r('Judges', 16, 28, 30) },
    ],
    reviewed: true,
  },
  {
    id: 'david',
    eraId: 'united',
    title: 'David, from shepherd to king',
    who: 'David',
    stops: [
      { placeId: 'a112427', label: 'Samuel anoints the youngest son of Jesse', ref: r('1 Samuel', 16, 11, 13) },
      { placeId: 'ab183f8', label: 'In the Valley of Elah, David faces Goliath', ref: r('1 Samuel', 17, 2, 50) },
      { placeId: 'a51df0e', label: 'In a cave at Engedi, David spares Saul', ref: r('1 Samuel', 24, 1, 4) },
      { placeId: 'a0ed7ff', label: 'Ziklag, his refuge among the Philistines', ref: r('1 Samuel', 27, 6) },
      { placeId: 'a85151a', label: 'Anointed king at Hebron', ref: r('2 Samuel', 2, 4) },
      {
        placeId: 'a15257a',
        label: 'He takes Jerusalem, the city of David',
        ref: r('2 Samuel', 5, 6, 9),
        extra: [{ title: 'Solomon builds the temple', ref: r('1 Kings', 6, 1, 14), why: 'Built on Mount Moriah, where David had bought the threshing floor (2 Chronicles 3:1).' }],
      },
    ],
    reviewed: true,
  },
  {
    id: 'elijah',
    eraId: 'divided',
    title: 'Elijah',
    who: 'Elijah',
    stops: [
      { placeId: 'a6fa2d3', label: 'Fed by a widow at Zarephath', ref: r('1 Kings', 17, 9, 16) },
      { placeId: 'a3e21c6', label: 'Fire from heaven on Mount Carmel', ref: r('1 Kings', 18, 36, 39), scene: { time: 'dusk', why: 'Elijah prayed “at the time of the evening sacrifice” (18:36).' } }, // BSB: 1 Kings 18:36
      { placeId: 'ae0bf4a', label: 'He runs before Ahab’s chariot to Jezreel as the rain comes', ref: r('1 Kings', 18, 45, 46) },
      { placeId: 'ad2f6c2', label: 'Fleeing Jezebel to Beersheba', ref: r('1 Kings', 19, 3, 4) },
      { placeId: 'a9bb03e', label: 'At Horeb, the low whisper', ref: r('1 Kings', 19, 9, 12), scene: { time: 'night', why: 'He entered a cave and “spent the night” (19:9).' } }, // BSB: 1 Kings 19:9
      { placeId: 'a231f80', label: 'Across the Jordan from Jericho, taken up in a whirlwind', ref: r('2 Kings', 2, 4, 11) },
    ],
    caveat: 'Horeb is another name for Mount Sinai; see the exodus for the debate over its location.',
    reviewed: true,
  },
  {
    id: 'jonah',
    eraId: 'divided',
    title: 'Jonah',
    who: 'Jonah',
    stops: [
      { placeId: 'ae023a9', label: 'Running from God, he boards a ship at Joppa', ref: r('Jonah', 1, 3), scene: { sound: 'water' } },
      { placeId: 'a70fd5d', label: 'Nineveh, the great city, repents', ref: r('Jonah', 3, 3, 10) },
    ],
    reviewed: true,
  },
  {
    id: 'judah-last',
    eraId: 'judah',
    title: 'Judah’s last kings and prophets',
    who: 'Hezekiah, Josiah and Jeremiah',
    stops: [
      { placeId: 'a3cc590', label: 'Sennacherib besieges Lachish', ref: r('2 Kings', 18, 13, 14) },
      { placeId: 'a294859', label: 'Hezekiah’s tunnel brings water into the city', ref: r('2 Kings', 20, 20) },
      { placeId: 'a8554e3', label: 'King Josiah falls at Megiddo', ref: r('2 Kings', 23, 29, 30) },
      { placeId: 'ab34789', label: 'Jeremiah buys a field at Anathoth: houses and fields will be bought again', ref: r('Jeremiah', 32, 9, 15) },
      { placeId: 'a15257a', label: 'Jerusalem falls', ref: r('Jeremiah', 39, 2, 8), scene: { time: 'night', why: 'King Zedekiah fled the city “at night” (39:4).' } }, // BSB: Jeremiah 39:4
    ],
    reviewed: true,
  },
  {
    id: 'to-babylon',
    eraId: 'exile',
    title: 'The road to Babylon',
    who: 'Judah in exile',
    stops: [
      { placeId: 'a15257a', label: 'The temple burned, the people carried away', ref: r('2 Kings', 25, 9, 11) },
      { placeId: 'ab2bde8', label: 'Zedekiah brought before Nebuchadnezzar at Riblah', ref: r('2 Kings', 25, 6, 7) },
      { placeId: 'a217d18', label: '“By the rivers of Babylon we sat and wept”', ref: r('Psalms', 137, 1, 4), scene: { sound: 'water', time: 'dusk' } }, // BSB: Psalm 137:1
      { placeId: 'a3d2f0a', label: 'By the Chebar canal, Ezekiel sees visions of God', ref: r('Ezekiel', 1, 1, 3) },
      { placeId: 'a217d18', label: 'The writing on the wall', ref: r('Daniel', 5, 5, 30), scene: { time: 'night', why: 'That very night Belshazzar was killed (5:30).' } },
    ],
    reviewed: true,
  },
  {
    id: 'return',
    eraId: 'return',
    title: 'The road home',
    who: 'Ezra, Nehemiah and the returning exiles',
    stops: [
      { placeId: 'a217d18', label: 'Cyrus lets the exiles go home', ref: r('Ezra', 1, 1, 3) },
      { placeId: 'a15257a', label: 'The temple’s foundation laid: shouts and weeping', ref: r('Ezra', 3, 10, 13) },
      { placeId: 'a033b84', label: 'In the palace at Susa, Nehemiah hears of Jerusalem’s broken walls', ref: r('Nehemiah', 1, 1, 4) },
      { placeId: 'a15257a', label: 'Nehemiah inspects the ruined walls', ref: r('Nehemiah', 2, 12, 15), scene: { time: 'night', why: 'He went out “by night” (2:12–15).' } }, // BSB: Nehemiah 2:15
      { placeId: 'a15257a', label: 'The wall is finished in fifty-two days', ref: r('Nehemiah', 6, 15, 16) },
    ],
    caveat: 'Esther’s story is set in Susa in this same era (Esther 1:2).',
    reviewed: true,
  },
  {
    id: 'jesus',
    eraId: 'jesus',
    title: 'The life of Jesus',
    who: 'Jesus',
    stops: [
      { placeId: 'a112427', label: 'Born in Bethlehem; shepherds in the fields', ref: r('Luke', 2, 7, 11), scene: { time: 'night', why: 'The shepherds were “keeping watch over their flocks by night” (2:8).' } }, // BSB: Luke 2:8
      { placeId: 'af301ca', label: 'Taken to Egypt, away from Herod', ref: r('Matthew', 2, 13, 15) },
      { placeId: 'af5884f', label: 'Growing up in Nazareth', ref: r('Luke', 2, 51, 52) },
      { placeId: 'a6e060d', label: 'Baptized by John in the Jordan', ref: r('Mark', 1, 9, 11), scene: { sound: 'water' } },
      { placeId: 'a031bda', label: 'Water made wine at a wedding in Cana', ref: r('John', 2, 1, 11) },
      { placeId: 'af2161c', label: 'At home in Capernaum, by the lake', ref: r('Matthew', 4, 13, 17), scene: { sound: 'water' } },
      { placeId: 'a562fcc', label: '“Silence! Be still!” — the storm on the lake', ref: r('Mark', 4, 35, 41), scene: { time: 'dusk', sound: 'water', why: '“When that evening came” (4:35).' } }, // BSB: Mark 4:39; 4:35
      { placeId: 'ab7bf48', label: 'At Caesarea Philippi: “You are the Christ”', ref: r('Matthew', 16, 13, 16) }, // BSB: Matthew 16:16
      { placeId: 'a231f80', label: 'Zacchaeus in Jericho', ref: r('Luke', 19, 1, 10) },
      { placeId: 'a4f35bc', label: '“Lazarus, come out!”', ref: r('John', 11, 38, 44) }, // BSB: John 11:43
      { placeId: 'a15257a', label: 'He rides into Jerusalem', ref: r('Mark', 11, 7, 11), scene: { sound: 'market' } },
      { placeId: 'a42418f', label: 'Praying in Gethsemane', ref: r('Mark', 14, 32, 36), scene: { time: 'night', why: 'After the Passover meal, at night (Mark 14:17, 26).' } },
      { placeId: 'a631d35', label: 'Crucified at the place of the skull', ref: r('John', 19, 17, 18) },
      { placeId: 'a631d35', label: 'The empty tomb', ref: r('John', 20, 1, 9), scene: { time: 'dawn', why: '“Early on the first day of the week, while it was still dark” (20:1).' } }, // BSB: John 20:1
      { placeId: 'ae7274b', label: 'Known in the breaking of the bread at Emmaus', ref: r('Luke', 24, 28, 31), scene: { time: 'dusk', why: '“It is nearly evening and the day is almost over” (24:29).' } }, // BSB: Luke 24:29
    ],
    caveat:
      'Some places are debated: where John baptized (Bethany beyond the Jordan), the site of Golgotha and the tomb (the Church of the Holy Sepulchre or the Garden Tomb), and Emmaus (several villages are proposed). The places shown follow common identifications.',
    reviewed: true,
  },
  {
    id: 'damascus',
    eraId: 'church',
    title: 'Saul becomes Paul',
    who: 'Paul',
    stops: [
      { placeId: 'a15257a', label: 'The church is born at Pentecost', ref: r('Acts', 2, 1, 4) },
      { placeId: 'a69c1d4', label: 'A light on the road to Damascus', ref: r('Acts', 9, 3, 6), scene: { why: 'It happened “about noon” (22:6).' } }, // BSB: Acts 22:6
      { placeId: 'ae41ab4', label: 'In Antioch the disciples are first called Christians', ref: r('Acts', 11, 25, 26) },
    ],
    reviewed: true,
  },
  {
    id: 'first-journey',
    eraId: 'church',
    title: 'Paul’s first journey',
    who: 'Paul and Barnabas',
    stops: [
      { placeId: 'ae41ab4', label: 'Sent out from Antioch', ref: r('Acts', 13, 2, 3) },
      { placeId: 'afa863b', label: 'Salamis, on Cyprus', ref: r('Acts', 13, 5), scene: { sound: 'water' } },
      { placeId: 'a314765', label: 'Paphos: the proconsul believes', ref: r('Acts', 13, 6, 12) },
      { placeId: 'aff04b8', label: 'Perga, in Pamphylia', ref: r('Acts', 13, 13) },
      { placeId: 'a6c704a', label: 'Pisidian Antioch: “we now turn to the Gentiles”', ref: r('Acts', 13, 44, 48) }, // BSB: Acts 13:46
      { placeId: 'ae425aa', label: 'Iconium', ref: r('Acts', 14, 1) },
      { placeId: 'af0719d', label: 'Lystra: a lame man walks; Paul is stoned', ref: r('Acts', 14, 8, 19) },
      { placeId: 'aa401a9', label: 'Derbe', ref: r('Acts', 14, 20, 21) },
    ],
    reviewed: true,
  },
  {
    id: 'second-journey',
    eraId: 'church',
    title: 'Paul’s second journey, into Europe',
    who: 'Paul, Silas and Timothy',
    stops: [
      { placeId: 'a91c509', label: 'At Troas, a vision: “Come over to Macedonia”', ref: r('Acts', 16, 8, 10), scene: { time: 'night', why: 'The vision came “during the night” (16:9).', sound: 'water' } }, // BSB: Acts 16:9
      { placeId: 'a49e1d0', label: 'Philippi: Lydia, and singing in prison at midnight', ref: r('Acts', 16, 25, 26), scene: { time: 'night', why: '“About midnight Paul and Silas were praying and singing hymns” (16:25).' } }, // BSB: Acts 16:25
      { placeId: 'afa9d8e', label: 'Thessalonica', ref: r('Acts', 17, 1, 4) },
      { placeId: 'a1fe6e7', label: 'Athens: “to an unknown god”', ref: r('Acts', 17, 22, 23), scene: { sound: 'market' } }, // BSB: Acts 17:23
      { placeId: 'a6f437a', label: 'Corinth: a year and a half', ref: r('Acts', 18, 9, 11) },
      { placeId: 'a5feb15', label: 'Ephesus', ref: r('Acts', 19, 1, 10), scene: { sound: 'market' } },
    ],
    reviewed: true,
  },
  {
    id: 'to-rome',
    eraId: 'church',
    title: 'Paul, a prisoner, to Rome',
    who: 'Paul',
    stops: [
      { placeId: 'a15257a', label: 'Arrested in the temple', ref: r('Acts', 21, 30, 33) },
      { placeId: 'a58735e', label: 'Two years a prisoner at Caesarea', ref: r('Acts', 24, 27) },
      { placeId: 'a57835d', label: 'Shipwrecked on Malta', ref: r('Acts', 28, 1, 2), scene: { sound: 'water', why: 'After fourteen nights of storm, it was day when they saw the land (27:27, 39).' } },
      { placeId: 'afc8e7a', label: 'In Rome, preaching the kingdom of God', ref: r('Acts', 28, 30, 31) },
    ],
    reviewed: true,
  },
  {
    id: 'seven-churches',
    eraId: 'revelation',
    title: 'Letters to the seven churches',
    who: 'John',
    stops: [
      { placeId: 'a8f60f3', label: 'On Patmos, John sees the risen Christ', ref: r('Revelation', 1, 9, 13), scene: { sound: 'water' } },
      { placeId: 'a5feb15', label: 'Ephesus: “You have abandoned your first love”', ref: r('Revelation', 2, 1, 4) }, // BSB: Revelation 2:4
      { placeId: 'a2e65fb', label: 'Smyrna: “Be faithful even unto death”', ref: r('Revelation', 2, 8, 10) }, // BSB: Revelation 2:10
      { placeId: 'a75d2c1', label: 'Pergamum, “where the throne of Satan sits”', ref: r('Revelation', 2, 12, 13) }, // BSB: Revelation 2:13
      { placeId: 'a94b661', label: 'Thyatira', ref: r('Revelation', 2, 18, 19) },
      { placeId: 'aab4a5f', label: 'Sardis: “Wake up”', ref: r('Revelation', 3, 1, 2) }, // BSB: Revelation 3:2
      { placeId: 'a1c7cc1', label: 'Philadelphia: “an open door”', ref: r('Revelation', 3, 7, 8) }, // BSB: Revelation 3:8
      { placeId: 'a83fb1e', label: 'Laodicea: “neither cold nor hot”', ref: r('Revelation', 3, 14, 16) }, // BSB: Revelation 3:15
    ],
    caveat: 'The letters follow the order of a road circuit through the province of Asia, likely the route a messenger would have taken.',
    reviewed: true,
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
    eraIds: ['beginning', 'patriarchs'],
    ring: [
      [41.6, 36.8], [43.6, 36.6], [45.0, 35.4], [46.6, 33.4], [48.6, 30.6], [47.6, 29.8], [45.6, 30.4],
      [43.6, 31.9], [42.0, 34.0], [40.4, 35.6], [41.6, 36.8],
    ],
  },
  {
    id: 'egypt-nk',
    name: 'New Kingdom Egypt',
    eraIds: ['exodus', 'conquest'],
    ring: [
      [29.6, 31.2], [31.0, 31.6], [32.5, 31.2], [32.7, 29.9], [31.7, 27.3], [33.0, 24.2], [32.9, 20.0],
      [30.6, 20.0], [30.9, 24.4], [30.3, 27.4], [30.5, 29.6], [29.6, 31.2],
    ],
  },
  {
    id: 'philistia',
    name: 'The Philistine cities',
    eraIds: ['conquest', 'united'],
    ring: [[34.25, 31.25], [34.55, 31.95], [34.95, 31.85], [34.95, 31.45], [34.6, 31.2], [34.25, 31.25]],
  },
  {
    id: 'assyria',
    name: 'The Assyrian Empire',
    eraIds: ['divided', 'judah'],
    ring: [
      [36.0, 37.2], [39.5, 37.8], [43.0, 37.6], [45.5, 36.4], [47.5, 33.5], [48.2, 30.8], [46.0, 30.6],
      [43.0, 32.5], [39.5, 34.0], [37.0, 34.5], [36.2, 35.8], [36.0, 37.2],
    ],
  },
  {
    id: 'babylonia',
    name: 'The Babylonian Empire',
    eraIds: ['exile'],
    ring: [
      [35.0, 36.8], [39.0, 37.0], [43.0, 36.2], [46.5, 33.8], [48.4, 30.8], [46.2, 29.8], [41.0, 30.6],
      [36.5, 30.2], [34.4, 31.2], [34.9, 33.2], [35.0, 36.8],
    ],
  },
  {
    id: 'persia',
    name: 'The Persian Empire',
    eraIds: ['return'],
    ring: [
      [26.0, 41.0], [33.0, 42.0], [42.0, 41.5], [52.0, 40.0], [60.0, 37.5], [60.0, 26.0], [52.0, 27.0],
      [48.5, 29.5], [44.0, 29.0], [36.0, 28.0], [33.0, 23.5], [29.5, 24.0], [29.5, 31.0], [26.0, 36.5], [26.0, 41.0],
    ],
  },
  {
    id: 'hellenistic',
    name: 'The Ptolemaic and Seleucid kingdoms',
    eraIds: ['between'],
    ring: [
      [29.5, 31.3], [32.0, 31.5], [34.8, 33.5], [36.0, 37.0], [42.0, 37.5], [48.0, 34.0], [48.2, 30.8],
      [44.0, 30.2], [38.0, 31.0], [34.5, 29.5], [32.6, 26.0], [30.4, 26.0], [29.5, 31.3],
    ],
  },
  {
    id: 'rome',
    name: 'The Roman Empire',
    eraIds: ['between', 'jesus', 'church', 'revelation'],
    ring: [
      [-9.5, 43.5], [-1.5, 47.5], [6.0, 51.5], [14.0, 48.0], [22.0, 45.5], [29.0, 45.0], [36.0, 41.5],
      [40.5, 40.5], [39.0, 36.5], [37.0, 34.0], [35.5, 30.5], [33.0, 27.0], [32.0, 24.0], [30.0, 24.5],
      [29.0, 30.5], [20.0, 30.5], [11.0, 33.0], [2.0, 35.5], [-6.0, 35.0], [-9.5, 37.0], [-9.5, 43.5],
    ],
  },
];

export const ERA_STAGES: EraStage[] = [
  // Between the rivers, where Genesis begins
  { eraId: 'beginning', center: [41.5, 35.2], zoom: 4.7, pitch: 45, bearing: -10, sound: 'wind' },
  // From the Nile to the Euphrates: the world the patriarchs walked
  { eraId: 'patriarchs', center: [37.6, 32.2], zoom: 4.7, pitch: 45, bearing: -12, sound: 'desert' },
  // Egypt, the Sinai and the edge of Canaan
  { eraId: 'exodus', center: [33.8, 29.9], zoom: 6.0, pitch: 50, bearing: -8, sound: 'desert' },
  { eraId: 'conquest', center: [35.3, 32.1], zoom: 7.2, pitch: 55, bearing: -14, sound: 'wind' },
  { eraId: 'united', center: [35.1, 31.75], zoom: 7.6, pitch: 55, bearing: -10, sound: 'wind' },
  { eraId: 'divided', center: [35.4, 32.4], zoom: 6.4, pitch: 50, bearing: -12, sound: 'wind' },
  { eraId: 'judah', center: [35.05, 31.8], zoom: 7.6, pitch: 55, bearing: -10, sound: 'wind' },
  // The long road between Jerusalem and Babylon
  { eraId: 'exile', center: [40.0, 33.4], zoom: 5.1, pitch: 45, bearing: 0, sound: 'water' },
  { eraId: 'return', center: [41.0, 32.8], zoom: 5.0, pitch: 45, bearing: 0, sound: 'desert' },
  { eraId: 'between', center: [34.5, 32.5], zoom: 5.2, pitch: 45, bearing: -8, sound: 'market' },
  // Galilee to Jerusalem
  { eraId: 'jesus', center: [35.4, 32.35], zoom: 7.6, pitch: 55, bearing: -15, sound: 'water' },
  // The Mediterranean world of Acts
  { eraId: 'church', center: [25.5, 37.8], zoom: 4.6, pitch: 40, bearing: 0, sound: 'water' },
  // The province of Asia and the island of Patmos
  { eraId: 'revelation', center: [27.7, 38.3], zoom: 7.0, pitch: 50, bearing: -10, sound: 'water' },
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
