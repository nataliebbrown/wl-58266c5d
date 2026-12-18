import { describe, expect, it } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { deeperWalkCurriculum } from '../deeperWalk';
import { withDeeperWalkContent } from './index';
import { DEEPER_WALK_CONTENT } from './all';

const lessons = deeperWalkCurriculum.phases.flatMap(p => p.modules.flatMap(m => m.sections.flatMap(s => s.lessons)));
const ids = new Set(lessons.map(l => l.id));
const books = new Map(BIBLE_BOOKS.map(b => [b.name, b.chapters]));
const words = (s = '') => s.split(/\s+/).filter(Boolean).length;

describe('The Deeper Walk lessons', () => {
  it('has content for every lesson, and only for lessons that exist', () => {
    expect(lessons.filter(l => !DEEPER_WALK_CONTENT[l.id]).map(l => l.id)).toEqual([]);
    expect(Object.keys(DEEPER_WALK_CONTENT).filter(id => !ids.has(id))).toEqual([]);
  });

  it('gives every lesson all its parts', () => {
    const missing: string[] = [];
    for (const [id, c] of Object.entries(DEEPER_WALK_CONTENT)) {
      if (words(c.teachingContent) < 1200) missing.push(`${id}: teaching ${words(c.teachingContent)} words`);
      if ((c.objectives?.length ?? 0) < 3) missing.push(`${id}: objectives`);
      if ((c.keyPoints?.length ?? 0) < 3) missing.push(`${id}: key points`);
      if ((c.reflectionQuestions?.length ?? 0) < 3) missing.push(`${id}: reflection`);
      if ((c.practicalApplication?.length ?? 0) < 2) missing.push(`${id}: practice`);
      if ((c.exercises?.length ?? 0) < 3) missing.push(`${id}: exercises`);
      if ((c.resources?.length ?? 0) < 1) missing.push(`${id}: resources`);
      if ((c.scriptureRefs?.length ?? 0) < 4) missing.push(`${id}: scripture`);
      if (!c.estimatedMinutes) missing.push(`${id}: minutes`);
      // Cited inline: Bible references in the teaching itself
      // ("1 Corinthians 13:4", or, in a lesson on one book, just "15:3-8")
      const inline = (c.teachingContent ?? '').match(/\b(?:[1-3] )?[A-Z][a-z]+(?: of Solomon)? \d+:\d+|[(;,]\s?\d+:\d+/g)?.length ?? 0;
      if (inline < 8) missing.push(`${id}: ${inline} inline Bible references`);
    }
    expect(missing).toEqual([]);
  });

  it('points only to real books and chapters', () => {
    const bad: string[] = [];
    for (const [id, c] of Object.entries(DEEPER_WALK_CONTENT))
      for (const r of c.scriptureRefs ?? []) {
        const max = books.get(r.book);
        if (!max || r.chapter < 1 || r.chapter > max) bad.push(`${id}: ${r.label} (${r.book} ${r.chapter})`);
        if (r.verse && r.endVerse && r.endVerse < r.verse) bad.push(`${id}: ${r.label} (verses backwards)`);
      }
    expect(bad).toEqual([]);
  });

  it('uses no em or en dashes', () => {
    const bad = Object.entries(DEEPER_WALK_CONTENT)
      .filter(([, c]) => /[—–]/.test(JSON.stringify(c)))
      .map(([id]) => id);
    expect(bad).toEqual([]);
  });

  it('is live once approved, and only loaded when asked for', () => {
    const outline = deeperWalkCurriculum.phases[0].modules[0].sections[0].lessons[0];
    expect(withDeeperWalkContent(deeperWalkCurriculum).phases[0].modules[0].sections[0].lessons[0].teachingContent).toBe(outline.teachingContent);
    const full = withDeeperWalkContent(deeperWalkCurriculum, { content: DEEPER_WALK_CONTENT }).phases[0].modules[0].sections[0].lessons[0];
    expect(full.teachingContent).toBeTruthy();
  });
});
