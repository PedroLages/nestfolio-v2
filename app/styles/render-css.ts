import {
  layoutTokens,
  radiusTokens,
  resolveColors,
  spaceTokens,
  typeTokens,
  type Theme,
} from './tokens.ts';

const declarations = (entries: Record<string, string>, prefix = '') =>
  Object.entries(entries).map(([name, value]) => `  --${prefix}${name}: ${value};`);

const colorDeclarations = (theme: Theme) => [
  `  color-scheme: ${theme};`,
  ...declarations(resolveColors(theme), 'color-'),
];

/**
 * The app's global token stylesheet. Light is the default; `data-theme="dark"` on <html> forces
 * dark, `data-theme="light"` forces light, and no attribute follows the system (Match system).
 */
export function renderTokensCss(): string {
  const dark = colorDeclarations('dark');
  return [
    '/* Generated from app/styles/tokens.ts by `npm run tokens`. Do not edit by hand. */',
    '',
    ':root {',
    ...colorDeclarations('light'),
    `  --color-focus-ring: var(--color-ink);`,
    ...declarations(typeTokens),
    ...declarations(spaceTokens),
    ...declarations(radiusTokens),
    ...declarations(layoutTokens),
    '}',
    '',
    ':root[data-theme="dark"] {',
    ...dark,
    '}',
    '',
    '@media (prefers-color-scheme: dark) {',
    '  :root:not([data-theme="light"]) {',
    ...dark.map((line) => `  ${line}`),
    '  }',
    '}',
    '',
  ].join('\n');
}
