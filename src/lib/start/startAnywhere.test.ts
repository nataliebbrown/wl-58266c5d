import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { getBookFocus } from '@/lib/home/bookFocus';
import { FEELINGS, SECTIONS, firstTab, startChapter, understand } from './startAnywhere';

describe('start wherever you like', () => {
  it('puts every book in one section, each with a real starting chapter and a line about it', () => {
    const all = SECTIONS.flatMap(s => s.books);
    expect(all).toEqual(BIBLE_BOOKS.map(b => b.name));
    for (const b of BIBLE_BOOKS) {
      expect(startChapter(b.name), b.name).toBeLessThanOrEqual(b.chapters);
      expect(getBookFocus(b.name), b.name).toBeDefined();
    }
  });

  it('offers real passages for every feeling', () => {
    for (const f of FEELINGS) {
      expect(f.passages.length, f.id).toBeGreaterThanOrEqual(2);
      for (const p of f.passages) {
        const book = BIBLE_BOOKS.find(b => b.name === p.book);
        expect(book, `${f.id}: ${p.book}`).toBeDefined();
        expect(p.chapter, `${f.id}: ${p.book} ${p.chapter}`).toBeLessThanOrEqual(book!.chapters);
      }
    }
  });

  it('understands what they type', () => {
    expect(understand('John 3:16')).toMatchObject({ kind: 'passage', label: 'John 3:16' });
    expect(understand('psalm 23')).toMatchObject({ kind: 'passage', label: 'Psalm 23' });
    expect(understand('1 Corinthians 13')).toMatchObject({ kind: 'passage', label: '1 Corinthians 13' });
    expect(understand('John 99')?.kind).not.toBe('passage');
    expect(understand('I feel anxious')).toMatchObject({ kind: 'feeling', feeling: { id: 'anxious' } });
    expect(understand('so tired')).toMatchObject({ kind: 'feeling', feeling: { id: 'tired' } });
    expect(understand('Why does God allow suffering?')).toMatchObject({ kind: 'question' });
    expect(understand('how do I start praying')).toMatchObject({ kind: 'question' });
    expect(understand('forgiveness')).toMatchObject({ kind: 'topic', text: 'forgiveness' });
    expect(understand('   ')).toBeNull();
  });

  it('opens on the way of browsing that suits them', () => {
    expect(firstTab('exploring_faith', 'reading_reflection', 'spiritual_growth')).toBe('questions');
    expect(firstTab('seminary_student', 'reading_reflection', 'understand_bible')).toBe('books');
    expect(firstTab('new_to_faith', 'visual_learner', 'spiritual_growth')).toBe('books');
    expect(firstTab('believer_going_deeper', 'reading_reflection', 'difficult_situation')).toBe('feelings');
  });
});
