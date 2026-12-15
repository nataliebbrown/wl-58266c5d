// ============ Home dashboard themes (from Figma) ============
//
// Every value here is copied from the Figma frames:
//   ALPINE  "Alpine Twilight"  dawn (5–7am)
//   SAGE    "Sunrise Sage"     daytime (7am–5pm); built from the photo, using the
//                              Figma components' "Meadow" colors where they exist
//   COAST   "Rose Tide"        dusk (5–7pm); built from the photo
//   HILLS   "Morning Hills"    alternate morning design (?home=hills)
//   NIGHT   "Evening Valley"   evening and night (7pm–5am)

import morningHills from '@/assets/landscape imagery/Morning-Hills-3840x2160.png';
import morningAlpine from '@/assets/landscape imagery/Morning-Alpine-3840x2160.png';
import sunriseSage from '@/assets/landscape imagery/Sunrise-Sage-3840x2160.png';
import roseTide from '@/assets/landscape imagery/Rose-Tide-3840x2160.png';
import eveningValley from '@/assets/landscape imagery/Evening-Valley-3840x2160.png';

/** Radial glow used on the Daily rhythms and Continue reading cards (alpha already × 0.49) */
const glow = (shape: string, color: string, base: string) => `radial-gradient(${shape}, ${color}, transparent), linear-gradient(${base}, ${base})`;
const RHYTHM_SHAPE = 'ellipse 54.9% 43.9% at 73.6% 62.3%';
const READING_SHAPE = 'ellipse 50% 50% at 65% 74%';

export const HILLS = {
  name: 'hills' as 'alpine' | 'sage' | 'coast' | 'hills' | 'night',
  // Background
  background: {
    backgroundImage: `url("${morningHills}")`,
    // Figma crops in close (2.8× the frame width); zoomed out to 1.6× so the
    // photo stays sharp (3840×2160 source), keeping the same centre and sunlit hillside
    backgroundSize: 'max(160vw, 177.8vh) auto',
    backgroundPosition: '50% 62%',
  },
  overlay: undefined as string | undefined,
  /** Backdrop blur on the floating header */
  headerBlur: undefined as string | undefined,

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
    bg: glow(RHYTHM_SHAPE, 'rgba(114,85,55,0.206)', 'rgba(56,43,23,0.476)'),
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
    /** Primary buttons on the cards: this scene's second accent (its progress colour), with black text */
    cta: '#f3bd84',
    ctaText: '#000000',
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
    panelBg: 'rgba(50,32,17,0.37)',
  },

  // Bottom fade (transparent to dark, 0% → 100%) + scroll cue
  fade: 'linear-gradient(to bottom, rgba(23,15,8,0) 0%, #170f08 100%)',
  cue: { bg: 'rgba(23,15,8,0.88)', border: 'rgba(241,219,202,0.27)', text: '#f1dbca' },
};

export type HomeTheme = typeof HILLS;

export const NIGHT: HomeTheme = {
  name: 'night',
  background: {
    backgroundImage: `url("${eveningValley}")`,
    backgroundSize: 'cover',
    backgroundPosition: '50% 100%',
  },
  headerBlur: undefined,
  overlay: 'linear-gradient(180deg, rgba(5,11,32,0.1) 0%, rgba(5,11,32,0.06) 20%, rgba(5,11,32,0.16) 46%, rgba(5,11,32,0.05) 100%)',

  divider: 'rgba(174,191,247,0.21)',
  greeting: '#f3f5ff',
  date: '#e2e8ff',
  navUnderline: '#ffd1bd',

  path: { bg: 'rgba(17,28,58,0.21)', border: 'rgba(178,196,247,0.19)', blur: 'blur(2px)', badge: 'rgba(194,208,255,0.16)', title: '#f3f5ff', sub: '#c8d3f6', icon: '#C3D2FF', chevron: '#CBD5FF' },

  glass: { bg: 'rgba(19,35,71,0.32)', border: 'rgba(180,198,255,0.23)', text: '#f3f5ff' },
  gauge: { track: '#9BA7DF', fill: '#C0C1FF' },

  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(52,78,135,0.206)', 'rgba(19,35,71,0.476)'),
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
    /** Primary buttons on the cards: this scene's second accent (its progress colour), with black text */
    cta: '#b0bcff',
    ctaText: '#000000',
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
    panelBg: 'rgba(19,35,71,0.32)',
  },

  fade: 'linear-gradient(to bottom, rgba(4,10,26,0) 0%, #040a1a 100%)',
  cue: { bg: 'rgba(4,10,26,0.88)', border: 'rgba(216,227,255,0.27)', text: '#d8e3ff' },
};

