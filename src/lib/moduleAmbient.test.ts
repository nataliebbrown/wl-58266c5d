import { describe, expect, it } from 'vitest';
import { INK_LIGHT, LIGHT_GREYS, MODULE_COLORS, VERSE_NUMBER_BLUE, contrastRatio, moduleVars } from './moduleAmbient';

const WHITE: [number, number, number] = [255, 255, 255];
const rgb = (v: string) => v.split(' ').map(Number) as [number, number, number];

describe('light mode accents meet WCAG AA on white', () => {
  for (const path of [...Object.keys(MODULE_COLORS), '/settings']) {
    it(path, () => {
      const vars = moduleVars(path, 'light');
      // Text, links and button fills: 4.5:1
      expect(contrastRatio(rgb(vars['--hl-green-rgb']), WHITE)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(rgb(vars['--wl-olive-rgb']), WHITE)).toBeGreaterThanOrEqual(4.5);
      // Icons, borders and other UI parts: 3:1
      expect(contrastRatio(rgb(vars['--wl-olive-300-rgb']), WHITE)).toBeGreaterThanOrEqual(3);
    });
  }

  it('discovery ink', () => {
    expect(contrastRatio(INK_LIGHT, WHITE)).toBeGreaterThanOrEqual(4.5);
  });

  it('grey text', () => {
    const grey = (hsl: string) => {
      const l = parseFloat(hsl.split(' ')[2]) / 100;
      const v = Math.round(l * 255);
      return [v, v, v] as [number, number, number];
    };
    expect(LIGHT_GREYS['--foreground'].startsWith('0 0%')).toBe(true);
    expect(contrastRatio(grey(LIGHT_GREYS['--foreground']), WHITE)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(grey(LIGHT_GREYS['--muted-foreground']), WHITE)).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Bible verse numbers meet WCAG AA', () => {
  it('deep blue on white', () => expect(contrastRatio(VERSE_NUMBER_BLUE.light, [255, 255, 255])).toBeGreaterThanOrEqual(4.5));
  it('bright blue on the dark page', () => expect(contrastRatio(VERSE_NUMBER_BLUE.dark, [10, 10, 10])).toBeGreaterThanOrEqual(4.5));
});
