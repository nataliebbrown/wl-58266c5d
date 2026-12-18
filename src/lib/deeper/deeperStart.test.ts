import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { DISCOVERIES } from '@/lib/home/discoveries';
import { PASSAGES, pickPassages, readLoved } from './deeperStart';

describe('go deeper in a familiar passage', () => {
  it('points every passage at a real discovery (hand-written by a verse inside it, or a real range of at most 8 verses)', () => {
    for (const p of Object.values(PASSAGES)) {
      const book = BIBLE_BOOKS.find(b => b.name === p.request.book);
      expect(book && p.request.chapter <= book.chapters, p.id).toBe(true);
      if (p.handWritten) {
        const d = DISCOVERIES.find(x => x.id === p.handWritten)!;
        expect(d, p.id).toBeDefined();
        const r = p.request;
        expect('verse' in r && d.walkthrough.verses.some(v => v.n === r.verse), p.id).toBe(true);
      } else {
        expect('start' in p.request && p.request.end - p.request.start <= 7, p.id).toBe(true);
      }
    }
  });

  it('picks three for who they are, their season first, tipped by today', () => {
    expect(pickPassages('believer_going_deeper', 'spiritual_growth').map(p => p.id)).toEqual(['romans-8', 'psalm-23', 'john-3']);
    expect(pickPassages('pastor_leader', null).map(p => p.id)).toEqual(['john-15', 'john-21', 'psalm-23']);
    expect(pickPassages('seminary_student', 'difficult_situation')[0].id).toBe('psalm-23');
    expect(pickPassages('new_to_faith', 'questions_doubts')[0].id).toBe('john-20');
    const heavy = { gentle: true, god: { place: 'near-settled' } } as never;
    expect(pickPassages('seminary_student', null, heavy).map(p => p.id)).toEqual(['psalm-23', 'romans-8', 'john-1']);
    const farAway = { gentle: false, god: { place: 'far-wrestling' } } as never;
    expect(pickPassages('exploring_faith', null, farAway)[0].id).toBe('john-20');
    for (const bg of ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student', null]) expect(pickPassages(bg, null), String(bg)).toHaveLength(3);
  });

  it('reads a passage they love', () => {
    expect(readLoved('John 11:35')).toEqual({ request: { book: 'John', chapter: 11, verse: 35 }, label: 'John 11:35' });
    expect(readLoved('psalm 46')).toEqual({ request: { book: 'Psalms', chapter: 46, verse: 1 }, label: 'Psalm 46' });
    expect(readLoved('Hezekiah 3')).toBeNull();
  });
});