export const ALPINE: HomeTheme = {
  name: 'alpine',
  background: {
    backgroundImage: `url("${morningAlpine}")`,
    // Figma: 2347×1320 image in a 1843.6×1253 frame, centred, anchored to the bottom
    backgroundSize: 'max(127.3vw, 177.8vh) auto',
    backgroundPosition: '50% 100%',
  },
  overlay: undefined,
  headerBlur: 'blur(5px)',

  divider: 'rgba(199,220,239,0.21)',
  greeting: '#f5f8ff',
  date: '#e7f3fd',
  navUnderline: '#ffd1bd',

  path: { bg: 'rgba(21,38,53,0.21)', border: 'rgba(184,206,228,0.19)', blur: 'blur(2px)', badge: 'rgba(197,223,239,0.16)', title: '#f5f8ff', sub: '#c5d9eb', icon: '#B7E0EF', chevron: '#C9DCED' },

  glass: { bg: 'rgba(20,46,70,0.32)', border: 'rgba(196,221,241,0.23)', text: '#f5f8ff' },
  gauge: { track: '#D6B5B0', fill: '#FFC5B0' },

  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(61,100,119,0.206)', 'rgba(14,40,54,0.408)'),
    border: 'rgba(175,203,231,0.18)',
    heading: '#f5f8ff',
    boxOn: 'rgba(176,216,231,0.16)',
    boxOff: 'rgba(176,216,231,0.06)',
    boxBorder: 'rgba(182,204,226,0.2)',
  },

  today: {
    pillBg: 'rgba(43,71,96,0.87)',
    pillBorder: 'rgba(182,204,226,0.2)',
    text: '#f5f8ff',
    soft: '#d6e3f1',
  },

  card: { border: 'rgba(175,203,231,0.18)', divider: 'rgba(200,217,237,0.26)', title: '#f5f8ff' },

  reading: {
    bg: glow(READING_SHAPE, 'rgba(67,88,119,0.225)', 'rgba(27,48,75,0.73)'),
    icon: '#BCE5F3',
    pillBg: 'rgba(46,78,112,0.94)',
    pillText: '#d1e7fb',
    track: 'rgba(231,243,253,0.18)',
    fill: '#9cd5e6',
    button: 'rgba(49,84,116,0.94)',
    /** Primary buttons on the cards: this scene's second accent (its progress colour), with black text */
    cta: '#9cd5e6',
    ctaText: '#000000',
  },
  cardsGap: 24,

  constellation: { bg: 'rgba(19,40,63,0.7)', icon: '#D1E7FB', link: '#d1e7fb', label: '#bbddf5', line: '#9FBEE5', glow: '#799FCA', distant: '#9AB5CF' },

  portraits: { bg: 'rgba(32,59,84,0.83)', desc: '#dee9f4' },

  sophia: {
    soft: '#d6e3f1',
    accent: '#BBDDF5',
    reflectionBg: 'rgba(19,47,62,0.08)',
    border: 'rgba(182,204,226,0.2)',
    chipBg: 'rgba(72,82,90,0.08)',
    composerBg: '#1c3148',
    send: '#42678c',
    gap: 20,
    panelBg: 'rgba(20,46,70,0.35)',
  },

  fade: 'linear-gradient(to bottom, rgba(7,20,36,0) 0%, #071424 100%)',
  cue: { bg: 'rgba(7,20,36,0.88)', border: 'rgba(219,230,243,0.27)', text: '#dbe6f3' },
};

