// ============ Home: first discoveries ============
//
// A long-time reader's first visit opens on one discovery: something new in
// text they already know, with every step cited so they can check it.
// DRAFT content: review list in docs/patterns-review.md ("Home discovery").

import type { BibleReference } from '@/lib/bibleApi';

export interface CitedRef {
  label: string;
  ref: BibleReference;
}

const at = (label: string, book: string, chapter: number, verse?: number): CitedRef => ({ label, ref: verse ? { book, chapter, verse } : { book, chapter } });

export interface Discovery {
  id: string;
  /** Hero heading */
  title: string;
  /** The verse it starts from (World English Bible) */
  verse: { text: string; emphasis: string; cite: CitedRef };
  /** Two short paragraphs under the verse */
  lede: string[];
  minutes: number;
  /** The side-by-side thread */
  thread: {
    title: string;
    sub: string;
    rows: { from: string; to: string; cite: CitedRef; note: string }[];
    end: { title: string; cites: CitedRef[] };
  };
  /** The full discovery, read in the overlay */
  sections: { heading: string; body: string; cites?: CitedRef[] }[];
  closingQuestion: string;
  /** Sophia's note beside it */
  reflection: { place: string; text: string; cite: CitedRef };
  /** For people who teach or lead groups */
  teach: { title: string; summary: string; outline: { step: string; minutes: number }[] };
  /** Thirty days that follow the thread */
  journey: { title: string; days: { title: string; cite: CitedRef }[] };
  reviewed: boolean;
}

