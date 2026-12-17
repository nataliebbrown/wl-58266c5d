import { describe, it, expect } from 'vitest';
import { altAz, julianDay, precess } from './sky';

describe('the night sky as it was', () => {
  it('dates: J2000 is Julian Day 2451545', () => {
    expect(julianDay(2000, 1, 1, 12)).toBeCloseTo(2451545, 5);
    // The Julian calendar before 1582: 4713 BC January 1, noon, is day 0
    expect(julianDay(-4712, 1, 1, 12)).toBeCloseTo(0, 5);
  });

  it('precession: Thuban was the pole star around 2800 BC, and Polaris was not', () => {
    const jd2800bc = julianDay(-2799, 1, 1);
    const thuban = precess(211.0973, 64.3758, jd2800bc);
    expect(thuban[1]).toBeGreaterThan(88);
    const polaris = precess(37.9529, 89.2641, julianDay(-1899, 1, 1));
    // About 22° from the pole in Abraham's day (declination near +68°)
    expect(polaris[1]).toBeLessThan(72);
    expect(polaris[1]).toBeGreaterThan(64);
  });

  it('a star whose declination equals your latitude passes overhead', () => {
    const [alt] = altAz(100, 31.5, 100, 31.5);
    expect(alt).toBeCloseTo(90, 3);
    // Due south of the zenith at transit for a star 20° further south
    const [alt2, az2] = altAz(100, 11.5, 100, 31.5);
    expect(alt2).toBeCloseTo(70, 3);
    expect(az2).toBeCloseTo(180, 3);
  });
});
