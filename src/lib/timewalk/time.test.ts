import { describe, it, expect } from 'vitest';
import { aliveAt, eraAt, parseTraditional, toTraditional, yearText } from './time';

describe('moving through time', () => {
  it('reads traditional date labels', () => {
    expect(parseTraditional('1921–1635 BC')).toEqual([-1921, -1635]);
    expect(parseTraditional('5 BC – AD 30')).toEqual([-5, 30]);
    expect(parseTraditional('AD 30 – c. 68')).toEqual([30, 68]);
    expect(parseTraditional('c. AD 96')).toEqual([96, 96]);
  });
  it('finds the era and maps a scholarly year into the traditional chronology', () => {
    expect(eraAt(-1950)?.id).toBe('patriarchs');
    expect(eraAt(-1000)?.id).toBe('united');
    // Matching moments land on each other (so Moses is 80 at the exodus, whichever dates you use)
    expect(toTraditional(-2100)).toBe(-1921);
    expect(toTraditional(-1446)).toBe(-1491);
    expect(toTraditional(-1050)).toBe(-1095);
    expect(toTraditional(-586)).toBe(-588);
  });
  it('works out who is alive and how old', () => {
    const p = (id: string, name: string, born: number, died: number, verseCount = 100) => ({ id, name, title: '', born, died, verseCount, gender: 'm' as const });
    const people = [p('moses_1', 'Moses', -1571, -1451, 774), p('aaron_1', 'Aaron', -1574, -1452, 331), p('joseph_1', 'Joseph', -1745, -1635)];
    const alive = aliveAt(people, -1491);
    expect(alive.map(a => `${a.person.name} ${a.age}`)).toEqual(['Moses 80', 'Aaron 83']);
  });
  it('writes years plainly', () => {
    expect(yearText(-1446)).toBe('c. 1446 BC');
    expect(yearText(30)).toBe('AD 30');
  });
});