export const FIRSTBORN: Discovery = {
  id: 'firstborn',
  title: 'One verse past Romans 8:28, a thread runs back to Genesis',
  verse: {
    text: 'For whom he foreknew, he also predestined to be conformed to the image of his Son, that he might be the firstborn among many brothers.',
    emphasis: 'firstborn among many brothers',
    cite: at('Romans 8:29', 'Romans', 8, 29),
  },
  lede: [
    'Paul calls Christ the firstborn. Read Scripture with that word in mind and a pattern appears: again and again, the expected heir is passed over, and God gives the blessing to someone else.',
    'It happens six times before Paul names where the pattern ends. Many readers know each story on its own but have never seen them side by side.',
  ],
  minutes: 6,
  thread: {
    title: 'The firstborn who wasn’t',
    sub: 'The expected heir → the one God chose',
    rows: [
      { from: 'Cain', to: 'Abel', cite: at('Gen 4:4–5', 'Genesis', 4, 4), note: 'God accepts the younger brother’s offering' },
      { from: 'Ishmael', to: 'Isaac', cite: at('Gen 17:19–21', 'Genesis', 17, 19), note: 'God establishes His covenant with the second son' },
      { from: 'Esau', to: 'Jacob', cite: at('Gen 25:23', 'Genesis', 25, 23), note: '“The elder will serve the younger”' },
      { from: 'Reuben', to: 'Joseph', cite: at('1 Chr 5:1–2', '1 Chronicles', 5, 1), note: 'The birthright goes to Joseph’s sons' },
      { from: 'Manasseh', to: 'Ephraim', cite: at('Gen 48:14–19', 'Genesis', 48, 14), note: 'Jacob crosses his hands to bless the younger' },
      { from: 'Eliab', to: 'David', cite: at('1 Sam 16:6–13', '1 Samuel', 16, 6), note: 'The youngest son, called in from the field' },
    ],
    end: { title: 'Christ, the firstborn', cites: [at('Rom 8:29', 'Romans', 8, 29), at('Col 1:15', 'Colossians', 1, 15)] },
  },
  sections: [
    {
      heading: 'A world ordered by birth',
      body: 'In the ancient world the firstborn son came first. He inherited a double portion and carried the family name forward. Israel’s own law protected that right. So when Scripture keeps telling stories where the firstborn is passed over, its first readers would have noticed.',
      cites: [at('Deuteronomy 21:17', 'Deuteronomy', 21, 17)],
    },
    {
      heading: 'Six times, God chooses',
      body: 'Cain is the firstborn, but the Lord looks with favor on Abel’s offering. Abraham pleads for Ishmael, but God says His covenant will stand with Isaac. Before the twins are born, God tells Rebekah that the elder will serve the younger. Reuben loses the birthright, and it passes to the sons of Joseph. Jacob crosses his hands and blesses Ephraim, the younger, over Manasseh. Samuel looks at tall Eliab and assumes he is the one, but God has chosen David, the youngest, still out with the sheep.',
      cites: [at('Genesis 4:4–5', 'Genesis', 4, 4), at('Genesis 17:18–21', 'Genesis', 17, 18), at('Genesis 25:23', 'Genesis', 25, 23), at('1 Chronicles 5:1–2', '1 Chronicles', 5, 1), at('Genesis 48:14–19', 'Genesis', 48, 14), at('1 Samuel 16:6–13', '1 Samuel', 16, 6)],
    },
    {
      heading: 'A rank, not only a birth order',
      body: 'Then God says something surprising about David, the youngest son: “I will also appoint him my firstborn.” Firstborn can be a place God gives, not only an accident of birth. God had already called Israel, a small and late nation, “my firstborn son.”',
      cites: [at('Psalm 89:27', 'Psalms', 89, 27), at('Exodus 4:22', 'Exodus', 4, 22)],
    },
    {
      heading: 'Where the pattern ends',
      body: 'Paul uses the same word for Christ. He is “the firstborn of all creation”: not the first thing God made, since all things were created through Him, but the one who holds first place over all of it. He is “the firstborn from the dead,” so that in everything He might be preeminent. Here the pattern turns. The true Firstborn does not keep His place to Himself. God’s purpose is to conform us to His image, so that He is the firstborn among many brothers and sisters.',
      cites: [at('Colossians 1:15–18', 'Colossians', 1, 15), at('Romans 8:29', 'Romans', 8, 29)],
    },
    {
      heading: 'What this shows about God',
      body: 'God’s choice has never rested on rank, strength, or who arrived first. He gives by grace. And in Christ He gives the firstborn’s inheritance to people who could never claim it, so that the church is called “the assembly of the firstborn who are enrolled in heaven.”',
      cites: [at('Hebrews 12:23', 'Hebrews', 12, 23)],
    },
  ],
  closingQuestion: 'Where has God chosen the unexpected in your life?',
  reflection: {
    place: 'Romans 8',
    text: 'God’s purpose is to make you like His Son, so that Jesus is the firstborn among many brothers and sisters. The chosen Son shares His place with everyone God calls.',
    cite: at('Romans 8:29', 'Romans', 8, 29),
  },
  teach: {
    title: 'The firstborn who wasn’t',
    summary: 'A ready outline for a 45-minute small group, built from this discovery.',
    outline: [
      { step: 'Open: who gets overlooked in our world?', minutes: 5 },
      { step: 'Read Genesis 25:19–34 and 48:8–20 aloud', minutes: 15 },
      { step: 'Trace the six reversals together', minutes: 10 },
      { step: 'Land on Romans 8:29 and Colossians 1:15', minutes: 10 },
      { step: 'Respond: pray for the overlooked', minutes: 5 },
    ],
  },
  journey: {
    title: 'The firstborn, 30 days',
    days: [
      { title: 'The firstborn who wasn’t', cite: at('Romans 8:29', 'Romans', 8, 29) },
      { title: 'The offering God accepted', cite: at('Genesis 4', 'Genesis', 4) },
      { title: 'The son of the promise', cite: at('Genesis 21', 'Genesis', 21) },
      { title: 'The elder will serve the younger', cite: at('Genesis 25:19–34', 'Genesis', 25, 19) },
      { title: 'The blessing Jacob took', cite: at('Genesis 27', 'Genesis', 27) },
      { title: 'Esau sells his birthright', cite: at('Hebrews 12:14–17', 'Hebrews', 12, 14) },
      { title: 'Reuben loses his place', cite: at('Genesis 49:1–4', 'Genesis', 49, 1) },
      { title: 'The birthright goes to Joseph', cite: at('1 Chronicles 5:1–2', '1 Chronicles', 5, 1) },
      { title: 'Jacob crosses his hands', cite: at('Genesis 48', 'Genesis', 48) },
      { title: 'Israel, My firstborn son', cite: at('Exodus 4:21–23', 'Exodus', 4, 21) },
      { title: 'The night of the firstborn', cite: at('Exodus 12:21–32', 'Exodus', 12, 21) },
      { title: 'The firstborn belong to God', cite: at('Exodus 13:1–16', 'Exodus', 13, 1) },
      { title: 'The Levites in place of the firstborn', cite: at('Numbers 3:11–13', 'Numbers', 3, 11) },
      { title: 'The double portion', cite: at('Deuteronomy 21:15–17', 'Deuteronomy', 21, 15) },
      { title: 'Perez breaks through', cite: at('Genesis 38:27–30', 'Genesis', 38, 27) },
      { title: 'The youngest son in the field', cite: at('1 Samuel 16', '1 Samuel', 16) },
      { title: 'I will appoint him My firstborn', cite: at('Psalm 89:19–37', 'Psalms', 89, 19) },
      { title: 'Ephraim is My firstborn', cite: at('Jeremiah 31:7–9', 'Jeremiah', 31, 7) },
      { title: 'Mourning as for a firstborn', cite: at('Zechariah 12:10', 'Zechariah', 12, 10) },
      { title: 'Her firstborn son', cite: at('Luke 2:1–7', 'Luke', 2, 1) },
      { title: 'Presented to the Lord', cite: at('Luke 2:21–24', 'Luke', 2, 21) },
      { title: 'The older brother who stayed home', cite: at('Luke 15:11–32', 'Luke', 15, 11) },
      { title: 'The last will be first', cite: at('Matthew 20:1–16', 'Matthew', 20, 1) },
      { title: 'God chose the weak', cite: at('1 Corinthians 1:26–31', '1 Corinthians', 1, 26) },
      { title: 'Not by works, but by Him who calls', cite: at('Romans 9:6–16', 'Romans', 9, 6) },
      { title: 'Firstborn of all creation', cite: at('Colossians 1:15–20', 'Colossians', 1, 15) },
      { title: 'When He brings the firstborn into the world', cite: at('Hebrews 1:1–6', 'Hebrews', 1, 1) },
      { title: 'The firstborn of the dead', cite: at('Revelation 1:4–8', 'Revelation', 1, 4) },
      { title: 'The assembly of the firstborn', cite: at('Hebrews 12:18–24', 'Hebrews', 12, 18) },
      { title: 'Many brothers and sisters', cite: at('Romans 8:28–39', 'Romans', 8, 28) },
    ],
  },
  reviewed: false,
};

// ---- Journey progress: day 1 is the day they first saw it ----

const JOURNEY_KEY = 'wl-discovery-journey';

export function journeyDay(discovery: Discovery, now = new Date()): number {
  try {
    const raw = localStorage.getItem(JOURNEY_KEY);
    const saved: Record<string, string> = raw ? JSON.parse(raw) : {};
    let start = saved[discovery.id];
    if (!start) {
      start = now.toISOString();
      localStorage.setItem(JOURNEY_KEY, JSON.stringify({ ...saved, [discovery.id]: start }));
    }
    const a = new Date(start);
    const days = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 86_400_000);
    return Math.min(discovery.journey.days.length, Math.max(1, days + 1));
  } catch {
    return 1;
  }
}

/** Show the teaching outline to people who lead or are preparing to */
export function wantsTeaching(quiz: { currentSeason?: string | null; communityPreference?: string | null }): boolean {
  return quiz.currentSeason === 'ministry_preparation' || quiz.communityPreference === 'group_leader';
}
