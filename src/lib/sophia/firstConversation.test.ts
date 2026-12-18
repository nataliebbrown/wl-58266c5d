import { beforeEach, describe, expect, it } from 'vitest';

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
  },
});
const { findPassage, firstConversationAvailable, openingFor, peekTalkTour, queueTalkTour, clearTalkTour } = await import('./firstConversation');

describe('a first conversation with Sophia', () => {
  beforeEach(() => store.clear());

  it('opens with a question for who they are, their season first when it’s hard or questioning', () => {
    expect(openingFor('new_to_faith', 'spiritual_growth').key).toBe('new_to_faith');
    expect(openingFor('new_to_faith', 'difficult_situation').key).toBe('difficult_situation');
    expect(openingFor('believer_going_deeper', 'questions_doubts').key).toBe('questions_doubts');
    expect(openingFor(null, null).key).toBe('default');
    for (const bg of ['new_to_faith', 'exploring_faith', 'believer_going_deeper', 'pastor_leader', 'seminary_student']) {
      const o = openingFor(bg, null);
      expect(o.text.endsWith('?'), bg).toBe(true);
      expect(o.replies.length, bg).toBeGreaterThanOrEqual(3);
    }
  });

  it('is a draft until reviewed', () => {
    expect(firstConversationAvailable()).toBe(false);
    store.set('wl-preview-drafts', '1');
    expect(firstConversationAvailable()).toBe(true);
  });

  it('finds the passage she mentioned', () => {
    expect(findPassage('Start with the **Gospel of Mark**, then read Mark 1 slowly.')?.label).toBe('Mark 1');
    expect(findPassage('As John 3:16 says…')?.ref).toEqual({ book: 'John', chapter: 3, verse: 16 });
    expect(findPassage('Psalm 23 is a good place to rest.')?.ref).toEqual({ book: 'Psalms', chapter: 23 });
    expect(findPassage('Read 1 John 4 and then John 1.')?.label).toBe('1 John 4');
    expect(findPassage('Mark 99 is not a chapter')).toBeNull();
    expect(findPassage('No passage here.')).toBeNull();
  });

  it('hands Home what happened', () => {
    queueTalkTour({ conversationId: 'c1', kept: true });
    expect(peekTalkTour()).toEqual({ conversationId: 'c1', kept: true });
    clearTalkTour();
    expect(peekTalkTour()).toBeNull();
  });
});
