// ============ The constellation's story: named constellations, monthly recaps, seasons ============
//
// Over months, a few groups of stars keep lighting up together. Those become
// named constellations ("The Shelter"), each with the verse where Scripture
// gathers those ways of God in one place. Each month gets a short recap of what
// God showed them, and the months fold into seasons ("Provider, Oct–Nov → Hope, Dec").

import { getStar } from './stars';
import { firstMet, getMoments, journey, type LightMoment } from './light';

const DAY = 86_400_000;

// ---- Named constellations ----

interface Pattern {
  name: string;
  verse: string;
  /** In Sophia's voice: what this group of stars says about Him together */
  line: string;
  stars: string[];
}

/** Ways of God that Scripture keeps putting side by side */
const PATTERNS: Pattern[] = [
  { name: 'The Shelter', verse: 'Psalm 46:1', line: 'God as the place you run to: refuge, strength, a very present help.', stars: ['refuge', 'fortress', 'hiding-place', 'shield', 'rock', 'strength', 'keeper', 'deliverer'] },
  { name: 'The Shepherd’s Table', verse: 'Psalm 23:5', line: 'God who leads you, feeds you and gives you rest.', stars: ['shepherd', 'raah', 'provider', 'jireh', 'guide', 'rest', 'sustainer', 'bread'] },
  { name: 'The Dawn After the Night', verse: 'Psalm 30:5', line: 'God who stays with you in sorrow and brings the morning.', stars: ['hope', 'comforter', 'wipes-tears', 'turns-mourning', 'beauty-from-ashes', 'weeps', 'morning-star', 'restorer'] },
  { name: 'The Healing Hand', verse: 'Psalm 147:3', line: 'God who binds up the brokenhearted and makes whole.', stars: ['healer', 'rapha', 'physician', 'restorer', 'compassionate', 'life', 'gentle'] },
  { name: 'The Homecoming', verse: 'Luke 15:20', line: 'The Father who runs to meet you and welcomes you home.', stars: ['father', 'abba', 'welcomes', 'adopts', 'adoption', 'forgiving', 'seeks', 'merciful', 'loving', 'fatherless'] },
  { name: 'The Unbroken Promise', verse: 'Lamentations 3:22–23', line: 'God who keeps His word, morning after morning.', stars: ['faithful', 'promise', 'unchanging', 'trustworthy', 'el-olam', 'remembers', 'true', 'eternal'] },
  { name: 'The Still Waters', verse: 'Isaiah 26:3', line: 'God who quiets the heart with His peace and His nearness.', stars: ['peace', 'shalom', 'rest', 'prince-of-peace', 'present', 'gentle', 'carries'] },
  { name: 'The Throne', verse: 'Isaiah 6:1–3', line: 'God high and lifted up: holy, sovereign, worthy of it all.', stars: ['sovereign', 'king', 'king-of-kings', 'el-elyon', 'majestic', 'glorious', 'powerful', 'holy', 'worthy', 'sabaoth'] },
  { name: 'The Listening Ear', verse: 'Psalm 34:15', line: 'God who sees you, hears you and answers.', stars: ['hears', 'answers', 'sees', 'el-roi', 'intercedes', 'high-priest', 'remembers'] },
  { name: 'The Rescue', verse: 'Exodus 14:14', line: 'God who fights for you and makes a way where there was none.', stars: ['deliverer', 'savior', 'warrior', 'makes-a-way', 'redeemer', 'overcomes', 'nissi'] },
  { name: 'The Cross', verse: 'Romans 5:8', line: 'God who gave Himself for you while you were still far off.', stars: ['lamb', 'servant', 'ransom', 'gracious', 'justifies', 'reconciles', 'mediator', 'forgiving', 'humble'] },
  { name: 'The Empty Tomb', verse: 'John 11:25', line: 'God who raises the dead and makes all things new.', stars: ['resurrection', 'raises', 'life', 'overcomes', 'makes-new', 'returns', 'firstborn'] },
  { name: 'The Near Presence', verse: 'Psalm 139:7–10', line: 'God who is with you, everywhere you go.', stars: ['present', 'immanuel', 'shammah', 'everywhere', 'helper', 'keeper'] },
  { name: 'The Wellspring', verse: 'John 7:38', line: 'God who satisfies: living water, joy, more than enough.', stars: ['living-water', 'joy', 'bread', 'vine', 'delights', 'generous', 'blesses'] },
  { name: 'The Potter’s Wheel', verse: 'Isaiah 64:8', line: 'God who shapes you, calls you and grows good fruit in you.', stars: ['potter', 'gardener', 'disciplines', 'bears-fruit', 'calls', 'equips', 'mekoddishkem', 'sends'] },
];

