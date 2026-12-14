// ============ Module ambient backgrounds ============
//
// Every module page (everything except Home) sits on a near-black (#111111) base with one
// soft, muted glow of colour shining down from just above the header, like a dim
// lamp off-screen. The colour is fixed per module (it does not change with the
// time of day) and was drawn from the matching photo in the landscape library,
// then muted, so the modules feel like a quieter extension of Home's photography.

import { GRAIN_LAYER } from '@/lib/drawerGradients';

/** Near-black the glow fades into */
export const MODULE_BASE = '#111111';

/** One accent per module, as [r, g, b] */
export const MODULE_COLORS: Record<string, [number, number, number]> = {
  '/chat': [69, 114, 96], // Sophia Lake: sage teal
  '/bible': [62, 92, 120], // Alpine: slate blue
  '/study': [63, 107, 120], // Sophia Valley: steel teal
  '/reading': [95, 107, 62], // Olive Grove: olive
  '/translation': [95, 102, 80], // Translation Stones: moss gray
  '/meditate': [72, 75, 116], // Rest Twilight: dusky indigo
  '/learn': [122, 106, 66], // Formation Path: ochre
  '/journey': [121, 86, 62], // Formation Terraces: amber clay
  '/horizon': [110, 90, 110], // dusk mauve
  '/insights': [94, 72, 104], // Evening Coast: plum
  '/journal': [116, 72, 90], // Rest Dawn: dusty rose
  '/patterns': [122, 90, 62], // Pattern Dunes: sand rust
  '/timewalk': [106, 87, 71], // Judean Wilderness: warm taupe
};

/** Search, Settings and anything unlisted: a quiet slate */
const NEUTRAL: [number, number, number] = [74, 78, 86];

export function moduleColor(pathname: string): [number, number, number] {
  const match = Object.entries(MODULE_COLORS).find(([path]) => pathname === path || pathname.startsWith(path + '/'));
  return match?.[1] ?? NEUTRAL;
}

/**
 * How each background layer blends, in the same order as moduleBackground():
 * the grain multiplies, so it darkens the glow into texture instead of laying a
 * grey haze over it.
 */
export const MODULE_BACKGROUND_BLEND = 'multiply, normal, normal';

/**
 * The full page background: fine grain over a soft elliptical glow that is
 * strongest in the top 15% and gone by about half-way down, over charcoal.
 */
export function moduleBackground(pathname: string): string {
  const [r, g, b] = moduleColor(pathname);
  const c = (a: number) => `rgba(${r},${g},${b},${a})`;
  return [
    GRAIN_LAYER,
    // the lamp: a wide, shallow pool of light centred just above the header
    `radial-gradient(ellipse 72% 50% at 50% -6%, ${c(0.85)} 0%, ${c(0.5)} 30%, ${c(0.18)} 62%, ${c(0)} 100%)`,
    // a fainter, wider spill for tonal depth
    `radial-gradient(ellipse 120% 62% at 50% 0%, ${c(0.22)} 0%, ${c(0.08)} 55%, ${c(0)} 100%)`,
    MODULE_BASE,
  ].join(', ');
}

/** Card columns on module pages: Home's corner radius and stroke over a soft translucent fill */
export const MODULE_CARD_STYLE = {
  borderRadius: 28,
  border: '1px solid rgba(175,203,231,0.18)',
  background: 'rgba(255,255,255,0.045)',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
} as const;

const mix = ([r, g, b]: [number, number, number], white: number) =>
  [r, g, b].map(v => Math.round(v + (255 - v) * white)).join(' ');

/**
 * CSS variables for a module page: the glow colour itself (for lower cards and
 * chart washes) and lighter shades of it that replace the app's olive and green
 * accents on buttons, icons and links.
 */
export function moduleVars(pathname: string): Record<string, string> {
  const rgb = moduleColor(pathname);
  return {
    '--module-rgb': rgb.join(' '),
    '--hl-green-rgb': mix(rgb, 0.3),
    '--wl-olive-rgb': mix(rgb, 0.4),
    '--wl-olive-300-rgb': mix(rgb, 0.52),
    '--wl-olive-200-rgb': mix(rgb, 0.68),
  };
}
