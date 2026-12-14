import { describe, expect, it } from 'vitest';
import { getMethod } from './methods';
import { createSession } from './sessions';
import { studyContext, studyHintPrompt } from './actions';

describe('study actions', () => {
  const session = {
    ...createSession('soap', { book: 'Psalms', chapter: 51 }),
    stepIndex: 1,
    verse: { number: 10, text: 'Create in me a clean heart, O God' },
    answers: { observation: 'Only God can create it.' },
  };

  it('briefs Sophia on the step, the verse and what they wrote', () => {
    const ctx = studyContext(session);
    expect(ctx).toContain('SOAP study of Psalm 51');
    expect(ctx).toContain('step 2 of');
    expect(ctx).toContain('Psalm 51:10');
    expect(ctx).toContain('Only God can create it.');
  });

  it('asks Sophia for a hint, not the answer', () => {
    const step = getMethod('soap')!.steps[1];
    expect(studyHintPrompt(session, step)).toMatch(/don't give me the answer/);
  });
});
