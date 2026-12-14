// ============ Module ambient backgrounds ============
//
// Every module page (everything except Home) sits on a soft black (#0A0A0A) base with one
// soft, muted glow of colour shining down from just above the header, like a dim
// lamp off-screen. The colour is fixed per module (it does not change with the
// time of day) and was drawn from the matching photo in the landscape library,
// then deepened (dark but saturated, like coloured light in shadow), so the modules
// feel like a quieter extension of Home's photography.

import type { Theme } from './theme';

/** Black the glow fades into (dark mode) */
export const MODULE_BASE = '#0A0A0A';
/** White the glow fades into (light mode) */
export const MODULE_BASE_LIGHT = '#FFFFFF';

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

type RGB = [number, number, number];

/** Toward white by `t` (0–1) */
const tint = ([r, g, b]: RGB, t: number): RGB => [r, g, b].map(v => Math.round(v + (255 - v) * t)) as RGB;
/** Toward black by `t` (0–1) */
const shade = ([r, g, b]: RGB, t: number): RGB => [r, g, b].map(v => Math.round(v * (1 - t))) as RGB;

/** WCAG relative luminance and contrast ratio */
function luminance([r, g, b]: RGB): number {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
export function contrastRatio(a: RGB, b: RGB): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const WHITE: RGB = [255, 255, 255];

/**
 * The lightest tint of a colour that still reaches `ratio` against white
 * (4.5:1 for text, 3:1 for icons, borders and other UI parts).
 */
export function readableOnWhite(rgb: RGB, ratio: number): RGB {
  // Already dark enough: lighten toward white as far as the ratio allows
  if (contrastRatio(rgb, WHITE) >= ratio) {
    let best = rgb;
    for (let t = 0.02; t <= 1; t += 0.02) {
      const next = tint(rgb, t);
      if (contrastRatio(next, WHITE) < ratio) break;
      best = next;
    }
    return best;
  }
  // Too light: darken until it reaches the ratio
  for (let t = 0.02; t <= 1; t += 0.02) {
    const next = shade(rgb, t);
    if (contrastRatio(next, WHITE) >= ratio) return next;
  }
  return [0, 0, 0];
}

/**
 * The full page background: a soft elliptical glow that is strongest in the
 * top 15% and gone by about half-way down, over charcoal (dark) or white (light).
 * In light mode the glow is a pale tint of the module's colour.
 */
export function moduleBackground(pathname: string, theme: Theme = 'dark'): string {
  const base = moduleColor(pathname);
  if (theme === 'light') {
    const [r, g, b] = tint(base, 0.5);
    const c = (a: number) => `rgba(${r},${g},${b},${a})`;
    return [
      `radial-gradient(ellipse 72% 50% at 50% 0%, ${c(0.75)} 0%, ${c(0.42)} 30%, ${c(0.12)} 62%, ${c(0)} 100%)`,
      `radial-gradient(ellipse 120% 62% at 50% 0%, ${c(0.18)} 0%, ${c(0.06)} 55%, ${c(0)} 100%)`,
      MODULE_BASE_LIGHT,
    ].join(', ');
  }
  const [r, g, b] = base;
  const c = (a: number) => `rgba(${r},${g},${b},${a})`;
  return [
    // the lamp: a wide, shallow pool of light centred just above the header
    `radial-gradient(ellipse 72% 50% at 50% 0%, ${c(1)} 0%, ${c(0.62)} 28%, ${c(0.22)} 60%, ${c(0)} 100%)`,
    // a fainter, wider spill for tonal depth
    `radial-gradient(ellipse 120% 62% at 50% 0%, ${c(0.22)} 0%, ${c(0.08)} 55%, ${c(0)} 100%)`,
    MODULE_BASE,
  ].join(', ');
}

/** Card columns on module pages: Home's corner radius and stroke over a neutral translucent fill (per theme, from moduleVars) */
export const MODULE_CARD_STYLE = {
  borderRadius: 28,
  border: '1px solid var(--module-card-border, rgba(175,203,231,0.09))',
  background: 'var(--module-card-bg, rgba(10,10,11,0.15))',
  backdropFilter: 'blur(8px)',
  WebkitBackdropFilter: 'blur(8px)',
} as const;

const mix = ([r, g, b]: [number, number, number], white: number) =>
  [r, g, b].map(v => Math.round(v + (255 - v) * white)).join(' ');
const css = (rgb: RGB) => rgb.join(' ');

/** Light mode's text and surface tokens (HSL): neutral greys, with black as the darkest */
export const LIGHT_GREYS: Record<string, string> = {
  '--foreground': '0 0% 0%',
  '--card-foreground': '0 0% 0%',
  '--popover-foreground': '0 0% 0%',
  '--secondary-foreground': '0 0% 0%',
  '--accent-foreground': '0 0% 0%',
  '--muted-foreground': '0 0% 36%',
  '--primary': '0 0% 0%',
  '--primary-foreground': '0 0% 100%',
  '--card': '0 0% 100%',
  '--popover': '0 0% 100%',
  '--secondary': '0 0% 94%',
  '--muted': '0 0% 95%',
  '--accent': '0 0% 93%',
  '--border': '0 0% 87%',
  '--input': '0 0% 87%',
  '--ring': '0 0% 45%',
};

/**
 * The one accent across the site: the Bible's blue (213°, the hue of the Bible page's glow)
 * in two shades, each meeting 4.5:1 on its background.
 */
export const ACCENT_BLUE = {
  light: [57, 119, 196] as RGB, // #3977C4 on white
  dark: [121, 164, 216] as RGB, // #79A4D8 on #0A0A0A (same 55% saturation as the light shade)
};

/** Discovery drawings and their labels: the blue (a deeper shade that reads on white) */
const INK_DARK: RGB = ACCENT_BLUE.dark;
export const INK_LIGHT: RGB = readableOnWhite(ACCENT_BLUE.light, 4.5);

/**
 * CSS variables for a module page: the glow colour itself (for lower cards and
 * chart washes), and the accent on buttons, icons and links, which is the same
 * Bible blue on every page. In dark mode the accents are lighter shades; in
 * light mode they're the lightest shades that still meet WCAG AA on white
 * (4.5:1 for text and buttons, 3:1 for icons and borders).
 */
export function moduleVars(pathname: string, theme: Theme = 'dark'): Record<string, string> {
  const rgb = moduleColor(pathname);
  if (theme === 'light') {
    const blue = ACCENT_BLUE.light;
    return {
      '--module-rgb': css(tint(rgb, 0.35)),
      '--hl-green-rgb': css(readableOnWhite(blue, 4.5)),
      '--wl-olive-rgb': css(readableOnWhite(blue, 4.5)),
      '--wl-olive-300-rgb': css(readableOnWhite(blue, 3)),
      // Pale fills only (never text)
      '--wl-olive-200-rgb': css(tint(blue, 0.78)),
      '--wl-ink': css(INK_LIGHT),
      '--module-card-border': 'rgba(15,23,42,0.09)',
      '--module-card-bg': 'rgba(255,255,255,0.62)',
      // The page fades to white, so the page colour is white too
      '--background': '0 0% 100%',
      // Text and the surfaces around it in neutral greys, not the brand's warm browns.
      // Secondary text (#5C5C5C) still meets 4.5:1 on white.
      ...LIGHT_GREYS,
    };
  }
  const blue = ACCENT_BLUE.dark;
  return {
    '--module-rgb': rgb.join(' '),
    '--hl-green-rgb': css(blue),
    '--wl-olive-rgb': css(blue),
    '--wl-olive-300-rgb': mix(blue, 0.18),
    '--wl-olive-200-rgb': mix(blue, 0.4),
    '--wl-ink': css(INK_DARK),
  };
}

/** Bible verse numbers: the accent blue (used in VerseText) */
export const VERSE_NUMBER_BLUE = ACCENT_BLUE;
