import { describe, it, expect } from 'vitest';
import { verseCopyText } from './HighlightBar';

describe('verseCopyText', () => {
  it('quotes the verse with its reference and the translation shown', () => {
    expect(verseCopyText('John', 3, { number: 16, text: 'For God so loved the world… ' }, 'BSB')).toBe('“For God so loved the world…” John 3:16 (BSB)');
    expect(verseCopyText('John', 3, { number: 16, text: 'For God so loved the world' }, 'ESV')).toBe('“For God so loved the world” John 3:16 (ESV)');
  });
  it('says Psalm for a single psalm', () => {
    expect(verseCopyText('Psalms', 23, { number: 1, text: 'The LORD is my shepherd' }, 'BSB')).toBe('“The LORD is my shepherd” Psalm 23:1 (BSB)');
  });
});