export interface NamedConstellation {
  /** Its stars, sorted and joined: stable across visits */
  id: string;
  name: string;
  verse: string;
  line: string;
  stars: string[];
  /** The lines that make it */
  edges: [string, string][];
  /** When these stars first lit up together */
  since: string;
  /** Lit together in the last 30 days */
  active: boolean;
}

/** How many times each pair lit together (the same moment, or the same day), over everything */
function pairCounts(moments: LightMoment[]) {
  const pairs = new Map<string, { n: number; first: string; last: string }>();
  const add = (x: string, y: string, at: string) => {
    if (x === y) return;
    const k = x < y ? `${x}|${y}` : `${y}|${x}`;
    const p = pairs.get(k);
    if (!p) pairs.set(k, { n: 1, first: at, last: at });
    else pairs.set(k, { n: p.n + 1, first: at < p.first ? at : p.first, last: at > p.last ? at : p.last });
  };
  for (const m of moments) for (let i = 0; i < m.stars.length; i++) for (let j = i + 1; j < m.stars.length; j++) add(m.stars[i], m.stars[j], m.at);
  const byDay = new Map<string, Set<string>>();
  for (const m of moments) {
    const d = m.at.slice(0, 10);
    if (!byDay.has(d)) byDay.set(d, new Set());
    byDay.get(d)!.add(m.stars[0]);
  }
  for (const [d, set] of byDay) {
    const l = [...set];
    for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) add(l[i], l[j], `${d}T12:00:00.000Z`);
  }
  return pairs;
}

/** Groups of three or more stars that keep lighting up together, each given a name */
export function namedConstellations(moments = getMoments(), now = Date.now(), minTimes = 3): NamedConstellation[] {
  const pairs = pairCounts(moments);
  const edges = [...pairs.entries()].filter(([, v]) => v.n >= minTimes);
  // Light per star over everything, to keep the strongest when a group grows large
  const total: Record<string, number> = {};
  for (const m of moments) for (const s of m.stars) total[s] = (total[s] ?? 0) + m.weight;

  // Join stars that share a recurring line
  const parent = new Map<string, string>();
  const find = (x: string): string => {
    if (!parent.has(x)) parent.set(x, x);
    const p = parent.get(x)!;
    if (p === x) return x;
    const r = find(p);
    parent.set(x, r);
    return r;
  };
  for (const [k] of edges) {
    const [a, b] = k.split('|');
    parent.set(find(a), find(b));
  }
  const groups = new Map<string, Set<string>>();
  for (const [k] of edges) for (const s of k.split('|')) {
    const r = find(s);
    if (!groups.has(r)) groups.set(r, new Set());
    groups.get(r)!.add(s);
  }

  const used = new Set<string>();
  const out: NamedConstellation[] = [];
  const list = [...groups.values()]
    .map(g => [...g].sort((a, b) => (total[b] ?? 0) - (total[a] ?? 0)).slice(0, 7))
    .filter(g => g.length >= 3)
    .sort((a, b) => b.reduce((n, s) => n + (total[s] ?? 0), 0) - a.reduce((n, s) => n + (total[s] ?? 0), 0));

  for (const stars of list) {
    const set = new Set(stars);
    const mine = edges.filter(([k]) => k.split('|').every(s => set.has(s)));
    const since = mine.reduce((m, [, v]) => (v.first < m ? v.first : m), mine[0]?.[1].first ?? new Date(now).toISOString());
    const last = mine.reduce((m, [, v]) => (v.last > m ? v.last : m), '');
    // The pattern it overlaps most (at least two stars), not already given to a brighter group
    const best = PATTERNS.filter(p => !used.has(p.name))
      .map(p => ({ p, n: p.stars.filter(s => set.has(s)).length }))
      .filter(x => x.n >= 2)
      .sort((a, b) => b.n - a.n)[0]?.p;
    const lead = getStar(stars[0]);
    if (best) used.add(best.name);
    out.push({
      id: [...stars].sort().join('+'),
      name: best?.name ?? `The ${lead?.label ?? 'Unnamed'} Constellation`,
      verse: best?.verse ?? lead?.anchor ?? '',
      line: best?.line ?? `${stars.map(s => getStar(s)?.label).filter(Boolean).join(', ')}: ways God keeps meeting you together.`,
      stars,
      edges: mine.map(([k]) => k.split('|') as [string, string]),
      since,
      active: !!last && now - new Date(last).getTime() < 30 * DAY,
    });
  }
  return out;
}

