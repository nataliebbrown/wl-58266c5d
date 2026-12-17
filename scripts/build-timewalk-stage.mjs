/**
 * TimeWalk's stage: every known biblical place with its coordinates (the places events happen at,
 * and those journeys pass through), in one small file the living map can load at once (instead
 * of the 66 per-book place files).
 *
 *   node scripts/build-timewalk-stage.mjs
 *
 * Reads public/data/bible-geo/places/*.json (OpenBible.info ancient places, CC BY) and
 * public/data/timewalk/events.json; writes public/data/timewalk/stage-places.json:
 *   { [placeId]: [name, lng, lat, type, confidence] }
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const placesDir = path.join(root, 'public/data/bible-geo/places');
const events = JSON.parse(fs.readFileSync(path.join(root, 'public/data/timewalk/events.json'), 'utf8'));

const all = new Map();
for (const f of fs.readdirSync(placesDir)) {
  if (!f.endsWith('.json')) continue;
  const { places } = JSON.parse(fs.readFileSync(path.join(placesDir, f), 'utf8'));
  for (const [id, p] of Object.entries(places ?? {})) if (!all.has(id) && Array.isArray(p.c)) all.set(id, p);
}

const used = new Set(events.flatMap(e => e.places ?? []));
const out = {};
for (const [id, p] of all) out[id] = [p.n, +p.c[0].toFixed(4), +p.c[1].toFixed(4), p.t ?? '', p.q ?? 0];
const missing = [...used].filter(id => !out[id]).length;
fs.writeFileSync(path.join(root, 'public/data/timewalk/stage-places.json'), JSON.stringify(out));
console.log(`stage places: ${Object.keys(out).length}; events use ${used.size} (${missing} without coordinates)`);
