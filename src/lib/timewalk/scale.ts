// ============ Making it real at human scale ============
//
// Comparisons that put the story's sizes, distances and money into everyday terms, and "a day in
// the life" walks hour by hour through a place and time. Hand-written: DRAFT until reviewed
// (docs/timewalk-review.md); hidden from users unless previewing drafts.

import type { BibleReference } from '@/lib/bibleApi';
import type { Soundscape } from './stage';

const ref = (label: string, book: string, chapter: number, verse?: number): { label: string; ref: BibleReference } => ({ label, ref: { book, chapter, ...(verse ? { verse } : {}) } });

export interface ScaleFact {
  id: string;
  eraId: string;
  /** The thing measured, e.g. "Solomon’s temple" */
  what: string;
  /** Its size in the Bible's own terms */
  measure: string;
  /** The everyday comparison */
  like: string;
  refs: { label: string; ref: BibleReference }[];
  caveat?: string;
  reviewed: boolean;
}

export const SCALE_FACTS: ScaleFact[] = [
  {
    id: 'abraham-age',
    eraId: 'patriarchs',
    what: 'Leaving Haran',
    measure: 'Abram was seventy-five years old',
    like: 'He set out for a land he had never seen at an age when most people today have long retired.',
    refs: [ref('Genesis 12:4', 'Genesis', 12, 4)],
    reviewed: true,
  },
  {
    id: 'ark',
    eraId: 'beginning',
    what: 'The ark',
    measure: '300 × 50 × 30 cubits',
    like: 'About 137 × 23 × 14 meters: longer than a football field and as tall as a four-story building.',
    refs: [ref('Genesis 6:15', 'Genesis', 6, 15)],
    caveat: 'A cubit was about 45 cm (elbow to fingertip).',
    reviewed: true,
  },
  {
    id: 'tabernacle',
    eraId: 'exodus',
    what: 'The tabernacle courtyard',
    measure: '100 × 50 cubits',
    like: 'About 45 × 23 meters: about two and a half basketball courts, set up and taken down at every camp.',
    refs: [ref('Exodus 27:18', 'Exodus', 27, 18)],
    reviewed: true,
  },
  {
    id: 'goliath',
    eraId: 'united',
    what: 'Goliath',
    measure: '“six cubits and a span”', // BSB: 1 Samuel 17:4
    like: 'About 2.9 meters tall in most Hebrew manuscripts (some ancient copies say four cubits, about 2 meters).',
    refs: [ref('1 Samuel 17:4', '1 Samuel', 17, 4)],
    reviewed: true,
  },
  {
    id: 'temple',
    eraId: 'united',
    what: 'Solomon’s temple',
    measure: '60 × 20 cubits, 30 cubits high',
    like: 'About 27 × 9 meters and 13.5 meters high: roughly the footprint of a tennis court, built over seven years.',
    refs: [ref('1 Kings 6:2', '1 Kings', 6, 2), ref('1 Kings 6:38', '1 Kings', 6, 38)],
    reviewed: true,
  },
  {
    id: 'nineveh',
    eraId: 'divided',
    what: 'Nineveh',
    measure: '“requiring a three-day journey”', // BSB: Jonah 3:3
    like: 'The city and its surrounding district took days to cross on foot; its walls ran about 12 km around.',
    refs: [ref('Jonah 3:3', 'Jonah', 3, 3)],
    reviewed: true,
  },
  {
    id: 'babylon-road',
    eraId: 'exile',
    what: 'The road to Babylon',
    measure: 'About 1,400 km along the Fertile Crescent',
    like: 'Roughly four months on foot (Ezra’s return took from the first to the fifth month).',
    refs: [ref('Ezra 7:9', 'Ezra', 7, 9)],
    reviewed: true,
  },
  {
    id: 'wall',
    eraId: 'return',
    what: 'Rebuilding Jerusalem’s wall',
    measure: 'Fifty-two days',
    like: 'Less than two months, with every builder carrying a sword as he worked.',
    refs: [ref('Nehemiah 6:15', 'Nehemiah', 6, 15), ref('Nehemiah 4:18', 'Nehemiah', 4, 18)],
    reviewed: true,
  },
  {
    id: 'denarius',
    eraId: 'jesus',
    what: 'A denarius',
    measure: 'A day’s wage for a laborer',
    like: 'Think of what a full day’s work earns now: the perfume poured on Jesus was worth about 300 of them, nearly a year’s wages.',
    refs: [ref('Matthew 20:2', 'Matthew', 20, 2), ref('Mark 14:5', 'Mark', 14, 5)],
    reviewed: true,
  },
  {
    id: 'bethany',
    eraId: 'jesus',
    what: 'Bethany to Jerusalem',
    measure: 'About fifteen stadia', // BSB: none (the Greek unit of John 11:18; the BSB has “a little less than two miles”)
    like: 'About 3 km, a forty-minute walk over the Mount of Olives.',
    refs: [ref('John 11:18', 'John', 11, 18)],
    reviewed: true,
  },
  {
    id: 'galilee',
    eraId: 'jesus',
    what: 'The Sea of Galilee',
    measure: 'About 21 km long and 13 km wide',
    like: 'A lake you can see across, about 210 meters below sea level, where storms can blow up in minutes off the surrounding hills.',
    refs: [ref('Mark 4:37', 'Mark', 4, 37)],
    reviewed: true,
  },
  {
    id: 'jericho-climb',
    eraId: 'jesus',
    what: 'Jericho up to Jerusalem',
    measure: 'About 1,000 meters of climb in about 25 km',
    like: 'Why the road is always “up to Jerusalem”: a long day’s hike through the desert, the setting of the Good Samaritan.', // BSB: Luke 18:31
    refs: [ref('Luke 10:30', 'Luke', 10, 30), ref('Luke 19:28', 'Luke', 19, 28)],
    reviewed: true,
  },
  {
    id: 'paul-miles',
    eraId: 'church',
    what: 'Paul’s journeys',
    measure: 'Something like 15,000 km by land and sea',
    like: 'More than a third of the way around the world, mostly on foot, with three shipwrecks along the way.',
    refs: [ref('2 Corinthians 11:25–27', '2 Corinthians', 11, 25)],
    caveat: 'An estimate: the exact routes are not all known.',
    reviewed: true,
  },
];

