import { describe, expect, it } from 'vitest';
import { contextOf, locate } from './annotations';

describe('lesson annotations', () => {
  const text = 'God is holy. The prophet saw that God is holy and he was undone. God is holy, holy, holy.';
  it('finds the right one of repeated words by what surrounds them', () => {
    const start = text.indexOf('God is holy and');
    const ctx = contextOf(text, start, start + 'God is holy'.length);
    expect(locate(text, ctx)).toEqual({ start, end: start + 11 });
  });
  it('still finds its words when the text around them has changed a little', () => {
    const start = text.lastIndexOf('God is holy');
    const ctx = contextOf(text, start, start + 11);
    expect(locate('Intro added. ' + text, ctx)?.start).toBe(start + 'Intro added. '.length);
  });
  it('gives up when the words are gone', () => {
    expect(locate('Nothing here.', { quote: 'God is holy', prefix: '', suffix: '' })).toBeNull();
  });
});