// ---- Monthly recap ----

export interface MonthRecap {
  /** "2026-11" */
  month: string;
  /** "November" */
  name: string;
  topStars: string[];
  /** Met for the first time this month */
  newStars: string[];
  /** The moment that stood out (what they wrote or studied, before a chapter read) */
  highlight: LightMoment | null;
  /** Pairs that lit up together more than once this month */
  pairs: [string, string][];
  days: number;
  moments: number;
}

const STANDOUT: Record<string, number> = { portrait: 6, journal: 5, study: 4, discovery: 3, insight: 3, practice: 2, chat: 2, plan: 1, reading: 1, highlight: 0 };

export function monthRecap(month: string, moments = getMoments()): MonthRecap | null {
  const mine = moments.filter(m => m.at.startsWith(month));
  if (!mine.length) return null;
  const light: Record<string, number> = {};
  for (const m of mine) for (const s of m.stars) light[s] = (light[s] ?? 0) + m.weight / m.stars.length ** 0.5;
  const met = firstMet(moments);
  const pairs = [...pairCounts(mine).entries()]
    .filter(([, v]) => v.n >= 2)
    .sort((a, b) => b[1].n - a[1].n)
    .slice(0, 3)
    .map(([k]) => k.split('|') as [string, string]);
  const highlight = [...mine].sort((a, b) => (STANDOUT[b.source] ?? 0) - (STANDOUT[a.source] ?? 0) || b.weight - a.weight || b.at.localeCompare(a.at))[0] ?? null;
  return {
    month,
    name: new Date(`${month}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long' }),
    topStars: Object.entries(light).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id),
    newStars: Object.entries(met).filter(([, at]) => at.startsWith(month)).sort((a, b) => a[1].localeCompare(b[1])).map(([id]) => id),
    highlight,
    pairs,
    days: new Set(mine.map(m => m.at.slice(0, 10))).size,
    moments: mine.length,
  };
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const SEEN_KEY = 'wl-constellation-recap-seen';

/** Last month's recap, offered in the first week of the new month until they open or dismiss it */
export function recapToOffer(now = new Date(), moments = getMoments()): MonthRecap | null {
  if (now.getDate() > 7) return null;
  const last = monthKey(new Date(now.getFullYear(), now.getMonth() - 1, 15));
  try {
    if (localStorage.getItem(SEEN_KEY) === last) return null;
  } catch {
    /* ignore */
  }
  return monthRecap(last, moments);
}

export function markRecapSeen(month: string) {
  try {
    localStorage.setItem(SEEN_KEY, month);
  } catch {
    /* ignore */
  }
}

// ---- Seasons: the months folded together ----

export interface SeasonSpan {
  star: string;
  from: string;
  to: string;
}

/** Consecutive months led by the same star become one season, oldest first */
export function seasonsTimeline(moments = getMoments()): SeasonSpan[] {
  const out: SeasonSpan[] = [];
  for (const m of journey(moments)) {
    const prev = out[out.length - 1];
    const next = monthKey(new Date(Number(prev?.to.slice(0, 4)), Number(prev?.to.slice(5, 7)), 15));
    if (prev && prev.star === m.stars[0] && next === m.month) prev.to = m.month;
    else out.push({ star: m.stars[0], from: m.month, to: m.month });
  }
  return out;
}

/** "Oct–Nov" / "Dec" (with the year when it isn't this year) */
export function spanLabel(span: SeasonSpan, now = new Date()) {
  const f = (ym: string) => new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-US', { month: 'short', ...(ym.slice(0, 4) !== String(now.getFullYear()) ? { year: 'numeric' } : {}) });
  return span.from === span.to ? f(span.from) : `${f(span.from)}–${f(span.to)}`;
}
