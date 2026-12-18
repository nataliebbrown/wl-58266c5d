// ============ The day as a dial ============
//
// Shared by the rhythm clock and the reading start: a 24-hour dial with noon at the top, 6 am on
// the left and 6 pm on the right, shaded from night through dawn, noon and dusk.

/** The day's colours around the dial, from midnight (the bottom) clockwise */
export const DAY_COLOURS = 'conic-gradient(from 180deg, #0d1330 0%, #1b2150 19%, #8a6380 24%, #e7a98b 27%, #f3cf92 32%, #f8e6b4 42%, #fdf4dc 50%, #f6e2b0 60%, #f2b46e 71%, #c8697a 77%, #5a3f7e 83%, #1d2250 91%, #0d1330 100%)';

/** Angle (radians, clockwise from the top) for a time of day */
export const angleOf = (m: number) => ((m - 720) / 1440) * Math.PI * 2;

/** Where a time sits on a circle of radius r around centre c */
export const at = (m: number, r: number, c: number) => ({ x: c + r * Math.sin(angleOf(m)), y: c - r * Math.cos(angleOf(m)) });

/** The time of day at a point (dx, dy from the centre) */
export const timeAt = (dx: number, dy: number) => 720 + (Math.atan2(dx, -dy) / (Math.PI * 2)) * 1440;
