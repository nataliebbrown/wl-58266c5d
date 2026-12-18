import { beforeEach, describe, expect, it, vi } from 'vitest';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() {
      return store.size;
    },
  },
});
vi.mock('@/lib/constellation/notice', () => ({ noticeWriting: vi.fn(), takeBackLight: vi.fn(() => []) }));
vi.mock('@/lib/originalLanguage', () => ({ getChapterWords: vi.fn() }));
vi.mock('@/lib/studyResources', () => ({ fetchCrossRefs: vi.fn() }));

const { blockFor, blocksOf, externalLinks } = await import('./generate');
const { chapterProgress, completeTeaching, getSession, getSessions, openSession, saveAnswer, saveDebrief, finishDebrief } = await import('./session');
const { getMoments } = await import('@/lib/constellation/light');

const teaching = (start: number, end: number) => ({
  id: `teaching:Romans:8:${start}-${end}`, book: 'Romans', chapter: 8, start, end, label: `Romans 8:${start}–${end}`, title: 'T', intro: '',
  stops: [], god: { title: 'G', paragraphs: ['p'] }, debrief: { remember: [], word: null, connect: null, respond: 'Pray' }, sources: [],
});

describe('Behind the Text', () => {
  beforeEach(() => store.clear());

  it('teaches a chapter in the same blocks for everyone', () => {
    expect(blockFor(28, 39)).toEqual({ start: 25, end: 30 });
    expect(blockFor(37, 39)).toEqual({ start: 37, end: 39 });
    expect(blocksOf(13).map(b => `${b.start}-${b.end}`)).toEqual(['1-6', '7-12', '13-13']);
  });

  it('makes each teaching its own journal page, with your answers and debrief', () => {
    const t = teaching(25, 30);
    openSession(t);
    saveAnswer(t.id, 's1', 'I notice God is working even in the waiting.');
    saveDebrief(t.id, d => {
      d.respond = 'Thank you that you never let go.';
      d.skipped.push('word');
    });
    finishDebrief(t.id);
    const s = getSession(t.id)!;
    expect(s.answers.s1).toMatch(/waiting/);
    expect(s.debrief).toMatchObject({ respond: expect.stringMatching(/never let go/), skipped: ['word'] });
    expect(s.debriefDone && s.completedAt).toBeTruthy();
    expect(getSessions()).toHaveLength(1);
  });

  it('lights the passage once finished, and knows when a chapter is complete', () => {
    const blocks = blocksOf(13);
    blocks.slice(0, 2).forEach(b => {
      const t = teaching(b.start, b.end);
      openSession(t);
      completeTeaching(t);
    });
    expect(getMoments().some(m => m.source === 'study')).toBe(true);
    expect(chapterProgress('Romans', 8, 13)).toMatchObject({ done: 2, complete: false });
    const last = teaching(13, 13);
    openSession(last);
    completeTeaching(last);
    expect(chapterProgress('Romans', 8, 13).complete).toBe(true);
  });

  it('links each verse to Bible Hub and Blue Letter Bible', () => {
    expect(externalLinks('1 Corinthians', 13, 4)).toEqual({ bibleHub: 'https://biblehub.com/1_corinthians/13-4.htm', blueLetter: 'https://www.blueletterbible.org/bsb/1co/13/4/' });
  });
});
