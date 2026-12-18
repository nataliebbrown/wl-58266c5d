import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { podcastParts, spokenMarkdown } from './lessonPodcast';
import { allLessonPodcasts } from './podcastIndex';

describe('lesson podcasts', () => {
  it("the server's copy matches the lessons (run scripts/export-lessons.ts after editing one)", () => {
    const saved = JSON.parse(readFileSync('supabase/functions/_shared/lessons.json', 'utf8'));
    expect(saved).toEqual(allLessonPodcasts());
  });

  it('reads markdown as plain sentences', () => {
    expect(spokenMarkdown('## The Holy One\n\nGod is **holy** (Isaiah 6:3).\n\n- First point\n- Second point\n\n> “Be still.” (Psalm 46:10)')).toBe(
      'The Holy One.\n\nGod is holy (Isaiah 6:3).\n\nFirst point. Second point.\n\n“Be still.” (Psalm 46:10)',
    );
  });

  it('opens with a welcome, follows the sections, and ends with a question', () => {
    const parts = podcastParts(
      { title: 'The Holiness of God', description: 'God set apart', teachingContent: 'Opening words.\n\n## One\n\nFirst.\n\n## Two\n\nSecond.', reflectionQuestions: ['Where do you meet Him?'] },
      'The Deeper Walk',
    );
    expect(parts[0]).toBe('This is The Deeper Walk, with Sophia. Today’s lesson: The Holiness of God. God set apart.\n\nOpening words.');
    expect(parts[1]).toBe('One.\n\nFirst.');
    expect(parts[2]).toBe('Two.\n\nSecond.');
    expect(parts[3]).toContain('Where do you meet Him?');
  });

  it('leads the welcome straight into the first section when there is no opening', () => {
    const parts = podcastParts({ title: 'T', description: 'D', teachingContent: '## One\n\nFirst.\n\n## Two\n\nSecond.' }, 'P');
    expect(parts[0]).toBe('This is P, with Sophia. Today’s lesson: T. D.\n\nOne.\n\nFirst.');
    expect(parts[1]).toBe('Two.\n\nSecond.');
  });

  it('keeps every part short enough to record in one go', () => {
    const long = Object.values(allLessonPodcasts()).flatMap(p => p.parts).filter(t => t.length > 5800);
    expect(long).toEqual([]);
  });
});
