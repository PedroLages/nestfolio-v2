/**
 * Nestfolio design tokens: the Daily Review v4 "Porcelain ledger" palette, type and spacing.
 *
 * This file is the single source. `tokens.css` is generated from it (`npm run tokens`) and a test
 * keeps the two in sync. Light values are the source; dark values are the ones the v4 boards use
 * (originally produced by previews/daily-review-v4/tools/todark.py).
 *
 * `board` names the variable on the v4 Today board (previews/daily-review-v4/Main.dc.html) that
 * the token replaces, so the boards can be checked against these values.
 *
 * Colour roles (see docs/design/component-css.md):
 * - gain is green, loss is vermilion (darker than gain, so they differ in lightness too);
 * - violet only ever means money moved (external cash flow, transfers);
 * - waiting/pending is graphite with a dashed edge, never amber;
 * - amber only means "needs you", and only on ink;
 * - focus is an ink ring (light ring on dark surfaces and on the statement panel);
 * - there is no chromatic brand accent; account monograms are colourless.
 */

export type Theme = 'light' | 'dark';

export interface ColorToken {
  light: string;
  dark: string;
  /** The v4 Today board variable this token reproduces, if any. */
  board?: string;
  role: string;
}

export const colorTokens = {
  // Page surfaces
  'page': { light: '#F2F3EF', dark: '#0E1013', board: '--p-f2f3ef', role: 'Page background (porcelain).' },
  'page-glass': { light: 'rgba(242,243,239,.86)', dark: 'rgba(14,16,19,.86)', board: '--p-glass86', role: 'Sticky header over scrolled content (with backdrop blur).' },
  'surface': { light: '#FFFFFF', dark: '#16191E', board: '--p-ffffff', role: 'Cards, panels, popovers.' },
  'surface-raised': { light: '#F7F8F5', dark: '#1C1F25', board: '--p-f7f8f5', role: 'Row hover, detail panels, notes inside a card.' },
  'surface-sunken': { light: '#EEF0EA', dark: '#23272E', board: '--p-eef0ea', role: 'Tracks of bars and meters.' },
  'stripe-unavailable': { light: '#F0F1EC', dark: '#191C21', board: '--p-f0f1ec', role: 'Hatched stripes for days with no price.' },
  'border': { light: '#E3E5DF', dark: '#2A2E35', board: '--p-e3e5df', role: 'Dividers, card and control edges.' },

  // Text
  'ink': { light: '#0E1013', dark: '#F4F5F1', board: '--p-0e1013', role: 'Primary text, primary buttons, selected states, focus ring.' },
  'text-body': { light: '#3D424A', dark: '#D5D8DD', board: '--p-3d424a', role: 'Body copy in notes, keyboard hints, hover of ink links.' },
  'text-muted': { light: '#5B616B', dark: '#A9AEB6', board: '--p-5b616b', role: 'Secondary text, labels, pending (graphite) text.' },
  'text-faint': { light: '#9AA0A8', dark: '#5E646D', board: '--p-9aa0a8', role: 'Closed-market days (weekend, holiday) in the calendar. Not for text that must be read.' },

  // Financial roles
  'gain': { light: '#0A7A52', dark: '#3ECF8E', board: '--p-0a7a52', role: 'Investment gain.' },
  'gain-soft': { light: '#E3F3EA', dark: '#17342A', board: '--p-e3f3ea', role: 'Background behind gain notes.' },
  'gain-mark': { light: '#CFE8DB', dark: '#1F4537', board: '--p-cfe8db', role: 'Investment gain swatch and chart band.' },
  'chart-area-opacity': { light: '.14', dark: '.16', board: '--p-area', role: 'Fill opacity of the area under the value line.' },
  'loss': { light: '#B8300A', dark: '#FF5E45', board: '--p-b8300a', role: 'Investment loss and errors (vermilion, with ▼ or an icon).' },
  'loss-soft': { light: '#FBE8E2', dark: '#3A1D17', role: 'Background of error panels (Activity, sign-in).' },
  'moved': { light: '#5436E8', dark: '#8B78FF', board: '--p-5436e8', role: 'Money moved: marks, lines and triangles. Violet means nothing else.' },
  'moved-text': { light: '#5436E8', dark: '#B3A6FF', role: 'Money moved as text on page surfaces.' },
  'moved-soft': { light: '#EEEBFF', dark: '#221D3A', role: 'Background of money-moved tags.' },
  'moved-edge': { light: '#D9D2FF', dark: '#3A3266', role: 'Edge of money-moved tags.' },
  'moved-stripe': { light: 'rgba(255,255,255,.28)', dark: 'rgba(14,16,19,.30)', role: 'Diagonal stripes over money-moved bars and swatches, so violet never relies on colour alone (v4 Activity board).' },
  'waiting': { light: '#5B616B', dark: '#A9AEB6', role: 'Waiting/pending (graphite). Always paired with a dashed edge.' },

  // Statement panel (the ink hero); light theme uses ink, dark theme lifts it off the page.
  'panel': { light: '#0E1013', dark: '#20242A', board: '--h-0e1013', role: 'Statement panel background.' },
  'panel-edge': { light: 'none', dark: 'inset 0 1px 0 rgba(255,255,255,.07), 0 0 0 1px #343A43', board: '--h-panel', role: 'Statement panel edge (box-shadow); only needed on dark.' },
  'panel-raised': { light: '#1A1D22', dark: '#2A2F36', board: '--h-1a1d22', role: 'Popover opened from the statement panel.' },
  'panel-sunken': { light: '#1C1F25', dark: '#14171B', board: '--h-1c1f25', role: 'Boxes and separators set into the statement panel.' },
  'panel-hover': { light: '#262A31', dark: '#353B44', board: '--h-262a31', role: 'Hover inside the statement panel.' },
  'panel-divider': { light: '#2A2E35', dark: '#343A43', board: '--h-2a2e35', role: 'Dividers inside the statement panel.' },
  'panel-border': { light: '#2E333B', dark: '#3E4550', board: '--h-2e333b', role: 'Edges of controls and popovers on the statement panel.' },
  'panel-rule': { light: '#5B616B', dark: '#6B717B', board: '--h-5b616b', role: 'Dotted underlines and faint marks on the statement panel.' },

  // On ink (statement panel, ink chips): the same in both themes.
  'on-ink': { light: '#F4F5F1', dark: '#F4F5F1', role: 'Primary text and focus ring on ink.' },
  'on-ink-body': { light: '#D5D8DD', dark: '#D5D8DD', role: 'Body text on ink.' },
  'on-ink-muted': { light: '#A9AEB6', dark: '#A9AEB6', role: 'Labels and secondary text on ink.' },
  'on-ink-gain': { light: '#3ECF8E', dark: '#3ECF8E', role: 'Gain on ink.' },
  'on-ink-gain-badge': { light: '#7BE3B3', dark: '#7BE3B3', role: 'Gain badge text on ink, and gain text in popovers raised off the statement panel.' },
  'on-ink-loss': { light: '#FF5E45', dark: '#FF5E45', role: 'Loss on the statement panel and its sunken boxes.' },
  'on-ink-loss-raised': { light: '#FF836C', dark: '#FF836C', role: 'Loss text in popovers raised off the statement panel (account picker). The board used #FF5E45 there, which is 4.45:1 on the dark popover and 3.73:1 on its active row.' },
  'on-ink-moved': { light: '#B3A6FF', dark: '#B3A6FF', role: 'Money moved as text on ink.' },
  'on-ink-moved-mark': { light: '#8B78FF', dark: '#8B78FF', role: 'Money moved marks on ink.' },
  'needs-you': { light: '#F5C26B', dark: '#F5C26B', role: '"Needs you" on ink only. Never on light surfaces, never for waiting.' },

  // "Where your money sits" (v4 Holdings board): one ink ramp by rank, darkest = largest holding.
  // Neighbouring steps are under 3:1, so segments keep 2 px gaps; step 5 and cash carry a 1 px edge.
  'mix-1': { light: '#0E1013', dark: '#F4F5F1', role: 'Allocation bar: largest holding.' },
  'mix-2': { light: '#3D424A', dark: '#D5D8DD', role: 'Allocation bar: second holding.' },
  'mix-3': { light: '#5B616B', dark: '#A9AEB6', role: 'Allocation bar: third holding.' },
  'mix-4': { light: '#858B94', dark: '#6B717B', role: 'Allocation bar: fourth holding.' },
  'mix-5': { light: '#C9CCC4', dark: '#4A515C', role: 'Allocation bar: the remaining holdings together.' },
  'mix-edge': { light: '#858B94', dark: '#6B717B', role: 'Allocation bar: 1 px edge on step 5 and cash.' },
  'mix-hatch': { light: '#5B616B', dark: '#A9AEB6', role: 'Allocation bar: cash hatching, and the Top 3 bracket.' },
  'mix-ink-1': { light: '#FFFFFF', dark: '#0E1013', role: 'Label on mix-1.' },
  'mix-ink-2': { light: '#FFFFFF', dark: '#0E1013', role: 'Label on mix-2.' },
  'mix-ink-3': { light: '#FFFFFF', dark: '#0E1013', role: 'Label on mix-3.' },
  'mix-ink-4': { light: '#0E1013', dark: '#FFFFFF', role: 'Label on mix-4.' },
  'mix-ink-5': { light: '#0E1013', dark: '#F4F5F1', role: 'Label on mix-5.' },
} as const satisfies Record<string, ColorToken>;

