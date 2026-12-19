import { describe, expect, it, vi } from 'vitest';
vi.mock('@/lib/constellation/notice', () => ({ noticeWriting: vi.fn(), takeBackLight: vi.fn(() => []) }));
const { joinReflectionBlock, reflectionRows, splitReflectionBlock } = await import('./reflections');

describe('reflections in the journal', () => {
  it('pairs answers with their questions, or "Question 2" when not loaded', () => {
    expect(reflectionRows({ 1: 'Second', 0: 'First', 2: '  ' }, ['Who is God?', 'What now?'])).toEqual([
      { question: 'Who is God?', answer: 'First' },
      { question: 'What now?', answer: 'Second' },
    ]);
    expect(reflectionRows({ 1: 'An answer' })).toEqual([{ question: 'Question 2', answer: 'An answer' }]);
  });

  it('reads an old copied block as questions and answers, never raw', () => {
    const text = 'My notes\n\n--- Reflection Answers ---\nQ: Who is God?\nA: Faithful\n\nQ: What now?\nA: Trust Him\nWritten after';
    const s = splitReflectionBlock(text);
    expect(s.notes).toBe('My notes\n\nWritten after');
    expect(s.earlier).toEqual([
      { question: 'Who is God?', answer: 'Faithful' },
      { question: 'What now?', answer: 'Trust Him' },
    ]);
    expect(s.notes).not.toContain('---');
    // Saving the notes keeps the block as it was
    const saved = joinReflectionBlock('My notes, changed', s.block);
    expect(splitReflectionBlock(saved).earlier).toEqual(s.earlier);
    expect(splitReflectionBlock(saved).notes).toBe('My notes, changed');
  });

  it('leaves notes without a block alone', () => {
    expect(splitReflectionBlock('Just notes')).toEqual({ notes: 'Just notes', earlier: [], block: '' });
    expect(joinReflectionBlock('Just notes', '')).toBe('Just notes');
  });
});
