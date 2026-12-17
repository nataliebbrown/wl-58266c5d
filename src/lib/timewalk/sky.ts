// ============ The night sky as it was ============
//
// Real stars (Hipparcos, via d3-celestial, BSD) precessed from J2000 back to the scene's year, then
// placed in the sky over a place on a given night. Precession uses the IAU 1976 angles (Lieske),
// good to well under a degree across a few thousand years — far finer than the eye can tell in a
// scene. The time of night is local mean time; the pattern of stars is what matters here.

export interface SkyData {
  stars: [number, number, number, number][];
  milkyway: [number, [number, number][]][];
}

let skyPromise: Promise<SkyData | null> | null = null;
export function getSky(): Promise<SkyData | null> {
  skyPromise ??= fetch(`${import.meta.env.BASE_URL}data/timewalk/sky.json`)
    .then(r => (r.ok ? r.json() : null))
    .catch(() => {
      skyPromise = null;
      return null;
    });
  return skyPromise;
}

const D2R = Math.PI / 180;
const AS2R = D2R / 3600;

/** Julian Day for a date (proleptic Julian calendar before 1582, Gregorian after); year is astronomical (1 BC = 0) */
export function julianDay(year: number, month: number, day: number, hourUT = 0): number {
  let y = year;
  let m = month;
  if (m <= 2) {
    y -= 1;
    m += 12;
  }
  const gregorian = year > 1582 || (year === 1582 && (month > 10 || (month === 10 && day >= 15)));
  const B = gregorian ? 2 - Math.floor(y / 100) + Math.floor(Math.floor(y / 100) / 4) : 0;
  return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + day + hourUT / 24 + B - 1524.5;
}

/** Precess J2000 RA/Dec (degrees) to the epoch of a Julian Day */
export function precess(raDeg: number, decDeg: number, jd: number): [number, number] {
  const T = (jd - 2451545.0) / 36525;
  const zeta = (2306.2181 * T + 0.30188 * T * T + 0.017998 * T * T * T) * AS2R;
  const z = (2306.2181 * T + 1.09468 * T * T + 0.018203 * T * T * T) * AS2R;
  const theta = (2004.3109 * T - 0.42665 * T * T - 0.041833 * T * T * T) * AS2R;
  const a0 = raDeg * D2R;
  const d0 = decDeg * D2R;
  const A = Math.cos(d0) * Math.sin(a0 + zeta);
  const B = Math.cos(theta) * Math.cos(d0) * Math.cos(a0 + zeta) - Math.sin(theta) * Math.sin(d0);
  const C = Math.sin(theta) * Math.cos(d0) * Math.cos(a0 + zeta) + Math.cos(theta) * Math.sin(d0);
  const ra = (Math.atan2(A, B) + z) / D2R;
  return [((ra % 360) + 360) % 360, Math.asin(Math.max(-1, Math.min(1, C))) / D2R];
}

/** Greenwich mean sidereal time (degrees) at a Julian Day */
export function gmst(jd: number): number {
  const T = (jd - 2451545.0) / 36525;
  const g = 280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * T * T - (T * T * T) / 38710000;
  return ((g % 360) + 360) % 360;
}

/** Altitude and azimuth (degrees; azimuth from north through east) of RA/Dec at a local sidereal time */
export function altAz(raDeg: number, decDeg: number, lstDeg: number, latDeg: number): [number, number] {
  const H = (lstDeg - raDeg) * D2R;
  const d = decDeg * D2R;
  const phi = latDeg * D2R;
  const sinAlt = Math.sin(phi) * Math.sin(d) + Math.cos(phi) * Math.cos(d) * Math.cos(H);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));
  const az = Math.atan2(-Math.sin(H) * Math.cos(d), Math.cos(phi) * Math.sin(d) - Math.sin(phi) * Math.cos(d) * Math.cos(H));
  return [alt / D2R, ((az / D2R) % 360 + 360) % 360];
}

export interface SkyMoment {
  /** Astronomical year (e.g. -1899 for 1900 BC) */
  year: number;
  month: number;
  day: number;
  /** Local hour (local mean time from the longitude) */
  localHour: number;
  lat: number;
  lng: number;
}

/** The sky's stars for a moment, as altitude/azimuth (only those above the horizon) */
export function starsAt(sky: SkyData, m: SkyMoment): { alt: number; az: number; mag: number; bv: number }[] {
  const ut = m.localHour - m.lng / 15;
  const jd = julianDay(m.year, m.month, m.day, ut);
  const lst = (gmst(jd) + m.lng + 360) % 360;
  const out: { alt: number; az: number; mag: number; bv: number }[] = [];
  for (const [ra, dec, mag, bv] of sky.stars) {
    const [r, d] = precess(ra, dec, jd);
    const [alt, az] = altAz(r, d, lst, m.lat);
    if (alt > -1) out.push({ alt, az, mag, bv });
  }
  return out;
}

/** The Milky Way's outlines for a moment, as altitude/azimuth rings */
export function milkyWayAt(sky: SkyData, m: SkyMoment): { level: number; ring: [number, number][] }[] {
  const ut = m.localHour - m.lng / 15;
  const jd = julianDay(m.year, m.month, m.day, ut);
  const lst = (gmst(jd) + m.lng + 360) % 360;
  return sky.milkyway.map(([level, ring]) => ({
    level,
    ring: ring.map(([ra, dec]) => {
      const [r, d] = precess(ra, dec, jd);
      const [alt, az] = altAz(r, d, lst, m.lat);
      return [alt, az] as [number, number];
    }),
  }));
}

/** A star's color from its B–V index (blue-white to orange) */
export function starColor(bv: number): string {
  const t = Math.max(-0.3, Math.min(1.8, bv));
  if (t < 0) return 'rgb(190, 210, 255)';
  if (t < 0.4) return 'rgb(225, 232, 255)';
  if (t < 0.8) return 'rgb(255, 246, 228)';
  if (t < 1.2) return 'rgb(255, 222, 180)';
  return 'rgb(255, 196, 150)';
}