export type ColorTokenName = keyof typeof colorTokens;

export function resolveColors(theme: Theme): Record<ColorTokenName, string> {
  return Object.fromEntries(
    Object.entries(colorTokens).map(([name, token]) => [name, token[theme]]),
  ) as Record<ColorTokenName, string>;
}

/** px → rem at a 16 px root, so the scale grows with the reader's font size. */
const rem = (px: number) => `${px / 16}rem`;

/** Type, measured on the v4 Today board. Sizes in rem, from the board's px. */
export const typeTokens = {
  'font-sans': 'Geist, Inter, system-ui, sans-serif',
  'font-mono': "'Geist Mono', ui-monospace, monospace",
  'font-numeric-features': '"tnum", "ss01"',
  'text-micro': rem(10.5), // keyboard hints
  'text-caption': rem(12), // labels, eyebrows, small print
  'text-label': rem(12.5), // chips, badges, legends
  'text-small': rem(13), // secondary body, notes
  'text-body': rem(14), // body
  'text-title-sm': rem(16), // card titles
  'text-figure': rem(17), // figures in the statement sum
  'text-title': rem(18), // section titles
  'text-figure-lg': rem(22), // card headline figures
  'text-figure-hero': rem(76), // the day's investment gain on the statement panel
  'leading-body': '1.45',
  'leading-tight': '1.2',
  'leading-hero': '.95',
  'weight-regular': '400',
  'weight-medium': '500', // hero figure, hero title
  'weight-nav': '520', // idle tabs
  'weight-emphasis': '560', // current tab, emphasised figures
  'weight-strong': '600',
  'weight-title': '620', // section and card titles
  'tracking-title': '-0.01em',
  'tracking-title-lg': '-0.015em',
  'tracking-figure': '-0.02em',
  'tracking-hero': '-0.045em',
  'tracking-eyebrow': '.08em', // uppercase mono eyebrows
} as const;