export const scaleFor = (eraId: string, preview: boolean) => SCALE_FACTS.filter(f => f.eraId === eraId && (preview || f.reviewed));

// ---- A day in the life ----

export interface DayHour {
  /** Clock time for the sky (0–24), and the hour as people then counted it */
  clock: number;
  label: string;
  title: string;
  text: string;
  refs: { label: string; ref: BibleReference }[];
  sound?: Soundscape;
}

export interface DayInTheLife {
  id: string;
  eraId: string;
  title: string;
  where: string;
  placeId: string;
  intro: string;
  hours: DayHour[];
  reviewed: boolean;
}

export const DAYS: DayInTheLife[] = [
  {
    id: 'jerusalem-30',
    eraId: 'jesus',
    title: 'A day in Jerusalem',
    where: 'Jerusalem, around AD 30',
    placeId: 'a15257a',
    intro: 'Days were counted from sunrise, in twelve hours of daylight. Follow one ordinary day in the city where so much of the story happens.',
    hours: [
      {
        clock: 5.5,
        label: 'Before dawn',
        title: 'The city wakes',
        text: 'Lamps of olive oil are lit in stone houses packed along narrow streets. Water is drawn and carried home; bread dough, set the night before, goes into clay ovens.',
        refs: [ref('Proverbs 31:15', 'Proverbs', 31, 15), ref('Mark 1:35', 'Mark', 1, 35)],
        sound: 'wind',
      },
      {
        clock: 6.5,
        label: 'Sunrise',
        title: 'The morning offering',
        text: 'At the temple the priests offer the morning sacrifice as the sun comes up, and incense is burned in the Holy Place while the people pray outside.',
        refs: [ref('Exodus 29:38–39', 'Exodus', 29, 38), ref('Luke 1:9–10', 'Luke', 1, 9)],
      },
      {
        clock: 9,
        label: 'The third hour',
        title: 'The markets fill',
        text: 'Day laborers wait in the marketplace to be hired. Stalls sell bread, olives, figs, dried fish, wine and oil; money changers weigh coins from across the empire.',
        refs: [ref('Matthew 20:3', 'Matthew', 20, 3), ref('Acts 2:15', 'Acts', 2, 15)],
        sound: 'market',
      },
      {
        clock: 12,
        label: 'The sixth hour',
        title: 'Noon heat',
        text: 'The sun is high and work slows. People rest in the shade, eat a simple meal, and draw water if they must.',
        refs: [ref('John 4:6', 'John', 4, 6), ref('Acts 10:9', 'Acts', 10, 9)],
      },
      {
        clock: 15,
        label: 'The ninth hour',
        title: 'The hour of prayer',
        text: 'The afternoon offering is made at the temple, and many go up to pray. Beggars sit by the temple gates, where the crowds pass.',
        refs: [ref('Acts 3:1–2', 'Acts', 3, 1)],
      },
      {
        clock: 18,
        label: 'Evening',
        title: 'Supper and the lamps',
        text: 'Wages are paid before sunset. Families gather for the main meal, reclining or sitting on mats, with bread at the center of it.',
        refs: [ref('Deuteronomy 24:15', 'Deuteronomy', 24, 15), ref('Luke 24:29–30', 'Luke', 24, 29)],
      },
      {
        clock: 21,
        label: 'Night',
        title: 'The watches of the night',
        text: 'The city gates are shut. Romans divide the night into four watches; on the walls the watchmen keep the hours until morning.',
        refs: [ref('Mark 13:35', 'Mark', 13, 35), ref('Psalm 130:6', 'Psalms', 130, 6)],
        sound: 'night',
      },
    ],
    reviewed: true,
  },
  {
    id: 'galilee-fisher',
    eraId: 'jesus',
    title: 'A fisherman’s day on the Sea of Galilee',
    where: 'Capernaum, around AD 30',
    placeId: 'af2161c',
    intro: 'Peter, Andrew, James and John worked this lake. Their working day turned the clock upside down.',
    hours: [
      {
        clock: 20,
        label: 'Evening',
        title: 'Out onto the lake',
        text: 'Fishing was done at night, when the fish come up near the surface. Crews push off from the shore in wooden boats about eight meters long.',
        refs: [ref('Luke 5:5', 'Luke', 5, 5), ref('John 21:3', 'John', 21, 3)],
        sound: 'water',
      },
      {
        clock: 2,
        label: 'The night watches',
        title: 'Casting the nets',
        text: 'They cast round throw-nets and let down long dragnets between boats, working by feel in the dark, and sometimes catching nothing at all.',
        refs: [ref('Matthew 4:18', 'Matthew', 4, 18), ref('Matthew 13:47–48', 'Matthew', 13, 47)],
        sound: 'water',
      },
      {
        clock: 6,
        label: 'Dawn',
        title: 'Back to shore',
        text: 'At first light the boats come in. The catch is sorted on the beach: good fish into baskets, the rest thrown away. Sometimes breakfast is cooked over charcoal by the water.',
        refs: [ref('John 21:4', 'John', 21, 4), ref('John 21:9', 'John', 21, 9)],
        sound: 'water',
      },
      {
        clock: 9,
        label: 'Morning',
        title: 'Mending the nets',
        text: 'Linen nets tear on rocks and must be washed, dried and mended every day before the next night’s work.',
        refs: [ref('Mark 1:19', 'Mark', 1, 19), ref('Luke 5:2', 'Luke', 5, 2)],
      },
      {
        clock: 13,
        label: 'Afternoon',
        title: 'Salt and market',
        text: 'Fish not sold fresh are salted or dried for sale in the towns around the lake, one of Galilee’s busiest trades.',
        refs: [ref('John 6:9', 'John', 6, 9)],
        sound: 'market',
      },
    ],
    reviewed: true,
  },
];

export const daysFor = (eraId: string, preview: boolean) => DAYS.filter(d => d.eraId === eraId && (preview || d.reviewed));
