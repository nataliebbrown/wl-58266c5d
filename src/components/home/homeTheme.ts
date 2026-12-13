// ============ Home dashboard themes (from Figma: "Morning Hills" and "Evening Valley") ============
//
// Every value here is copied from the Figma frames. Morning is used from dawn to
// late afternoon, night for evening and night.

import morningHills from '@/assets/landscape imagery/Morning-Hills-3840x2160.png';
import eveningValley from '@/assets/landscape imagery/Evening-Valley-3840x2160.png';

/** Radial glow used on the Daily rhythms and Continue reading cards (alpha already × 0.49) */
const glow = (shape: string, color: string, base: string) => `radial-gradient(${shape}, ${color}, transparent), linear-gradient(${base}, ${base})`;
const RHYTHM_SHAPE = 'ellipse 54.9% 43.9% at 73.6% 62.3%';
const READING_SHAPE = 'ellipse 50% 50% at 65% 74%';

export const MORNING = {
  name: 'morning' as 'morning' | 'night',
  // Background
  background: {
    backgroundImage: `url("${morningHills}")`,
    // Figma crops in close (2.8× the frame width); zoomed out to 1.6× so the
    // photo stays sharp (3840×2160 source), keeping the same centre and sunlit hillside
    backgroundSize: 'max(160vw, 177.8vh) auto',
    backgroundPosition: '50% 62%',
  },
  overlay: undefined as string | undefined,

  // Page chrome
  divider: 'rgba(245,206,176,0.21)',
  greeting: '#fff3e7',
  date: '#ffebd6',
  navUnderline: '#ffd1bd',

  // Learning path selector
  path: { bg: 'rgba(76,53,33,0.84)', border: 'rgba(233,195,163,0.19)', blur: undefined as string | undefined, badge: 'rgba(244,211,177,0.16)', title: '#fff3e7', sub: '#edd2ba', icon: '#F7D0A0', chevron: '#F0D6BB' },

  // Curriculum gauge card (also Sophia's panel)
  glass: { bg: 'rgba(50,32,17,0.37)', border: 'rgba(244,213,184,0.23)', text: '#fff3e7' },
  gauge: { track: '#E3A674', fill: '#FFC395' },

  // Daily rhythms
  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(114,85,55,0.304)', 'rgba(56,43,23,0.7)'),
    border: 'rgba(228,188,153,0.18)',
    heading: '#fff4e8',
    boxOn: 'rgba(233,189,140,0.16)',
    boxOff: 'rgba(233,189,140,0.06)',
    boxBorder: 'rgba(228,189,154,0.2)',
  },

  // Today's reading
  today: {
    pillBg: 'rgba(100,68,36,0.87)',
    pillBorder: 'rgba(228,189,154,0.2)',
    text: '#fff4e8',
    soft: '#f3ddc9',
  },

  // Card shared colors
  card: { border: 'rgba(228,188,153,0.18)', divider: 'rgba(239,202,170,0.26)', title: '#fff4e8' },

  // Continue reading
  reading: {
    bg: glow(READING_SHAPE, 'rgba(136,79,50,0.225)', 'rgba(64,39,26,0.73)'),
    icon: '#F7D0A5',
    pillBg: 'rgba(110,67,40,0.94)',
    pillText: '#ffdbb8',
    track: 'rgba(255,235,214,0.18)',
    fill: '#f3bd84',
    button: 'rgba(117,71,37,0.94)',
  },
  cardsGap: 24,

  // Constellation
  constellation: { bg: 'rgba(50,33,22,0.7)', icon: '#FFDBB8', link: '#ffdbb8', label: '#f5c797', line: '#E5A970', glow: '#B87A4A', distant: '#D6A980' },

  // Portraits of God
  portraits: { bg: 'rgba(74,48,32,0.83)', desc: '#f8e1cf' },

  // Sophia
  sophia: {
    soft: '#f3ddc9',
    accent: '#F5C797',
    reflectionBg: 'rgba(81,47,30,0.35)',
    border: 'rgba(228,189,154,0.2)',
    chipBg: 'rgba(255,235,214,0.12)',
    composerBg: '#3c2b1d',
    send: '#8b532e',
    gap: 20,
  },

  // Bottom fade (transparent to dark, 0% → 100%) + scroll cue
  fade: 'linear-gradient(to bottom, rgba(23,15,8,0) 0%, #170f08 100%)',
  cue: { bg: 'rgba(23,15,8,0.88)', border: 'rgba(241,219,202,0.27)', text: '#f1dbca' },
};

export type HomeTheme = typeof MORNING;