export const SAGE: HomeTheme = {
  name: 'sage',
  background: {
    backgroundImage: `url("${sunriseSage}")`,
    // The sunrise sits just under the header, the hills behind the greeting,
    // and the soft dark foreground behind the cards
    backgroundSize: 'max(125vw, 177.8vh) auto',
    backgroundPosition: '50% 60%',
  },
  // A light wash over the bright sky so the greeting and date stay readable
  overlay: 'linear-gradient(180deg, rgba(28,30,14,0.22) 0%, rgba(28,30,14,0.12) 25%, rgba(28,30,14,0) 45%)',
  headerBlur: 'blur(5px)',

  divider: 'rgba(232,226,190,0.21)',
  greeting: '#fbf8ec',
  date: '#fbf8ec',
  navUnderline: '#f3d08a',

  path: { bg: 'rgba(30,38,20,0.21)', border: 'rgba(212,213,164,0.19)', blur: 'blur(2px)', badge: 'rgba(214,224,170,0.16)', title: '#fbf8ec', sub: '#dfe3c4', icon: '#E2EDBE', chevron: '#DCE3BF' },

  glass: { bg: 'rgba(34,44,22,0.36)', border: 'rgba(222,228,180,0.23)', text: '#fbf8ec' },
  gauge: { track: '#C9C08A', fill: '#F6C98A' },

  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(110,128,70,0.206)', 'rgba(36,46,24,0.449)'),
    border: 'rgba(212,213,164,0.18)',
    heading: '#fbf8ec',
    boxOn: 'rgba(196,211,155,0.16)',
    boxOff: 'rgba(196,211,155,0.06)',
    boxBorder: 'rgba(212,213,164,0.2)',
  },

  today: {
    pillBg: 'rgba(72,86,46,0.87)',
    pillBorder: 'rgba(212,213,164,0.2)',
    text: '#fbf8ec',
    soft: '#e6e8cf',
  },

  card: { border: 'rgba(212,213,164,0.18)', divider: 'rgba(224,228,190,0.26)', title: '#fbf8ec' },

  reading: {
    bg: glow(READING_SHAPE, 'rgba(118,134,74,0.225)', 'rgba(40,50,26,0.73)'),
    icon: '#E2EDBE',
    pillBg: 'rgba(76,90,50,0.94)',
    pillText: '#e2edbe',
    track: 'rgba(240,243,220,0.18)',
    fill: '#e9cf7f',
    button: 'rgba(80,95,54,0.94)',
    /** Primary buttons on the cards: this scene's second accent (its progress colour), with black text */
    cta: '#e9cf7f',
    ctaText: '#000000',
  },
  cardsGap: 24,

  constellation: { bg: 'rgba(32,41,21,0.7)', icon: '#E2EDBE', link: '#e2edbe', label: '#e6dca6', line: '#C9C78C', glow: '#A5A85E', distant: '#B9B98A' },

  portraits: { bg: 'rgba(46,58,30,0.83)', desc: '#e9ebd6' },

  sophia: {
    soft: '#e6e8cf',
    accent: '#E8D9A0',
    reflectionBg: 'rgba(36,46,24,0.35)',
    border: 'rgba(212,213,164,0.2)',
    chipBg: 'rgba(240,243,220,0.1)',
    composerBg: '#2a331b',
    send: '#6b7c3f',
    gap: 20,
    panelBg: 'rgba(34,44,22,0.36)',
  },

  fade: 'linear-gradient(to bottom, rgba(18,24,8,0) 0%, #121808 100%)',
  cue: { bg: 'rgba(18,24,8,0.88)', border: 'rgba(230,232,205,0.27)', text: '#e6e8cf' },
};

