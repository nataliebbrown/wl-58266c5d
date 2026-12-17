import { describe, it, expect } from 'vitest';
import { BIBLE_BOOKS } from '@/lib/bibleApi';
import { OUTSIDE_VOICES } from './voices';
import { ERAS } from './eras';
import { FINDS } from './archaeology';
import { ROUTES } from './stage';

describe('voices from outside the Bible', () => {
  it('each belongs to a real era, links a real Archaeology card, and cites real chapters', () => {
    const eras = new Set(ERAS.map(e => e.id));
    const finds = new Set(FINDS.map(f => f.id));
    const books = new Map(BIBLE_BOOKS.map(b => [b.name, b.chapters]));
    for (const v of OUTSIDE_VOICES) {
      expect(eras.has(v.eraId), `${v.id} era`).toBe(true);
      if (v.findId) expect(finds.has(v.findId), `${v.id} find`).toBe(true);
      expect(v.refs.length, `${v.id} refs`).toBeGreaterThan(0);
      for (const r of v.refs) {
        const max = books.get(r.ref.book);
        expect(max, `${v.id} book ${r.ref.book}`).toBeDefined();
        expect(r.ref.chapter).toBeLessThanOrEqual(max!);
      }
    }
  });
  it('the journeys cite real chapters too', () => {
    const books = new Map(BIBLE_BOOKS.map(b => [b.name, b.chapters]));
    const eras = new Set(ERAS.map(e => e.id));
    for (const rt of ROUTES) {
      expect(eras.has(rt.eraId)).toBe(true);
      for (const s of rt.stops) expect(s.ref.chapter).toBeLessThanOrEqual(books.get(s.ref.book)!);
    }
  });
});

describe('every journey stop is on the map', () => {
  it('each place id exists in stage-places.json, and every era has a stage', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const places = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../../public/data/timewalk/stage-places.json'), 'utf8'));
    const { ERA_STAGES } = await import('./stage');
    for (const rt of ROUTES) for (const st of rt.stops) expect(places[st.placeId], `${rt.id}: ${st.label}`).toBeDefined();
    for (const e of ERAS) expect(ERA_STAGES.some(s => s.eraId === e.id), `stage for ${e.id}`).toBe(true);
  });
});
