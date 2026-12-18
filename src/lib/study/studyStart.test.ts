import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { getMethod } from '@/lib/studyMethods/methods';
import { groupGuide, readPassage, suggestMethod, suggestPassage } from './studyStart';

describe('follow a guided study', () => {
  it('suggests a real passage for everyone, gentler in a hard season', () => {
    for (const background of ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student', null]) {
      const { ref } = suggestPassage({ background });
      const book = BIBLE_BOOKS.find(b => b.name === ref.book);
      expect(book && ref.chapter <= book.chapters, String(background)).toBe(true);
    }
    expect(suggestPassage({ background: 'seminary_student', season: 'difficult_situation' }).ref).toEqual({ book: 'Psalms', chapter: 23 });
  });

  it('picks a method that fits their time and who they are', () => {
    expect(suggestMethod({ background: 'seminary_student' }, 30).id).toBe('inductive');
    expect(suggestMethod({ background: 'new_to_faith' }, 20).id).toBe('soap');
    expect(suggestMethod({ background: 'pastor_leader', community: 'group_leader' }, 20).id).toBe('discovery');
    expect(suggestMethod({ background: 'pastor_leader', community: 'group_leader' }, 10).id).toBe('soap');
    expect(suggestMethod({ style: 'connections_patterns' }, 20).id).toBe('word');
    expect(suggestMethod({ season: 'difficult_situation', community: 'group_leader' }, 30).id).toBe('lectio');
    for (const m of [10, 20, 30] as const) expect(getMethod(suggestMethod({}, m).id), String(m)).toBeDefined();
  });

  it('reads a passage they type', () => {
    expect(readPassage('john 3')).toEqual({ book: 'John', chapter: 3 });
    expect(readPassage('psalm 23')).toEqual({ book: 'Psalms', chapter: 23 });
    expect(readPassage('Romans 99')).toBeNull();
    expect(readPassage('love')).toBeNull();
  });

  it('turns a study into questions for a group, without anyone’s answers', () => {
    const g = groupGuide('discovery', { book: 'Luke', chapter: 15 });
    expect(g).toMatch(/^Discovery Bible Study · Luke 15/);
    expect(g).toMatch(/Read Luke 15 aloud together/);
    expect(g).not.toMatch(/\{passage\}/);
  });
});