export const COAST: HomeTheme = {
  name: 'coast',
  background: {
    backgroundImage: `url("${roseTide}")`,
    // Rose Tide: the lavender sky and coral horizon behind the header and greeting,
    // the dark plum shore (fading to near-black) behind the cards
    backgroundSize: 'max(125vw, 177.8vh) auto',
    backgroundPosition: '50% 40%',
  },
  // A light wash over the bright sky so the greeting and date stay readable
  overlay: 'linear-gradient(180deg, rgba(28,20,34,0.22) 0%, rgba(28,20,34,0.1) 25%, rgba(28,20,34,0) 45%)',
  headerBlur: 'blur(5px)',

  divider: 'rgba(240,214,222,0.21)',
  greeting: '#fdf4f2',
  date: '#fdf4f2',
  navUnderline: '#f6ad9f',

  path: { bg: 'rgba(34,26,40,0.21)', border: 'rgba(230,204,214,0.19)', blur: 'blur(2px)', badge: 'rgba(240,212,222,0.16)', title: '#fdf4f2', sub: '#e8d3da', icon: '#F5BDB2', chevron: '#E8D2DA' },

  glass: { bg: 'rgba(32,24,38,0.36)', border: 'rgba(236,208,220,0.23)', text: '#fdf4f2' },
  gauge: { track: '#B79AB0', fill: '#F6AE9F' },

  rhythms: {
    bg: glow(RHYTHM_SHAPE, 'rgba(122,82,104,0.206)', 'rgba(30,22,34,0.449)'),
    border: 'rgba(230,204,214,0.18)',
    heading: '#fdf4f2',
    boxOn: 'rgba(240,200,206,0.16)',
    boxOff: 'rgba(240,200,206,0.06)',
    boxBorder: 'rgba(230,204,214,0.2)',
  },

  today: {
    pillBg: 'rgba(86,54,74,0.87)',
    pillBorder: 'rgba(230,204,214,0.2)',
    text: '#fdf4f2',
    soft: '#ecdade',
  },

  card: { border: 'rgba(230,204,214,0.18)', divider: 'rgba(240,214,224,0.26)', title: '#fdf4f2' },

  reading: {
    bg: glow(READING_SHAPE, 'rgba(128,84,104,0.225)', 'rgba(32,24,36,0.73)'),
    icon: '#F5BDB2',
    pillBg: 'rgba(90,56,78,0.94)',
    pillText: '#f7d4d0',
    track: 'rgba(250,234,236,0.18)',
    fill: '#f3a397',
    button: 'rgba(98,60,82,0.94)',
    /** Primary buttons on the cards: this scene's second accent (its progress colour), with black text */
    cta: '#f3a397',
    ctaText: '#000000',
  },
  cardsGap: 24,

  constellation: { bg: 'rgba(30,22,34,0.7)', icon: '#F7D4D0', link: '#f7d4d0', label: '#f2c0bb', line: '#D3A4B6', glow: '#B8788F', distant: '#C3A3B6' },

  portraits: { bg: 'rgba(54,36,56,0.83)', desc: '#efdee3' },

  sophia: {
    soft: '#ecdade',
    accent: '#F5B9AE',
    reflectionBg: 'rgba(32,24,38,0.35)',
    border: 'rgba(230,204,214,0.2)',
    chipBg: 'rgba(250,234,236,0.1)',
    composerBg: '#271c2b',
    send: '#a2606f',
    gap: 20,
    panelBg: 'rgba(32,24,38,0.36)',
  },

  // The image's bottom edge (#070609), so the scene runs into the footer
  fade: 'linear-gradient(to bottom, rgba(7,6,9,0) 0%, #070609 100%)',
  cue: { bg: 'rgba(7,6,9,0.88)', border: 'rgba(240,222,228,0.27)', text: '#ecdade' },
};

/** Which design shows at each time of day */
export const DAWN = ALPINE;
export const DAY = SAGE;
export const DUSK = COAST;

export type HomeTime = 'dawn' | 'day' | 'dusk' | 'night';

/** Dawn 5–7am, day 7am–5pm, dusk 5–7pm, night 7pm–5am */
export function homeTimeFor(hour: number): HomeTime {
  if (hour >= 5 && hour < 7) return 'dawn';
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'dusk';
  return 'night';
}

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

/**
 * Behind the first-visit welcome screens (Sophia's tour welcome, the veteran's letter):
 * the Home scene, blurred, under a soft black tint, so both look the same at every time of day.
 */
export const WELCOME_BACKDROP: React.CSSProperties = {
  background: 'rgba(8,8,9,0.45)',
  backdropFilter: 'blur(28px)',
  WebkitBackdropFilter: 'blur(28px)',
};
