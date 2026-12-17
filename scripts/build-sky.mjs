/**
 * The night sky for TimeWalk's scenes: bright stars and the Milky Way's glow, small enough to load
 * in a scene. Positions are J2000; the app precesses them back to the scene's year.
 *
 *   node scripts/build-sky.mjs <stars.6.json> <mw.json>
 *
 * Source: d3-celestial by Olaf Frohn (BSD 3-Clause), https://github.com/ofrohn/d3-celestial
 * (stars from the Hipparcos catalogue; Milky Way outlines). Writes public/data/timewalk/sky.json:
 *   { stars: [[raDeg, decDeg, mag, bv]...], milkyway: [[level, [[raDeg, decDeg]...]]...] }
 */
import fs from 'node:fs';
import path from 'node:path';

const [starsPath, mwPath] = process.argv.slice(2);
if (!mwPath) {
  console.error('usage: node scripts/build-sky.mjs <stars.6.json> <mw.json>');
  process.exit(1);
}
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const r1 = n => Math.round(n * 10) / 10;
const r2 = n => Math.round(n * 100) / 100;

const stars = JSON.parse(fs.readFileSync(starsPath, 'utf8'))
  .features.filter(f => f.properties.mag <= 5.8)
  .map(f => {
    const [lon, dec] = f.geometry.coordinates;
    return [r2((lon + 360) % 360), r2(dec), r1(f.properties.mag), r2(Number(f.properties.bv) || 0.6)];
  })
  .sort((a, b) => a[2] - b[2]);

// The Milky Way in its brighter levels, thinned (every other point) to keep the file small
const milkyway = [];
for (const f of JSON.parse(fs.readFileSync(mwPath, 'utf8')).features) {
  const level = Number(String(f.id).replace('ol', ''));
  if (level < 2) continue;
  const polys = f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates : [f.geometry.coordinates];
  for (const poly of polys)
    for (const ring of poly) {
      const thin = ring.filter((_, i) => level >= 4 || i % 2 === 0).map(([lon, dec]) => [r1((lon + 360) % 360), r1(dec)]);
      if (thin.length > 3) milkyway.push([level, thin]);
    }
}

fs.writeFileSync(path.join(root, 'public/data/timewalk/sky.json'), JSON.stringify({ stars, milkyway }));
console.log(`sky: ${stars.length} stars, ${milkyway.length} Milky Way outlines`);
