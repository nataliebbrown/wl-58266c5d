import { describe, expect, it } from 'vitest';
import { parseRef, plainText, prayersIn, previewText, splitPrayers, tagsIn } from './refs';
import { fromPlainText } from './RichEditor';

describe('journal text', () => {
  it('reads Scripture references', () => {
    expect(parseRef('Romans 8:28')).toMatchObject({ book: 'Romans', chapter: 8, verse: 28 });
    expect(parseRef('1 John 4:7-12')).toMatchObject({ book: '1 John', chapter: 4, verse: 7, endVerse: 12 });
    expect(parseRef('Psalm 23')).toMatchObject({ book: 'Psalms', chapter: 23 });
    expect(parseRef('Romans 99')).toBeNull();
    expect(parseRef('hello')).toBeNull();
  });

  it('finds tags and prayers', () => {
    expect(tagsIn('Grateful #Family and #trust, #trust again')).toEqual(['family', 'trust']);
    expect(prayersIn(':::prayer {answered="2026-12-16"}\nA\n:::\n\n:::prayer\nB\n:::')).toEqual({ answered: 1, praying: 1 });
  });

  it('reads markdown as plain text, and keeps old entries’ line breaks', () => {
    expect(plainText('## Heading\n\n**bold** and *it*\n\n:::verse {ref="John 3:16"}\n\nFor God so loved\n\n:::').replace(/\s+/g, ' ').trim()).toBe('Heading bold and it For God so loved');
    expect(plainText('every **==season==**')).toBe('every season');
    expect(fromPlainText('one\ntwo\n- three')).toBe('one\n\ntwo\n\n\\- three');
  });

  it('reads a prayer’s own words, never its markup', () => {
    const md = 'Long day.\n\n:::prayer\n\nBabe’s healing\n\n:::\n\n:::prayer {answered="2026-12-16"}\nA job for **Sam**\n:::\n\nThankful.';
    expect(splitPrayers(md).prayers).toEqual([{ text: 'Babe’s healing', answered: undefined }, { text: 'A job for Sam', answered: '2026-12-16' }]);
    expect(previewText(md)).toBe('Long day. Thankful.');
    // Squashed onto one line
    expect(splitPrayers(':::prayer Babe’s healing :::').prayers).toEqual([{ text: 'Babe’s healing', answered: undefined }]);
    expect(plainText(':::prayer Babe’s healing :::')).toBe('Babe’s healing');
    expect(previewText(':::prayer\nBabe’s healing\n:::')).toBe('');
    // An empty prayer isn't counted
    expect(prayersIn(':::prayer\n\n:::')).toEqual({ answered: 0, praying: 0 });
  });
});
