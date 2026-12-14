// ============ Module ambient backgrounds ============
//
// Every module page (everything except Home) sits on a near-black (#111111) base with one
// soft, muted glow of colour shining down from just above the header, like a dim
// lamp off-screen. The colour is fixed per module (it does not change with the
// time of day) and was drawn from the matching photo in the landscape library,
// then deepened (dark but saturated, like coloured light in shadow), so the modules
// feel like a quieter extension of Home's photography.

/** Near-black the glow fades into */
export const MODULE_BASE = '#111111';

/** One accent per module, as [r, g, b] */
export const MODULE_COLORS: Record<string, [number, number, number]> = {
  '/chat': [36, 104, 84], // Sophia Lake: deep sage teal
  '/bible': [36, 70, 112], // Alpine: ink blue
  '/study': [34, 92, 106], // Sophia Valley: deep teal
  '/reading': [84, 98, 40], // Olive Grove: olive
  '/translation': [72, 86, 56], // Translation Stones: moss
  '/meditate': [52, 54, 118], // Rest Twilight: indigo
  '/learn': [108, 90, 30], // Formation Path: golden ochre
  '/journey': [104, 56, 52], // Formation Terraces: clay rose
  '/horizon': [96, 56, 96], // dusk mauve
  '/insights': [84, 46, 110], // Evening Coast: plum violet
  '/journal': [110, 44, 72], // Rest Dawn: deep rose
  '/patterns': [118, 66, 38], // Pattern Dunes: rust
  '/timewalk': [96, 74, 56], // Judean Wilderness: warm taupe
};

/** Search, Settings and anything unlisted: a quiet slate */
const NEUTRAL: [number, number, number] = [56, 66, 84];

export function moduleColor(pathname: string): [number, number, number] {
  const match = Object.entries(MODULE_COLORS).find(([path]) => pathname === path || pathname.startsWith(path + '/'));
  return match?.[1] ?? NEUTRAL;
}

/**
 * The full page background: a soft elliptical glow that is
 * strongest in the top 15% and gone by about half-way down, over charcoal.
 */
export function moduleBackground(pathname: string): string {
  const [r, g, b] = moduleColor(pathname);
  const c = (a: number) => `rgba(${r},${g},${b},${a})`;
  return [
    // the lamp: a wide, shallow pool of light centred just above the header
    `radial-gradient(ellipse 72% 50% at 50% -6%, ${c(1)} 0%, ${c(0.62)} 28%, ${c(0.22)} 60%, ${c(0)} 100%)`,
    // a fainter, wider spill for tonal depth
    `radial-gradient(ellipse 120% 62% at 50% 0%, ${c(0.22)} 0%, ${c(0.08)} 55%, ${c(0)} 100%)`,
    MODULE_BASE,
  ].join(', ');
}

/** Card columns on module pages: Home's corner radius and stroke over a deep, neutral translucent fill */
export const MODULE_CARD_STYLE = {
  borderRadius: 28,
  border: '1px solid rgba(175,203,231,0.18)',
  background: 'rgba(10,10,11,0.55)',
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
