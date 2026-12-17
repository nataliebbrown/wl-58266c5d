import { describe, expect, it } from 'vitest';
import { spokenAt, splitParagraphs, timeSentences, versesSpoken } from './spokenTiming';

const ctx = {
  book: 'Isaiah',
  chapter: 40,
  verses: [
    { n: 1, text: 'Comfort, comfort my people, says your God.' },
    { n: 2, text: 'Speak tenderly to Jerusalem, and cry to her that her warfare is ended.' },
    { n: 3, text: 'A voice cries: In the wilderness prepare the way of the LORD; make straight in the desert a highway for our God.' },
    { n: 4, text: 'Every valley shall be lifted up, and every mountain and hill be made low.' },
  ],
  marks: [{ verse: 4, phrase: 'every valley' }],
};

describe('versesSpoken', () => {
  it('finds verse numbers', () => {
    expect(versesSpoken('Look at verse 2.', ctx)).toEqual([2]);
    expect(versesSpoken('In verses 3–4 the road is built.', ctx)).toEqual([3, 4]);
    expect(versesSpoken('Isaiah 40:3 is quoted by all four Gospels.', ctx)).toEqual([3]);
  });
  it('ignores references to other chapters and books', () => {
    expect(versesSpoken('Isaiah 39:6-7 predicted the exile.', ctx)).toEqual([]);
    expect(versesSpoken('Matthew 40:3 does not exist.', ctx)).toEqual([]);
  });
  it('finds quotes and marked phrases', () => {
    expect(versesSpoken('God says “my people,” and means it.', ctx)).toEqual([1]);
    expect(versesSpoken('The Hebrew for "make straight" is yashru.', ctx)).toEqual([3]);
    expect(versesSpoken('Every valley rises.', ctx)).toEqual([4]);
    expect(versesSpoken('The comfort starts with God’s own heart.', ctx)).toEqual([]);
  });
});

describe('timeSentences', () => {
  // A WAV like the server's: speech (noise), 0.35 s silence between sentences, 0.7 s between paragraphs
  function wav(parts: number[][]): ArrayBuffer {
    const rate = 24000;
    const chunks: number[] = [];
    parts.forEach((sents, pi) => {
      sents.forEach((sec, si) => {
        for (let i = 0; i < sec * rate; i++) chunks.push(((i * 7919) % 2000) - 1000 || 1);
        if (si < sents.length - 1) for (let i = 0; i < 0.35 * rate; i++) chunks.push(0);
      });
      if (pi < parts.length - 1) for (let i = 0; i < 0.7 * rate; i++) chunks.push(0);
    });
    const buf = new ArrayBuffer(44 + chunks.length * 2);
    const v = new DataView(buf);
    [...'RIFF'].forEach((c, i) => v.setUint8(i, c.charCodeAt(0)));
    [...'WAVEfmt '].forEach((c, i) => v.setUint8(8 + i, c.charCodeAt(0)));
    v.setUint32(16, 16, true);
    v.setUint32(24, rate, true);
    [...'data'].forEach((c, i) => v.setUint8(36 + i, c.charCodeAt(0)));
    v.setUint32(40, chunks.length * 2, true);
    chunks.forEach((x, i) => v.setInt16(44 + i * 2, x, true));
    return buf;
  }
  it('finds paragraphs and sentences from the silences', () => {
    const text = 'A title\n\nFirst one here. Second one is longer than that.\n\nLast paragraph.';
    expect(splitParagraphs(text).map(p => p.length)).toEqual([1, 2, 1]);
    const t = timeSentences(wav([[1.5], [2, 3], [2]]), text);
    expect(t.map(s => [s.para, s.sentence])).toEqual([[0, 0], [1, 0], [1, 1], [2, 0]]);
    expect(t[1].start).toBeCloseTo(2.2, 1);
    expect(t[2].start).toBeCloseTo(4.55, 1);
    expect(t[3].start).toBeCloseTo(8.25, 1);
    expect(spokenAt(t, 5)?.text).toBe('Second one is longer than that.');
  });
});
