import { describe, it, expect } from 'vitest';
import { eraPhrase } from './data';
import { ERAS } from './eras';

describe('eraPhrase', () => {
  it('lowercases the generic words but keeps names capitalized', () => {
    expect(eraPhrase('The Life of Jesus')).toBe('the life of Jesus');
    expect(eraPhrase('Exile in Babylon')).toBe('exile in Babylon');
    expect(eraPhrase('The United Kingdom')).toBe('the united kingdom');
    expect(eraPhrase('Judah Alone')).toBe('Judah alone');
  });

  it('never lowercases a name in any era', () => {
    for (const e of ERAS) expect(eraPhrase(e.name)).not.toMatch(/\b(jesus|babylon|judah|israel|david|moses)\b/);
  });
});
