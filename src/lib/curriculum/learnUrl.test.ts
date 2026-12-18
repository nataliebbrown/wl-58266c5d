import { describe, expect, it } from 'vitest';
import type { Curriculum } from '@/types/curriculum';
import { learnSearch, lessonPlace, parentPlace, readLearnPlace } from './learnUrl';

const curriculum = {
  phases: [{ id: 'p1', modules: [{ id: 'm1', sections: [{ lessons: [{ id: 'l1' }, { id: 'l2' }] }] }] }],
} as unknown as Curriculum;

describe('where you are in Learn, in the address', () => {
  it('writes each level', () => {
    expect(learnSearch({})).toBe('');
    expect(learnSearch({ phase: 'p1' })).toBe('?phase=p1');
    expect(learnSearch({ phase: 'p1', module: 'm1', lesson: 'l2' })).toBe('?phase=p1&module=m1&lesson=l2');
  });

  it('reads it back, filling in a lesson’s phase and module', () => {
    expect(readLearnPlace('?lesson=l2', curriculum)).toEqual({ phase: 'p1', module: 'm1', lesson: 'l2' });
    expect(readLearnPlace('?phase=p1', curriculum)).toEqual({ phase: 'p1', module: null, lesson: null });
    expect(lessonPlace(curriculum, 'nope')).toEqual({ phase: null, module: null, lesson: 'nope' });
  });

  it('steps up one level at a time', () => {
    expect(parentPlace({ phase: 'p1', module: 'm1', lesson: 'l1' })).toEqual({ phase: 'p1', module: 'm1' });
    expect(parentPlace({ phase: 'p1', module: 'm1' })).toEqual({ phase: 'p1' });
    expect(parentPlace({ phase: 'p1' })).toEqual({});
  });
});
