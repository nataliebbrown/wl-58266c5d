import { describe, it, expect } from 'vitest';
import { searchScripture } from './search';

describe('searchScripture', () => {
  it('puts the book a short form names first', () => {
    expect(searchScripture('jn')[0].title).toBe('John');
    expect(searchScripture('1 cor')[0].title).toBe('1 Corinthians');
    expect(searchScripture('ps')[0].title).toBe('Psalms');
  });
  it('still finds books by any part of their name', () => {
    expect(searchScripture('corinth').map(r => r.title)).toEqual(['1 Corinthians', '2 Corinthians']);
  });
});
