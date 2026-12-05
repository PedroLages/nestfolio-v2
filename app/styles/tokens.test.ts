import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { colorTokens, contrastPairs, contrastRatio, resolveColors } from './tokens.ts';
import { renderTokensCss } from './render-css.ts';

const todayBoard = readFileSync(new URL('../../previews/daily-review-v4/Main.dc.html', import.meta.url), 'utf8');

// The v4 Today board keeps every theme-dependent colour in two variable blocks:
// `.nf{…}` (light) and `.nf[data-theme="dark"]{…}` (dark).
function boardVariables(selector: string): Map<string, string> {
  const start = todayBoard.indexOf(`${selector}{--`);
  assert.notEqual(start, -1, `board block ${selector} not found`);
  const body = todayBoard.slice(start + selector.length + 1, todayBoard.indexOf('}', start));
  const vars = new Map<string, string>();
  for (const decl of body.split(/;(?=--)/)) {
    const colon = decl.indexOf(':');
    vars.set(decl.slice(0, colon), decl.slice(colon + 1));
  }
  return vars;
}

test('resolving the tokens reproduces every light and dark value of the v4 Today board', () => {
  for (const [theme, selector] of [['light', '.nf'], ['dark', '.nf[data-theme="dark"]']] as const) {
    const board = boardVariables(selector);
    assert.ok(board.size >= 25, `expected the full ${theme} block, parsed ${board.size} variables`);
    const resolved = resolveColors(theme);
    const byBoardVar = new Map<string, string>(
      Object.entries(colorTokens).flatMap(([name, t]) =>
        'board' in t && t.board ? [[t.board as string, resolved[name as keyof typeof resolved]] as const] : []),
    );
    for (const [boardVar, value] of board) {
      assert.equal(byBoardVar.get(boardVar), value, `${theme} ${boardVar}`);
    }
  }
});

const css = readFileSync(new URL('./tokens.css', import.meta.url), 'utf8');

function cssBlock(selector: string): Map<string, string> {
  const start = css.indexOf(`${selector} {`);
  assert.notEqual(start, -1, `${selector} block missing from tokens.css`);
  const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
  return new Map(
    [...body.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

test('tokens.css is generated from the token source (run `npm run tokens` after editing tokens.ts)', () => {
  assert.equal(css, renderTokensCss());
});

test('tokens.css gives light colours by default and dark colours for data-theme="dark" and Match system', () => {
  const light = cssBlock(':root');
  const dark = cssBlock(':root[data-theme="dark"]');
  const system = cssBlock(':root:not([data-theme="light"])');
  assert.equal(light.get('--color-gain'), '#0A7A52');
  assert.equal(light.get('--color-loss'), '#B8300A');
  assert.equal(light.get('--color-page'), '#F2F3EF');
  assert.equal(dark.get('--color-gain'), '#3ECF8E');
  assert.equal(dark.get('--color-loss'), '#FF5E45');
  assert.equal(dark.get('--color-page'), '#0E1013');
  assert.deepEqual(system, dark);
  for (const name of Object.keys(colorTokens)) {
    assert.ok(light.has(`--color-${name}`), `light --color-${name}`);
  }
});

test('tokens.css carries the v4 type and spacing scale', () => {
  const root = cssBlock(':root');
  assert.match(root.get('--font-sans') ?? '', /^Geist,/);
  assert.match(root.get('--font-mono') ?? '', /^'Geist Mono',/);
  assert.equal(root.get('--text-body'), '0.875rem');
  assert.equal(root.get('--text-figure-hero'), '4.75rem');
  assert.equal(root.get('--space-4'), '1rem');
  assert.equal(root.get('--radius-control'), '0.625rem');
  assert.equal(root.get('--focus-ring-width'), '2px');
});

test('contrast ratio matches the WCAG reference values', () => {
  assert.equal(contrastRatio('#000000', '#FFFFFF').toFixed(2), '21.00');
  assert.equal(contrastRatio('#FFFFFF', '#FFFFFF').toFixed(2), '1.00');
  // Values recorded in the v4 README (palette fixes, 5 Dec).
  assert.equal(contrastRatio('#B8300A', '#FFFFFF').toFixed(1), '6.1');
  assert.equal(contrastRatio('#767676', '#FFFFFF').toFixed(2), '4.54');
});

test('every text pair the tokens produce passes WCAG AA, and every non-text mark passes 3:1, in both themes', () => {
  const failures: string[] = [];
  for (const theme of ['light', 'dark'] as const) {
    const c = resolveColors(theme);
    for (const { fg, bg, kind } of contrastPairs) {
      const ratio = contrastRatio(c[fg], c[bg]);
      const needed = kind === 'text' ? 4.5 : 3;
      if (ratio < needed) failures.push(`${theme} ${kind} ${fg} on ${bg}: ${ratio.toFixed(2)} < ${needed}`);
    }
  }
  assert.deepEqual(failures, []);
});

test('the contrast pairs cover every foreground colour role on every surface it is used on', () => {
  const covered = new Set(contrastPairs.flatMap(({ fg, bg }) => [fg, bg]));
  const decorative = new Set(['page-glass', 'chart-area-opacity', 'panel-edge', 'stripe-unavailable', 'surface-sunken', 'border', 'gain-mark', 'moved-edge', 'panel-divider', 'panel-border', 'panel-rule', 'text-faint']);
  for (const name of Object.keys(colorTokens)) {
    if (!decorative.has(name)) assert.ok(covered.has(name as never), `${name} has no contrast pair`);
  }
});

const conventions = readFileSync(new URL('../../docs/design/component-css.md', import.meta.url), 'utf8');

test('the component CSS conventions document describes every colour token and no navy-era theme', () => {
  assert.doesNotMatch(conventions, /navy/i);
  for (const name of Object.keys(colorTokens)) {
    assert.ok(conventions.includes(`--color-${name}`), `component-css.md does not describe --color-${name}`);
  }
  assert.match(conventions, /app\/styles\/tokens\.css/);
});