/** Spacing: a 4 px scale in rem. */
export const spaceTokens = {
  'space-0-5': rem(2),
  'space-1': rem(4),
  'space-2': rem(8),
  'space-3': rem(12),
  'space-4': rem(16),
  'space-5': rem(20),
  'space-6': rem(24),
  'space-7': rem(28),
  'space-8': rem(32),
  'space-10': rem(40),
  'space-12': rem(48),
} as const;

export const radiusTokens = {
  'radius-sm': rem(8), // monogram tiles, stepper buttons
  'radius-control': rem(10), // tabs, small buttons, focus ring
  'radius-field': rem(12), // 40 px controls and control groups
  'radius-tile': rem(14), // notes inside a card, large buttons
  'radius-popover': rem(16), // account cards, popovers
  'radius-dialog': rem(18), // calendar and other dialogs
  'radius-card': rem(24), // cards and the statement panel
  'radius-pill': '999px',
} as const;

export const layoutTokens = {
  'page-max-width': rem(1280),
  'control-height': rem(40),
  'touch-target': rem(44),
  'focus-ring-width': '2px',
  'focus-ring-offset': '2px',
  'border-width': '1px',
} as const;

/** WCAG 2.x contrast ratio of two #RRGGBB colours. */
export function contrastRatio(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map(
      (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4),
    );
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export interface ContrastPair {
  fg: ColorTokenName;
  bg: ColorTokenName;
  /** text needs 4.5:1 (WCAG AA); non-text marks (focus rings, chart marks, dashed edges) need 3:1. */
  kind: 'text' | 'non-text';
}

const every = (fgs: ColorTokenName[], bgs: ColorTokenName[], kind: ContrastPair['kind']): ContrastPair[] =>
  fgs.flatMap((fg) => bgs.map((bg) => ({ fg, bg, kind })));

const pageSurfaces: ColorTokenName[] = ['page', 'surface', 'surface-raised'];
const panelSurfaces: ColorTokenName[] = ['panel', 'panel-sunken'];
const panelPopoverSurfaces: ColorTokenName[] = ['panel-raised', 'panel-hover'];

/** Every foreground/background pair the tokens are used for. Checked in both themes by tokens.test.ts. */
export const contrastPairs: ContrastPair[] = [
  ...every(['ink', 'text-body', 'text-muted', 'waiting', 'gain', 'loss', 'moved-text'], pageSurfaces, 'text'),
  { fg: 'page', bg: 'ink', kind: 'text' }, // primary button, selected calendar day, chosen theme
  { fg: 'text-muted', bg: 'border', kind: 'text' }, // axis labels over the sample hatch
  { fg: 'ink', bg: 'gain-soft', kind: 'text' },
  { fg: 'moved-text', bg: 'moved-soft', kind: 'text' },
  { fg: 'loss', bg: 'loss-soft', kind: 'text' },
  ...every(
    ['on-ink', 'on-ink-body', 'on-ink-muted', 'on-ink-gain', 'on-ink-gain-badge', 'on-ink-loss', 'on-ink-moved', 'needs-you'],
    panelSurfaces,
    'text',
  ),
  // Account picker popover and its active row.
  ...every(['on-ink', 'on-ink-muted', 'on-ink-gain-badge', 'on-ink-loss-raised'], panelPopoverSurfaces, 'text'),
  ...every(['ink'], pageSurfaces, 'non-text'), // focus ring
  ...every(['on-ink'], [...panelSurfaces, ...panelPopoverSurfaces], 'non-text'), // focus ring and check mark on the panel
  ...every(['gain', 'loss', 'moved', 'waiting'], pageSurfaces, 'non-text'), // chart marks, dashed waiting edge
  ...every(['on-ink-moved-mark'], panelSurfaces, 'non-text'),
  // Allocation bar labels sit on their own step.
  { fg: 'mix-ink-1', bg: 'mix-1', kind: 'text' },
  { fg: 'mix-ink-2', bg: 'mix-2', kind: 'text' },
  { fg: 'mix-ink-3', bg: 'mix-3', kind: 'text' },
  { fg: 'mix-ink-4', bg: 'mix-4', kind: 'text' },
  { fg: 'mix-ink-5', bg: 'mix-5', kind: 'text' },
  ...every(['mix-1', 'mix-2', 'mix-3', 'mix-edge', 'mix-hatch'], ['surface'], 'non-text'),
];
