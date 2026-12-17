// ============ When each sentence is spoken (Behind the Text narration) ============
//
// The recordings are 16-bit mono WAV, built on the server one paragraph at a time with exactly
// 0.7 s of digital silence between paragraphs (sophia-voice). So the paragraph boundaries can be
// found exactly, in any recording, old or new: runs of pure zeros. Inside a paragraph the voice
// pauses briefly at the end of each sentence; the quietest gaps mark where sentences begin.
// Where the gaps can't be found, sentences share the paragraph's time by length.

export interface SpokenSentence {
  /** Which paragraph of the narrated text, and which sentence in it */
  para: number;
  sentence: number;
  text: string;
  start: number;
  end: number;
}

/** The same splitting the server uses */
export function splitParagraphs(text: string): string[][] {
  return text
    .split(/\n{2,}/)
    .map(p => p.trim())
    .filter(Boolean)
    .map(p => splitSentences(p));
}

export function splitSentences(p: string): string[] {
  return p
    .split(/(?<=[.!?…][”"’']?)\s+(?=[“"‘']?[A-Z0-9])/)
    .map(x => x.trim())
    .filter(Boolean);
}

interface Pcm {
  samples: Int16Array;
  rate: number;
}

function readWav(buf: ArrayBuffer): Pcm | null {
  const v = new DataView(buf);
  if (buf.byteLength < 44 || v.getUint32(0, false) !== 0x52494646) return null; // "RIFF"
  let rate = 24000;
  let o = 12;
  while (o + 8 <= buf.byteLength) {
    const id = v.getUint32(o, false);
    const len = v.getUint32(o + 4, true);
    if (id === 0x666d7420) rate = v.getUint32(o + 12, true); // "fmt "
    if (id === 0x64617461) {
      // "data"
      const n = Math.floor(Math.min(len, buf.byteLength - o - 8) / 2);
      return { samples: new Int16Array(buf.slice(o + 8, o + 8 + n * 2)), rate };
    }
    o += 8 + len + (len % 2);
  }
  return null;
}

/** Runs of digital silence (exact zeros) at least 80 ms long, in seconds */
function silences({ samples, rate }: Pcm): [number, number][] {
  const runs: [number, number][] = [];
  const min = Math.round(rate * 0.08);
  let z = 0;
  for (let i = 0; i <= samples.length; i++) {
    if (i < samples.length && samples[i] === 0) {
      z++;
      continue;
    }
    if (z >= min) runs.push([(i - z) / rate, i / rate]);
    z = 0;
  }
  return runs;
}

/** Spread a span across pieces by their length */
function byLength(from: number, to: number, lens: number[]): number[] {
  const total = lens.reduce((x, y) => x + y, 0) || 1;
  let acc = 0;
  return lens.slice(0, -1).map(l => from + ((acc += l) / total) * (to - from));
}

/**
 * Where sentences begin inside a paragraph: of the pauses found, the ones that make each sentence's
 * length best match its share of the words (the voice also pauses at commas, so the longest pauses
 * alone can mislead). Null if there aren't enough pauses.
 */
function bestBreaks(from: number, to: number, lens: number[], pauses: number[]): number[] | null {
  const k = lens.length - 1;
  if (k === 0) return [];
  if (pauses.length < k) return null;
  const total = lens.reduce((x, y) => x + y, 0) || 1;
  const expect = lens.map(l => ((to - from) * l) / total);
  const cost = (dur: number, i: number) => ((dur - expect[i]) * (dur - expect[i])) / Math.max(expect[i], 0.5);
  // dp[j][c]: best cost with break j at pause c
  const n = pauses.length;
  const dp: number[][] = Array.from({ length: k }, () => new Array(n).fill(Infinity));
  const from_: number[][] = Array.from({ length: k }, () => new Array(n).fill(-1));
  for (let c = 0; c < n; c++) dp[0][c] = cost(pauses[c] - from, 0);
  for (let j = 1; j < k; j++)
    for (let c = j; c < n; c++)
      for (let p = j - 1; p < c; p++) {
        const v = dp[j - 1][p] + cost(pauses[c] - pauses[p], j);
        if (v < dp[j][c]) (dp[j][c] = v), (from_[j][c] = p);
      }
  let best = -1;
  let bestV = Infinity;
  for (let c = k - 1; c < n; c++) {
    const v = dp[k - 1][c] + cost(to - pauses[c], k);
    if (v < bestV) (bestV = v), (best = c);
  }
  if (best < 0) return null;
  const out: number[] = [];
  for (let j = k - 1, c = best; j >= 0; c = from_[j][c], j--) out.unshift(pauses[c]);
  return out;
}

/** Every sentence of the narrated text, with when it is spoken */
export function timeSentences(buf: ArrayBuffer, text: string): SpokenSentence[] {
  const paras = splitParagraphs(text);
  const pcm = readWav(buf);
  const duration = pcm ? pcm.samples.length / pcm.rate : 0;
  const runs = pcm ? silences(pcm) : [];
  // Paragraphs: the server's 0.7 s silences (one unbroken run each); the longest ones if there are extra
  const long = runs
    .filter(([a, b]) => b - a >= 0.6)
    .sort((x, y) => y[1] - y[0] - (x[1] - x[0]))
    .slice(0, Math.max(0, paras.length - 1))
    .sort((x, y) => x[0] - y[0]);
  let spans: [number, number][];
  if (pcm && long.length === paras.length - 1) {
    spans = [];
    let start = 0;
    for (const [a, b] of long) (spans.push([start, a]), (start = b));
    spans.push([start, duration]);
  } else {
    const cuts = byLength(0, duration, paras.map(p => p.join(' ').length));
    spans = paras.map((_, i) => [i ? cuts[i - 1] : 0, i < cuts.length ? cuts[i] : duration]);
  }
  const out: SpokenSentence[] = [];
  paras.forEach((sents, pi) => {
    const [from, to] = spans[pi];
    const lens = sents.map(x => x.length);
    // Pauses well inside the paragraph (not its leading or trailing quiet); a sentence starts as one ends
    const pauses = runs.filter(([a, b]) => b - a >= 0.12 && a > from + 0.5 && b < to - 0.5).map(([, b]) => b);
    const breaks = bestBreaks(from, to, lens, pauses) ?? byLength(from, to, lens);
    sents.forEach((x, si) => out.push({ para: pi, sentence: si, text: x, start: si === 0 ? from : breaks[si - 1], end: si === sents.length - 1 ? to : breaks[si] }));
  });
  return out;
}

/** The sentence being spoken at a moment (the last one started, holding through the pause after it) */
export function spokenAt(timing: SpokenSentence[], t: number): SpokenSentence | null {
  let cur: SpokenSentence | null = null;
  for (const s of timing) {
    if (s.start <= t + 0.05) cur = s;
    else break;
  }
  return cur;
}

// ---- Loading: one download serves both the player and the timing ----

const loaded = new Map<string, Promise<{ src: string; timing: SpokenSentence[] }>>();

export function loadSpoken(url: string, text: string): Promise<{ src: string; timing: SpokenSentence[] }> {
  let p = loaded.get(url);
  if (!p) {
    p = fetch(url)
      .then(r => {
        if (!r.ok) throw new Error('Couldn’t load the narration.');
        return r.arrayBuffer();
      })
      .then(buf => ({ src: URL.createObjectURL(new Blob([buf], { type: 'audio/wav' })), timing: timeSentences(buf, text) }));
    p.catch(() => loaded.delete(url));
    loaded.set(url, p);
  }
  return p;
}

// ---- Which verses a sentence is about ----

const plain = (s: string) =>
  s
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * The verses of this chapter a sentence points at: by number ("verse 3", "verses 3–5", "Isaiah 40:3"),
 * by quoting them, or by naming a phrase Sophia marked. Empty when it speaks generally.
 */
export function versesSpoken(sentence: string, ctx: { book: string; chapter: number; verses: { n: number; text: string }[]; marks?: { verse: number; phrase: string }[] }): number[] {
  const have = new Set(ctx.verses.map(v => v.n));
  const out = new Set<number>();
  const range = (a: number, b: number) => {
    for (let v = a; v <= Math.min(b, a + 12); v++) if (have.has(v)) out.add(v);
  };
  // "verse 3", "verses 3 and 4", "verses 3–5", "vv. 3-5"
  for (const m of sentence.matchAll(/\b(?:verses?|vv?\.)\s*(\d+)(?:\s*(?:[–—-]|to|and|&)\s*(\d+))?/gi)) range(Number(m[1]), Number(m[2] ?? m[1]));
  // "Isaiah 40:3" or "40:3–5" in this chapter (a book named must be this one)
  const bookRe = ctx.book.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const m of sentence.matchAll(new RegExp(`(?:\\b(${bookRe})\\s+)?\\b(\\d+):(\\d+)(?:\\s*[–—-]\\s*(\\d+))?`, 'gi'))) {
    const before = sentence.slice(Math.max(0, (m.index ?? 0) - 25), m.index ?? 0);
    const otherBook = !m[1] && /[A-Z][a-z]+\s*$/.test(before) && !new RegExp(`${bookRe}\\s*$`, 'i').test(before);
    if (Number(m[2]) === ctx.chapter && !otherBook) range(Number(m[3]), Number(m[4] ?? m[3]));
  }
  // Quoted words that appear in a verse (at least two words, so "Comfort" alone still counts if it's distinctive)
  for (const m of sentence.matchAll(/[“"]([^”"]{3,})[”"]/g)) {
    const q = plain(m[1]);
    if (!q) continue;
    const hits = ctx.verses.filter(v => plain(v.text).includes(q));
    if (hits.length && hits.length <= 2) hits.forEach(v => out.add(v.n));
  }
  // A phrase Sophia marked in the text
  const s = plain(sentence);
  for (const mk of ctx.marks ?? []) if (mk.phrase && s.includes(plain(mk.phrase))) out.add(mk.verse);
  return [...out].sort((a, b) => a - b);
}