export const NIGHT: HomeTheme = {
  name: 'night',
  background: {
    backgroundImage: `url("${eveningValley}")`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 100%',
  },
  overlay: 'linear-gradient(180deg, rgba(5,11,32,0.1) 0%, rgba(5,11,32,0.06) 20%, rgba(5,11,32,0.16) 46%, rgba(5,11,32,0.05) 100%)',

  divider: 'rgba(174,191,247,0.21)',
  greeting: '#f3f5ff',
  date: '#e2e8ff',
  navUnderline: '#ffd1bd',

  path: { bg: 'rgba(17,28,58,0.21)', border: 'rgba(178,196,247,0.19)', blur: 'blur(2px)', badge: 'rgba(194,208,255,0.16)', title: '#f3f5ff', sub: '#c8d3f6', icon: '#C3D2FF', chevron: '#CBD5FF' },

  glass: { bg: 'rgba(19,35,71,0.32)', border: 'rgba(180,198,255,0.23)', text: '#f3f5ff' },
  gauge: { track: '#9BA7DF', fill: '#C0C1FF' },

  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(52,78,135,0.304)', 'rgba(19,35,71,0.7)'),
    border: 'rgba(170,188,250,0.18)',
    heading: '#f3f5ff',
    boxOn: 'rgba(187,202,250,0.16)',
    boxOff: 'rgba(187,202,250,0.06)',
    boxBorder: 'rgba(181,196,250,0.2)',
  },

  today: {
    pillBg: 'rgba(41,63,112,0.87)',
    pillBorder: 'rgba(181,196,250,0.2)',
    text: '#f3f5ff',
    soft: '#dce5ff',
  },

  card: { border: 'rgba(170,188,250,0.18)', divider: 'rgba(186,199,244,0.26)', title: '#f3f5ff' },

  reading: {
    bg: glow(READING_SHAPE, 'rgba(67,89,152,0.225)', 'rgba(23,39,78,0.73)'),
    icon: '#C9D6FF',
    pillBg: 'rgba(48,71,121,0.94)',
    pillText: '#d3ddff',
    track: 'rgba(226,232,255,0.18)',
    fill: '#b0bcff',
    button: 'rgba(52,79,136,0.94)',
  },
  cardsGap: 24,

  constellation: { bg: 'rgba(16,32,68,0.7)', icon: '#D3DDFF', link: '#d3ddff', label: '#c6d0ff', line: '#9FB0ED', glow: '#758BCF', distant: '#8C9ECE' },

  portraits: { bg: 'rgba(30,49,90,0.83)', desc: '#e2e9ff' },

  sophia: {
    soft: '#dce5ff',
    accent: '#C6D0FF',
    reflectionBg: 'rgba(18,33,68,0.62)',
    border: 'rgba(181,196,250,0.2)',
    chipBg: 'rgba(61,81,128,0.08)',
    composerBg: '#1a2a51',
    send: '#526db2',
    gap: 32,
  },

  fade: 'linear-gradient(to bottom, rgba(4,10,26,0) 0%, #040a1a 100%)',
  cue: { bg: 'rgba(4,10,26,0.88)', border: 'rgba(216,227,255,0.27)', text: '#d8e3ff' },
};

/** Serif face for headings */
export const SERIF = 'font-playfair font-normal';

/**
 * Home type scale: nine sizes, each used for one kind of text.
 * Sizes are in design pixels (the desktop layout scales with the window).
 *
 *   stat     64  Inter        the curriculum percentage
 *   display  44  Playfair     greeting, today's reading title
 *   title    28  Playfair     a card's main line ("The Word who became flesh", "A space to wonder.")
 *   heading  22  Playfair     card headings
 *   lead     18  Inter medium the key fact in a card (path name, insight count, portrait)
 *   bodyL    16  Inter        date, verse, practice names, card subtitles
 *   body     14  Inter        supporting lines, buttons, links, nav
 *   small    13  Inter        descriptions, Sophia's text and chat, captions
 *   label    11  Inter caps   eyebrows and references
 */
export const TYPE = {
  stat: 'text-[64px] leading-none tracking-[-2.5px]',
  display: `${SERIF} text-[44px] leading-[1.12] tracking-[-0.6px] max-lg:text-[32px]`,
  title: `${SERIF} text-[28px] leading-[1.2] tracking-[-0.4px]`,
  heading: `${SERIF} text-[22px] leading-[1.25] tracking-[-0.3px]`,
  lead: 'text-[18px] font-medium leading-[1.35] tracking-[-0.2px]',
  bodyL: 'text-[16px] leading-[1.45]',
  body: 'text-[14px] leading-[1.45]',
  small: 'text-[13px] leading-[1.45]',
  label: 'text-[11px] font-semibold uppercase leading-[1.45] tracking-[0.1em]',
};
